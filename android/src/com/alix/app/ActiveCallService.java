package com.alix.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Keeps the process hosting an ongoing WebView call foregrounded while the activity is hidden. */
public final class ActiveCallService extends Service {
    static final String CONTROL = "com.alix.app.ACTIVE_CALL_CONTROL";
    static final String RETURN = "com.alix.app.RETURN_TO_ACTIVE_CALL";
    static final String CALL_ID = "activeCallId";
    static final String COMMAND = "command";
    private static final String CHANNEL = "ongoing_calls";
    private static final int NOTIFICATION = 6126;
    private static String foregroundCallId;
    private PowerManager.WakeLock callWakeLock;

    static PendingIntent control(Context context, String callId, String command) {
        // The data URI makes each call's immutable pending intents distinct.
        Intent intent = new Intent(CONTROL).setPackage(context.getPackageName())
                .setData(Uri.parse("alix-call://" + command + "/" + callId))
                .putExtra(CALL_ID, callId).putExtra(COMMAND, command);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE);
    }

    private static Notification notification(Context context, String id, String label, boolean video, boolean muted) {
        Intent open = new Intent(context, MainActivity.class).setAction(RETURN)
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(CALL_ID, id);
        PendingIntent show = PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        String mute = muted ? "Unmute" : "Mute";
        return builder.setSmallIcon(android.R.drawable.sym_call_incoming)
                .setContentTitle(video ? "ALIX video call" : "ALIX voice call")
                .setContentText(label.isEmpty() ? "Tap to return to the call" : label)
                .setContentIntent(show).setCategory(Notification.CATEGORY_CALL)
                .setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true).setOnlyAlertOnce(true)
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_lock_silent_mode, mute,
                        control(context, id, "mute")).build())
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "End call",
                        control(context, id, "end")).build()).build();
    }

    static void update(Context context, String id, String label, boolean video, boolean muted) {
        if (!id.equals(foregroundCallId)) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null) manager.notify(NOTIFICATION, notification(context, id, label, video, muted));
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String id = intent == null ? null : intent.getStringExtra(CALL_ID);
        if (!AlixMessagingService.validId(id) ||
                checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            stopSelf();
            return START_NOT_STICKY;
        }
        boolean video = intent.getBooleanExtra("video", false);
        String label = intent.getStringExtra("label");
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null && Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Ongoing calls",
                    NotificationManager.IMPORTANCE_LOW));
        }
        Notification card = notification(this, id, label == null ? "" : label, video, intent.getBooleanExtra("muted", false));
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                int types = ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
                if (video && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    types |= ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA;
                }
                startForeground(NOTIFICATION, card, types);
            } else startForeground(NOTIFICATION, card);
            foregroundCallId = id;
            // Keep the processor available to the call when the screen locks.
            PowerManager power = getSystemService(PowerManager.class);
            if (power != null && callWakeLock == null) {
                callWakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ALIX:activeCall");
                callWakeLock.acquire(2L * 60L * 60L * 1000L);
            }
        } catch (RuntimeException error) {
            // A device can revoke the permission while the call is starting.
            android.util.Log.w("AlixActiveCall", "Could not start background call controls", error);
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        foregroundCallId = null;
        if (callWakeLock != null && callWakeLock.isHeld()) callWakeLock.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
