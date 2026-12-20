package com.alix.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Receives Firebase Cloud Messaging pushes while ALIX is closed, backgrounded,
 * or the device is locked — the path that a WebView alone cannot cover.
 *
 * Two jobs:
 *  - onNewToken: register the token with the push worker so this device is
 *    reachable for messages, calls and social notifications.
 *  - onMessageReceived: paint the notification (and start the ringing call UI
 *    for call pushes) when the app is not in the foreground, where FCM's own
 *    auto-display would otherwise be the only thing the user sees.
 */
public class AlixMessagingService extends FirebaseMessagingService {

    static final String PREFS = "alix_push";
    static final String KEY_TOKEN = "fcm_token";
    static final String API_BASE = "https://alix.alphaandomegacollege.org";

    static final String CHANNEL_CALLS = "alix_calls";
    static final String CHANNEL_MESSAGES = "alix_messages";
    static final String CHANNEL_SOCIAL = "alix_social";

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_TOKEN, token).apply();
        registerToken(this, token);
    }

    /** POSTs the token to the push worker, authenticated by the WebView session cookie.
     *  Retries for a couple of minutes so a login that happens after the page
     *  loads (no navigation) still ends up registered. */
    static void registerToken(Context context, String token) {
        if (token == null || token.isEmpty()) return;
        final Context appContext = context.getApplicationContext();

        new Thread(() -> {
            for (int attempt = 0; attempt < 15; attempt++) {
                android.webkit.CookieManager.getInstance().flush();
                String cookie = android.webkit.CookieManager.getInstance().getCookie(API_BASE);
                if (cookie == null || cookie.isEmpty()) {
                    sleep(4000);
                    continue;
                }
                HttpURLConnection conn = null;
                try {
                    URL url = new URL(API_BASE + "/api/push/devices");
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setRequestProperty("Content-Type", "application/json");
                    conn.setRequestProperty("Cookie", cookie);
                    conn.setConnectTimeout(12000);
                    conn.setReadTimeout(12000);
                    conn.setDoOutput(true);
                    String body = "{\"token\":\"" + token + "\",\"platform\":\"android\"}";
                    try (OutputStream out = conn.getOutputStream()) {
                        out.write(body.getBytes("UTF-8"));
                    }
                    int code = conn.getResponseCode();
                    if (code >= 200 && code < 300) return;      // registered
                    if (code == 400) return;                    // FCM rejected token; onNewToken will supply a new one
                    if (code == 401) { sleep(4000); continue; } // not signed in yet
                } catch (Exception ignored) {
                    // network hiccup: retry
                } finally {
                    if (conn != null) conn.disconnect();
                }
                sleep(6000);
            }
        }).start();
    }

    private static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        super.onMessageReceived(message);

        String kind = message.getData().get("type");
        String channel = CHANNEL_SOCIAL;
        if ("call".equals(kind) || "missed_call".equals(kind)) channel = CHANNEL_CALLS;
        else if ("message".equals(kind)) channel = CHANNEL_MESSAGES;

        RemoteMessage.Notification note = message.getNotification();
        String title = note != null && note.getTitle() != null ? note.getTitle() : "ALIX";
        String body = note != null && note.getBody() != null ? note.getBody() : "";

        createChannels(this, channel);

        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        for (String key : message.getData().keySet()) open.putExtra(key, message.getData().get(key));

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent content = PendingIntent.getActivity(this, (int) System.currentTimeMillis(), open, flags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, channel)
                : new Notification.Builder(this);

        builder.setContentTitle(title)
                .setContentText(body)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setAutoCancel(true)
                .setContentIntent(content);

        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        if (CHANNEL_CALLS.equals(channel) && !"missed_call".equals(kind)) {
            // Same builder as the polling service, so a push and a poll never
            // show two different call cards. Three evenly sized buttons:
            // Decline, Mute, Answer.
            String callId = message.getData().get("callId");
            String callerName = message.getData().get("callerName");
            String callerUsername = message.getData().get("callerUsername");
            String callerAvatar = message.getData().get("callerAvatar");
            String conversationId = message.getData().get("conversationId");
            boolean voice = !"video".equals(message.getData().get("callType"));
            CallService.ensure(this);
            manager.notify(4102, CallNotification.build(this, CHANNEL_CALLS, callId, callerName,
                    callerUsername == null ? "" : callerUsername,
                    callerAvatar == null ? "" : callerAvatar,
                    conversationId == null ? "" : conversationId, voice));
            return;
        }

        manager.notify((int) (System.currentTimeMillis() % 100000), builder.build());
    }

    static void createChannels(Context context, String channel) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        if (manager.getNotificationChannel(CHANNEL_MESSAGES) == null) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL_MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH));
        }
        if (manager.getNotificationChannel(CHANNEL_SOCIAL) == null) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL_SOCIAL, "Activity", NotificationManager.IMPORTANCE_DEFAULT));
        }
        if (manager.getNotificationChannel(CHANNEL_CALLS) == null) {
            NotificationChannel calls = new NotificationChannel(CHANNEL_CALLS, "Incoming calls", NotificationManager.IMPORTANCE_HIGH);
            calls.setBypassDnd(true);
            calls.enableVibration(true);
            calls.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(calls);
        }
    }
}
