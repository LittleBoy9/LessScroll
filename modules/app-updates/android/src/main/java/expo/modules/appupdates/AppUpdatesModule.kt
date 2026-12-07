package expo.modules.appupdates

import android.content.Context
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Google Play In-App Updates: checks whether a newer version of LessScroll is
 * on Google Play, starts the download (in the background, or Google's
 * full-screen flow), reports progress, and installs a downloaded update.
 * Only works for installs from Google Play; elsewhere the check fails and the
 * app simply shows nothing.
 */
class AppUpdatesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var manager: AppUpdateManager? = null

  private fun manager(): AppUpdateManager =
    manager ?: AppUpdateManagerFactory.create(context).also { manager = it }

  private val listener = InstallStateUpdatedListener { state ->
    sendEvent(
      "onInstallStatus",
      mapOf(
        "status" to statusName(state.installStatus()),
        "bytesDownloaded" to state.bytesDownloaded().toDouble(),
        "totalBytes" to state.totalBytesToDownload().toDouble(),
      ),
    )
  }

  override fun definition() = ModuleDefinition {
    Name("AppUpdates")

    Events("onInstallStatus")

    OnStartObserving { manager().registerListener(listener) }
    OnStopObserving { manager?.unregisterListener(listener) }

    AsyncFunction("checkForUpdate") { promise: Promise ->
      manager().appUpdateInfo
        .addOnSuccessListener { info -> promise.resolve(describe(info)) }
        .addOnFailureListener { e -> promise.reject("ERR_UPDATE_CHECK", e.message ?: "Update check failed", e) }
    }

    AsyncFunction("startUpdate") { immediate: Boolean, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.reject("ERR_NO_ACTIVITY", "No screen to show the update flow on", null)
        return@AsyncFunction
      }
      val type = if (immediate) AppUpdateType.IMMEDIATE else AppUpdateType.FLEXIBLE
      manager().appUpdateInfo
        .addOnSuccessListener { info ->
          val availability = info.updateAvailability()
          val canStart = (availability == UpdateAvailability.UPDATE_AVAILABLE ||
            availability == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) &&
            info.isUpdateTypeAllowed(type)
          if (!canStart) {
            promise.resolve(false)
            return@addOnSuccessListener
          }
          val started = manager().startUpdateFlowForResult(
            info,
            activity,
            AppUpdateOptions.newBuilder(type).build(),
            REQUEST_CODE,
          )
          promise.resolve(started)
        }
        .addOnFailureListener { e -> promise.reject("ERR_UPDATE_START", e.message ?: "Couldn't start the update", e) }
    }

    /** Installs a downloaded flexible update. The app restarts. */
    AsyncFunction("completeUpdate") { promise: Promise ->
      manager().completeUpdate()
        .addOnSuccessListener { promise.resolve(null) }
        .addOnFailureListener { e -> promise.reject("ERR_UPDATE_COMPLETE", e.message ?: "Couldn't install the update", e) }
    }
  }

  private fun describe(info: AppUpdateInfo): Map<String, Any?> {
    val availability = info.updateAvailability()
    return mapOf(
      "available" to (availability == UpdateAvailability.UPDATE_AVAILABLE),
      "inProgress" to (availability == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS),
      "availableVersionCode" to info.availableVersionCode(),
      "flexibleAllowed" to info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE),
      "immediateAllowed" to info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE),
      "stalenessDays" to info.clientVersionStalenessDays(),
      "priority" to info.updatePriority(),
      "installStatus" to statusName(info.installStatus()),
    )
  }

  private fun statusName(status: Int): String = when (status) {
    InstallStatus.PENDING -> "pending"
    InstallStatus.DOWNLOADING -> "downloading"
    InstallStatus.DOWNLOADED -> "downloaded"
    InstallStatus.INSTALLING -> "installing"
    InstallStatus.INSTALLED -> "installed"
    InstallStatus.FAILED -> "failed"
    InstallStatus.CANCELED -> "canceled"
    else -> "unknown"
  }

  private companion object {
    const val REQUEST_CODE = 4821
  }
}
