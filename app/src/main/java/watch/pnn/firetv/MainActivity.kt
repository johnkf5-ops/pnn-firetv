package watch.pnn.firetv

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView

/**
 * PNN for Fire TV: the station live, full screen, with its own sound (pnn.watch/?tv: the stream's layout plus a menu
 * for the remote, public/tv.js in the site). The page does the TV; this app gives it the screen, starts its sound
 * without a tap, and hands it the remote's Back, Menu, and Play/Pause buttons (the D-pad and OK reach it as keys).
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var offline: TextView
    private lateinit var splash: View
    private lateinit var tuning: TextView
    private var showingOffline = false
    private val ui = Handler(Looper.getMainLooper())
    // "TUNING IN", its dots going round while the station starts (2026-10-10: it was a black screen until the page drew)
    private var dots = 0
    private val tick = object : Runnable {
        override fun run() {
            dots = (dots + 1) % 4
            tuning.text = getString(R.string.tuning) + ".".repeat(dots) + " ".repeat(3 - dots)
            ui.postDelayed(this, 450)
        }
    }
    // (a page that never says it's on air still gets the screen, after a while)
    private val giveUp = Runnable { hideSplash() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) // a channel: the TV stays awake while it's on
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true) // (test builds: Chrome's inspector reaches the page)

        web = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false // the anchors talk as soon as it opens
            settings.userAgentString = "${settings.userAgentString} PNNFireTV/1.0"
            webChromeClient = WebChromeClient()
            // the page says when the station's picture is up (public/app.js: PNNApp.onAir), and the splash goes
            addJavascriptInterface(object {
                @JavascriptInterface
                fun onAir() = ui.post { hideSplash() }
            }, "PNNApp")
            webViewClient = object : WebViewClient() {
                // (and a page that loaded but never said it's on air, an older pnn.watch, still lets the splash go soon)
                override fun onPageFinished(view: WebView, url: String) {
                    if (url.startsWith("http")) {
                        ui.removeCallbacks(giveUp)
                        ui.postDelayed(giveUp, 6_000)
                    }
                }

                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    if (request.isForMainFrame) showOffline(true)
                }
            }
        }
        offline = TextView(this).apply {
            text = getString(R.string.offline)
            setTextColor(Color.WHITE)
            textSize = 28f
            gravity = Gravity.CENTER
            setBackgroundColor(Color.rgb(10, 16, 34))
            visibility = View.GONE
        }
        tuning = TextView(this).apply {
            text = getString(R.string.tuning)
            setTextColor(Color.rgb(242, 193, 78)) // the station's chrome gold
            textSize = 22f
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            letterSpacing = 0.18f
            gravity = Gravity.CENTER
        }
        splash = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(Color.rgb(23, 71, 166), Color.rgb(8, 22, 60)))
            addView(ImageView(context).apply {
                setImageResource(R.drawable.banner)
                adjustViewBounds = true
            }, LinearLayout.LayoutParams(dp(480), LinearLayout.LayoutParams.WRAP_CONTENT))
            addView(View(context).apply { setBackgroundColor(Color.rgb(216, 38, 47)) }, LinearLayout.LayoutParams(dp(360), dp(4)).apply { topMargin = dp(28) })
            addView(tuning, LinearLayout.LayoutParams(-2, -2).apply { topMargin = dp(22) })
        }
        setContentView(FrameLayout(this).apply {
            addView(web, FrameLayout.LayoutParams(-1, -1))
            addView(splash, FrameLayout.LayoutParams(-1, -1))
            addView(offline, FrameLayout.LayoutParams(-1, -1))
        })
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun showSplash() {
        splash.animate().cancel()
        splash.alpha = 1f
        splash.visibility = View.VISIBLE
        ui.removeCallbacks(tick)
        ui.post(tick)
        ui.removeCallbacks(giveUp)
        ui.postDelayed(giveUp, 25_000)
    }

    private fun hideSplash() {
        if (splash.visibility != View.VISIBLE) return
        ui.removeCallbacks(tick)
        ui.removeCallbacks(giveUp)
        splash.animate().alpha(0f).setDuration(450).withEndAction { splash.visibility = View.GONE }.start()
    }

    // Leaving the app stops the station (no voices from a TV that's on something else); coming back starts it fresh at
    // what's on now: it's live, so there's nothing to resume.
    override fun onStart() {
        super.onStart()
        showOffline(false)
        showSplash()
        web.loadUrl(startUrl())
        web.requestFocus()
    }

    // (debug builds can open another address, for testing the page before it's on pnn.watch: `adb shell am start ...
    // --es url http://10.0.2.2:8800/?tv`)
    private fun startUrl(): String = intent?.getStringExtra("url")?.takeIf { BuildConfig.DEBUG } ?: START_URL

    override fun onStop() {
        ui.removeCallbacks(tick)
        ui.removeCallbacks(giveUp)
        web.loadUrl("about:blank")
        super.onStop()
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    private fun showOffline(on: Boolean) {
        showingOffline = on
        if (on) hideSplash()
        offline.visibility = if (on) View.VISIBLE else View.GONE
    }

    private fun page(js: String, then: ((String) -> Unit)? = null) = web.evaluateJavascript(js) { then?.invoke(it) }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val code = event.keyCode
        if (showingOffline) {
            if (event.action == KeyEvent.ACTION_UP && (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER)) {
                showOffline(false)
                web.loadUrl(startUrl())
            }
            if (code == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) finish()
            return true
        }
        val ours = code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_MENU || code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        if (!ours) return super.dispatchKeyEvent(event) // the D-pad and OK go to the page as arrow keys and Enter
        if (event.action != KeyEvent.ACTION_UP) return true
        when (code) {
            // Back closes what's open on the page first; with nothing open, it leaves the app
            KeyEvent.KEYCODE_BACK -> page("window.pnnTv ? pnnTv.back() : false") { if (it != "true") finish() }
            KeyEvent.KEYCODE_MENU -> page("window.pnnTv && pnnTv.menu()")
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> page("window.pnnTv && pnnTv.playPause()")
        }
        return true
    }

    companion object {
        const val START_URL = "https://pnn.watch/?tv"
    }
}
