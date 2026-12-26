package com.alix.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.RemoteInput;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.StatusBarNotification;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONObject;

/**
 * Handles call actions and inline message replies when the activity is closed.
 */
public class NotificationActionReceiver extends BroadcastReceiver {

    static final String ACTION = "com.alix.app.ACTION_NOTIFICATION";
    static final String EXTRA_ACTION = "alix_notification_action";
    static final String EXTRA_CALL_ID = "alix_notification_call_id";
    static final String EXTRA_CALL_TYPE = "alix_notification_call_type";
    static final String EXTRA_CALLER = "alix_notification_caller";

    static final String ANSWER = "answer";
    static final String DECLINE = "decline";
    static final String MUTE = "mute";
    static final String REPLY = "reply";
    static final String REPLY_TEXT = "alix_reply_text";
    static final String EXTRA_CONVERSATION = "alix_notification_conversation";
    static final String EXTRA_RECIPIENT = "alix_notification_recipient";
    static final String EXTRA_REPLY_GENERATION = "alix_reply_generation";

    private static final String SITE = "https://alix.alphaandomegacollege.org";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;

        String action = intent.getStringExtra(EXTRA_ACTION);
        if (REPLY.equals(action)) {
            replyToMessage(context, intent);
            return;
        }
        String callId = intent.getStringExtra(EXTRA_CALL_ID);
        String callType = intent.getStringExtra(EXTRA_CALL_TYPE);

        if (ANSWER.equals(action)) {
            // Compatibility for a notification posted before the app update.
            try {
                context.startActivity(answerIntent(context, callId, callType));
            } catch (RuntimeException ignored) {
                // New notifications launch the activity directly.
            }
            return;
        }

        if (DECLINE.equals(action)) {
            dismissRinging(context);
            decline(context, callId);
            return;
        }

        if (MUTE.equals(action)) {
            Intent service = new Intent(context, CallService.class);
            service.setAction(CallService.ACTION_MUTE);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(service);
                } else {
                    context.startService(service);
                }
            } catch (RuntimeException ignored) {
                /* background start restricted: the ringer will stop on its own */
            }
        }
    }

    private void replyToMessage(Context context, Intent intent) {
        String conversation = intent.getStringExtra(EXTRA_CONVERSATION);
        String recipient = intent.getStringExtra(EXTRA_RECIPIENT);
        String generation = intent.getStringExtra(EXTRA_REPLY_GENERATION);
        Bundle results = RemoteInput.getResultsFromIntent(intent);
        CharSequence text = results == null ? null : results.getCharSequence(REPLY_TEXT);
        String body = text == null ? "" : text.toString().trim();
        if (!AlixMessagingService.validId(conversation) || !AlixMessagingService.validId(recipient)
                || generation == null || body.isEmpty() || body.length() > 4000) return;

        PendingResult pending = goAsync();
        new Thread(() -> {
            boolean sent = false;
            try {
                String cookie = android.webkit.CookieManager.getInstance().getCookie(SITE);
                if (cookie != null && !cookie.isEmpty() && recipient.equals(sessionUser(cookie))) {
                    String clientId = UUID.nameUUIDFromBytes((generation + ":" + body)
                            .getBytes(StandardCharsets.UTF_8)).toString();
                    HttpURLConnection connection = replyConnection("/api/conversations/" + conversation + "/messages", cookie);
                    try {
                        connection.setRequestMethod("POST");
                        connection.setRequestProperty("Content-Type", "application/json");
                        connection.setDoOutput(true);
                        try (OutputStream out = connection.getOutputStream()) {
                            out.write(new JSONObject().put("body", body).put("clientId", clientId)
                                    .toString().getBytes(StandardCharsets.UTF_8));
                        }
                        int code = connection.getResponseCode();
                        sent = code >= 200 && code < 300;
                    } finally {
                        connection.disconnect();
                    }
                }
            } catch (Exception ignored) {
                // Leave the notification available for a retry.
            } finally {
                try { finishReply(context, conversation, generation, sent); }
                finally { pending.finish(); }
            }
        }).start();
    }

    private static HttpURLConnection replyConnection(String path, String cookie) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(SITE + path).openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(2000);
        connection.setReadTimeout(2000);
        connection.setRequestProperty("Cookie", cookie);
        connection.setRequestProperty("Accept", "application/json");
        return connection;
    }

    private static String sessionUser(String cookie) throws Exception {
        HttpURLConnection connection = replyConnection("/api/auth/session", cookie);
        try (java.util.Scanner scanner = new java.util.Scanner(connection.getInputStream(), "UTF-8").useDelimiter("\\A")) {
            if (!scanner.hasNext()) return null;
            JSONObject user = new JSONObject(scanner.next()).optJSONObject("user");
            return user == null ? null : user.optString("id");
        } finally {
            connection.disconnect();
        }
    }

    private static void finishReply(Context context, String conversation, String generation, boolean sent) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        String tag = AlixMessagingService.MESSAGE_TAG_PREFIX + conversation;
        for (StatusBarNotification entry : manager.getActiveNotifications()) {
            if (!tag.equals(entry.getTag()) || entry.getId() != AlixMessagingService.MESSAGE_NOTIFICATION_ID) continue;
            Notification note = entry.getNotification();
            if (!generation.equals(note.extras.getString(EXTRA_REPLY_GENERATION))) return;
            if (sent) manager.cancel(tag, entry.getId());
            else manager.notify(tag, entry.getId(), Notification.Builder.recoverBuilder(context, note)
                    .setContentText("Reply not confirmed. Try again or open the chat.")
                    .setOnlyAlertOnce(true).build());
            return;
        }
    }

    static Intent answerIntent(Context context, String callId, String callType) {
        return new Intent(context, MainActivity.class)
                .setData(callUri(callId, callType, true))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    private static Uri callUri(String callId, String callType, boolean answer) {
        String query = "?call=" + Uri.encode(callId == null ? "" : callId);
        if ("video".equals(callType)) query += "&call_type=video";
        if (answer) query += "&answer=1";
        return Uri.parse(SITE + "/" + query);
    }

    /** Stop the ringing tone and drop the call notification. */
    private static void dismissRinging(Context context) {
        Intent service = new Intent(context, CallService.class);
        service.setAction(CallService.ACTION_DISMISS);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(service);
            } else {
                context.startService(service);
            }
        } catch (RuntimeException ignored) {
            /* service already gone */
        }
    }

    /** Tell the API this person declined, so the caller stops ringing now. */
    private void decline(Context context, String callId) {
        postEvent(context, callId, "decline");
    }

    private void postEvent(Context context, String callId, String event) {
        if (callId == null || callId.isEmpty()) return;
        PendingResult pending = goAsync();
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                String cookie = android.webkit.CookieManager.getInstance().getCookie(SITE);
                URL url = new URL(SITE + "/api/calls/" + Uri.encode(callId) + "/" + event);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Content-Type", "application/json");
                if (cookie != null && !cookie.isEmpty()) connection.setRequestProperty("Cookie", cookie);
                connection.setConnectTimeout(4000);
                connection.setReadTimeout(4000);
                connection.setDoOutput(true);
                try (OutputStream out = connection.getOutputStream()) {
                    out.write("{}".getBytes("UTF-8"));
                }
                connection.getResponseCode();
            } catch (Exception ignored) {
                /* the caller's ring timeout also ends the call */
            } finally {
                if (connection != null) connection.disconnect();
                pending.finish();
            }
        }).start();
    }
}
