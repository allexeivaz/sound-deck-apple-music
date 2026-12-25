package br.com.tvmusic.player

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Mantém a música tocando fora do app e responde às teclas de mídia e à Alexa/Google. */
class PlaybackService : Service() {

    private lateinit var session: MediaSession
    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newSingleThreadExecutor()
    private var artUrl = ""
    private var art: Bitmap? = null
    private var shown: List<Any?> = emptyList()

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(CHANNEL, getString(R.string.channel_playback), NotificationManager.IMPORTANCE_LOW)
            )
        }
        session = MediaSession(this, "TVMusicPlayer").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() = Player.send("play")
                override fun onPause() = Player.send("pause")
                override fun onStop() = Player.send("pause")
                override fun onSkipToNext() = Player.send("next")
                override fun onSkipToPrevious() = Player.send("previous")
                override fun onFastForward() = Player.send("forward")
                override fun onRewind() = Player.send("rewind")
                override fun onSeekTo(pos: Long) = Player.send("seek", pos / 1000.0)
            })
            setSessionActivity(openApp())
            isActive = true
        }
        Player.onState = ::render
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        intent?.action?.let { Player.send(it) }
        val notification = notification(Player.state)
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(ID, notification)
        }
        render(Player.state)
        return START_NOT_STICKY
    }

    private fun render(s: PlayerState) {
        session.setPlaybackState(
            PlaybackState.Builder()
                .setActions(ACTIONS)
                .setState(
                    if (s.playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED,
                    s.positionMs, if (s.playing) 1f else 0f
                ).build()
        )
        if (s.art != artUrl) loadArt(s.art)
        val key = listOf(s.title, s.artist, s.album, s.durationMs, s.playing, art)
        if (key == shown) return
        shown = key
        session.setMetadata(
            MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, s.title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, s.artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, s.album)
                .putLong(MediaMetadata.METADATA_KEY_DURATION, s.durationMs)
                .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art)
                .build()
        )
        getSystemService(NotificationManager::class.java).notify(ID, notification(s))
    }

    private fun loadArt(url: String) {
        artUrl = url
        art = null
        if (!url.startsWith("https://")) return
        io.execute {
            val bitmap = runCatching {
                val c = URL(url).openConnection() as HttpURLConnection
                c.connectTimeout = 8000
                c.readTimeout = 8000
                try {
                    c.inputStream.use(BitmapFactory::decodeStream)
                } finally {
                    c.disconnect()
                }
            }.getOrNull()
            main.post { if (artUrl == url) art = bitmap }
        }
    }

    private fun notification(s: PlayerState): Notification {
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL)
        else @Suppress("DEPRECATION") Notification.Builder(this)
        return builder
            .setSmallIcon(R.drawable.ic_note)
            .setContentTitle(s.title.ifEmpty { getString(R.string.app_name) })
            .setContentText(s.artist)
            .setLargeIcon(art)
            .setContentIntent(openApp())
            .setOngoing(s.playing)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(action(android.R.drawable.ic_media_previous, R.string.previous, "previous", 1))
            .addAction(
                action(
                    if (s.playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
                    R.string.play_pause, "toggle", 2
                )
            )
            .addAction(action(android.R.drawable.ic_media_next, R.string.next, "next", 3))
            .setStyle(Notification.MediaStyle().setMediaSession(session.sessionToken).setShowActionsInCompactView(0, 1, 2))
            .build()
    }

    private fun action(icon: Int, label: Int, command: String, code: Int): Notification.Action {
        val intent = Intent(this, PlaybackService::class.java).setAction(command)
        val pending = PendingIntent.getService(this, code, intent, PendingIntent.FLAG_IMMUTABLE)
        return Notification.Action.Builder(Icon.createWithResource(this, icon), getString(label), pending).build()
    }

    private fun openApp(): PendingIntent = PendingIntent.getActivity(
        this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
    )

    override fun onDestroy() {
        Player.onState = null
        io.shutdownNow()
        session.release()
        super.onDestroy()
    }

    private companion object {
        const val CHANNEL = "playback"
        const val ID = 1
        const val ACTIONS = PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or
            PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_STOP or
            PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or
            PlaybackState.ACTION_FAST_FORWARD or PlaybackState.ACTION_REWIND or
            PlaybackState.ACTION_SEEK_TO
    }
}
