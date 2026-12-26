package vn.tanktalk.game

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Tự cập nhật từ GitHub Releases.
 * Mỗi Release đính kèm `version.json` + `TankTalk.apk`; link "latest" luôn trỏ tới bản mới nhất:
 *   {"versionCode":2,"versionName":"1.0.2","apk":"TankTalk.apk","notes":"..."}
 * Nếu versionCode lớn hơn bản đang cài → tải APK, cài qua PackageInstaller (hệ thống hỏi xác nhận).
 */
object Updater {
    const val REPO = "paladin159-ctrl/tank-talk"
    const val UPDATE_URL = "https://github.com/$REPO/releases/latest/download/version.json"

    data class Info(val code: Int, val name: String, val notes: String, val apkUrl: String)

    fun currentCode(c: Context): Long =
        c.packageManager.getPackageInfo(c.packageName, 0).let {
            if (Build.VERSION.SDK_INT >= 28) it.longVersionCode else @Suppress("DEPRECATION") it.versionCode.toLong()
        }

    fun currentName(c: Context): String = c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: "?"

    /** Có nên tự kiểm tra không (tối đa 6 giờ / lần). */
    fun dueForCheck(c: Context): Boolean =
        System.currentTimeMillis() - prefs(c).getLong("checked_at", 0) > 6 * 3600_000L

    /** Trả về bản mới hơn bản đang cài, hoặc null nếu đã mới nhất. Lỗi mạng → ném ngoại lệ. */
    fun check(c: Context): Info? = run {
        val base = URL(UPDATE_URL)
        val o = JSONObject(open(base).let { conn ->
            try {
                if (conn.responseCode != 200) error("HTTP ${conn.responseCode}")
                conn.inputStream.bufferedReader().use { it.readText() }
            } finally { conn.disconnect() }
        })
        prefs(c).edit().putLong("checked_at", System.currentTimeMillis()).apply()
        val info = Info(
            code = o.getInt("versionCode"),
            name = o.optString("versionName", o.getInt("versionCode").toString()),
            notes = o.optString("notes", ""),
            apkUrl = URL(base, o.getString("apk")).toString(),
        )
        info.takeIf { it.code > currentCode(c) }
    }

    /** Tải APK về bộ nhớ đệm rồi giao cho PackageInstaller. */
    fun downloadAndInstall(c: Context, info: Info, progress: (Int) -> Unit) {
        val file = ApkProvider.file(c)
        val conn = open(URL(info.apkUrl))
        try {
            if (conn.responseCode != 200) error("HTTP ${conn.responseCode}")
            val total = conn.contentLengthLong
            var done = 0L; var last = -1
            conn.inputStream.use { input ->
                file.outputStream().use { out ->
                    val buf = ByteArray(32 * 1024)
                    while (true) {
                        val n = input.read(buf); if (n < 0) break
                        out.write(buf, 0, n); done += n
                        if (total > 0) { val p = (done * 100 / total).toInt(); if (p != last) { last = p; progress(p) } }
                    }
                }
            }
            if (total > 0 && done != total) error("Tải chưa đủ dữ liệu")
        } finally { conn.disconnect() }
        val got = c.packageManager.getPackageArchiveInfo(file.path, 0)
        if (got?.packageName != c.packageName) error("File tải về bị hỏng")
        // MIUI / HyperOS hay từ chối kiểu cài ngầm: mở thẳng trình cài đặt của hệ thống
        if (isXiaomi()) openInstaller(c) else install(c, file)
    }

    private fun isXiaomi() = listOf(Build.MANUFACTURER, Build.BRAND).any { b -> listOf("xiaomi", "redmi", "poco").any { b.equals(it, ignoreCase = true) } }

    /** Mở màn hình cài đặt của hệ thống với file APK vừa tải. */
    fun openInstaller(c: Context) {
        c.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(ApkProvider.uri(c), ApkProvider.MIME)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
        onResult?.invoke("handoff", "")
    }

    /** Màn hình đang mở nhận kết quả cài đặt ở đây. */
    @Volatile var onResult: ((state: String, message: String) -> Unit)? = null

    private fun install(c: Context, apk: File) {
        val pi = c.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(c.packageName)
            // Android 12+: app tự cập nhật chính nó có thể không cần bấm xác nhận
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = pi.createSession(params)
        pi.openSession(id).use { s ->
            try {
                s.openWrite("base.apk", 0, apk.length()).use { out ->
                    apk.inputStream().use { it.copyTo(out) }
                    s.fsync(out)
                }
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                    (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                val pending = PendingIntent.getBroadcast(c, id, Intent(c, InstallReceiver::class.java), flags)
                s.commit(pending.intentSender)
            } catch (e: Exception) {
                s.abandon(); throw e
            }
        }
    }

    private fun open(u: URL) = (u.openConnection() as HttpURLConnection).apply {
        connectTimeout = 10_000; readTimeout = 30_000; useCaches = false
        instanceFollowRedirects = true
        setRequestProperty("Cache-Control", "no-cache")
        setRequestProperty("User-Agent", "TankTalk-Updater")
    }

    private fun prefs(c: Context) = c.getSharedPreferences("updater", Context.MODE_PRIVATE)
}

/** Nhận kết quả cài đặt; mở màn hình xác nhận của hệ thống khi cần. */
class InstallReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (val status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val confirm = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                runCatching { c.startActivity(confirm) }
            }
            PackageInstaller.STATUS_SUCCESS -> Toast.makeText(c, "Đã cập nhật Tank Talk", Toast.LENGTH_SHORT).show()
            else -> {
                val msg = when (status) {
                    PackageInstaller.STATUS_FAILURE_ABORTED -> "Đã huỷ cài đặt."
                    PackageInstaller.STATUS_FAILURE_CONFLICT -> "Bản mới ký bằng khoá khác bản đang cài."
                    PackageInstaller.STATUS_FAILURE_STORAGE -> "Không đủ bộ nhớ."
                    else -> i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Mã lỗi $status"
                }
                // Máy không cho cài ngầm: chuyển sang trình cài đặt của hệ thống
                val retry = status != PackageInstaller.STATUS_FAILURE_ABORTED && status != PackageInstaller.STATUS_FAILURE_CONFLICT && status != PackageInstaller.STATUS_FAILURE_STORAGE
                if (retry && ApkProvider.file(c).exists() && runCatching { Updater.openInstaller(c) }.isSuccess) return
                Updater.onResult?.invoke("failed", msg)
                Toast.makeText(c, "Cập nhật thất bại: $msg", Toast.LENGTH_LONG).show()
            }
        }
    }
}
