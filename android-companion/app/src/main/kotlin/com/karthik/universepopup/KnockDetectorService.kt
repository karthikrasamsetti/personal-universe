package com.karthik.universepopup

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import com.karthik.universepopup.data.PrefsStore
import kotlin.math.abs

class KnockDetectorService : Service(), SensorEventListener {

    private var sensorManager: SensorManager? = null
    private var linearAccel: Sensor? = null

    private var firstPeakAtMs = 0L
    private var lastTriggerAtMs = 0L
    private var aboveThreshold = false

    companion object {
        private const val CHANNEL_ID = "universe_knock_detector"
        private const val NOTIF_ID = 4401

        fun start(context: Context) {
            val intent = Intent(context, KnockDetectorService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, KnockDetectorService::class.java))
        }
    }

    override fun onCreate() {
        super.onCreate()
        ensureChannel()
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIF_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIF_ID, notification)
        }

        sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        linearAccel = sensorManager?.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)
        linearAccel?.let {
            sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onDestroy() {
        sensorManager?.unregisterListener(this)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type != Sensor.TYPE_LINEAR_ACCELERATION) return

        val power = getSystemService(Context.POWER_SERVICE) as PowerManager
        if (!power.isInteractive) return

        val now = System.currentTimeMillis()
        if (now - lastTriggerAtMs < 1400L) return

        // Z-axis dominates when tapping the back glass of the phone
        val x = abs(event.values[0])
        val y = abs(event.values[1])
        val z = abs(event.values[2])

        val threshold = when (PrefsStore.getKnockSensitivity(this)) {
            1 -> 5.2f // Gentle
            3 -> 9.8f // Firm
            else -> 7.2f // Balanced
        }

        // Reject strong lateral shakes where X/Y overwhelms Z
        val isBackImpulse = z >= threshold && z >= (x * 0.85f) && z >= (y * 0.85f)

        if (isBackImpulse && !aboveThreshold) {
            aboveThreshold = true
            val gap = now - firstPeakAtMs
            if (firstPeakAtMs > 0L && gap in 110L..540L) {
                firstPeakAtMs = 0L
                lastTriggerAtMs = now
                triggerPopup()
            } else {
                firstPeakAtMs = now
            }
        } else if (z < threshold * 0.45f) {
            aboveThreshold = false
        }
    }

    private fun triggerPopup() {
        vibrateConfirm()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            return
        }
        val popupIntent = Intent(this, QuickPopupActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra("source", "back_tap")
        }
        startActivity(popupIntent)
    }

    private fun vibrateConfirm() {
        runCatching {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(28L, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(28L)
            }
        }
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(NotificationManager::class.java)
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.channel_knock_name),
                NotificationManager.IMPORTANCE_MIN
            ).apply {
                description = getString(R.string.channel_knock_desc)
                setShowBadge(false)
            }
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val openPopup = Intent(this, QuickPopupActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val pendingPopup = PendingIntent.getActivity(
            this,
            2001,
            openPopup,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }

        return builder
            .setSmallIcon(android.R.drawable.ic_input_add)
            .setContentTitle("Universe Popup Ready")
            .setContentText("Double-tap back glass or tap here to pop open Spend & Note")
            .setContentIntent(pendingPopup)
            .setOngoing(true)
            .build()
    }
}
