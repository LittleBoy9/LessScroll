package expo.modules.reelguard

import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReelGuardModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val listener: ReelGuardListener = { name, body -> sendEvent(name, body) }

  override fun definition() = ModuleDefinition {
    Name("ReelGuard")

    Events("onShortVideoChange", "onReel", "onBudgetReached", "onPause", "onDebugIds")

    OnStartObserving { ReelGuardStore.addListener(listener) }
    OnStopObserving { ReelGuardStore.removeListener(listener) }

    // While LessScroll is in front nothing is counted and the counter stays hidden.
    OnActivityEntersForeground {
      ReelGuardStore.appInForeground = true
      ReelGuardStore.onAppForeground?.invoke()
    }
    OnActivityEntersBackground { ReelGuardStore.appInForeground = false }
    OnActivityDestroys { ReelGuardStore.appInForeground = false }

    Function("isAccessibilityServiceEnabled") { isServiceEnabled() }

    Function("isServiceRunning") { ReelGuardStore.serviceConnected }

    Function("hasUsageAccess") { hasUsageAccess() }

    Function("isIgnoringBatteryOptimizations") {
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      power.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("setConfig") { json: String -> ReelGuardStore.saveConfig(context, json) }

    Function("getToday") { ReelGuardStore.stats(context).toMap() }

    /** Recent days (up to 60) keyed by date, including today. */
    Function("getHistory") { ReelGuardStore.history(context) }

    Function("resetToday") { ReelGuardStore.resetToday(context) }

    /** Adds extra reels (or minutes) to today's allowance after an unlock. */
    Function("grantExtra") { amount: Int -> ReelGuardStore.grantExtra(context, amount).toMap() }

    /** Adds extra minutes for one app that is limited as a whole. */
    Function("grantAppExtra") { pkg: String, minutes: Int ->
      ReelGuardStore.grantAppExtra(context, pkg, minutes).toMap()
    }

    /** Goes to the home screen, used when an app's whole-app time is up. */
    Function("goHome") {
      val intent = Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_HOME)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
    }

    /** Brings the app back to the front and, with `leaveFeed`, steps out of its short-video screen. */
    Function("returnToApp") { pkg: String, leaveFeed: Boolean ->
      if (leaveFeed) ReelGuardStore.requestExit(pkg, SystemClock.elapsedRealtime())
      val intent = context.packageManager.getLaunchIntentForPackage(pkg)
      if (intent == null) {
        ReelGuardStore.clearExit()
        false
      } else {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        true
      }
    }

    Function("setDebugCapture") { enabled: Boolean -> ReelGuardStore.debugCapture = enabled }
  }

  private fun isServiceEnabled(): Boolean {
    val expected = ComponentName(context, ReelGuardAccessibilityService::class.java)
    val enabled = Settings.Secure.getString(
      context.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
    ) ?: return false
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == expected }
  }

  private fun hasUsageAccess(): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }
}
