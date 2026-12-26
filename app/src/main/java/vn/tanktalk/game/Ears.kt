package vn.tanktalk.game

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
import org.json.JSONArray
import org.json.JSONObject
import org.vosk.LogLevel
import org.vosk.LibVosk
import org.vosk.Model
import org.vosk.Recognizer
import java.io.File
import kotlin.concurrent.thread
import kotlin.math.sqrt

/**
 * Nghe liên tục bằng Vosk, chạy trong máy. Âm thanh chỉ đi từ micro vào bộ nhận giọng, không ghi ra file.
 * Mỗi lần start() có một số thứ tự; luồng cũ thấy số đổi thì tự dừng.
 */
class Ears(private val ctx: Context, private val send: (JSONObject) -> Unit) {
    @Volatile private var turn = 0
    @Volatile private var muted = false
    private val lock = Any()
    private var model: Model? = null

    fun stop() { turn++ }
    fun mute(on: Boolean) { muted = on }

    fun start(grammar: String) {
        val id = ++turn; muted = false
        thread(isDaemon = true, name = "ears") {
            try { run(id, grammar) } catch (e: Throwable) { if (BuildConfig.DEBUG) e.printStackTrace(); say(id, "error") }
        }
    }

    private fun say(id: Int, state: String, fill: JSONObject.() -> Unit = {}) { if (id == turn) send(JSONObject().put("state", state).apply(fill)) }

    /** Lần đầu mở app sau khi cài hoặc cập nhật: chép model từ APK ra bộ nhớ riêng của app. */
    private fun load(id: Int): Model = synchronized(lock) {
        model ?: run {
            say(id, "loading")
            LibVosk.setLogLevel(LogLevel.WARNINGS)
            val dir = File(ctx.filesDir, "model"); val mark = File(ctx.filesDir, "model.ok2")
            val fresh = { mark.delete(); dir.deleteRecursively(); copy("model", dir); save(mark) { it.write("0.15".toByteArray()) } }
            // Máy tắt ngang lúc đang chép thì file bị rỗng: mở không được thì chép lại một lần
            val had = mark.length() > 0; if (!had) fresh()
            val m = try { Model(dir.path) } catch (e: java.io.IOException) { if (!had) throw e; fresh(); Model(dir.path) }
            m.also { model = it }
        }
    }

    private fun copy(from: String, to: File) {
        val kids = ctx.assets.list(from).orEmpty()
        if (kids.isEmpty()) ctx.assets.open(from).use { i -> save(to) { i.copyTo(it) } }
        else { to.mkdirs(); kids.forEach { copy("$from/$it", File(to, it)) } }
    }

    /** Ghi xong thì ép xuống bộ nhớ thật, để mất điện cũng không ra file rỗng. */
    private fun save(to: File, fill: (java.io.OutputStream) -> Unit) = java.io.FileOutputStream(to).use { fill(it); it.fd.sync() }

    @SuppressLint("MissingPermission") // MainActivity đã xin quyền trước khi gọi
    private fun run(id: Int, grammar: String) {
        val m = load(id); if (id != turn) return
        Recognizer(m, RATE.toFloat(), grammar).use { rec ->
            rec.setWords(true)
            val min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
            var mic: AudioRecord? = null
            for (n in 0 until 10) { // lượt trước có thể chưa kịp nhả micro
                mic = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(min, RATE))
                if (mic.state == AudioRecord.STATE_INITIALIZED) break
                mic.release(); mic = null; Thread.sleep(80); if (id != turn) return
            }
            if (mic == null) return say(id, "unavailable")
            val echo = if (AcousticEchoCanceler.isAvailable()) runCatching { AcousticEchoCanceler.create(mic.audioSessionId)?.apply { enabled = true } }.getOrNull() else null
            try {
                mic.startRecording(); if (mic.recordingState != AudioRecord.RECORDSTATE_RECORDING) return say(id, "unavailable")
                say(id, "ready")
                val buf = ShortArray(RATE / 10); var last = ""; var deaf = false // 0,1 giây
                while (id == turn) {
                    val n = mic.read(buf, 0, buf.size); if (n <= 0) return say(id, "lost")
                    var e = 0.0; for (i in 0 until n step 4) e += buf[i].toDouble() * buf[i]
                    say(id, "level") { put("level", minOf(1.0, sqrt(e / (n / 4)) / 32768 * 7)) }
                    if (muted) { if (!deaf) { rec.reset(); deaf = true; last = "" }; continue }
                    deaf = false
                    if (rec.acceptWaveForm(buf, n)) {
                        val r = JSONObject(rec.result); last = ""
                        if (r.optString("text").isNotEmpty()) say(id, "final") { put("text", r.getString("text")); put("words", r.optJSONArray("result") ?: JSONArray()) }
                    } else {
                        val p = JSONObject(rec.partialResult).optString("partial")
                        if (p.isNotEmpty() || last.isNotEmpty()) { last = p; say(id, "partial") { put("text", p) } }
                    }
                }
            } finally { echo?.release(); runCatching { mic.stop() }; mic.release() }
        }
    }

    private companion object { const val RATE = 16000 }
}
