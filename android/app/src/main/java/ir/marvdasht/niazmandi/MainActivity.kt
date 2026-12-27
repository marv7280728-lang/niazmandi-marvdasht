package ir.marvdasht.niazmandi

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var progress: ProgressBar
    private val homeUrl = "https://marv7280728-lang.github.io/niazmandi-marvdasht/"
    private val trustedHost = "marv7280728-lang.github.io"
    private val supabaseUrl = "https://mtelrdfxpwokijvbijot.supabase.co"
    private val supabaseKey = "sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4"
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private data class DivarBatchItem(val id: String, val externalId: String, val url: String)
    private var batchItems: List<DivarBatchItem> = emptyList()
    private var batchIndex = 0
    private var batchCaptured = 0
    private var batchSkipped = 0
    private var batchRevealAttempts = 0
    private var batchBusy = false
    private var batchPaused = false
    private var batchDialog: Dialog? = null
    private var batchBrowser: WebView? = null
    private var batchStatus: TextView? = null
    private var batchStop: Button? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(14, 89, 68)
        window.navigationBarColor = Color.rgb(14, 89, 68)

        val root = FrameLayout(this)
        webView = WebView(this)
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal)
        progress.max = 100
        progress.progressTintList = android.content.res.ColorStateList.valueOf(Color.rgb(18, 107, 80))
        progress.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, dp(3)
        )
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        root.addView(progress)
        setContentView(root)

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.databaseEnabled = true
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.settings.setSupportMultipleWindows(false)
        webView.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        webView.addJavascriptInterface(NativeBridge(), "AndroidBridge")
        webView.addJavascriptInterface(NativeBridge(), "NiazmandiBridge")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return routeUrl(request.url)
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
            }
        }

        if (savedInstanceState == null) webView.loadUrl(homeUrl)
        else webView.restoreState(savedInstanceState)
    }

    private inner class NativeBridge {
        @JavascriptInterface
        fun openDivarContact(url: String, externalId: String, adminToken: String) {
            runOnUiThread {
                val current = Uri.parse(webView.url ?: "")
                if (current.host != trustedHost || !current.path.orEmpty().endsWith("/admin.html")) {
                    Toast.makeText(this@MainActivity, "این قابلیت فقط از پنل مدیریت قابل اجراست.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                val id = externalId.trim()
                if (!id.matches(Regex("[A-Za-z0-9_-]{6,32}"))) {
                    Toast.makeText(this@MainActivity, "شناسه آگهی معتبر نیست.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                val parsed = Uri.parse(url)
                if (parsed.scheme != "https" || parsed.host !in listOf("divar.ir", "www.divar.ir") ||
                    parsed.pathSegments.lastOrNull() != id) {
                    Toast.makeText(this@MainActivity, "پیوند آگهی دیوار معتبر نیست.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                if (adminToken.length !in 100..5000) {
                    Toast.makeText(this@MainActivity, "نشست مدیر معتبر نیست؛ دوباره وارد پنل شوید.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                Toast.makeText(this@MainActivity, "در حال بررسی مجوز مدیر…", Toast.LENGTH_SHORT).show()
                verifyAdminSession(adminToken) { allowed ->
                    runOnUiThread {
                        if (allowed) openDivarContactDialog(parsed.toString(), id)
                        else Toast.makeText(this@MainActivity, "تأیید دسترسی مدیر ناموفق بود؛ دوباره وارد پنل شوید.", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }


        @JavascriptInterface
        fun reportDivarBatchSaveResult(externalId: String, saved: Boolean) {
            runOnUiThread {
                val item = batchItems.getOrNull(batchIndex) ?: return@runOnUiThread
                if (item.externalId != externalId || batchPaused) return@runOnUiThread
                if (saved) batchCaptured++ else batchSkipped++
                reportDivarBatchProgress(externalId, if (saved) "captured" else "skipped")
                advanceDivarBatch()
            }
        }
        @JavascriptInterface
        fun startDivarBatchCapture(itemsJson: String, adminToken: String) {
            runOnUiThread {
                val current = Uri.parse(webView.url ?: "")
                if (current.host != trustedHost || !current.path.orEmpty().endsWith("/admin.html")) {
                    Toast.makeText(this@MainActivity, "این قابلیت فقط از پنل مدیریت قابل اجراست.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                if (adminToken.length !in 100..5000) {
                    Toast.makeText(this@MainActivity, "نشست مدیر معتبر نیست؛ دوباره وارد پنل شوید.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                val items = try {
                    val array = JSONArray(itemsJson)
                    if (array.length() > 500) throw IllegalArgumentException("حداکثر ۵۰۰ آگهی در هر نوبت مجاز است.")
                    (0 until array.length()).mapNotNull { index ->
                        val item = array.getJSONObject(index)
                        val id = item.optString("id").trim()
                        val externalId = item.optString("external_id").trim()
                        val url = Uri.parse(item.optString("url"))
                        if (item.optString("source") != "divar" || !item.optBoolean("source_sync_managed", false) ||
                            !id.matches(Regex("[A-Fa-f0-9-]{36}")) ||
                            !externalId.matches(Regex("[A-Za-z0-9_-]{6,32}")) ||
                            url.scheme != "https" || url.host !in listOf("divar.ir", "www.divar.ir") ||
                            url.pathSegments.lastOrNull() != externalId) null
                        else DivarBatchItem(id, externalId, url.toString())
                    }
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "فهرست آگهی‌ها معتبر نیست: ${e.message}", Toast.LENGTH_LONG).show()
                    return@runOnUiThread
                }
                if (items.isEmpty()) {
                    Toast.makeText(this@MainActivity, "آگهی واجد شرایطی برای دریافت شماره وجود ندارد.", Toast.LENGTH_SHORT).show()
                    return@runOnUiThread
                }
                if (batchDialog?.isShowing == true) return@runOnUiThread
                verifyAdminSession(adminToken) { allowed ->
                    runOnUiThread {
                        if (allowed) openDivarBatchDialog(items)
                        else Toast.makeText(this@MainActivity, "تأیید دسترسی مدیر ناموفق بود؛ دوباره وارد پنل شوید.", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    private fun verifyAdminSession(accessToken: String, done: (Boolean) -> Unit) {
        ioExecutor.execute {
            var allowed = false
            var connection: HttpURLConnection? = null
            try {
                connection = (URL("$supabaseUrl/auth/v1/user").openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10000
                    readTimeout = 10000
                    setRequestProperty("apikey", supabaseKey)
                    setRequestProperty("Authorization", "Bearer $accessToken")
                }
                if (connection.responseCode in 200..299) {
                    val body = connection.inputStream.bufferedReader().use { it.readText() }
                    allowed = JSONObject(body).optJSONObject("app_metadata")?.optString("role") == "admin"
                }
            } catch (_: Exception) {
                allowed = false
            } finally {
                connection?.disconnect()
            }
            done(allowed)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun openDivarContactDialog(adUrl: String, externalId: String) {
        val dialog = Dialog(this)
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(10))
            setBackgroundColor(Color.WHITE)
        }
        val heading = TextView(this).apply {
            text = "دریافت شماره با اجازه دیوار"
            textSize = 17f
            setTextColor(Color.rgb(20, 55, 43))
            setPadding(dp(4), dp(5), dp(4), dp(8))
        }
        val help = TextView(this).apply {
            text = "در صفحه دیوار وارد حساب خود شوید، دکمه «نمایش شماره تماس» را خودتان بزنید و سپس «ثبت شماره نمایش‌داده‌شده» را انتخاب کنید. اگر دیوار کپچا نشان داد، فقط همان مرحله رسمی را تکمیل کنید؛ هیچ کپچایی دور زده نمی‌شود."
            textSize = 13f
            setTextColor(Color.rgb(75, 85, 80))
            setPadding(dp(4), 0, dp(4), dp(10))
        }
        val browser = WebView(this)
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(browser, true)
        browser.settings.javaScriptEnabled = true
        browser.settings.domStorageEnabled = true
        browser.settings.databaseEnabled = true
        browser.settings.allowFileAccess = false
        browser.settings.allowContentAccess = false
        browser.settings.javaScriptCanOpenWindowsAutomatically = false
        browser.settings.setSupportMultipleWindows(false)
        browser.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        browser.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return request.url.scheme != "https"
            }
        }
        browser.webChromeClient = WebChromeClient()
        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, dp(2))
        }
        val back = Button(this).apply { text = "بازگشت" }
        val capture = Button(this).apply { text = "ثبت شماره نمایش‌داده‌شده" }
        actions.addView(back, LinearLayout.LayoutParams(0, dp(48), 1f).apply { marginEnd = dp(6) })
        actions.addView(capture, LinearLayout.LayoutParams(0, dp(48), 1f).apply { marginStart = dp(6) })
        layout.addView(heading)
        layout.addView(help)
        layout.addView(browser, LinearLayout.LayoutParams(-1, 0, 1f))
        layout.addView(actions)
        dialog.setContentView(layout)
        dialog.setCancelable(true)
        dialog.setOnDismissListener {
            CookieManager.getInstance().flush()
            browser.stopLoading()
            browser.destroy()
        }
        dialog.show()
        dialog.window?.setLayout(
            LinearLayout.LayoutParams.MATCH_PARENT,
            (resources.displayMetrics.heightPixels * 0.88f).toInt()
        )
        browser.loadUrl(adUrl)

        back.setOnClickListener {
            if (browser.canGoBack()) browser.goBack()
            else dialog.dismiss()
        }
        capture.setOnClickListener {
            capture.isEnabled = false
            capture.text = "در حال بررسی صفحه…"
            val script = "(function(){const tel=[...document.querySelectorAll(\"a[href^='tel:']\")].map(a=>a.getAttribute('href')||'');const text=document.body?(document.body.innerText||''):'';return JSON.stringify({url:location.href,tel:tel,text:text.slice(-14000)});})()"
            browser.evaluateJavascript(script) { raw ->
                val phone = try {
                    val decoded = JSONTokener(raw ?: "null").nextValue() as? String
                    val data = JSONObject(decoded ?: "{}")
                    val page = Uri.parse(data.optString("url"))
                    if (page.pathSegments.lastOrNull() != externalId) null
                    else extractVisiblePhone(data.optJSONArray("tel"), data.optString("text"))
                } catch (_: Exception) { null }

                if (phone == null) {
                    capture.isEnabled = true
                    capture.text = "ثبت شماره نمایش‌داده‌شده"
                    Toast.makeText(this, "شماره‌ای در صفحه قابل مشاهده نیست؛ ابتدا در خود دیوار «نمایش شماره تماس» را بزنید.", Toast.LENGTH_LONG).show()
                } else {
                    CookieManager.getInstance().flush()
                    val callback = "window.onDivarPhoneCaptured&&window.onDivarPhoneCaptured(" +
                        JSONObject.quote(externalId) + "," + JSONObject.quote(phone) + ")"
                    webView.evaluateJavascript(callback, null)
                    Toast.makeText(this, "شماره به پنل مدیریت ارسال شد؛ نتیجه ذخیره‌سازی را در پنل ببینید.", Toast.LENGTH_LONG).show()
                    dialog.dismiss()
                }
            }
        }
    }


    @SuppressLint("SetJavaScriptEnabled")
    private fun openDivarBatchDialog(items: List<DivarBatchItem>) {
        batchItems = items
        batchIndex = 0
        batchCaptured = 0
        batchSkipped = 0
        batchRevealAttempts = 0
        batchBusy = false
        batchPaused = false
        val dialog = Dialog(this)
        batchDialog = dialog
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(10))
            setBackgroundColor(Color.WHITE)
        }
        val heading = TextView(this).apply {
            text = "همگام‌سازی خودکار شماره‌های دیوار مرودشت"
            textSize = 17f
            setTextColor(Color.rgb(20, 55, 43))
            setPadding(dp(4), dp(5), dp(4), dp(8))
        }
        val help = TextView(this).apply {
            text = "آگهی‌ها به‌صورت خودکار بررسی می‌شوند. شماره‌های قابل مشاهده ذخیره می‌شوند؛ هر آگهی که ورود، کد یا تأیید امنیتی بخواهد، بدون توقف کل عملیات رد می‌شود. هیچ کدی درخواست یا وارد نمی‌شود."
            textSize = 13f
            setTextColor(Color.rgb(75, 85, 80))
            setPadding(dp(4), 0, dp(4), dp(8))
        }
        val status = TextView(this).apply {
            text = "آماده‌سازی…"
            textSize = 13f
            setTextColor(Color.rgb(20, 75, 55))
            setPadding(dp(4), dp(4), dp(4), dp(8))
        }
        batchStatus = status
        val browser = WebView(this)
        batchBrowser = browser
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(browser, true)
        browser.settings.javaScriptEnabled = true
        browser.settings.domStorageEnabled = true
        browser.settings.databaseEnabled = true
        browser.settings.allowFileAccess = false
        browser.settings.allowContentAccess = false
        browser.settings.javaScriptCanOpenWindowsAutomatically = false
        browser.settings.setSupportMultipleWindows(false)
        browser.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        browser.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return request.url.scheme != "https"
            }
            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                if (batchPaused || batchIndex >= batchItems.size) return
                view.postDelayed({ inspectCurrentBatchListing() }, 5000)
            }
            override fun onReceivedHttpError(
                view: WebView,
                request: WebResourceRequest,
                errorResponse: android.webkit.WebResourceResponse
            ) {
                super.onReceivedHttpError(view, request, errorResponse)
                if (request.isForMainFrame && errorResponse.statusCode == 429) {
                    runOnUiThread { haltDivarBatchForRateLimit("دیوار پاسخ ۴۲۹ داده است؛ درخواست‌ها بیش از حد مجاز بوده‌اند. عملیات برای جلوگیری از تشدید محدودیت متوقف شد.") }
                }
            }
        }
        browser.webChromeClient = WebChromeClient()
        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, dp(2))
        }
        val stop = Button(this).apply { text = "توقف" }
        batchStop = stop
        actions.addView(stop, LinearLayout.LayoutParams(-1, dp(48)))
        layout.addView(heading)
        layout.addView(help)
        layout.addView(status)
        layout.addView(browser, LinearLayout.LayoutParams(-1, 0, 1f))
        layout.addView(actions)
        dialog.setContentView(layout)
        dialog.setCancelable(true)
        dialog.setOnDismissListener {
            CookieManager.getInstance().flush()
            browser.stopLoading()
            browser.destroy()
            batchBrowser = null
            batchDialog = null
            batchStatus = null
            batchStop = null
            batchPaused = false
            batchBusy = false
        }
        dialog.show()
        dialog.window?.setLayout(LinearLayout.LayoutParams.MATCH_PARENT, (resources.displayMetrics.heightPixels * 0.90f).toInt())
        stop.setOnClickListener {
            finishDivarBatch(cancelled = true)
            dialog.dismiss()
        }
        status.text = "۰ از ${batchItems.size} · در حال بررسی اولین آگهی…"
        browser.loadUrl(batchItems.first().url)
    }

    private fun inspectCurrentBatchListing() {
        val browser = batchBrowser ?: return
        if (batchBusy || batchPaused || batchIndex >= batchItems.size) return
        val item = batchItems[batchIndex]
        val current = Uri.parse(browser.url ?: "")
        if (current.host !in listOf("divar.ir", "www.divar.ir") || current.pathSegments.lastOrNull() != item.externalId) {
            pauseDivarBatch("صفحه آگهی به صفحه ورود یا تأیید هدایت شد")
            return
        }
        batchBusy = true
        batchStatus?.text = "${batchIndex + 1} از ${batchItems.size} · در حال بررسی آگهی…"
        val script = """
            (function(){
              const visible=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none');
              const text=document.body?(document.body.innerText||''):'';
              const tel=[...document.querySelectorAll("a[href^='tel:']")].filter(visible).map(a=>a.getAttribute('href')||'');
              const captcha=!!document.querySelector("iframe[src*='captcha'],[class*='captcha'],[id*='captcha']")||/(captcha|کپچا|کد امنیتی)/i.test(text);
              const login=!!document.querySelector("input[type='tel'],input[autocomplete='tel-national'],input[placeholder*='موبایل']")&&/(ورود|تایید|تأیید|کد)/.test(text);
              const buttons=[...document.querySelectorAll("button,[role='button'],a,[tabindex='0']")].filter(visible);
              const reveal=buttons.find(e=>/نمایش.{0,16}شماره|شماره.{0,16}نمایش|اطلاعات تماس|شماره تماس|دیدن شماره|تماس با آگهی.?دهنده/i.test([e.innerText,e.getAttribute('aria-label'),e.getAttribute('title'),e.getAttribute('data-testid')].filter(Boolean).join(' ').replace(/\s+/g,' ').trim()));
              if(/\\b429\\b|too many requests|تعداد درخواست.{0,30}(?:زیاد|مجاز)|لطفا چند لحظه دیگر/i.test(text))return JSON.stringify({state:'rate_limited'});
              const phoneLabel=/(شماره موبایل|شمارهٔ موبایل|شماره تماس|تماس با آگهی.?دهنده)/.test(text);
              const visibleNumber=/(?:\\+?98|0098|0)?9[0-9۰-۹٠-٩]{9}/.test(text);
              if(tel.length||(phoneLabel&&visibleNumber))return JSON.stringify({state:'visible',tel:tel,text:text.slice(-14000)});
              if(captcha)return JSON.stringify({state:'captcha'});
              if(login)return JSON.stringify({state:'login'});
              if(reveal){reveal.click();return JSON.stringify({state:'clicked'});}
              return JSON.stringify({state:'missing'});
            })();
        """.trimIndent()
        browser.evaluateJavascript(script) { raw ->
            batchBusy = false
            val data = try {
                val decoded = JSONTokener(raw ?: "null").nextValue() as? String
                JSONObject(decoded ?: "{}")
            } catch (_: Exception) { JSONObject() }
            when (data.optString("state")) {
                "visible" -> {
                    val phone = extractVisiblePhone(data.optJSONArray("tel"), data.optString("text"))
                    if (phone != null) saveCurrentBatchPhone(item, phone)
                    else retryCurrentBatchInspection("شماره در صفحه هنوز کامل بارگذاری نشده است.")
                }
                "rate_limited" -> haltDivarBatchForRateLimit("دیوار صفحه محدودیت ۴۲۹ را نمایش داد؛ ادامه عملیات متوقف شد.")
                "captcha" -> pauseDivarBatch("دیوار کپچا یا تأیید امنیتی نشان داد")
                "login" -> pauseDivarBatch("دیوار برای نمایش شماره ورود یا کد خواست")
                "clicked" -> {
                    batchRevealAttempts++
                    if (batchRevealAttempts <= 1) {
                        batchStatus?.text = "${batchIndex + 1} از ${batchItems.size} · یک‌بار دکمه رسمی نمایش شماره زده شد؛ در حال بررسی نتیجه…"
                        browser.postDelayed({ inspectCurrentBatchListing() }, 5000)
                    } else skipCurrentBatchListing("پس از یک‌بار استفاده از دکمه رسمی، شماره قابل مشاهده نشد.")
                }
                else -> retryCurrentBatchInspection("صفحه آگهی هنوز کامل آماده نشده یا دکمه تماس پیدا نشد.")
            }
        }
    }

    private fun retryCurrentBatchInspection(reason: String) {
        batchRevealAttempts++
        if (batchRevealAttempts <= 4) {
            batchStatus?.text = (batchIndex + 1).toString() + " از " + batchItems.size + " · " + reason + " تلاش " + batchRevealAttempts + " از ۴…"
            batchBrowser?.postDelayed({ inspectCurrentBatchListing() }, 1600)
        } else {
            skipCurrentBatchListing("پس از ۴ بررسی، شماره قابل دریافت نبود؛ احتمال دارد آگهی شماره را مخفی کرده باشد یا دیوار ورود/تأیید بخواهد.")
        }
    }

    private fun saveCurrentBatchPhone(item: DivarBatchItem, phone: String) {
        val callback = "window.onDivarBatchPhoneCaptured&&window.onDivarBatchPhoneCaptured(" +
            JSONObject.quote(item.id) + "," + JSONObject.quote(item.externalId) + "," + JSONObject.quote(phone) + ")"
        webView.evaluateJavascript(callback, null)
    }

    private fun skipCurrentBatchListing(reason: String) {
        val item = batchItems.getOrNull(batchIndex) ?: return
        batchSkipped++
        batchStatus?.text = "${batchIndex + 1} از ${batchItems.size} · رد شد: $reason"
        reportDivarBatchProgress(item.externalId, "skipped")
        // Deliberate pacing between listings to reduce request bursts.
        batchBrowser?.postDelayed({ advanceDivarBatch() }, 12000)
    }

    private fun haltDivarBatchForRateLimit(message: String) {
        if (batchPaused) return
        batchPaused = true
        batchBusy = false
        batchBrowser?.stopLoading()
        batchStatus?.text = "محدودیت موقت دیوار (HTTP 429) · عملیات متوقف شد. فعلاً دوباره تلاش نکنید؛ پس از رفع محدودیت، از ابتدا و با فاصله زمانی بیشتر اجرا کنید."
        batchStop?.text = "بستن"
        batchStop?.setOnClickListener { batchDialog?.dismiss() }
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        finishDivarBatch(cancelled = true)
    }

    private fun reportDivarBatchProgress(externalId: String, state: String) {
        val total = batchItems.size
        val completed = batchCaptured + batchSkipped
        val callback = "window.onDivarBatchProgress&&window.onDivarBatchProgress(" +
            completed + "," + total + "," + JSONObject.quote(externalId) + "," + JSONObject.quote(state) + ")"
        webView.evaluateJavascript(callback, null)
        batchStatus?.text = "${completed} از ${total} · ثبت‌شده: ${batchCaptured} · غیرقابل‌دریافت: ${batchSkipped}"
    }

    private fun pauseDivarBatch(message: String) {
        // Never request or wait for an advertiser verification code.
        // Skip this listing and continue the batch automatically.
        batchPaused = false
        batchBusy = false
        skipCurrentBatchListing(message + "؛ بدون درخواست کد از این آگهی عبور شد.")
    }

    private fun advanceDivarBatch() {
        if (batchPaused || batchIndex >= batchItems.size) return
        batchIndex++
        batchRevealAttempts = 0
        if (batchIndex >= batchItems.size) {
            finishDivarBatch(cancelled = false)
            batchStop?.text = "بستن"
            batchStop?.setOnClickListener { batchDialog?.dismiss() }
            batchStatus?.text = "بررسی پایان یافت · کل: ${batchItems.size} · ثبت‌شده: ${batchCaptured} · غیرقابل‌دریافت: ${batchSkipped}"
            return
        }
        batchStatus?.text = "${batchIndex + 1} از ${batchItems.size} · در حال بازکردن آگهی بعدی…"
        batchBrowser?.loadUrl(batchItems[batchIndex].url)
    }

    private fun finishDivarBatch(cancelled: Boolean) {
        val callback = "window.onDivarBatchFinished&&window.onDivarBatchFinished(" +
            batchItems.size + "," + batchCaptured + "," + batchSkipped + "," + cancelled + ")"
        webView.evaluateJavascript(callback, null)
        if (cancelled) batchStatus?.text = "عملیات متوقف شد · ثبت‌شده: ${batchCaptured} · ردشده: ${batchSkipped}"
    }

    private fun extractVisiblePhone(telLinks: org.json.JSONArray?, visibleText: String): String? {
        if (telLinks != null) {
            for (i in 0 until telLinks.length()) {
                val candidate = normalizePhone(telLinks.optString(i).removePrefix("tel:"))
                if (candidate != null) return candidate
            }
        }
        val text = normalizeDigits(visibleText)
        val labels = listOf("شماره موبایل", "شمارهٔ موبایل", "شماره تماس", "تماس با آگهی‌دهنده", "تماس با آگهی دهنده")
        val labelAt = labels.map { text.indexOf(it) }.filter { it >= 0 }.minOrNull() ?: return null
        val context = text.substring(labelAt, minOf(text.length, labelAt + 700))
        val match = Regex("(?:\\+?98|0098|0)?9[0-9]{9}").find(context) ?: return null
        return normalizePhone(match.value)
    }

    private fun normalizeDigits(value: String): String = value.map { c ->
        when (c) {
            in '۰'..'۹' -> ('0'.code + (c.code - '۰'.code)).toChar()
            in '٠'..'٩' -> ('0'.code + (c.code - '٠'.code)).toChar()
            else -> c
        }
    }.joinToString("")

    private fun normalizePhone(value: String): String? {
        var digits = normalizeDigits(value).filter { it.isDigit() }
        digits = when {
            digits.startsWith("0098") -> "0" + digits.drop(4)
            digits.startsWith("98") && digits.length == 12 -> "0" + digits.drop(2)
            digits.length == 10 && digits.startsWith("9") -> "0" + digits
            else -> digits
        }
        return digits.takeIf { it.matches(Regex("09[0-9]{9}")) }
    }

    private fun routeUrl(uri: Uri): Boolean {
        val scheme = uri.scheme ?: return true
        if ((scheme == "https" || scheme == "http") && uri.host == trustedHost) return false
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
            true
        } catch (_: Exception) {
            Toast.makeText(this, "امکان بازکردن این پیوند وجود ندارد", Toast.LENGTH_SHORT).show()
            true
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }

    override fun onDestroy() {
        ioExecutor.shutdownNow()
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }
}
