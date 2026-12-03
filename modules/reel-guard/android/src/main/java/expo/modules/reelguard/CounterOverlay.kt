package expo.modules.reelguard

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * The small "Reel 12 of 15" pill shown at the top of the screen while a
 * short-video feed is open. Uses an accessibility overlay window, so it needs
 * no "Display over other apps" permission, and it never takes touches.
 */
class CounterOverlay(private val service: AccessibilityService) {
  private val windowManager = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private val density = service.resources.displayMetrics.density

  private var pill: LinearLayout? = null
  private var label: TextView? = null
  private var fill: View? = null
  private var pillBackground: GradientDrawable? = null

  private fun dp(value: Int): Int = (value * density).toInt()

  fun show(text: String, progress: Float, atLimit: Boolean) {
    val view = pill ?: create()
    label?.text = text
    fill?.layoutParams = FrameLayout.LayoutParams(
      (dp(TRACK_WIDTH_DP) * progress.coerceIn(0f, 1f)).toInt().coerceAtLeast(dp(4)),
      dp(6),
    )
    pillBackground?.setStroke(dp(1), if (atLimit) EMBER else STROKE)
    if (view.parent == null) {
      try {
        windowManager.addView(view, layoutParams())
      } catch (_: Exception) {
        // The window can be refused while the service is being torn down.
      }
    } else {
      fill?.requestLayout()
    }
  }

  fun hide() {
    val view = pill ?: return
    if (view.parent != null) {
      try {
        windowManager.removeView(view)
      } catch (_: Exception) {
        // Already removed.
      }
    }
  }

  private fun layoutParams() = WindowManager.LayoutParams(
    WindowManager.LayoutParams.WRAP_CONTENT,
    WindowManager.LayoutParams.WRAP_CONTENT,
    WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
      WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
    PixelFormat.TRANSLUCENT,
  ).apply {
    gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
    y = dp(52)
  }

  private fun create(): LinearLayout {
    val background = GradientDrawable().apply {
      cornerRadius = dp(20).toFloat()
      setColor(NIGHT)
      setStroke(dp(1), STROKE)
    }
    pillBackground = background

    val dot = View(service).apply {
      this.background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(MUTED)
      }
      layoutParams = LinearLayout.LayoutParams(dp(10), dp(10)).apply { marginEnd = dp(8) }
    }

    val text = TextView(service).apply {
      setTextColor(TEXT)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
      typeface = Typeface.DEFAULT_BOLD
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.WRAP_CONTENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ).apply { marginEnd = dp(10) }
    }
    label = text

    val bar = View(service).apply {
      this.background = GradientDrawable().apply {
        cornerRadius = dp(3).toFloat()
        setColor(TEXT)
      }
    }
    fill = bar

    val track = FrameLayout(service).apply {
      this.background = GradientDrawable().apply {
        cornerRadius = dp(3).toFloat()
        setColor(TRACK)
      }
      layoutParams = LinearLayout.LayoutParams(dp(TRACK_WIDTH_DP), dp(6))
      addView(bar, FrameLayout.LayoutParams(dp(4), dp(6)))
    }

    val view = LinearLayout(service).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      this.background = background
      setPadding(dp(12), dp(9), dp(12), dp(9))
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      addView(dot)
      addView(text)
      addView(track)
    }
    pill = view
    return view
  }

  private companion object {
    const val TRACK_WIDTH_DP = 54
    val NIGHT = Color.parseColor("#E614111B")
    val STROKE = Color.parseColor("#33FFFFFF")
    val TEXT = Color.parseColor("#F3EFF7")
    val TRACK = Color.parseColor("#352F42")
    val MUTED = Color.parseColor("#9D94AD")
    // Only used on the border, as the warning that the limit is near or reached.
    val EMBER = Color.parseColor("#FF8A3D")
  }
}
