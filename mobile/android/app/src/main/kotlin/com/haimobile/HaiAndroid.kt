package com.haimobile

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import androidx.core.app.NotificationCompat

object HaiAndroid {
    private const val CHANNEL_ID = "hai_notifications"

    @JvmStatic
    fun showNotification(context: Context, title: String, text: String) {
        val channel = NotificationChannel(
            CHANNEL_ID,
            "HAI Notifications",
            NotificationManager.IMPORTANCE_DEFAULT
        )
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        manager?.createNotificationChannel(channel)
        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(text)
            .setAutoCancel(true)
        manager?.notify(System.currentTimeMillis().toInt(), builder.build())
    }
}
