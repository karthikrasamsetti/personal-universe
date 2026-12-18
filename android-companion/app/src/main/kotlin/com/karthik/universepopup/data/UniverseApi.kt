package com.karthik.universepopup.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

data class ExpenseSummary(
    val title: String,
    val amount: Int,
    val category: String,
    val logDate: String
)

data class UniverseSnapshot(
    val displayName: String,
    val todaySpent: Int,
    val monthSpent: Int,
    val monthlyBudget: Int,
    val safeDailyLimit: Int,
    val recentExpenses: List<ExpenseSummary>
)

data class CaptureResponse(
    val ok: Boolean,
    val message: String,
    val todaySpent: Int? = null,
    val safeDailyLimit: Int? = null
)

object PrefsStore {
    private const val PREFS = "universe_popup_prefs"
    private const val KEY_URL = "server_url"
    private const val KEY_TOKEN = "webhook_secret"
    private const val KEY_KNOCK_ENABLED = "knock_enabled"
    private const val KEY_KNOCK_SENSITIVITY = "knock_sensitivity" // 1=Gentle, 2=Balanced, 3=Firm
    private const val KEY_LAST_SNAPSHOT = "last_snapshot_json"

    const val DEFAULT_URL = "https://personal-universe-beryl.vercel.app"

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun getServerUrl(context: Context): String {
        val raw = prefs(context).getString(KEY_URL, DEFAULT_URL) ?: DEFAULT_URL
        return raw.trim().trimEnd('/').ifEmpty { DEFAULT_URL }
    }

    fun getToken(context: Context): String =
        (prefs(context).getString(KEY_TOKEN, "") ?: "").trim()

    fun isKnockEnabled(context: Context): Boolean =
        prefs(context).getBoolean(KEY_KNOCK_ENABLED, false)

    fun getKnockSensitivity(context: Context): Int =
        prefs(context).getInt(KEY_KNOCK_SENSITIVITY, 2).coerceIn(1, 3)

    fun saveConfig(context: Context, serverUrl: String, token: String) {
        prefs(context).edit()
            .putString(KEY_URL, serverUrl.trim().trimEnd('/').ifEmpty { DEFAULT_URL })
            .putString(KEY_TOKEN, token.trim())
            .apply()
    }

    fun setKnockEnabled(context: Context, enabled: Boolean) {
        prefs(context).edit().putBoolean(KEY_KNOCK_ENABLED, enabled).apply()
    }

    fun setKnockSensitivity(context: Context, level: Int) {
        prefs(context).edit().putInt(KEY_KNOCK_SENSITIVITY, level.coerceIn(1, 3)).apply()
    }

    fun saveCachedSnapshot(context: Context, jsonString: String) {
        prefs(context).edit().putString(KEY_LAST_SNAPSHOT, jsonString).apply()
    }

    fun loadCachedSnapshot(context: Context): UniverseSnapshot? {
        val raw = prefs(context).getString(KEY_LAST_SNAPSHOT, null) ?: return null
        return runCatching { parseSnapshot(JSONObject(raw)) }.getOrNull()
    }

    fun parseSnapshot(json: JSONObject): UniverseSnapshot {
        val recentArr = json.optJSONArray("recentExpenses")
        val expenses = buildList {
            if (recentArr != null) {
                for (i in 0 until recentArr.length()) {
                    val item = recentArr.optJSONObject(i) ?: continue
                    add(
                        ExpenseSummary(
                            title = item.optString("title", "Expense"),
                            amount = item.optInt("amount", 0),
                            category = item.optString("category", "General"),
                            logDate = item.optString("logDate", "")
                        )
                    )
                }
            }
        }
        return UniverseSnapshot(
            displayName = json.optString("displayName", "Karthik"),
            todaySpent = json.optInt("todaySpent", 0),
            monthSpent = json.optInt("monthSpent", 0),
            monthlyBudget = json.optInt("monthlyBudget", 0),
            safeDailyLimit = json.optInt("safeDailyLimit", 0),
            recentExpenses = expenses
        )
    }
}

object UniverseApi {
    suspend fun fetchSnapshot(context: Context): Result<UniverseSnapshot> = withContext(Dispatchers.IO) {
        runCatching {
            val baseUrl = PrefsStore.getServerUrl(context)
            val token = PrefsStore.getToken(context)
            require(token.isNotEmpty()) { "Add your Webhook Secret in Universe Popup settings first." }

            val conn = (URL("$baseUrl/api/capture/external").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10000
                readTimeout = 12000
                setRequestProperty("Authorization", "Bearer $token")
                setRequestProperty("Accept", "application/json")
            }

            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = BufferedReader(InputStreamReader(stream)).use { it.readText() }
            conn.disconnect()

            val json = JSONObject(body)
            if (code !in 200..299 || !json.optBoolean("ok", false)) {
                error(json.optString("error", "Connection failed (HTTP $code)"))
            }
            PrefsStore.saveCachedSnapshot(context, body)
            PrefsStore.parseSnapshot(json)
        }
    }

    suspend fun submitCapture(context: Context, payload: JSONObject): Result<CaptureResponse> =
        withContext(Dispatchers.IO) {
            runCatching {
                val baseUrl = PrefsStore.getServerUrl(context)
                val token = PrefsStore.getToken(context)
                require(token.isNotEmpty()) { "Add your Webhook Secret in Universe Popup first." }

                val conn = (URL("$baseUrl/api/capture/external").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = 10000
                    readTimeout = 15000
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    setRequestProperty("Accept", "application/json")
                }

                OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                    writer.write(payload.toString())
                    writer.flush()
                }

                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val body = BufferedReader(InputStreamReader(stream)).use { it.readText() }
                conn.disconnect()

                val json = JSONObject(body)
                if (code !in 200..299 || !json.optBoolean("ok", false)) {
                    error(json.optString("error", "Save failed (HTTP $code)"))
                }

                val msg = json.optString("message").ifBlank {
                    val createdExpense = json.optJSONObject("created")?.optJSONObject("expense")
                    if (createdExpense != null) {
                        "Saved ₹${createdExpense.optInt("amount", 0)} · ${createdExpense.optString("title", "Spend")}"
                    } else {
                        "Synced to Universe!"
                    }
                }
                CaptureResponse(ok = true, message = msg)
            }
        }
}
