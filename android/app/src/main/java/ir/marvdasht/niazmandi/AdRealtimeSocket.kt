package ir.marvdasht.niazmandi

import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

/**
 * Small Phoenix-protocol client for Supabase Realtime.
 * It subscribes only to ad_messages; Postgres RLS still decides which rows
 * the authenticated user is allowed to receive.
 */
internal class AdRealtimeSocket(
    private val supabaseUrl: String,
    private val publishableKey: String,
    private val accessTokenProvider: () -> String,
    private val userId: String,
    private val conversationId: String?,
    private val onEvent: (JSONObject, String) -> Unit,
    private val onConnectionChanged: (Boolean) -> Unit
) {
    companion object {
        private val http = OkHttpClient.Builder()
            .pingInterval(25, TimeUnit.SECONDS)
            .retryOnConnectionFailure(true)
            .build()
    }

    private val scheduler = Executors.newSingleThreadScheduledExecutor()
    private val lock = Any()

    @Volatile private var socket: WebSocket? = null
    @Volatile private var stopped = false
    @Volatile private var connected = false
    @Volatile private var permanentError = false
    private var refCounter = 0
    private var reconnectAttempts = 0
    @Volatile private var activeJoinRef: String? = null
    @Volatile private var subscriptionIds: Set<Long> = emptySet()
    private var heartbeatTask: ScheduledFuture<*>? = null
    private var reconnectTask: ScheduledFuture<*>? = null

    fun start() = connect()

    private fun connect() {
        if (stopped) return
        val wsUrl = supabaseUrl
            .replaceFirst("https://", "wss://")
            .trimEnd('/') + "/realtime/v1/websocket?apikey=" +
            URLEncoder.encode(publishableKey, "UTF-8") + "&vsn=1.0.0"

        val request = Request.Builder().url(wsUrl).build()
        socket = http.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                setConnected(false)
                val token = runCatching { accessTokenProvider() }.getOrDefault("")
                if (token.isBlank()) {
                    webSocket.close(1008, "Missing user session")
                    scheduleReconnect(webSocket)
                    return
                }

                val change = JSONObject()
                    .put("event", "*")
                    .put("schema", "public")
                    .put("table", "ad_messages")
                    .apply {
                        conversationId?.let { put("filter", "conversation_id=eq.$it") }
                    }
                val config = JSONObject()
                    .put("broadcast", JSONObject().put("ack", false).put("self", false))
                    .put("presence", JSONObject().put("enabled", false).put("key", ""))
                    .put("postgres_changes", JSONArray().put(change))
                    .put("private", false)
                val joinRef = nextRef()
                activeJoinRef = joinRef
                subscriptionIds = emptySet()
                val join = JSONObject()
                    .put("topic", "realtime:ad-chat:${conversationId ?: userId}")
                    .put("event", "phx_join")
                    .put("payload", JSONObject().put("config", config).put("access_token", token))
                    .put("ref", joinRef)
                    .put("join_ref", joinRef)

                if (!webSocket.send(join.toString())) {
                    scheduleReconnect(webSocket)
                    return
                }

                heartbeatTask?.cancel(false)
                heartbeatTask = scheduler.scheduleAtFixedRate({
                    if (!stopped && socket === webSocket) {
                        val sent = webSocket.send(
                            JSONObject()
                                .put("topic", "phoenix")
                                .put("event", "heartbeat")
                                .put("payload", JSONObject())
                                .put("ref", nextRef())
                                .toString()
                        )
                        if (!sent) {
                            setConnected(false)
                            scheduleReconnect(webSocket)
                        }
                    }
                }, 20, 25, TimeUnit.SECONDS)
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                try {
                    val envelope = JSONObject(text)
                    when (envelope.optString("event")) {
                        "phx_reply" -> {
                            if (envelope.optString("ref") == activeJoinRef) {
                                val payload = envelope.optJSONObject("payload")
                                if (payload?.optString("status") == "ok") {
                                    val registrations = payload.optJSONObject("response")
                                        ?.optJSONArray("postgres_changes")
                                    val ids = mutableSetOf<Long>()
                                    if (registrations != null) {
                                        for (index in 0 until registrations.length()) {
                                            val registration = registrations.optJSONObject(index) ?: continue
                                            if (registration.optString("schema") == "public" &&
                                                registration.optString("table") == "ad_messages") {
                                                val id = registration.optLong("id", -1L)
                                                if (id >= 0L) ids += id
                                            }
                                        }
                                    }
                                    subscriptionIds = ids
                                    if (ids.isEmpty()) {
                                        setConnected(false)
                                        webSocket.close(1011, "Realtime subscription was not registered")
                                        scheduleReconnect(webSocket)
                                    }
                                } else if (payload?.optString("status") == "error") {
                                    setConnected(false)
                                    val reason = payload.optJSONObject("response")?.optString("reason").orEmpty()
                                    val terminal = listOf(
                                        "MalformedJWT", "JwtSignatureError", "Unauthorized",
                                        "RealtimeDisabledForTenant", "RealtimeDisabledForConfiguration",
                                        "TopicNameRequired", "TenantNotFound"
                                    ).any { reason.contains(it, ignoreCase = true) }
                                    if (terminal) permanentError = true
                                    webSocket.close(1000, if(reason.isBlank()) "Realtime join rejected" else reason.take(120))
                                    if (!terminal) scheduleReconnect(webSocket)
                                }
                            }
                        }
                        "system" -> {
                            val payload = envelope.optJSONObject("payload")
                            if (payload?.optString("extension") == "postgres_changes") {
                                if (payload.optString("status") == "ok" &&
                                    payload.optString("message") == "Subscribed to PostgreSQL" &&
                                    subscriptionIds.isNotEmpty()) {
                                    reconnectAttempts = 0
                                    setConnected(true)
                                } else if (payload.optString("status") != "ok") {
                                    setConnected(false)
                                }
                            }
                        }
                        "postgres_changes" -> {
                            val payload = envelope.optJSONObject("payload")
                            val ids = payload?.optJSONArray("ids")
                            val matches = ids != null && (0 until ids.length()).any { ids.optLong(it) in subscriptionIds }
                            val data = payload?.optJSONObject("data")
                            val record = data?.optJSONObject("record") ?: data?.optJSONObject("old_record")
                            if (matches && record != null) {
                                val eventType = data?.optString("type").orEmpty()
                                runCatching { onEvent(record, eventType) }
                            }
                        }
                        "phx_error", "phx_close" -> {
                            setConnected(false)
                            webSocket.close(1011, "Realtime channel needs reconnect")
                            scheduleReconnect(webSocket)
                        }
                    }
                } catch (_: Exception) {
                    // Ignore malformed frames; the next valid frame can recover the stream.
                }
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                setConnected(false)
                scheduleReconnect(webSocket)
            }

            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                setConnected(false)
                webSocket.close(code, reason)
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                setConnected(false)
                scheduleReconnect(webSocket)
            }
        })
    }

    private fun scheduleReconnect(failedSocket: WebSocket) {
        if (stopped || permanentError || socket !== failedSocket) return
        synchronized(lock) {
            if (reconnectTask?.isDone == false) return
            val delaySeconds = minOf(3L * (1L shl reconnectAttempts.coerceAtMost(4)), 30L)
            reconnectAttempts = (reconnectAttempts + 1).coerceAtMost(4)
            reconnectTask = scheduler.schedule({
                if (!stopped && socket === failedSocket) connect()
            }, delaySeconds, TimeUnit.SECONDS)
        }
    }

    private fun nextRef(): String = synchronized(lock) { (++refCounter).toString() }

    private fun setConnected(value: Boolean) {
        if (connected != value) {
            connected = value
            runCatching { onConnectionChanged(value) }
        }
    }

    fun close() {
        if (stopped) return
        stopped = true
        heartbeatTask?.cancel(true)
        reconnectTask?.cancel(true)
        socket?.close(1000, "Chat screen closed")
        setConnected(false)
        scheduler.shutdownNow()
    }
}
