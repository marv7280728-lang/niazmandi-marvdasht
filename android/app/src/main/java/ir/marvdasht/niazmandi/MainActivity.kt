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
            val script = "(function(){const tel=[...document.querySelectorAll('a[href^=\\\"tel:\\"]')].map(a=>a.getAttribute('href')||'');const text=document.body?(document.body.innerText||''):'';return JSON.stringify({url:location.href,tel:tel,text:text.slice(-14000)});})()"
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
        val context = text.substring(labelAt, minOf(text.length, labelAt + 260))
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
