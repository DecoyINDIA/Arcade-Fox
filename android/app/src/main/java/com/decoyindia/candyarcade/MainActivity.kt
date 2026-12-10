package com.decoyindia.candyarcade

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import androidx.annotation.VisibleForTesting
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.io.ByteArrayInputStream
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Hosts the bundled arcade in a WebView served from a local HTTPS origin.
 * Nothing is fetched from the network: every request outside the bundle is refused.
 */
class MainActivity : ComponentActivity() {
    lateinit var webView: WebView
        private set
    private lateinit var root: FrameLayout
    private var fullscreenView: View? = null
    private var fullscreenCallback: WebChromeClient.CustomViewCallback? = null
    private var rendererGone = false

    /** JavaScript errors reported by the page; read by instrumentation tests. */
    @VisibleForTesting
    val consoleErrors = CopyOnWriteArrayList<String>()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val assets = WebViewAssetLoader.Builder()
            .setDomain(LinkPolicy.HOST)
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(BACKGROUND)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webViewClient = object : WebViewClientCompat() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    if (request.url.host.equals(LinkPolicy.HOST, ignoreCase = true)) assets.shouldInterceptRequest(request.url)
                    else WebResourceResponse("text/plain", "utf-8", 403, "Offline", emptyMap(), ByteArrayInputStream(ByteArray(0)))

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                    navigate(request.url)

                // A crashed or reclaimed renderer must not take the app down: start the screen afresh.
                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    rendererGone = true
                    recreate()
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                    if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                        consoleErrors += "${message.sourceId()}:${message.lineNumber()} ${message.message()}"
                    }
                    return super.onConsoleMessage(message)
                }

                // The game toolbar's fullscreen button lands here: show the element over everything.
                override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                    if (fullscreenView != null) { callback.onCustomViewHidden(); return }
                    fullscreenView = view
                    fullscreenCallback = callback
                    root.addView(view, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
                    webView.visibility = View.INVISIBLE
                }

                override fun onHideCustomView() = closeFullscreenView()
            }
        }

        root = FrameLayout(this).apply {
            setBackgroundColor(BACKGROUND)
            addView(webView, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        }
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
            WindowInsetsCompat.CONSUMED
        }
        hideSystemBars()

        onBackPressedDispatcher.addCallback(this) {
            when {
                fullscreenView != null -> exitFullscreen()
                webView.canGoBack() -> webView.goBack()
                else -> { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
            }
        }

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(startUrl(intent))
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.hasExtra(EXTRA_URL)) webView.loadUrl(startUrl(intent))
    }

    /** Only bundled pages may be opened by an intent; anything else starts at the hub. */
    private fun startUrl(intent: Intent?): String {
        val requested = intent?.getStringExtra(EXTRA_URL)?.let(Uri::parse)
        return if (requested != null && LinkPolicy.classify(requested.scheme, requested.host) == LinkPolicy.Target.BUNDLED) {
            requested.toString()
        } else {
            LinkPolicy.START_URL
        }
    }

    private fun navigate(uri: Uri): Boolean = when (LinkPolicy.classify(uri.scheme, uri.host)) {
        LinkPolicy.Target.BUNDLED -> false
        LinkPolicy.Target.EXTERNAL -> {
            try { startActivity(Intent(Intent.ACTION_VIEW, uri)) } catch (_: ActivityNotFoundException) { }
            true
        }
        LinkPolicy.Target.BLOCKED -> true
    }

    private fun exitFullscreen() {
        fullscreenCallback?.onCustomViewHidden()
        closeFullscreenView()
    }

    private fun closeFullscreenView() {
        fullscreenView?.let(root::removeView)
        fullscreenView = null
        fullscreenCallback = null
        webView.visibility = View.VISIBLE
    }

    private fun hideSystemBars() {
        WindowInsetsControllerCompat(window, root).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
        WindowCompat.setDecorFitsSystemWindows(window, false)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars()
    }

    override fun onPause() {
        // The arcade runtime pauses a running game on window blur; leaving the app should do the same.
        if (!rendererGone) webView.evaluateJavascript("window.dispatchEvent(new Event('blur'))", null)
        webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (!rendererGone) webView.saveState(outState)
    }

    override fun onDestroy() {
        root.removeAllViews()
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        const val EXTRA_URL = "com.decoyindia.candyarcade.URL"
        private val BACKGROUND = Color.rgb(0x10, 0x12, 0x19)
    }
}
