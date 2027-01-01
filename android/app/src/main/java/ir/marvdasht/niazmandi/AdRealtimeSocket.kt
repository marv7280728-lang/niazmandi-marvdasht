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
    private val onEvent: () -> Unit,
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
    private var refCounter = 0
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
                    .put("presence", JSONObject().put("key", ""))
                    .put("postgres_changes", JSONArray().put(change))
                    .put("private", false)
                val joinRef = nextRef()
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
                            val payload = envelope.optJSONObject("payload")
                            if (payload?.optString("status") == "ok") {
                                setConnected(true)
                            } else if (payload?.optString("status") == "error") {
                                setConnected(false)
                                webSocket.close(1000, "Realtime join rejected")
                                scheduleReconnect(webSocket)
                            }
                        }
                        "postgres_changes" -> runCatching { onEvent() }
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
        if (stopped || socket !== failedSocket) return
        synchronized(lock) {
            if (reconnectTask?.isDone == false) return
            reconnectTask = scheduler.schedule({
                if (!stopped && socket === failedSocket) connect()
            }, 3, TimeUnit.SECONDS)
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
