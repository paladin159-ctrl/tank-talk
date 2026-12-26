package vn.tanktalk.game

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import java.io.IOException
import java.util.Locale
import kotlin.concurrent.thread

/** Vỏ app: toàn bộ trò chơi nằm trong assets/www, chạy không cần mạng. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    @Volatile private var pending: Updater.Info? = null
    @Volatile private var busy = false

    private val ears by lazy { Ears(applicationContext) { o -> js("onEar", o) } }
    private var toHear: String? = null // danh sách từ đang chờ cấp quyền micro
    private var tts: TextToSpeech? = null
    private var ttsOk = false

    private fun js(fn: String, o: JSONObject) = runOnUiThread { if (!isDestroyed) web.evaluateJavascript("window.$fn && window.$fn($o)", null) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.ground))
            overScrollMode = View.OVER_SCROLL_NEVER
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                textZoom = 100 // cỡ chữ hệ thống lớn không làm vỡ bố cục
                setSupportZoom(false)
            }
            webViewClient = object : WebViewClient() {
                // Bé không thể đi ra trang web nào khác
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
                // Mọi file của game lấy từ trong app; địa chỉ này không có thật trên mạng
                override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse {
                    val path = r.url.path.orEmpty().trimStart('/')
                    if (r.url.host == HOST && ".." !in path) try {
                        val type = TYPES[path.substringAfterLast('.')] ?: "application/octet-stream"
                        return WebResourceResponse(type, if (type.startsWith("text")) "utf-8" else null, assets.open("www/$path"))
                    } catch (_: IOException) { /* không có file */ }
                    return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
                }
                override fun onPageFinished(v: WebView, url: String) {
                    if (Updater.dueForCheck(this@MainActivity)) check(silent = true)
                }
            }
            addJavascriptInterface(Bridge(), "Android")
            loadUrl("https://$HOST/index.html")
        }
        setContentView(web)
        Updater.onResult = { s, msg -> update(s, "message" to msg) }
    }

    override fun onWindowFocusChanged(focus: Boolean) {
        super.onWindowFocusChanged(focus)
        if (focus) hideBars()
    }

    private fun hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.run {
                hide(WindowInsets.Type.systemBars())
                systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else @Suppress("DEPRECATION") {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
    }

    // Rời app: trang tự tạm dừng trận và tắt micro (visibilitychange); ở đây tắt thêm cho chắc
    override fun onStop() { super.onStop(); if (toHear == null) ears.stop() }
    override fun onPause() { super.onPause(); if (toHear == null) web.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { Updater.onResult = null; ears.stop(); tts?.shutdown(); web.destroy(); super.onDestroy() }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("window.onBack ? window.onBack() : false") { if (it != "true") finish() }
    }

    private fun hear(grammar: String) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) return ears.start(grammar)
        toHear = grammar
        requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MIC)
    }

    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, granted: IntArray) {
        super.onRequestPermissionsResult(code, names, granted)
        if (code != REQ_MIC) return
        val g = toHear ?: return; toHear = null
        if (granted.firstOrNull() == PackageManager.PERMISSION_GRANTED) ears.start(g) else js("onEar", JSONObject().put("state", "denied"))
    }

    /** Giọng máy, chỉ dùng cho từ phụ huynh tự nhập (từ có sẵn đã thu trước). */
    private fun say(text: String, lang: String, rate: Float) {
        val go = {
            tts?.run {
                language = Locale.forLanguageTag(lang); setSpeechRate(rate)
                if (speak(text, TextToSpeech.QUEUE_FLUSH, null, "w") != TextToSpeech.SUCCESS) js("onSpoken", JSONObject())
            }
        }
        if (ttsOk) { go(); return }
        if (tts != null) return js("onSpoken", JSONObject())
        tts = TextToSpeech(this) { s ->
            ttsOk = s == TextToSpeech.SUCCESS
            if (!ttsOk) return@TextToSpeech js("onSpoken", JSONObject())
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String?) {}
                override fun onDone(id: String?) = js("onSpoken", JSONObject())
                @Deprecated("Deprecated in Java") override fun onError(id: String?) = js("onSpoken", JSONObject())
            })
            go()
        }
    }

    private fun update(state: String, vararg extra: Pair<String, Any>) =
        js("onNativeUpdate", JSONObject().put("state", state).apply { extra.forEach { (k, v) -> put(k, v) } })

    /** silent: tự kiểm tra lúc mở app, không báo lỗi khi mất mạng. */
    private fun check(silent: Boolean) {
        if (busy) return
        busy = true
        if (!silent) update("checking")
        thread {
            try {
                pending = Updater.check(this)
                pending?.let { update("available", "name" to it.name, "notes" to it.notes) } ?: if (!silent) update("latest") else Unit
            } catch (e: Exception) {
                if (!silent) update("error", "message" to "Không kiểm tra được. Hãy thử lại khi có mạng.")
            } finally { busy = false }
        }
    }

    private companion object {
        const val REQ_MIC = 3
        const val HOST = "game.tanktalk.invalid"
        val TYPES = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "txt" to "text/plain", "webp" to "image/webp", "mp3" to "audio/mpeg", "woff2" to "font/woff2")
    }

    private inner class Bridge {
        @JavascriptInterface fun earsStart(grammar: String) = runOnUiThread { hear(grammar) }
        @JavascriptInterface fun earsStop() = runOnUiThread { ears.stop() }
        @JavascriptInterface fun earsMute(on: Boolean) = ears.mute(on)
        @JavascriptInterface fun speak(text: String, lang: String, rate: Double) = runOnUiThread { say(text, lang, rate.toFloat()) }

        @JavascriptInterface fun version(): String = Updater.currentName(this@MainActivity)
        @JavascriptInterface fun checkUpdate() = check(silent = false)
        @JavascriptInterface fun installUpdate() {
            val info = pending ?: return
            if (busy) return
            busy = true
            thread {
                try {
                    Updater.downloadAndInstall(this@MainActivity, info) {
                        update("downloading", "progress" to it); if (it == 100) update("installing")
                    }
                } catch (e: Exception) {
                    update("error", "message" to "Tải bản mới chưa được. Hãy thử lại.")
                } finally { busy = false }
            }
        }
    }
}
