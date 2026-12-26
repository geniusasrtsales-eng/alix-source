package com.alix.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.webkit.CookieManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Keeps ALIX reachable for calls while it is in the background.
 *
 * A WebView cannot receive a call when the app is not on screen, so this
 * foreground service polls the signed-in user's active call every few seconds
 * with the WebView's session cookie. When a call is ringing it posts a
 * high-priority "incoming call" notification with a full-screen intent and a
 * looping ringtone; tapping it opens the app, which joins the call through the
 * normal call UI.
 */
public class CallService extends Service {

    static final String SITE = "https://alix.alphaandomegacollege.org";
    private static final String CHANNEL_SERVICE = "alix_service";
    private static final String CHANNEL_CALLS = "alix_calls";
    private static final String CHANNEL_MESSAGES = "alix_messages";
    private static final int ID_SERVICE = 4101;
    private static final int ID_CALL = 4102;
    private static final long POLL_MS = 4000;
    private static final long MESSAGE_POLL_MS = 8000;
    private static final String PREFS = "alix_service";
    private static final String PREF_LAST_MESSAGE = "last_message_notified_at";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    static final String ACTION_DISMISS = "com.alix.app.CALL_DISMISS";
    static final String ACTION_MUTE = "com.alix.app.CALL_MUTE";

    private static volatile boolean ringingNow;
    // The poll, push notification, native screen and WebView share this state on
    // the main thread. A delayed invite cannot ring again after an answer.
    private static final android.util.LruCache<String, Boolean> quietCalls = new android.util.LruCache<>(32);
    private static CallService currentService;
    private static String notifiedCallId;
    private String viewerId = "";

    static boolean isQuiet(String id) {
        return id != null && quietCalls.get(id) != null;
    }

    static void quietIncoming(Context context, String id) {
        if (!AlixMessagingService.validId(id)) return;
        quietCalls.put(id, true);
        if (currentService != null && id.equals(currentService.ringingCallId)) {
            currentService.stopRingtone();
            currentService.ringingCallId = null;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null) {
            for (android.service.notification.StatusBarNotification entry : manager.getActiveNotifications()) {
                if (entry.getId() != ID_CALL || entry.getTag() != null) continue;
                if (id.equals(notifiedCallId) || id.equals(
                        entry.getNotification().extras.getString(NotificationActionReceiver.EXTRA_CALL_ID))) {
                    manager.cancel(ID_CALL);
                    notifiedCallId = null;
                }
            }
        }
        IncomingCallActivity.closeIfShowing(id);
    }

    static void postIncoming(Context context, Notification note, String id) {
        if (!AlixMessagingService.validId(id) || isQuiet(id)) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        notifiedCallId = id;
        manager.notify(ID_CALL, note);
    }
    private MediaPlayer ringtone;
    private String ringingCallId;
    private boolean ringingMuted;
    private int unauthorisedPolls;
    private boolean polling;
    private boolean pollingMessages;
    private RealtimeSocket realtime;
    private volatile boolean realtimeConnected;
    private AudioManager audioManager;
    private Object ringFocus;
    private final java.util.Set<Integer> postedMessageIds = new java.util.HashSet<>();

    // ---------------------------------------------------------------- lifecycle

    static void ensure(Context context) {
        try {
            Intent intent = new Intent(context, CallService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent);
            } else {
                context.startService(intent);
            }
        } catch (RuntimeException ignored) {
            /* background start restricted — the in-app socket still rings */
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // Accessed only on the main thread, including all posted callbacks.
    private boolean foregroundReady;
    private boolean destroyed;

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            createChannels();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                // Android 14 rejects a dataSync foreground service that does not
                // declare its type at startForeground().
                startForeground(ID_SERVICE, serviceNotification(),
                        android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(ID_SERVICE, serviceNotification());
            }
            foregroundReady = true;
        } catch (Exception error) {
            // Background restrictions or a missing permission must not take the
            // whole app down; the in-app socket still rings while ALIX is open.
            foregroundReady = false;
            stopSelf();
            return;
        }
        currentService = this;
        startRealtime();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!foregroundReady) return START_NOT_STICKY;
        // The incoming-call screen tells the service to stop ringing once the call
        // is answered, declined, cancelled or gone.
        if (intent != null && ACTION_DISMISS.equals(intent.getAction())) {
            stopRingtone();
            dismissCallNotification();
            ringingCallId = null;
            return START_STICKY;
        }
        if (intent != null && ACTION_MUTE.equals(intent.getAction())) {
            // Silence the ringer but keep the notification so the call can
            // still be answered from the shade.
            ringingMuted = true;
            stopRingtone();
            return START_STICKY;
        }
        if (!polling) {
            polling = true;
            handler.post(poll);
        }
        if (!pollingMessages) {
            pollingMessages = true;
            handler.post(pollMessages);
        }
        startRealtime();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        destroyed = true;
        if (currentService == this) currentService = null;
        polling = false;
        pollingMessages = false;
        handler.removeCallbacksAndMessages(null);
        stopRingtone();
        stopRealtime();
        worker.shutdownNow();
        super.onDestroy();
    }

    // -------------------------------------------------------------- realtime

    /** Persistent socket for instant call events; polling stays as fallback. */
    private void startRealtime() {
        if (realtime != null) return;
        realtime = new RealtimeSocket(
                "alix.alphaandomegacollege.org", 443, "/api/realtime", true,
                this::cookieHeader,
                new RealtimeSocket.Listener() {
                    @Override
                    public void onOpen() {
                        handler.post(() -> {
                            // onOpen can arrive after onDestroy has shut down the
                            // executor. Never enqueue work for a stopped service.
                            if (destroyed) return;
                            realtimeConnected = true;
                            // Catch anything missed between the last poll and
                            // the socket opening.
                            worker.execute(() -> {
                                String json = fetchActiveCall();
                                handler.post(() -> { if (!destroyed) handleResult(json); });
                            });
                        });
                    }

                    @Override
                    public void onMessage(String text) {
                        handler.post(() -> { if (!destroyed) handleRealtimeEvent(text); });
                    }

                    @Override
                    public void onClosed() {
                        handler.post(() -> { if (!destroyed) realtimeConnected = false; });
                    }
                });
        realtime.start();
    }

    private void stopRealtime() {
        realtimeConnected = false;
        if (realtime != null) {
            realtime.stop();
            realtime = null;
        }
    }

    private void handleRealtimeEvent(String payload) {
        try {
            JSONObject event = new JSONObject(payload);
            if (!"call".equals(event.optString("type", ""))) return;
            String name = event.optString("event", "");
            String callId = event.optString("callId", "");
            if ("incoming".equals(name) || "participants".equals(name) || "accepted".equals(name)) {
                JSONObject call = event.optJSONObject("call");
                if (call == null) return;
                JSONObject root = new JSONObject();
                root.put("call", call);
                handleResult(root.toString());
                return;
            }
            if ("ended".equals(name)) quietIncoming(this, callId);
        } catch (Exception ignored) {
            /* malformed event: the polling fallback still covers it */
        }
    }

    // ------------------------------------------------------------------ polling

    private final Runnable poll = new Runnable() {
        @Override
        public void run() {
            if (!polling) return;
            worker.execute(() -> {
                String json = fetchActiveCall();
                handler.post(() -> { if (!destroyed) handleResult(json); });
            });
            // While the persistent socket is live, polling is only a safety
            // net; when it is down, fall back to the fast poll.
            handler.postDelayed(this, realtimeConnected ? 15000 : POLL_MS);
        }
    };

    private String cookieHeader() {
        String cookie = CookieManager.getInstance().getCookie(SITE);
        return cookie == null ? "" : cookie;
    }

    private String fetchActiveCall() {
        HttpURLConnection connection = null;
        try {
            URL url = new URL(SITE + "/api/calls/active");
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setRequestProperty("Accept", "application/json");
            String cookie = cookieHeader();
            if (!cookie.isEmpty()) connection.setRequestProperty("Cookie", cookie);

            int status = connection.getResponseCode();
            if (status == 401 || status == 403) return "unauthorised";
            if (status != 200) return null;

            try (InputStream in = connection.getInputStream()) {
                java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
                byte[] chunk = new byte[4096];
                int read;
                while ((read = in.read(chunk)) != -1) buffer.write(chunk, 0, read);
                return buffer.toString("UTF-8");
            }
        } catch (Exception error) {
            return null;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void handleResult(String payload) {
        if ("unauthorised".equals(payload)) {
            // Signed out: nothing to ring for, so stop holding a foreground slot.
            if (++unauthorisedPolls >= 2) {
                stopRingtone();
                dismissCallNotification();
                stopSelf();
            }
            return;
        }
        unauthorisedPolls = 0;
        if (payload == null) return;

        try {
            JSONObject root = new JSONObject(payload);
            JSONObject call = root.optJSONObject("call");
            if (call == null) {
                stopRingtone();
                dismissCallNotification();
                ringingMuted = false;
                return;
            }

            String status = call.optString("status", "");
            String callId = call.optString("id", "");
            String callerId = call.optString("callerId", "");
            String type = call.optString("callType", "video");
            viewerId = root.optString("me", viewerId);
            if (viewerId.isEmpty() || !AlixMessagingService.validId(callId) || isQuiet(callId)) return;
            String myStatus = "";
            JSONArray participants = call.optJSONArray("participants");
            if (participants != null) {
                for (int i = 0; i < participants.length(); i++) {
                    JSONObject participant = participants.getJSONObject(i);
                    if (viewerId.equals(participant.optString("userId"))) {
                        myStatus = participant.optString("status");
                        break;
                    }
                }
            }
            if ("joined".equals(myStatus) || "ended".equals(status)) {
                quietIncoming(this, callId);
                return;
            }
            // An active group call can still be inviting this account.
            boolean incoming = "invited".equals(myStatus) && !callerId.isEmpty() && !callerId.equals(viewerId)
                    && ("ringing".equals(status) || "active".equals(status));
            if (!incoming) {
                stopRingtone();
                dismissCallNotification();
                return;
            }

            String callerName = callerId;
            String callerUsername = "";
            String callerAvatar = "";
            String conversationId = call.optString("conversationId", "");
            if (participants != null) {
                for (int i = 0; i < participants.length(); i++) {
                    JSONObject participant = participants.getJSONObject(i);
                    if (!participant.optString("userId").equals(callerId)) continue;
                    JSONObject user = participant.optJSONObject("user");
                    if (user != null) {
                        String fullName = user.optString("fullName", "");
                        String username = user.optString("username", "");
                        callerUsername = username;
                        callerAvatar = user.optString("avatarUrl", "");
                        callerName = fullName.isEmpty() ? username : fullName;
                    }
                }
            }

            if (!callId.equals(ringingCallId)) ringingMuted = false;
            if (callId.equals(ringingCallId)) return; // already ringing this one

            // If ALIX is on screen the in-app call screen already rings; the
            // notification is only for when the app is in the background.
            if (appInForeground()) {
                stopRingtone();
                dismissCallNotification();
                return;
            }

            ringingCallId = callId;
            if (!ringingMuted) startRingtone();
            showCallNotification(callId, callerName, callerUsername, callerAvatar, conversationId, "voice".equals(type));
        } catch (Exception ignored) {
            /* malformed payload — try again on the next poll */
        }
    }

    private final Runnable pollMessages = new Runnable() {
        @Override
        public void run() {
            if (!pollingMessages) return;
            worker.execute(() -> {
                String json = fetchJson("/api/notifications");
                handler.post(() -> { if (!destroyed) handleMessageNotifications(json); });
            });
            handler.postDelayed(this, MESSAGE_POLL_MS);
        }
    };

    private String fetchJson(String path) {
        HttpURLConnection connection = null;
        try {
            URL url = new URL(SITE + path);
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setRequestProperty("Accept", "application/json");
            String cookie = cookieHeader();
            if (!cookie.isEmpty()) connection.setRequestProperty("Cookie", cookie);

            int status = connection.getResponseCode();
            if (status == 401 || status == 403) return "unauthorised";
            if (status != 200) return null;

            try (InputStream in = connection.getInputStream()) {
                java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
                byte[] chunk = new byte[4096];
                int read;
                while ((read = in.read(chunk)) != -1) buffer.write(chunk, 0, read);
                return buffer.toString("UTF-8");
            }
        } catch (Exception error) {
            return null;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void handleMessageNotifications(String payload) {
        if (payload == null || "unauthorised".equals(payload)) return;

        try {
            JSONObject root = new JSONObject(payload);
            JSONArray items = root.optJSONArray("items");
            if (items == null) return;

            long now = System.currentTimeMillis();
            long lastSeen = prefs().getLong(PREF_LAST_MESSAGE, 0L);
            long newest = lastSeen;

            // First ever poll just arms the service: nobody wants a burst of
            // notifications for messages they already read.
            if (lastSeen == 0L) {
                prefs().edit().putLong(PREF_LAST_MESSAGE, now).apply();
                return;
            }

            if (appInForeground()) {
                // On screen: the in-app feed and badges already cover this.
                for (int i = 0; i < items.length(); i++) {
                    newest = Math.max(newest, parseTime(items.optJSONObject(i)));
                }
                prefs().edit().putLong(PREF_LAST_MESSAGE, newest).apply();
                clearMessageNotifications();
                return;
            }

            int shown = 0;
            for (int i = 0; i < items.length() && shown < 4; i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;
                if (!"message".equals(item.optString("type"))) continue;
                if (item.optString("readAt", null) != null && !item.isNull("readAt")) continue;

                long createdAt = parseTime(item);
                if (createdAt <= lastSeen) continue;
                newest = Math.max(newest, createdAt);

                JSONObject actor = item.optJSONObject("actor");
                String who = actor == null ? "Someone" : actor.optString("fullName", actor.optString("username", "Someone"));
                String preview = item.optString("preview", "Sent you a message");
                String conversationId = item.optString("entityId", "");
                if (conversationId.isEmpty()) continue;

                String avatar = actor == null ? null : actor.optString("avatarUrl", "");
                boolean quiet = postedMessageIds.contains(bucket(conversationId));
                showMessageNotification(conversationId, who, preview, avatar, quiet);
                postedMessageIds.add(bucket(conversationId));
                shown++;
            }

            prefs().edit().putLong(PREF_LAST_MESSAGE, newest).apply();
        } catch (Exception ignored) {
            /* malformed payload — retry on the next poll */
        }
    }

    private long parseTime(JSONObject item) {
        String iso = item == null ? null : item.optString("createdAt", "");
        if (iso == null || iso.isEmpty()) return 0L;
        try {
            java.text.SimpleDateFormat format =
                    new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US);
            format.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            java.util.Date date = format.parse(iso);
            return date == null ? 0L : date.getTime();
        } catch (Exception error) {
            return 0L;
        }
    }

    private int bucket(String conversationId) {
        return 4200 + (conversationId.hashCode() & 0x7fffffff) % 800;
    }

    private void showMessageNotification(
            String conversationId, String who, String preview, String avatar, boolean quiet) {
        String path = "/messages/" + conversationId;
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_MESSAGES)
                : new Notification.Builder(this);
        builder
                .setContentTitle(who)
                .setContentText(preview)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setColor(0xFF2563EB)
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setPriority(quiet ? Notification.PRIORITY_DEFAULT : Notification.PRIORITY_HIGH)
                .setOnlyAlertOnce(quiet)
                .setAutoCancel(true)
                .setContentIntent(openPath(path))
                .setStyle(new Notification.BigTextStyle().bigText(preview));

        if (!quiet) {
            builder.setVibrate(new long[]{0, 220});
        }

        Uri icon = avatarUri(avatar);
        if (icon != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            builder.setLargeIcon(android.graphics.drawable.Icon.createWithContentUri(icon));
        }

        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        manager.notify(bucket(conversationId), builder.build());
    }

    private Uri avatarUri(String avatar) {
        if (avatar == null || avatar.isEmpty()) return null;
        String full = avatar.startsWith("http") ? avatar : SITE + avatar;
        return Uri.parse(full);
    }

    private void clearMessageNotifications() {
        if (postedMessageIds.isEmpty()) return;
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        for (Integer id : postedMessageIds) manager.cancel(id);
        postedMessageIds.clear();
    }

    private android.content.SharedPreferences prefs() {
        return getSharedPreferences(PREFS, MODE_PRIVATE);
    }

    /** True when ALIX itself is the app the user is looking at. */
    private boolean appInForeground() {
        try {
            android.app.ActivityManager manager =
                    (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE);
            java.util.List<android.app.ActivityManager.RunningAppProcessInfo> processes =
                    manager.getRunningAppProcesses();
            if (processes == null) return false;
            String pkg = getPackageName();
            for (android.app.ActivityManager.RunningAppProcessInfo process : processes) {
                if (process.processName.equals(pkg)) {
                    return process.importance
                            == android.app.ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND;
                }
            }
        } catch (Exception ignored) {
            /* unknown — better to ring than stay silent */
        }
        return false;
    }

    // -------------------------------------------------------------- notification

    private void createChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = getSystemService(NotificationManager.class);

        NotificationChannel messages = new NotificationChannel(
                CHANNEL_MESSAGES, "Messages", NotificationManager.IMPORTANCE_HIGH);
        messages.setDescription("New messages on ALIX.");
        messages.enableVibration(true);
        messages.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        manager.createNotificationChannel(messages);

        NotificationChannel service = new NotificationChannel(
                CHANNEL_SERVICE, "ALIX calls", NotificationManager.IMPORTANCE_MIN);
        service.setDescription("Keeps ALIX ready to ring for incoming calls.");
        service.setShowBadge(false);
        manager.createNotificationChannel(service);

        NotificationChannel calls = new NotificationChannel(
                CHANNEL_CALLS, "Incoming calls", NotificationManager.IMPORTANCE_HIGH);
        calls.setDescription("Rings when somebody calls you on ALIX.");
        calls.setSound(null, null); // the ringing tone is played by this service
        calls.enableVibration(true);
        calls.setVibrationPattern(new long[]{0, 600, 400, 600});
        calls.setBypassDnd(true);
        calls.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(calls);
    }

    private Notification serviceNotification() {
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_SERVICE)
                : new Notification.Builder(this);
        return builder
                .setContentTitle("ALIX is on")
                .setContentText("Ready to ring when someone calls you.")
                .setSmallIcon(R.mipmap.ic_launcher)
                .setColor(0xFF16C784)
                .setOngoing(true)
                .setContentIntent(openApp(null))
                .build();
    }

    /** Opens ALIX straight on a path, e.g. /messages/<id>. */
    private PendingIntent openPath(String path) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(SITE + path));
        intent.setPackage(getPackageName());
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(this, path.hashCode(), intent, flags);
    }

    private PendingIntent openApp(String callId) {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (callId != null) intent.putExtra("alix_call_id", callId);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(this, callId == null ? 7 : callId.hashCode(), intent, flags);
    }

    private void showCallNotification(String callId, String callerName, String callerUsername,
                                      String callerAvatar, String conversationId, boolean voice) {
        postIncoming(this, CallNotification.build(this, CHANNEL_CALLS, callId, callerName,
                callerUsername, callerAvatar, conversationId, voice), callId);
    }

    /** Used by the incoming-call screen so two ringtones never play at once. */
    static boolean isRingingNow() {
        return ringingNow;
    }

    private void dismissCallNotification() {
        ringingCallId = null;
        ringingNow = false;
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        manager.cancel(ID_CALL);
        notifiedCallId = null;
    }

    // ------------------------------------------------------------------- ringtone

    private void requestRingFocus() {
        if (audioManager == null) audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (audioManager == null) return;
        try {
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                        .setAudioAttributes(attrs)
                        .setAcceptsDelayedFocusGain(false)
                        .build();
                ringFocus = req;
                audioManager.requestAudioFocus(req);
            } else {
                audioManager.requestAudioFocus(null, AudioManager.STREAM_RING, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
        } catch (Exception ignored) {
            /* audio focus is best effort */
        }
    }

    private void abandonRingFocus() {
        if (audioManager == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && ringFocus instanceof AudioFocusRequest) {
                audioManager.abandonAudioFocusRequest((AudioFocusRequest) ringFocus);
            } else {
                audioManager.abandonAudioFocus(null);
            }
        } catch (Exception ignored) {
            /* ignore */
        }
        ringFocus = null;
    }

    private void startRingtone() {
        if (ringtone != null) return;
        ringingNow = true;
        requestRingFocus();
        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            ringtone = MediaPlayer.create(this, uri);
            if (ringtone == null) return;
            ringtone.setLooping(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                ringtone.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
            }
            ringtone.start();
        } catch (Exception ignored) {
            ringtone = null;
        }
    }

    private void stopRingtone() {
        ringingNow = false;
        abandonRingFocus();
        if (ringtone == null) return;
        try {
            if (ringtone.isPlaying()) ringtone.stop();
            ringtone.release();
        } catch (Exception ignored) {
            /* already released */
        }
        ringtone = null;
    }
}
