package expo.modules.reelguard

import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.os.Process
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

    Events("onShortVideoChange", "onReel", "onBudgetReached", "onDebugIds")

    OnStartObserving { ReelGuardStore.addListener(listener) }
    OnStopObserving { ReelGuardStore.removeListener(listener) }

    Function("isAccessibilityServiceEnabled") { isServiceEnabled() }

    Function("isServiceRunning") { ReelGuardStore.serviceConnected }

    Function("hasUsageAccess") { hasUsageAccess() }

    Function("isIgnoringBatteryOptimizations") {
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      power.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("setConfig") { budget: Int, unit: String, rulesJson: String, counterEnabled: Boolean ->
      ReelGuardStore.saveConfig(context, budget, unit, rulesJson, counterEnabled)
    }

    Function("getToday") { ReelGuardStore.stats(context).toMap() }

    Function("resetToday") { ReelGuardStore.resetToday(context) }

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
