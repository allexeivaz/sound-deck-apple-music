package br.com.tvmusic.player

import org.json.JSONObject

/** Estado lido do player web. */
data class PlayerState(
    val login: Boolean = false,
    val playing: Boolean = false,
    val title: String = "",
    val artist: String = "",
    val album: String = "",
    val art: String = "",
    val positionMs: Long = 0,
    val durationMs: Long = 0,
) {
    companion object {
        fun parse(json: String?): PlayerState? {
            if (json == null || json == "null") return null
            return runCatching {
                val o = JSONObject(json)
                PlayerState(
                    login = o.optBoolean("login"),
                    playing = o.optBoolean("playing"),
                    title = o.optString("title"),
                    artist = o.optString("artist"),
                    album = o.optString("album"),
                    art = o.optString("art"),
                    positionMs = (o.optDouble("position", 0.0) * 1000).toLong(),
                    durationMs = (o.optDouble("duration", 0.0) * 1000).toLong(),
                )
            }.getOrNull()
        }
    }
}

/** Liga a tela (dona do WebView) ao serviço de reprodução. Tudo na thread principal. */
object Player {
    var state = PlayerState()
        private set
    var onState: ((PlayerState) -> Unit)? = null
    var onCommand: ((command: String, seconds: Double?) -> Unit)? = null

    fun update(new: PlayerState) {
        state = new
        onState?.invoke(new)
    }

    fun send(command: String, seconds: Double? = null) {
        onCommand?.invoke(command, seconds)
    }
}
