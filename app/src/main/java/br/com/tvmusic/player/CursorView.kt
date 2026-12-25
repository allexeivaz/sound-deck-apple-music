package br.com.tvmusic.player

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.view.View

/** Ponteiro movido pelas setas, para telas que a navegação por foco não alcança (login). */
class CursorView(context: Context) : View(context) {
    var px = -1f
        private set
    var py = -1f
        private set
    private val density = resources.displayMetrics.density
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(200, 250, 45, 72) }
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        style = Paint.Style.STROKE
        strokeWidth = 2 * density
    }

    fun center() {
        if (px < 0) { px = width / 2f; py = height / 2f }
        invalidate()
    }

    /** Devolve quanto passou da borda vertical, para rolar a página. */
    fun moveBy(dx: Float, dy: Float): Float {
        px = (px + dx * density).coerceIn(0f, width - 1f)
        val wanted = py + dy * density
        py = wanted.coerceIn(0f, height - 1f)
        invalidate()
        return wanted - py
    }

    override fun onDraw(canvas: Canvas) {
        canvas.drawCircle(px, py, 9 * density, fill)
        canvas.drawCircle(px, py, 9 * density, ring)
    }
}
