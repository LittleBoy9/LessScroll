package expo.modules.reelguard

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.CopyOnWriteArrayList

typealias ReelGuardListener = (name: String, body: Map<String, Any?>) -> Unit

/**
 * @param rules package name -> view ID names that mark a short-video screen
 * (or its scrolling pager). The special value "*" means the whole app is a feed.
 */
data class ReelGuardConfig(
  val budget: Int,
  val unit: String,
  val rules: Map<String, List<String>>,
  val counterEnabled: Boolean,
) {
  val packages: Set<String> get() = rules.keys
  val countsMinutes: Boolean get() = unit == "minutes"
}

data class DayStats(
  val date: String,
  val reels: Int,
  val shortVideoMs: Long,
  val reelsByPackage: Map<String, Int>,
  val msByPackage: Map<String, Long>,
) {
  fun used(config: ReelGuardConfig): Int =
    if (config.countsMinutes) (shortVideoMs / 60_000L).toInt() else reels

  fun toMap(): Map<String, Any?> = mapOf(
    "date" to date,
    "reels" to reels,
    "shortVideoMs" to shortVideoMs.toDouble(),
    "reelsByPackage" to reelsByPackage,
    "msByPackage" to msByPackage.mapValues { it.value.toDouble() },
  )
}

/**
 * Shared state between the Accessibility service and the JS module. Both run in the
 * app's process; SharedPreferences keeps config and today's counts across restarts,
 * so counting works even when the JS side isn't running.
 */
object ReelGuardStore {
  private const val PREFS = "expo.modules.reelguard"
  private const val KEY_BUDGET = "config.budget"
  private const val KEY_UNIT = "config.unit"
  private const val KEY_RULES = "config.rules"
  private const val KEY_COUNTER = "config.counterEnabled"
  private const val KEY_STATS = "stats.today"

  private val listeners = CopyOnWriteArrayList<ReelGuardListener>()

  @Volatile private var cachedConfig: ReelGuardConfig? = null

  /** Development aid: when true the service reports view IDs it sees in tracked apps. */
  @Volatile var debugCapture = false

  @Volatile var serviceConnected = false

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

  // Config

  fun config(context: Context): ReelGuardConfig =
    cachedConfig ?: readConfig(context).also { cachedConfig = it }

  private fun readConfig(context: Context): ReelGuardConfig {
    val p = prefs(context)
    return ReelGuardConfig(
      budget = p.getInt(KEY_BUDGET, 15),
      unit = p.getString(KEY_UNIT, "reels") ?: "reels",
      rules = parseRules(p.getString(KEY_RULES, null)),
      counterEnabled = p.getBoolean(KEY_COUNTER, true),
    )
  }

  fun saveConfig(context: Context, budget: Int, unit: String, rulesJson: String, counterEnabled: Boolean) {
    prefs(context).edit()
      .putInt(KEY_BUDGET, budget)
      .putString(KEY_UNIT, unit)
      .putString(KEY_RULES, rulesJson)
      .putBoolean(KEY_COUNTER, counterEnabled)
      .apply()
    cachedConfig = ReelGuardConfig(budget, unit, parseRules(rulesJson), counterEnabled)
  }

  private fun parseRules(json: String?): Map<String, List<String>> {
    if (json.isNullOrBlank()) return emptyMap()
    return try {
      val obj = JSONObject(json)
      obj.keys().asSequence().associateWith { key ->
        val arr = obj.optJSONArray(key) ?: JSONArray()
        List(arr.length()) { arr.optString(it) }.filter { it.isNotBlank() }
      }
    } catch (_: Exception) {
      emptyMap()
    }
  }

  // Today's stats

  private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  @Synchronized
  fun stats(context: Context): DayStats {
    val date = today()
    val raw = prefs(context).getString(KEY_STATS, null)
    if (raw != null) {
      try {
        val o = JSONObject(raw)
        if (o.optString("date") == date) {
          return DayStats(
            date = date,
            reels = o.optInt("reels"),
            shortVideoMs = o.optLong("ms"),
            reelsByPackage = o.optJSONObject("reelsBy").toIntMap(),
            msByPackage = o.optJSONObject("msBy").toLongMap(),
          )
        }
      } catch (_: Exception) {
        // Corrupt or old format: start the day fresh.
      }
    }
    return DayStats(date, 0, 0L, emptyMap(), emptyMap())
  }

  @Synchronized
  fun addReel(context: Context, pkg: String): DayStats {
    val s = stats(context)
    val next = s.copy(
      reels = s.reels + 1,
      reelsByPackage = s.reelsByPackage + (pkg to (s.reelsByPackage[pkg] ?: 0) + 1),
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
  fun resetToday(context: Context) {
    prefs(context).edit().remove(KEY_STATS).apply()
  }

  private fun saveStats(context: Context, s: DayStats) {
    val o = JSONObject()
      .put("date", s.date)
      .put("reels", s.reels)
      .put("ms", s.shortVideoMs)
      .put("reelsBy", JSONObject(s.reelsByPackage))
      .put("msBy", JSONObject(s.msByPackage))
    prefs(context).edit().putString(KEY_STATS, o.toString()).apply()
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
