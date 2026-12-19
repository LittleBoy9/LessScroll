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
 * pause card once the day's allowance is used up. It reads view IDs and a few fixed
 * accessibility labels the apps set themselves ("Reel", "Sponsored", "Ad"); never
 * captions, comments or messages.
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
  private var lastPagerIndex = -1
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
      handler.postDelayed(this, tickMs())
    }
  }

  /** Leaves the feed when another app comes to the front or the screen turns off. */
  private val presence = object : Runnable {
    override fun run() {
      val pkg = activePackage ?: return
      if (ReelGuardStore.appInForeground || !isStillInFront(pkg)) {
        leaveShortVideo()
        return
      }
      handler.postDelayed(this, PRESENCE_MS)
    }
  }

  /** Counts the reel a swipe landed on, once it has settled and unless it's an ad. */
  private val settleReel = Runnable {
    val pkg = activePackage ?: return@Runnable
    if (isAdShowing(pkg)) return@Runnable
    countReel(pkg, SystemClock.elapsedRealtime())
  }

  /** Confirms a "not a short-video screen" reading before hiding the counter. */
  private val confirmLeave = Runnable {
    val pkg = activePackage ?: return@Runnable
    val rules = ReelGuardStore.config(this).rules[pkg].orEmpty()
    if (!isShortVideoScreen(pkg, rules)) leaveShortVideo()
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    ProtectionAlert.clear(this)
    ReelGuardStore.lastLeft(this)?.let { (pkg, at) ->
      lastLeftPackage = pkg
      lastLeftAt = at
    }
    overlay = CounterOverlay(this)
    ReelGuardStore.serviceConnected = true
    ReelGuardStore.onConfigChanged = { handler.post { applyPackageFilter() } }
    // LessScroll itself came to the front (pause card, or opened from recents): the
    // counter has no place there, even if usage events haven't caught up yet.
    ReelGuardStore.onAppForeground = { handler.post { leaveShortVideo() } }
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
    // A feed app still redrawing behind LessScroll's own screen isn't being watched.
    if (ReelGuardStore.appInForeground) return

    val now = SystemClock.elapsedRealtime()
    val rules = config.rules[pkg].orEmpty()
    if (pkg == activePackage) lastEventFromActiveAt = now

    if (event.eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
      val sourceId = event.source?.viewIdResourceName
      if (ReelGuardStore.debugCapture) lastScrollSource = sourceId?.substringAfter(":id/")
      if (activePackage == pkg) {
        if (!config.isWholeApp(pkg) && isReelScroll(event, sourceId, rules)) scheduleReel(now)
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

  /** Called when Accessibility is switched off for LessScroll: say so instead of failing silently. */
  override fun onUnbind(intent: Intent?): Boolean {
    ProtectionAlert.show(this)
    return super.onUnbind(intent)
  }

  override fun onDestroy() {
    leaveShortVideo()
    overlay?.hide()
    handler.removeCallbacksAndMessages(null)
    ReelGuardStore.onConfigChanged = null
    ReelGuardStore.onAppForeground = null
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
    val wholeApp = ReelGuardStore.config(this).isWholeApp(pkg) || WHOLE_APP in rules
    if (!wholeApp && rules.isEmpty()) return false
    val root = rootInActiveWindow ?: return wholeApp
    if (root.packageName?.toString() != pkg) return false
    if (wholeApp) return true
    return rules.any { rule ->
      val label = rule.removePrefix(LABEL_PREFIX)
      if (label != rule) {
        // Apps that hide their view IDs (Facebook) are recognised by a fixed label instead.
        // "Reel", or "Reel. Swipe up to see more." on the first one. It must fill most of
        // the screen: the same label sits on reels shown inline in the home feed, which
        // Facebook crops to at most two-thirds of the screen (the viewer fills ~85%).
        val minHeight = resources.displayMetrics.heightPixels * 3 / 4
        root.findAccessibilityNodeInfosByText(label).any {
          val desc = it.contentDescription?.toString()
          if (!it.isVisibleToUser || !(desc == label || desc?.startsWith("$label.") == true)) {
            return@any false
          }
          val bounds = android.graphics.Rect().also { r -> it.getBoundsInScreen(r) }
          bounds.height() >= minHeight
        }
      } else {
        root.findAccessibilityNodeInfosByViewId("$pkg:id/$rule").any { it.isVisibleToUser }
      }
    }
  }

  private fun isReelScroll(event: AccessibilityEvent, sourceId: String?, rules: List<String>): Boolean {
    if (WHOLE_APP in rules) return true
    // Lists report a "scroll" of zero pixels after a layout pass (YouTube does this twice
    // when a Short is opened from the home shelf). Nothing moved, so it isn't a swipe.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && event.scrollDeltaX == 0 && event.scrollDeltaY == 0) {
      return false
    }
    if (sourceId != null && rules.any { sourceId.endsWith(":id/$it") }) return true
    if (rules.none { it.startsWith(LABEL_PREFIX) }) return false
    // No usable view ID: count when a full-height list moves to a different item.
    val source = event.source ?: return false
    val bounds = android.graphics.Rect().also { source.getBoundsInScreen(it) }
    if (bounds.height() < resources.displayMetrics.heightPixels / 2) return false
    val index = event.fromIndex
    if (index < 0 || index == lastPagerIndex) return false
    lastPagerIndex = index
    return true
  }

  /** Reels marked as ads by the app itself ("Sponsored", "Ad") aren't counted. */
  private fun isAdShowing(pkg: String): Boolean {
    val root = rootInActiveWindow ?: return false
    if (root.packageName?.toString() != pkg) return false
    // Instagram describes an ad's video as "Sponsored Reel by …" (any height: landscape
    // ads are short). Only descriptions are trusted for the prefix, never caption text.
    val sponsored = root.findAccessibilityNodeInfosByText("Sponsored").any { node ->
      if (!node.isVisibleToUser) return@any false
      val desc = node.contentDescription?.toString()
      val text = node.text?.toString()
      desc == "Sponsored" || text == "Sponsored" || desc?.startsWith("Sponsored ") == true
    }
    if (sponsored) return true
    // "Ad" on Instagram, "Ad ⋅ Part 1 / 2" on Facebook. Instagram's image ads carry no
    // "Sponsored" node; only their container's description names its ad component
    // (e.g. "ClipsSingleImageAdsComponent").
    val labelledAd = root.findAccessibilityNodeInfosByText("Ad").any { node ->
      if (!node.isVisibleToUser) return@any false
      listOfNotNull(node.contentDescription?.toString(), node.text?.toString()).any {
        AD_LABEL.matches(it) || AD_COMPONENT.containsMatchIn(it)
      }
    }
    if (labelledAd) return true
    // YouTube draws Shorts with virtual views that the text search above can't see, so
    // walk the tree for a label that is exactly "Sponsored" / "Ad" (or "Sponsored · …").
    return treeHasAdLabel(root)
  }

  private fun treeHasAdLabel(root: AccessibilityNodeInfo): Boolean {
    val queue = ArrayDeque<AccessibilityNodeInfo>().apply { add(root) }
    var seen = 0
    while (queue.isNotEmpty() && seen < MAX_AD_SCAN_NODES) {
      val node = queue.removeFirst()
      seen++
      if (node.isVisibleToUser) {
        val labels = listOfNotNull(node.contentDescription?.toString(), node.text?.toString())
        if (labels.any { SPONSORED_LABEL.matches(it) || AD_LABEL.matches(it) }) return true
      }
      for (i in 0 until node.childCount) node.getChild(i)?.let(queue::add)
    }
    return false
  }

  private fun scheduleReel(now: Long) {
    // One swipe fires several scroll events; treat them as one reel.
    if (now - lastReelAt < REEL_DEBOUNCE_MS) return
    lastReelAt = now
    handler.removeCallbacks(settleReel)
    handler.postDelayed(settleReel, SETTLE_MS)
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
    lastPagerIndex = -1
    // The feed's app is in front right now; start foreground tracking from here.
    foregroundPackage = pkg
    usageQueriedTo = System.currentTimeMillis()
    lastEventFromActiveAt = now
    ReelGuardStore.emit("onShortVideoChange", mapOf("package" to pkg, "active" to true))

    // Coming back after a quick switch (or the pause card) continues the same reel.
    // Apps limited as a whole count time, not reels.
    val resumed = pkg == lastLeftPackage && now - lastLeftAt < RESUME_GRACE_MS
    if (resumed || ReelGuardStore.config(this).isWholeApp(pkg)) {
      val stats = ReelGuardStore.stats(this)
      updateOverlay(stats)
      enforceLimit(pkg, stats, now)
    } else {
      lastReelAt = now
      handler.removeCallbacks(settleReel)
      handler.postDelayed(settleReel, SETTLE_MS)
    }

    handler.removeCallbacks(tick)
    handler.postDelayed(tick, tickMs())
    handler.removeCallbacks(presence)
    handler.postDelayed(presence, PRESENCE_MS)
  }

  private fun leaveShortVideo() {
    val pkg = activePackage ?: return
    flushTime()
    activePackage = null
    lastLeftPackage = pkg
    lastLeftAt = SystemClock.elapsedRealtime()
    ReelGuardStore.saveLastLeft(this, pkg, lastLeftAt)
    handler.removeCallbacks(tick)
    handler.removeCallbacks(presence)
    handler.removeCallbacks(confirmLeave)
    handler.removeCallbacks(settleReel)
    overlay?.hide()
    ReelGuardStore.emit("onShortVideoChange", mapOf("package" to pkg, "active" to false))
  }

  private fun countReel(pkg: String, now: Long) {
    // In quiet hours the feed is paused, so the reel that was stopped isn't counted.
    val config = ReelGuardStore.config(this)
    if (config.pauseEnabled && config.isQuietNow()) {
      enforceLimit(pkg, ReelGuardStore.stats(this), now)
      return
    }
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
    val config = ReelGuardStore.config(this)
    if (config.isWholeApp(pkg)) {
      val stats = ReelGuardStore.addAppTime(this, pkg, elapsed)
      updateOverlay(stats)
      enforceLimit(pkg, stats, now)
      return
    }
    val stats = ReelGuardStore.addTime(this, pkg, elapsed)
    if (config.countsMinutes) afterUsageChange(pkg, stats, now)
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
    val wholeApp = config.isWholeApp(pkg)
    val over = if (wholeApp) stats.appOverLimit(config, pkg) else stats.overLimit(config)
    if (!quiet && !over) return
    if (now - lastPauseAt < PAUSE_DEBOUNCE_MS) return
    val url = config.pauseUrl ?: return
    lastPauseAt = now
    ReelGuardStore.addPause(this)
    val reason = when {
      quiet -> "quiet"
      wholeApp -> "app"
      else -> "limit"
    }
    val uri = Uri.parse(url).buildUpon()
      .appendQueryParameter("package", pkg)
      .appendQueryParameter("reason", reason)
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
    val pkg = activePackage ?: return
    if (config.pauseEnabled && config.isQuietNow()) {
      overlay?.show("Quiet hours", 1f, true)
      return
    }
    val wholeApp = config.isWholeApp(pkg)
    val used = if (wholeApp) stats.appUsedMinutes(pkg) else stats.used(config)
    val allowance = (if (wholeApp) stats.appAllowance(config, pkg) else stats.allowance(config)).coerceAtLeast(1)
    val base = when {
      wholeApp -> "$used of $allowance min today"
      config.countsMinutes -> "$used of $allowance min"
      else -> "Reel $used of $allowance"
    }
    val left = allowance - used
    // Heads-up in the last fifth of the allowance, so the stop doesn't come as a surprise.
    val nearEnd = config.headsUp && left in 1..maxOf(1, allowance / 5)
    val text = if (nearEnd) "$base · $left left" else base
    overlay?.show(text, used.toFloat() / allowance, used >= allowance || nearEnd)
  }

  /** Apps limited as a whole check often so the stop lands close to the minute. */
  private fun tickMs(): Long {
    val pkg = activePackage ?: return TICK_MS
    return if (ReelGuardStore.config(this).isWholeApp(pkg)) APP_TICK_MS else TICK_MS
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
    /** A rule that matches an exact accessibility label instead of a view ID, e.g. "label:Reel". */
    const val LABEL_PREFIX = "label:"
    /** Wait after a swipe before counting, so the reel it landed on can be checked for an ad. */
    const val SETTLE_MS = 600L
    /** "Ad" alone, or followed by a separator dot: "Ad · …", "Ad ⋅ …", "Ad • …". */
    val AD_LABEL = Regex("^Ad(\\s*[·⋅•|].*)?$")
    /** Instagram's internal name for an ad reel's container, e.g. "ClipsSingleImageAdsComponent". */
    val AD_COMPONENT = Regex("Ads?Component\\b")
    /** "Sponsored" alone, or followed by a separator: "Sponsored · Google Pixel". */
    val SPONSORED_LABEL = Regex("^Sponsored(\\s*[·⋅•|].*)?$")
    /** Upper bound for the ad-label tree walk, so a huge screen can't stall the service. */
    const val MAX_AD_SCAN_NODES = 1500
    const val NO_PACKAGE = "lessscroll.none"
    const val REEL_DEBOUNCE_MS = 700L
    const val CHECK_THROTTLE_MS = 300L
    const val DEBUG_THROTTLE_MS = 1_000L
    /**
     * Returning to the same app's feed within this window continues the reel that was
     * left (a quick reply, the pause card and its unlock wait), so it isn't counted again.
     */
    const val RESUME_GRACE_MS = 3 * 60_000L
    const val LEAVE_CONFIRM_MS = 700L
    const val PRESENCE_MS = 1_000L
    const val USAGE_LOOKBACK_MS = 60_000L
    const val STALE_MS = 8_000L
    const val PAUSE_DEBOUNCE_MS = 1_500L
    const val EXIT_RECHECK_MS = 450L
    const val MAX_EXIT_BACKS = 3
    const val TICK_MS = 15_000L
    const val APP_TICK_MS = 5_000L
    const val MAX_DEBUG_NODES = 600
  }
}
