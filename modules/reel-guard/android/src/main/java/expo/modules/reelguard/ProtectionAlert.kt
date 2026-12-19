package expo.modules.reelguard

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build

/**
 * The "protection stopped" warning. Posted when the accessibility service is switched
 * off (by the person, or by the system), so counting never stops silently; cleared as
 * soon as the service is back.
 */
internal object ProtectionAlert {
  private const val CHANNEL_ID = "protection"
  private const val NOTIFICATION_ID = 4101

  fun show(context: Context) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (!manager.areNotificationsEnabled()) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, "Protection alerts", NotificationManager.IMPORTANCE_DEFAULT).apply {
          description = "Tells you when LessScroll can no longer count reels"
        }
      )
    }

    val open = Intent(Intent.ACTION_VIEW, Uri.parse("lessscroll://protection"))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tap = PendingIntent.getActivity(
      context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
    }
    val icon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
      .takeIf { it != 0 } ?: context.applicationInfo.icon
    val notification = builder
      .setSmallIcon(icon)
      .setContentTitle("Protection is off")
      .setContentText("LessScroll can't count reels until Accessibility is back on.")
      .setContentIntent(tap)
      .setAutoCancel(true)
      .build()
    manager.notify(NOTIFICATION_ID, notification)
  }

  fun clear(context: Context) {
    context.getSystemService(NotificationManager::class.java)?.cancel(NOTIFICATION_ID)
  }
}
