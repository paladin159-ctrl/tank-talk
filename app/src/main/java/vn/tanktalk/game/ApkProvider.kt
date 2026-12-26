package vn.tanktalk.game

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File
import java.io.FileNotFoundException

/** Chỉ đưa đúng một file (bản cập nhật vừa tải) cho trình cài đặt của hệ thống đọc. Không ai khác đọc được. */
class ApkProvider : ContentProvider() {
    companion object {
        const val MIME = "application/vnd.android.package-archive"
        fun file(c: Context) = File(c.cacheDir, "update.apk")
        fun uri(c: Context): Uri = Uri.parse("content://${c.packageName}.apk/update.apk")
    }

    override fun onCreate() = true
    override fun getType(uri: Uri) = MIME

    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        if (mode != "r" || uri.path != "/update.apk") throw FileNotFoundException()
        return ParcelFileDescriptor.open(file(context!!), ParcelFileDescriptor.MODE_READ_ONLY)
    }

    override fun query(uri: Uri, cols: Array<out String>?, sel: String?, args: Array<out String>?, sort: String?): Cursor {
        val names = cols?.map { it }?.toTypedArray() ?: arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        return MatrixCursor(names, 1).apply {
            addRow(names.map { when (it) { OpenableColumns.DISPLAY_NAME -> "TankTalk.apk"; OpenableColumns.SIZE -> file(context!!).length(); else -> null } })
        }
    }

    override fun insert(uri: Uri, v: ContentValues?): Uri? = null
    override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
    override fun delete(uri: Uri, s: String?, a: Array<out String>?) = 0
}
