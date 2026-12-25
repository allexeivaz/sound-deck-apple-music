package br.com.tvmusic.player

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.SystemClock
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.util.Locale

/** Não avisa a página quando o app sai da tela; senão o WebView pausa a música. */
private class PlayerWebView(context: Context) : WebView(context) {
    override fun onWindowVisibilityChanged(visibility: Int) {
        if (visibility == View.VISIBLE) super.onWindowVisibilityChanged(visibility)
    }
}

class MainActivity : Activity() {

    private lateinit var root: FrameLayout
    private lateinit var cursor: CursorView
    private lateinit var message: TextView
    private lateinit var script: String
    private var web: WebView? = null
    private var popup: WebView? = null
    private var fullscreen: View? = null
    private var fullscreenCallback: WebChromeClient.CustomViewCallback? = null

    private val main = Handler(Looper.getMainLooper())
    private var cursorOn = false
    private var cursorAuto = false
    private var longHandled = false
    private var serviceOn = false
    private var visible = false
    private var failed = false
    private var pendingMoves = 0
    /** Aparece quando a página demora a responder (o site trava enquanto monta uma tela). */
    private lateinit var busy: ProgressBar
    private val showBusy = Runnable { if (message.visibility != View.VISIBLE) busy.visibility = View.VISIBLE }
    private var lastMove = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        script = assets.open("tv.js").bufferedReader().use { it.readText() }
        root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        cursor = CursorView(this).apply { visibility = View.GONE }
        message = TextView(this).apply {
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.BLACK)
            textSize = 22f
            gravity = Gravity.CENTER
            visibility = View.GONE
        }
        setContentView(root)
        root.addView(cursor, FULL)
        root.addView(message, FULL)
        val size = (48 * resources.displayMetrics.density).toInt()
        busy = ProgressBar(this).apply { visibility = View.GONE; isFocusable = false }
        root.addView(busy, FrameLayout.LayoutParams(size, size, Gravity.CENTER))
        hideSystemUi()
        Player.onCommand = { command, seconds ->
            js("window.__tv&&__tv.media(${JSONObject.quote(command)},${seconds ?: "null"})")
        }
        startWeb()
        main.post(poll)
    }

    private fun startWeb() {
        val view = try {
            newWebView()
        } catch (e: Exception) {
            showMessage(R.string.no_webview)
            return
        }
        web = view
        root.addView(view, 0, FULL)
        view.requestFocus()
        view.loadUrl(home())
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun newWebView(): WebView = PlayerWebView(this).apply {
        setBackgroundColor(Color.BLACK)
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true
            loadWithOverviewMode = true
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            // O site mostra o player completo só para navegadores de computador.
            val chrome = Regex("Chrome/[\\d.]+").find(userAgentString)?.value ?: "Chrome/140.0.0.0"
            userAgentString =
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) $chrome Safari/537.36"
        }
        // O login da Apple roda em iframes de outros domínios da Apple.
        CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
        if (Build.VERSION.SDK_INT >= 26) setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        webViewClient = Client()
        webChromeClient = Chrome()
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            // Só páginas da Apple abrem no app; o resto (e esquemas como music:) é ignorado.
            return request.isForMainFrame && !isApple(request.url)
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            if (view === web) failed = false
        }

        override fun onPageFinished(view: WebView, url: String?) {
            if (view === web && !failed) {
                message.visibility = View.GONE
                inject()
            }
            CookieManager.getInstance().flush()
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (view === web && request.isForMainFrame) {
                failed = true
                showMessage(R.string.offline)
            }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            // Aparelhos com pouca memória podem matar o renderizador: recria em vez de fechar.
            root.removeView(view)
            view.destroy()
            if (view === popup) {
                popup = null
            } else {
                closePopup()
                web = null
                startWeb()
            }
            return true
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest) {
            // Só o DRM (Widevine), e só para a Apple. Câmera e microfone são negados.
            val drm = PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID
            if (isApple(request.origin) && drm in request.resources) request.grant(arrayOf(drm)) else request.deny()
        }

        override fun onCreateWindow(view: WebView, dialog: Boolean, gesture: Boolean, result: Message): Boolean {
            closePopup()
            val child = newWebView()
            popup = child
            root.addView(child, root.indexOfChild(cursor), FULL)
            child.requestFocus()
            (result.obj as WebView.WebViewTransport).webView = child
            result.sendToTarget()
            return true
        }

        override fun onCloseWindow(window: WebView) {
            if (window === popup) closePopup()
        }

        override fun onShowCustomView(view: View, callback: CustomViewCallback) {
            if (fullscreen != null) return callback.onCustomViewHidden()
            fullscreen = view
            fullscreenCallback = callback
            root.addView(view, root.indexOfChild(cursor), FULL)
        }

        override fun onHideCustomView() {
            fullscreen?.let(root::removeView)
            fullscreen = null
            fullscreenCallback = null
            web?.requestFocus()
        }
    }

    private fun closePopup() {
        popup?.let { root.removeView(it); it.destroy() }
        popup = null
        web?.requestFocus()
    }

    // ---- Estado -------------------------------------------------------------------------

    private val poll = object : Runnable {
        override fun run() {
            // Só pergunta de novo depois da resposta: em aparelho lento os pedidos se
            // acumulariam. O prazo longo cobre uma página que nunca responda.
            main.postDelayed(this, 10_000)
            main.removeCallbacks(showBusy)
            main.postDelayed(showBusy, 600)
            web?.evaluateJavascript("window.__tv?__tv.state():null") { json ->
                main.removeCallbacks(this)
                main.removeCallbacks(showBusy)
                busy.visibility = View.GONE
                main.postDelayed(this, 1000)
                val state = PlayerState.parse(json)
                if (state == null) {
                    if (!failed) inject()
                } else {
                    apply(state)
                }
            }
        }
    }

    private fun inject() {
        // Evita injetar em páginas de fora do player (por exemplo, a conta Apple).
        if (Uri.parse(web?.url ?: return).host == "music.apple.com") js(script)
    }

    private fun apply(state: PlayerState) {
        val needsCursor = state.login || popup != null
        if (needsCursor && !cursorAuto) {
            cursorAuto = true
            setCursor(true)
            Toast.makeText(this, R.string.cursor_on, Toast.LENGTH_LONG).show()
        } else if (!needsCursor && cursorAuto) {
            cursorAuto = false
            setCursor(false)
        }
        if (state.playing) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        // O serviço só pode nascer com o app na tela; depois continua em segundo plano.
        if (state.playing && !serviceOn && visible) {
            serviceOn = true
            val intent = Intent(this, PlaybackService::class.java)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
        }
        Player.update(state)
    }

    private fun js(code: String) = web?.evaluateJavascript(code, null)

    // ---- Controle remoto ------------------------------------------------------------------

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val media = MEDIA[event.keyCode]
        if (media != null) {
            if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) Player.send(media)
            return true
        }
        // Com o teclado da TV aberto, as teclas são dele.
        if (getSystemService(InputMethodManager::class.java).isAcceptingText && event.keyCode in TYPING) {
            return super.dispatchKeyEvent(event)
        }
        if (event.keyCode !in HANDLED) return super.dispatchKeyEvent(event)

        val center = event.keyCode in OK
        when (event.action) {
            KeyEvent.ACTION_DOWN -> {
                if (event.repeatCount == 0) longHandled = false
                val direction = DIRECTIONS[event.keyCode]
                if (direction != null) {
                    if (cursorOn) moveCursor(direction, event.repeatCount)
                    else if (event.repeatCount % 2 == 0) move(direction)
                } else if (event.repeatCount > 0 && event.isLongPress && !longHandled) {
                    longHandled = true
                    if (center && !cursorOn) runAndTap("options")
                    if (event.keyCode == KeyEvent.KEYCODE_BACK) shortcut()
                }
            }
            KeyEvent.ACTION_UP -> if (!longHandled && !event.isCanceled) when {
                center -> ok()
                event.keyCode == KeyEvent.KEYCODE_BACK -> back()
                event.keyCode == KeyEvent.KEYCODE_MENU -> shortcut()
            }
        }
        return true
    }

    /** Descarta setas enquanto duas ainda esperam, para o foco não correr sozinho depois. */
    private fun move(direction: String) {
        if (pendingMoves >= 2 && SystemClock.uptimeMillis() - lastMove < 3000) return
        val view = web ?: return
        if (pendingMoves >= 2) pendingMoves = 0
        pendingMoves++
        lastMove = SystemClock.uptimeMillis()
        view.evaluateJavascript("window.__tv&&__tv.move('$direction')") {
            pendingMoves = maxOf(0, pendingMoves - 1)
        }
    }

    private fun ok() {
        if (message.visibility == View.VISIBLE) {
            message.visibility = View.GONE
            if (web == null) startWeb() else web?.loadUrl(home())
            return
        }
        if (cursorOn) return tap(cursor.px, cursor.py)
        runAndTap("select")
    }

    /** Executa a ação na página; se ela devolver um ponto, dá um toque real ali. */
    private fun runAndTap(action: String) {
        web?.evaluateJavascript("window.__tv?__tv.$action():null") { json ->
            // Confere logo se a página travou com a ação, sem esperar o próximo segundo.
            main.removeCallbacks(poll)
            main.postDelayed(poll, 150)
            if (json == null || json == "null") return@evaluateJavascript
            val point = runCatching { JSONObject(json).getJSONArray("tap") }.getOrNull() ?: return@evaluateJavascript
            val view = web ?: return@evaluateJavascript
            tap(point.getDouble(0).toFloat() * view.width, point.getDouble(1).toFloat() * view.height)
        }
    }

    private fun back() {
        when {
            fullscreen != null -> fullscreenCallback?.onCustomViewHidden()
            popup != null -> if (popup!!.canGoBack()) popup!!.goBack() else closePopup()
            message.visibility == View.VISIBLE -> leave()
            cursorOn && !cursorAuto -> toggleCursor()
            cursorAuto -> web?.reload() // fecha a janela de login
            else -> web?.evaluateJavascript("window.__tv?__tv.back():'history'") { result ->
                when (result?.trim('"')) {
                    "handled" -> Unit
                    "exit" -> leave()
                    else -> if (web?.canGoBack() == true) web?.goBack() else leave()
                }
            } ?: leave()
        }
    }

    /** Tocando, vai para segundo plano; parado, fecha de verdade. */
    private fun leave() {
        if (Player.state.playing) moveTaskToBack(true) else finish()
    }

    /** Leva à barra de reprodução; se o foco já está nela, liga o cursor. */
    private fun shortcut() {
        val view = web
        if (cursorOn || popup != null || view == null) return toggleCursor()
        view.evaluateJavascript("window.__tv?__tv.shortcut():'cursor'") { result ->
            if (result?.trim('"') != "player") toggleCursor()
        }
    }

    private fun toggleCursor() {
        if (cursorAuto) return
        setCursor(!cursorOn)
        Toast.makeText(this, if (cursorOn) R.string.cursor_on else R.string.cursor_off, Toast.LENGTH_SHORT).show()
    }

    private fun setCursor(on: Boolean) {
        cursorOn = on
        cursor.visibility = if (on) View.VISIBLE else View.GONE
        if (on) cursor.post { cursor.center() }
    }

    private fun moveCursor(direction: String, repeat: Int) {
        val step = minOf(32f + repeat * 4f, 72f)
        val overflow = when (direction) {
            "left" -> cursor.moveBy(-step, 0f)
            "right" -> cursor.moveBy(step, 0f)
            "up" -> cursor.moveBy(0f, -step)
            else -> cursor.moveBy(0f, step)
        }
        if (overflow != 0f) scrollAt(cursor.px, cursor.py, -overflow)
    }

    private fun target(): View? = fullscreen ?: popup ?: web

    private fun tap(x: Float, y: Float) {
        val view = target() ?: return
        view.requestFocus()
        val start = SystemClock.uptimeMillis()
        touch(view, start, start, MotionEvent.ACTION_DOWN, x, y)
        main.postDelayed({ touch(view, start, SystemClock.uptimeMillis(), MotionEvent.ACTION_UP, x, y) }, 60)
    }

    private fun touch(view: View, down: Long, now: Long, action: Int, x: Float, y: Float) {
        val event = MotionEvent.obtain(down, now, action, x, y, 0)
        event.source = android.view.InputDevice.SOURCE_TOUCHSCREEN
        view.dispatchTouchEvent(event)
        event.recycle()
    }

    /** Rolagem como a de um mouse, que também funciona dentro de iframes. */
    private fun scrollAt(x: Float, y: Float, amount: Float) {
        val view = target() ?: return
        val now = SystemClock.uptimeMillis()
        val properties = arrayOf(MotionEvent.PointerProperties().apply {
            id = 0
            toolType = MotionEvent.TOOL_TYPE_MOUSE
        })
        val coords = arrayOf(MotionEvent.PointerCoords().apply {
            this.x = x
            this.y = y
            setAxisValue(MotionEvent.AXIS_VSCROLL, if (amount > 0) 1f else -1f)
        })
        val event = MotionEvent.obtain(
            now, now, MotionEvent.ACTION_SCROLL, 1, properties, coords, 0, 0, 1f, 1f, 0, 0,
            android.view.InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
    }

    // ---- Ciclo de vida --------------------------------------------------------------------

    // O WebView não é pausado de propósito: a música continua em segundo plano.
    override fun onStart() { super.onStart(); visible = true }
    override fun onStop() { visible = false; CookieManager.getInstance().flush(); super.onStop() }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemUi()
    }

    @Suppress("DEPRECATION")
    private fun hideSystemUi() {
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
            View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
    }

    private fun showMessage(text: Int) {
        message.setText(text)
        message.visibility = View.VISIBLE
    }

    override fun onDestroy() {
        main.removeCallbacksAndMessages(null)
        Player.onCommand = null
        stopService(Intent(this, PlaybackService::class.java))
        Player.update(PlayerState())
        closePopup()
        web?.let { root.removeView(it); it.destroy() }
        web = null
        super.onDestroy()
    }

    private companion object {
        /** Loja do país da TV; sem isso o site abre a dos EUA. */
        fun home(): String {
            val country = Locale.getDefault().country.lowercase(Locale.ROOT)
            return if (country.length == 2) "https://music.apple.com/$country/new" else "https://music.apple.com/"
        }

        val FULL get() = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT
        )
        val DIRECTIONS = mapOf(
            KeyEvent.KEYCODE_DPAD_LEFT to "left", KeyEvent.KEYCODE_DPAD_RIGHT to "right",
            KeyEvent.KEYCODE_DPAD_UP to "up", KeyEvent.KEYCODE_DPAD_DOWN to "down",
        )
        val OK = setOf(KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER)
        val HANDLED = DIRECTIONS.keys + OK + KeyEvent.KEYCODE_BACK + KeyEvent.KEYCODE_MENU
        val TYPING = setOf(KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER)
        val MEDIA = mapOf(
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE to "toggle", KeyEvent.KEYCODE_HEADSETHOOK to "toggle",
            KeyEvent.KEYCODE_MEDIA_PLAY to "play", KeyEvent.KEYCODE_MEDIA_PAUSE to "pause",
            KeyEvent.KEYCODE_MEDIA_STOP to "pause", KeyEvent.KEYCODE_MEDIA_NEXT to "next",
            KeyEvent.KEYCODE_MEDIA_PREVIOUS to "previous",
            KeyEvent.KEYCODE_MEDIA_FAST_FORWARD to "forward", KeyEvent.KEYCODE_MEDIA_REWIND to "rewind",
        )

        fun isApple(uri: Uri?): Boolean {
            val host = uri?.host ?: return false
            return uri.scheme == "https" && (host == "apple.com" || host.endsWith(".apple.com"))
        }
    }
}
