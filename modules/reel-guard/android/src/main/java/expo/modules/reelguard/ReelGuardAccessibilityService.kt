package expo.modules.reelguard

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Watches the apps listed in the config's rules. When one of their short-video
 * screens is open it counts reels (one per vertical swipe), tracks time, shows
 * the counter pill, and opens LessScroll's pause card once the day's allowance
 * is used up. It reads view IDs only, never text.
 *
 * The one action it takes in another app is a single Back press, and only right
 * after the person tapped "Back to <app>" on the pause card.
 */
class ReelGuardAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var overlay: CounterOverlay? = null

  private var activePackage: String? = null
  private var activeSince = 0L
  private var lastReelAt = 0L
  private var lastCheckAt = 0L
  private var lastDebugAt = 0L
  private var lastPauseAt = 0L
  private var lastLeftPackage: String? = null
  private var lastLeftAt = 0L
  private var lastScrollSource: String? = null
  private var budgetNotifiedDate: String? = null
  private var exitAttempts = 0
  private var lastBackAt = 0L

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

    if (ReelGuardStore.isExitPending(pkg, now)) {
      if (isShortVideo) pressBackOutOf(pkg) else finishExit()
      return
    }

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

  // Leaving the feed after "Back to <app>"

  private fun pressBackOutOf(pkg: String) {
    // Many events arrive per frame; allow one Back per redraw.
    val now = SystemClock.elapsedRealtime()
    if (now - lastBackAt < EXIT_RECHECK_MS) return
    if (exitAttempts >= MAX_EXIT_BACKS) {
      finishExit()
      return
    }
    lastBackAt = now
    exitAttempts++
    performGlobalAction(GLOBAL_ACTION_BACK)
    // Check again once the app has redrawn; a nested reel may need a second Back.
    handler.postDelayed({
      val rules = ReelGuardStore.config(this).rules[pkg].orEmpty()
      checkScreen(pkg, rules, SystemClock.elapsedRealtime())
    }, EXIT_RECHECK_MS)
  }

  private fun finishExit() {
    exitAttempts = 0
    ReelGuardStore.clearExit()
  }

  // Counting

  private fun enterShortVideo(pkg: String, now: Long) {
    if (activePackage != null) leaveShortVideo()
    activePackage = pkg
    activeSince = now
    ReelGuardStore.emit("onShortVideoChange", mapOf("package" to pkg, "active" to true))

    // Coming back from the keyboard or a quick app switch continues the same reel.
    val resumed = pkg == lastLeftPackage && now - lastLeftAt < RESUME_GRACE_MS
    if (resumed) {
      val stats = ReelGuardStore.stats(this)
      updateOverlay(stats)
      enforceLimit(pkg, stats, now)
    } else {
      countReel(pkg, now)
    }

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
    afterUsageChange(pkg, stats, now)
  }

  private fun flushTime() {
    val pkg = activePackage ?: return
    val now = SystemClock.elapsedRealtime()
    val elapsed = now - activeSince
    if (elapsed <= 0) return
    activeSince = now
    val stats = ReelGuardStore.addTime(this, pkg, elapsed)
    if (ReelGuardStore.config(this).countsMinutes) afterUsageChange(pkg, stats, now)
  }

  private fun afterUsageChange(pkg: String, stats: DayStats, now: Long) {
    val config = ReelGuardStore.config(this)
    updateOverlay(stats)
    if (stats.overLimit(config) && budgetNotifiedDate != stats.date) {
      budgetNotifiedDate = stats.date
      ReelGuardStore.emit(
        "onBudgetReached",
        mapOf("used" to stats.used(config), "budget" to stats.allowance(config), "unit" to config.unit),
      )
    }
    enforceLimit(pkg, stats, now)
  }

  private fun enforceLimit(pkg: String, stats: DayStats, now: Long) {
    val config = ReelGuardStore.config(this)
    if (!config.pauseEnabled || activePackage != pkg) return
    val quiet = config.isQuietNow()
    if (!quiet && !stats.overLimit(config)) return
    if (now - lastPauseAt < PAUSE_DEBOUNCE_MS) return
    val url = config.pauseUrl ?: return
    lastPauseAt = now
    ReelGuardStore.addPause(this)
    val uri = Uri.parse(url).buildUpon()
      .appendQueryParameter("package", pkg)
      .appendQueryParameter("reason", if (quiet) "quiet" else "limit")
      .build()
    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
      setPackage(packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    try {
      startActivity(intent)
      ReelGuardStore.emit("onPause", mapOf("package" to pkg))
    } catch (_: Exception) {
      // LessScroll not reachable (for example uninstalled mid-update); keep counting.
    }
  }

  private fun updateOverlay(stats: DayStats = ReelGuardStore.stats(this)) {
    val config = ReelGuardStore.config(this)
    if (activePackage == null || !config.counterEnabled) {
      overlay?.hide()
      return
    }
    val used = stats.used(config)
    val allowance = stats.allowance(config).coerceAtLeast(1)
    val base = if (config.countsMinutes) "$used of $allowance min" else "Reel $used of $allowance"
    val left = allowance - used
    // Heads-up in the last fifth of the allowance, so the stop doesn't come as a surprise.
    val nearEnd = config.headsUp && left in 1..maxOf(1, allowance / 5)
    val text = if (nearEnd) "$base · $left left" else base
    overlay?.show(text, used.toFloat() / allowance, used >= allowance || nearEnd)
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
    const val PAUSE_DEBOUNCE_MS = 1_500L
    const val EXIT_RECHECK_MS = 450L
    const val MAX_EXIT_BACKS = 3
    const val TICK_MS = 15_000L
    const val MAX_DEBUG_NODES = 600
  }
}
