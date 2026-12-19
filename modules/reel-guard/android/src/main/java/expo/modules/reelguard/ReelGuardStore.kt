package expo.modules.reelguard

import android.content.Context
import android.content.SharedPreferences
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.CopyOnWriteArrayList

typealias ReelGuardListener = (name: String, body: Map<String, Any?>) -> Unit

/** A daily window in minutes after midnight. `start > end` wraps past midnight (23:00 to 07:00). */
data class QuietWindow(val start: Int, val end: Int) {
  fun contains(minuteOfDay: Int): Boolean =
    if (start <= end) minuteOfDay in start until end else minuteOfDay >= start || minuteOfDay < end
}

/**
 * @param rules package name -> view ID names that mark a short-video screen
 * (or its scrolling pager). The special value "*" means the whole app is a feed.
 * @param appLimits package name -> daily minutes for apps limited as a whole
 * (every screen, DMs included). These apps aren't counted by reels.
 * @param pauseUrl deep link opened when the limit is reached, e.g. "lessscroll://pause".
 * @param quietHours times when short videos are paused regardless of the budget.
 * @param headsUp show "N left" on the counter when the allowance is nearly used.
 */
data class ReelGuardConfig(
  val budget: Int,
  val unit: String,
  val rules: Map<String, List<String>>,
  val counterEnabled: Boolean,
  val pauseEnabled: Boolean,
  val pauseUrl: String?,
  val quietHours: List<QuietWindow>,
  val headsUp: Boolean,
  val appLimits: Map<String, Int>,
) {
  val packages: Set<String> get() = rules.keys + appLimits.keys
  val countsMinutes: Boolean get() = unit == "minutes"

  fun isWholeApp(pkg: String): Boolean = pkg in appLimits

  fun isQuietNow(): Boolean {
    if (quietHours.isEmpty()) return false
    val c = Calendar.getInstance()
    val minute = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE)
    return quietHours.any { it.contains(minute) }
  }
}

data class DayStats(
  val date: String,
  val reels: Int,
  val shortVideoMs: Long,
  val reelsByPackage: Map<String, Int>,
  val msByPackage: Map<String, Long>,
  /** Extra reels (or minutes) granted by unlocks today. */
  val extra: Int,
  /** How many extra unlocks were used today. */
  val unlocks: Int,
  /** How many times the pause card was shown today. */
  val pauses: Int,
  /** Reels per hour of the day, 24 entries. */
  val reelsByHour: List<Int>,
  /** Time in apps limited as a whole, by package. Kept apart from short-video time. */
  val appMsByPackage: Map<String, Long>,
  /** Extra minutes granted by unlocks for apps limited as a whole. */
  val appExtraByPackage: Map<String, Int>,
) {
  fun used(config: ReelGuardConfig): Int =
    if (config.countsMinutes) (shortVideoMs / 60_000L).toInt() else reels

  fun allowance(config: ReelGuardConfig): Int = config.budget + extra

  fun overLimit(config: ReelGuardConfig): Boolean = used(config) >= allowance(config)

  fun appUsedMinutes(pkg: String): Int = ((appMsByPackage[pkg] ?: 0L) / 60_000L).toInt()

  fun appAllowance(config: ReelGuardConfig, pkg: String): Int =
    (config.appLimits[pkg] ?: 0) + (appExtraByPackage[pkg] ?: 0)

  fun appOverLimit(config: ReelGuardConfig, pkg: String): Boolean =
    appUsedMinutes(pkg) >= appAllowance(config, pkg)

  fun toMap(): Map<String, Any?> = mapOf(
    "date" to date,
    "reels" to reels,
    "shortVideoMs" to shortVideoMs.toDouble(),
    "reelsByPackage" to reelsByPackage,
    "msByPackage" to msByPackage.mapValues { it.value.toDouble() },
    "extra" to extra,
    "unlocks" to unlocks,
    "pauses" to pauses,
    "reelsByHour" to reelsByHour,
    "appMsByPackage" to appMsByPackage.mapValues { it.value.toDouble() },
    "appExtraByPackage" to appExtraByPackage,
  )

  companion object {
    fun empty(date: String) =
      DayStats(date, 0, 0L, emptyMap(), emptyMap(), 0, 0, 0, List(24) { 0 }, emptyMap(), emptyMap())
  }
}

/**
 * Shared state between the Accessibility service and the JS module. Both run in the
 * app's process; SharedPreferences keeps config, today's counts and recent days
 * across restarts, so counting works even when the JS side isn't running.
 */
object ReelGuardStore {
  private const val PREFS = "expo.modules.reelguard"
  private const val KEY_LAST_LEFT_PKG = "lastLeftPackage"
  private const val KEY_LAST_LEFT_AT = "lastLeftAt"
  private const val KEY_LAST_LEFT_BOOT = "lastLeftBoot"
  private const val KEY_CONFIG = "config.json"
  private const val KEY_STATS = "stats.today"
  private const val KEY_HISTORY = "stats.history"
  private const val HISTORY_DAYS = 60
  private const val EXIT_WINDOW_MS = 6_000L

  private val listeners = CopyOnWriteArrayList<ReelGuardListener>()

  @Volatile private var cachedConfig: ReelGuardConfig? = null

  /** Development aid: when true the service reports view IDs it sees in tracked apps. */
  @Volatile var debugCapture = false

  @Volatile var serviceConnected = false

  /** Set by the running service so it can narrow which apps it watches when settings change. */
  @Volatile var onConfigChanged: (() -> Unit)? = null

  /** True while one of LessScroll's own screens is in front; nothing is counted then. */
  @Volatile var appInForeground = false

  /** Set by the running service: LessScroll came to the front, so hide the counter. */
  @Volatile var onAppForeground: (() -> Unit)? = null

  /** Set when the person taps "Back to <app>" on the pause card: leave its feed once, then stop. */
  @Volatile private var pendingExitPackage: String? = null
  @Volatile private var pendingExitUntil = 0L

  private fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun addListener(listener: ReelGuardListener) {
    listeners.addIfAbsent(listener)
  }

  fun removeListener(listener: ReelGuardListener) {
    listeners.remove(listener)
  }

  fun emit(name: String, body: Map<String, Any?>) {
    for (listener in listeners) {
      try {
        listener(name, body)
      } catch (_: Exception) {
        // A listener failing must never break detection.
      }
    }
  }

  // Exit request

  /**
   * The feed that was last left and when (elapsed-realtime ms). Kept on disk so a
   * restarted service (the system freed memory, or the app was updated) still knows
   * that coming back to it continues the same reel.
   */
  fun saveLastLeft(context: Context, pkg: String, at: Long) {
    prefs(context).edit()
      .putString(KEY_LAST_LEFT_PKG, pkg)
      .putLong(KEY_LAST_LEFT_AT, at)
      .putInt(KEY_LAST_LEFT_BOOT, bootCount(context))
      .apply()
  }

  /** The saved feed and time, or null when it was saved before the last reboot. */
  fun lastLeft(context: Context): Pair<String, Long>? {
    val p = prefs(context)
    val pkg = p.getString(KEY_LAST_LEFT_PKG, null) ?: return null
    if (p.getInt(KEY_LAST_LEFT_BOOT, -1) != bootCount(context)) return null
    return pkg to p.getLong(KEY_LAST_LEFT_AT, 0L)
  }

  private fun bootCount(context: Context): Int =
    Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)

  fun requestExit(pkg: String, now: Long) {
    pendingExitPackage = pkg
    pendingExitUntil = now + EXIT_WINDOW_MS
  }

  fun isExitPending(pkg: String, now: Long): Boolean =
    pendingExitPackage == pkg && now < pendingExitUntil

  fun clearExit() {
    pendingExitPackage = null
  }

  // Config

  fun config(context: Context): ReelGuardConfig =
    cachedConfig ?: parseConfig(prefs(context).getString(KEY_CONFIG, null)).also { cachedConfig = it }

  fun saveConfig(context: Context, json: String) {
    prefs(context).edit().putString(KEY_CONFIG, json).apply()
    cachedConfig = parseConfig(json)
    onConfigChanged?.invoke()
  }

  private fun parseConfig(json: String?): ReelGuardConfig {
    val o = try {
      if (json.isNullOrBlank()) JSONObject() else JSONObject(json)
    } catch (_: Exception) {
      JSONObject()
    }
    return ReelGuardConfig(
      budget = o.optInt("budget", 15),
      unit = o.optString("unit", "reels"),
      rules = parseRules(o.optJSONObject("rules")),
      counterEnabled = o.optBoolean("counterEnabled", true),
      pauseEnabled = o.optBoolean("pauseEnabled", true),
      pauseUrl = o.optString("pauseUrl").takeIf { it.isNotBlank() },
      quietHours = parseQuietHours(o.optJSONArray("quietHours")),
      headsUp = o.optBoolean("headsUp", true),
      appLimits = o.optJSONObject("appLimits").toIntMap().filterValues { it > 0 },
    )
  }

  private fun parseRules(obj: JSONObject?): Map<String, List<String>> {
    if (obj == null) return emptyMap()
    return obj.keys().asSequence().associateWith { key ->
      val arr = obj.optJSONArray(key) ?: JSONArray()
      List(arr.length()) { arr.optString(it) }.filter { it.isNotBlank() }
    }
  }

  private fun parseQuietHours(arr: JSONArray?): List<QuietWindow> {
    if (arr == null) return emptyList()
    return List(arr.length()) { arr.optJSONObject(it) }
      .filterNotNull()
      .map { QuietWindow(it.optInt("start"), it.optInt("end")) }
      .filter { it.start != it.end }
  }

  // Days

  private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  private fun parseDay(o: JSONObject): DayStats {
    val hours = o.optJSONArray("byHour")
    return DayStats(
      date = o.optString("date"),
      reels = o.optInt("reels"),
      shortVideoMs = o.optLong("ms"),
      reelsByPackage = o.optJSONObject("reelsBy").toIntMap(),
      msByPackage = o.optJSONObject("msBy").toLongMap(),
      extra = o.optInt("extra"),
      unlocks = o.optInt("unlocks"),
      pauses = o.optInt("pauses"),
      reelsByHour = List(24) { hours?.optInt(it) ?: 0 },
      appMsByPackage = o.optJSONObject("appMsBy").toLongMap(),
      appExtraByPackage = o.optJSONObject("appExtraBy").toIntMap(),
    )
  }

  private fun dayToJson(s: DayStats): JSONObject = JSONObject()
    .put("date", s.date)
    .put("reels", s.reels)
    .put("ms", s.shortVideoMs)
    .put("reelsBy", JSONObject(s.reelsByPackage))
    .put("msBy", JSONObject(s.msByPackage))
    .put("extra", s.extra)
    .put("unlocks", s.unlocks)
    .put("pauses", s.pauses)
    .put("byHour", JSONArray(s.reelsByHour))
    .put("appMsBy", JSONObject(s.appMsByPackage))
    .put("appExtraBy", JSONObject(s.appExtraByPackage))

  /** Today's stats. When the date has changed, yesterday's are moved into history first. */
  @Synchronized
  fun stats(context: Context): DayStats {
    val date = today()
    val raw = prefs(context).getString(KEY_STATS, null) ?: return DayStats.empty(date)
    val saved = try {
      parseDay(JSONObject(raw))
    } catch (_: Exception) {
      return DayStats.empty(date)
    }
    if (saved.date == date) return saved
    archive(context, saved)
    val fresh = DayStats.empty(date)
    saveStats(context, fresh)
    return fresh
  }

  private fun archive(context: Context, day: DayStats) {
    if (day.date.isBlank()) return
    val history = readHistoryJson(context)
    history.put(day.date, dayToJson(day))
    val keep = history.keys().asSequence().toList().sortedDescending().take(HISTORY_DAYS).toSet()
    val pruned = JSONObject()
    for (key in keep) pruned.put(key, history.get(key))
    prefs(context).edit().putString(KEY_HISTORY, pruned.toString()).apply()
  }

  private fun readHistoryJson(context: Context): JSONObject = try {
    JSONObject(prefs(context).getString(KEY_HISTORY, null) ?: "{}")
  } catch (_: Exception) {
    JSONObject()
  }

  /** Recent days by date, including today. */
  @Synchronized
  fun history(context: Context): Map<String, Map<String, Any?>> {
    val today = stats(context)
    val history = readHistoryJson(context)
    val days = history.keys().asSequence().mapNotNull { key ->
      history.optJSONObject(key)?.let { key to parseDay(it).toMap() }
    }.toMap()
    return days + (today.date to today.toMap())
  }

  @Synchronized
  fun addReel(context: Context, pkg: String): DayStats {
    val s = stats(context)
    val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
    val next = s.copy(
      reels = s.reels + 1,
      reelsByPackage = s.reelsByPackage + (pkg to (s.reelsByPackage[pkg] ?: 0) + 1),
      reelsByHour = s.reelsByHour.mapIndexed { i, n -> if (i == hour) n + 1 else n },
    )
    saveStats(context, next)
    return next
  }

  @Synchronized
  fun addTime(context: Context, pkg: String, ms: Long): DayStats {
    val s = stats(context)
    val next = s.copy(
      shortVideoMs = s.shortVideoMs + ms,
      msByPackage = s.msByPackage + (pkg to (s.msByPackage[pkg] ?: 0L) + ms),
    )
    saveStats(context, next)
    return next
  }

  @Synchronized
  fun addAppTime(context: Context, pkg: String, ms: Long): DayStats {
    val s = stats(context)
    val next = s.copy(appMsByPackage = s.appMsByPackage + (pkg to (s.appMsByPackage[pkg] ?: 0L) + ms))
    saveStats(context, next)
    return next
  }

  @Synchronized
  fun addPause(context: Context): DayStats {
    val s = stats(context)
    val next = s.copy(pauses = s.pauses + 1)
    saveStats(context, next)
    return next
  }

  @Synchronized
  fun grantExtra(context: Context, amount: Int): DayStats {
    val s = stats(context)
    val next = s.copy(extra = s.extra + amount, unlocks = s.unlocks + 1)
    saveStats(context, next)
    return next
  }

  /** Extra minutes for one app limited as a whole. Uses one of the day's unlocks. */
  @Synchronized
  fun grantAppExtra(context: Context, pkg: String, minutes: Int): DayStats {
    val s = stats(context)
    val next = s.copy(
      appExtraByPackage = s.appExtraByPackage + (pkg to (s.appExtraByPackage[pkg] ?: 0) + minutes),
      unlocks = s.unlocks + 1,
    )
    saveStats(context, next)
    return next
  }

  @Synchronized
  fun resetToday(context: Context) {
    prefs(context).edit().remove(KEY_STATS).apply()
  }

  private fun saveStats(context: Context, s: DayStats) {
    prefs(context).edit().putString(KEY_STATS, dayToJson(s).toString()).apply()
  }

  private fun JSONObject?.toIntMap(): Map<String, Int> {
    val o = this ?: return emptyMap()
    return o.keys().asSequence().associateWith { o.optInt(it) }
  }

  private fun JSONObject?.toLongMap(): Map<String, Long> {
    val o = this ?: return emptyMap()
    return o.keys().asSequence().associateWith { o.optLong(it) }
  }
}
