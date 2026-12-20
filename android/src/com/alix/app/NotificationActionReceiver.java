package com.alix.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Handles the Answer / Decline / Mute buttons on the incoming-call
 * notification. Broadcasts are used instead of a service command because the
 * notification outlives the activity that posted it.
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

    private static final String SITE = "https://alix.alphaandomegacollege.org";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;

        String action = intent.getStringExtra(EXTRA_ACTION);
        String callId = intent.getStringExtra(EXTRA_CALL_ID);
        String callType = intent.getStringExtra(EXTRA_CALL_TYPE);

        if (ANSWER.equals(action)) {
            // Accept on the server before the WebView has even started. The
            // deep link then joins media; without this the caller kept ringing
            // and the answer looked like it did nothing.
            answer(context, callId);
            dismissRinging(context);
            // Open the app on the call deep link; the web call layer resumes
            // the accepted call and joins the SFU.
            Intent open = new Intent(Intent.ACTION_VIEW, callUri(callId, callType, true));
            open.setPackage(context.getPackageName());
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            try {
                context.startActivity(open);
            } catch (RuntimeException ignored) {
                /* launcher restrictions: leaving the notification is enough */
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

    /** Tell the API this person answered, so the caller connects right away. */
    private static void answer(Context context, String callId) {
        postEvent(context, callId, "answer");
    }

    /** Tell the API this person declined, so the caller stops ringing now. */
    private static void decline(Context context, String callId) {
        postEvent(context, callId, "decline");
    }

    private static void postEvent(Context context, String callId, String event) {
        if (callId == null || callId.isEmpty()) return;
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                String cookie = android.webkit.CookieManager.getInstance().getCookie(SITE);
                URL url = new URL(SITE + "/api/calls/" + Uri.encode(callId) + "/" + event);
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Content-Type", "application/json");
                if (cookie != null && !cookie.isEmpty()) connection.setRequestProperty("Cookie", cookie);
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(8000);
                connection.setDoOutput(true);
                try (OutputStream out = connection.getOutputStream()) {
                    out.write("{}".getBytes("UTF-8"));
                }
                connection.getResponseCode();
            } catch (Exception ignored) {
                /* the caller's ring timeout also ends the call */
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }
}
