package expo.modules.reelguard

import android.accessibilityservice.AccessibilityService
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Build
import android.os.Looper
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Watches only the short-video apps the person has switched on (the service's
 * package filter is narrowed to them), so banking, payment and every other app
 * are never observed. When a short-video screen is open it counts reels (one per
 * vertical swipe), tracks time, shows the counter pill, and opens LessScroll's
 * pause card once the day's allowance is used up. It reads view IDs only, never text.
 *
 * Because other apps are filtered out, leaving the feed is detected by a light
 * once-a-second check of which app is in front (Usage access) and whether the
 * screen is on.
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

  // Foreground tracking from usage events, read incrementally.
  private var foregroundPackage: String? = null
  private var usageQueriedTo = 0L
  private var lastEventFromActiveAt = 0L

  private val tick = object : Runnable {
    override fun run() {
      if (activePackage == null) return
      flushTime()
      updateOverlay()
      handler.postDelayed(this, TICK_MS)
    }
  }

  /** Leaves the feed when another app comes to the front or the screen turns off. */
  private val presence = object : Runnable {
    override fun run() {
      val pkg = activePackage ?: return
      if (!isStillInFront(pkg)) {
        leaveShortVideo()
        return
      }
      handler.postDelayed(this, PRESENCE_MS)
    }
  }

  /** Confirms a "not a short-video screen" reading before hiding the counter. */
  private val confirmLeave = Runnable {
    val pkg = activePackage ?: return@Runnable
    val rules = ReelGuardStore.config(this).rules[pkg].orEmpty()
    if (!isShortVideoScreen(pkg, rules)) leaveShortVideo()
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    overlay = CounterOverlay(this)
    ReelGuardStore.serviceConnected = true
    ReelGuardStore.onConfigChanged = { handler.post { applyPackageFilter() } }
    applyPackageFilter()
  }

  /** Narrows the events this service receives to the switched-on short-video apps. */
  private fun applyPackageFilter() {
    val packages = ReelGuardStore.config(this).packages
    val info = serviceInfo ?: return
    // An empty list would mean "all apps", so use a placeholder that matches nothing.
    info.packageNames = if (packages.isEmpty()) arrayOf(NO_PACKAGE) else packages.toTypedArray()
    serviceInfo = info
    if (activePackage != null && activePackage !in packages) leaveShortVideo()
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    // Our own counter window and screens are never "leaving the feed".
    if (pkg == packageName) return
    val config = ReelGuardStore.config(this)
    if (pkg !in config.packages) return

    val now = SystemClock.elapsedRealtime()
    val rules = config.rules[pkg].orEmpty()
    if (pkg == activePackage) lastEventFromActiveAt = now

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
    ReelGuardStore.onConfigChanged = null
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

    if (isShortVideo) {
      handler.removeCallbacks(confirmLeave)
      if (activePackage != pkg) enterShortVideo(pkg, now)
    } else if (activePackage == pkg) {
      // Mid-swipe the pager can briefly look absent; only leave if it stays that way.
      handler.removeCallbacks(confirmLeave)
      handler.postDelayed(confirmLeave, LEAVE_CONFIRM_MS)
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

  // Is the feed's app still in front?

  private fun isStillInFront(pkg: String): Boolean {
    val power = getSystemService(Context.POWER_SERVICE) as PowerManager
    if (!power.isInteractive) return false
    if (hasUsageAccess()) return foregroundFromUsage() == pkg
    // Without Usage access: ask the active window, and as a last resort assume the
    // person has left when the feed's app has gone quiet, so the counter never
    // lingers on top of another app.
    val front = rootInActiveWindow?.packageName?.toString()
    if (front != null) return front == pkg
    return SystemClock.elapsedRealtime() - lastEventFromActiveAt < STALE_MS
  }

  private fun hasUsageAccess(): Boolean {
    val appOps = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  /**
   * The app most recently brought to the front, from Usage access. Reads only new
   * events since the last call, so it's cheap to run every second.
   */
  private fun foregroundFromUsage(): String? {
    val now = System.currentTimeMillis()
    try {
      val usage = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val from = if (usageQueriedTo == 0L) now - USAGE_LOOKBACK_MS else usageQueriedTo
      val events = usage.queryEvents(from, now)
      val event = UsageEvents.Event()
      while (events.hasNextEvent()) {
        events.getNextEvent(event)
        @Suppress("DEPRECATION") // MOVE_TO_FOREGROUND == ACTIVITY_RESUMED; works on every API level.
        if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) foregroundPackage = event.packageName
      }
      usageQueriedTo = now
    } catch (_: Exception) {
      // Usage events unavailable right now; keep the last known answer.
    }
    return foregroundPackage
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
    // The feed's app is in front right now; start foreground tracking from here.
    foregroundPackage = pkg
    usageQueriedTo = System.currentTimeMillis()
    lastEventFromActiveAt = now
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
    handler.removeCallbacks(presence)
    handler.postDelayed(presence, PRESENCE_MS)
  }

  private fun leaveShortVideo() {
    val pkg = activePackage ?: return
    flushTime()
    activePackage = null
    lastLeftPackage = pkg
    lastLeftAt = SystemClock.elapsedRealtime()
    handler.removeCallbacks(tick)
    handler.removeCallbacks(presence)
    handler.removeCallbacks(confirmLeave)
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
      // Hide the counter first so it never sits on top of LessScroll's own screen.
      leaveShortVideo()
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

  private companion object {
    const val WHOLE_APP = "*"
    const val NO_PACKAGE = "lessscroll.none"
    const val REEL_DEBOUNCE_MS = 700L
    const val CHECK_THROTTLE_MS = 300L
    const val DEBUG_THROTTLE_MS = 1_000L
    const val RESUME_GRACE_MS = 5_000L
    const val LEAVE_CONFIRM_MS = 700L
    const val PRESENCE_MS = 1_000L
    const val USAGE_LOOKBACK_MS = 60_000L
    const val STALE_MS = 8_000L
    const val PAUSE_DEBOUNCE_MS = 1_500L
    const val EXIT_RECHECK_MS = 450L
    const val MAX_EXIT_BACKS = 3
    const val TICK_MS = 15_000L
    const val MAX_DEBUG_NODES = 600
  }
}
