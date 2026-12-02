package expo.modules.reelguard

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Watches the apps listed in the config's rules. When one of their short-video
 * screens is open it counts reels (one per vertical swipe), tracks time, and
 * shows the counter pill. It only reads view IDs, never text, and never acts
 * on other apps.
 */
class ReelGuardAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var overlay: CounterOverlay? = null

  private var activePackage: String? = null
  private var activeSince = 0L
  private var lastReelAt = 0L
  private var lastCheckAt = 0L
  private var lastDebugAt = 0L
  private var lastLeftPackage: String? = null
  private var lastLeftAt = 0L
  private var lastScrollSource: String? = null
  private var budgetNotifiedDate: String? = null

  private val tick = object : Runnable {
    override fun run() {
      if (activePackage == null) return
      flushTime()
      updateOverlay()
      handler.postDelayed(this, TICK_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    overlay = CounterOverlay(this)
    ReelGuardStore.serviceConnected = true
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    val config = ReelGuardStore.config(this)

    if (pkg !in config.packages) {
      // Another app came to the front: stop counting. Ignore the notification
      // shade and keyboards, which appear on top without leaving the feed.
      if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && !isTransientWindow(pkg)) {
        leaveShortVideo()
      }
      return
    }

    val now = SystemClock.elapsedRealtime()
    val rules = config.rules[pkg].orEmpty()

    if (event.eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
      val sourceId = event.source?.viewIdResourceName
      if (ReelGuardStore.debugCapture) lastScrollSource = sourceId?.substringAfter(":id/")
      if (activePackage == pkg) {
        if (isReelScroll(sourceId, rules)) countReel(pkg, now)
      } else {
        checkScreen(pkg, rules, now)
      }
    } else {
      if (event.eventType != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED || now - lastCheckAt >= CHECK_THROTTLE_MS) {
        checkScreen(pkg, rules, now)
      }
    }

    if (ReelGuardStore.debugCapture && now - lastDebugAt >= DEBUG_THROTTLE_MS) {
      lastDebugAt = now
      captureViewIds(pkg)
    }
  }

  override fun onInterrupt() = Unit

  override fun onDestroy() {
    leaveShortVideo()
    overlay?.hide()
    handler.removeCallbacksAndMessages(null)
    ReelGuardStore.serviceConnected = false
    super.onDestroy()
  }

  // Screen detection

  private fun checkScreen(pkg: String, rules: List<String>, now: Long) {
    lastCheckAt = now
    val isShortVideo = isShortVideoScreen(pkg, rules)
    if (isShortVideo && activePackage != pkg) {
      enterShortVideo(pkg, now)
    } else if (!isShortVideo && activePackage == pkg) {
      leaveShortVideo()
    }
  }

  private fun isShortVideoScreen(pkg: String, rules: List<String>): Boolean {
    if (rules.isEmpty()) return false
    if (WHOLE_APP in rules) return true
    val root = rootInActiveWindow ?: return false
    if (root.packageName?.toString() != pkg) return false
    return rules.any { id ->
      root.findAccessibilityNodeInfosByViewId("$pkg:id/$id").any { it.isVisibleToUser }
    }
  }

  private fun isReelScroll(sourceId: String?, rules: List<String>): Boolean {
    if (WHOLE_APP in rules) return true
    val id = sourceId ?: return false
    return rules.any { id.endsWith(":id/$it") }
  }

  // Counting

  private fun enterShortVideo(pkg: String, now: Long) {
    if (activePackage != null) leaveShortVideo()
    activePackage = pkg
    activeSince = now
    ReelGuardStore.emit("onShortVideoChange", mapOf("package" to pkg, "active" to true))

    // Coming back from the keyboard or a quick app switch continues the same reel.
    val resumed = pkg == lastLeftPackage && now - lastLeftAt < RESUME_GRACE_MS
    if (resumed) updateOverlay() else countReel(pkg, now)

    handler.removeCallbacks(tick)
    handler.postDelayed(tick, TICK_MS)
  }

  private fun leaveShortVideo() {
    val pkg = activePackage ?: return
    flushTime()
    activePackage = null
    lastLeftPackage = pkg
    lastLeftAt = SystemClock.elapsedRealtime()
    handler.removeCallbacks(tick)
    overlay?.hide()
    ReelGuardStore.emit("onShortVideoChange", mapOf("package" to pkg, "active" to false))
  }

  private fun countReel(pkg: String, now: Long) {
    // One swipe fires several scroll events; treat them as one reel.
    if (now - lastReelAt < REEL_DEBOUNCE_MS) return
    lastReelAt = now
    val stats = ReelGuardStore.addReel(this, pkg)
    ReelGuardStore.emit(
      "onReel",
      mapOf("package" to pkg, "reels" to stats.reels, "packageReels" to (stats.reelsByPackage[pkg] ?: 0)),
    )
    afterUsageChange(stats)
  }

  private fun flushTime() {
    val pkg = activePackage ?: return
    val now = SystemClock.elapsedRealtime()
    val elapsed = now - activeSince
    if (elapsed <= 0) return
    activeSince = now
    val stats = ReelGuardStore.addTime(this, pkg, elapsed)
    if (ReelGuardStore.config(this).countsMinutes) afterUsageChange(stats)
  }

  private fun afterUsageChange(stats: DayStats) {
    val config = ReelGuardStore.config(this)
    updateOverlay(stats)
    val used = stats.used(config)
    if (used >= config.budget && budgetNotifiedDate != stats.date) {
      budgetNotifiedDate = stats.date
      ReelGuardStore.emit(
        "onBudgetReached",
        mapOf("used" to used, "budget" to config.budget, "unit" to config.unit),
      )
    }
  }

  private fun updateOverlay(stats: DayStats = ReelGuardStore.stats(this)) {
    val config = ReelGuardStore.config(this)
    if (activePackage == null || !config.counterEnabled) {
      overlay?.hide()
      return
    }
    val used = stats.used(config)
    val budget = config.budget.coerceAtLeast(1)
    val text = if (config.countsMinutes) "$used of $budget min" else "Reel $used of $budget"
    overlay?.show(text, used.toFloat() / budget, used >= budget)
  }

  // Development: report the view IDs on screen so detection rules can be tuned on a real phone.

  private fun captureViewIds(pkg: String) {
    val root = rootInActiveWindow ?: return
    val ids = LinkedHashSet<String>()
    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    var visited = 0
    while (queue.isNotEmpty() && visited < MAX_DEBUG_NODES) {
      val node = queue.removeFirst()
      visited++
      node.viewIdResourceName?.substringAfter(":id/")?.let { ids.add(it) }
      for (i in 0 until node.childCount) {
        node.getChild(i)?.let { queue.add(it) }
      }
    }
    ReelGuardStore.emit(
      "onDebugIds",
      mapOf(
        "package" to pkg,
        "ids" to ids.toList(),
        "scrollSource" to lastScrollSource,
        "active" to (activePackage == pkg),
      ),
    )
  }

  private fun isTransientWindow(pkg: String): Boolean =
    pkg == "com.android.systemui" ||
      pkg.contains("inputmethod") ||
      pkg.contains("keyboard") ||
      pkg.contains("honeyboard") ||
      pkg.contains("swiftkey")

  private companion object {
    const val WHOLE_APP = "*"
    const val REEL_DEBOUNCE_MS = 700L
    const val CHECK_THROTTLE_MS = 300L
    const val DEBUG_THROTTLE_MS = 1_000L
    const val RESUME_GRACE_MS = 5_000L
    const val TICK_MS = 15_000L
    const val MAX_DEBUG_NODES = 600
  }
}
