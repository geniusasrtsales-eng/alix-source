package com.alix.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Locale;

/**
 * Native incoming call UI.
 *
 * Shows the light ALIX call screen when someone calls, including on the lock
 * screen. Answer joins the call through the normal WebView call UI; Decline
 * dismisses it. A quick-reply button sends a message and declines.
 */
public class IncomingCallActivity extends Activity {

    static final String CALL_ID = "alix_call_id";
    static final String CALL_TYPE = "call_type"; // "video" or "voice"
    static final String CALLER_NAME = "caller_name";
    static final String CALLER_USERNAME = "caller_username";
    static final String CALLER_AVATAR = "caller_avatar";
    static final String CONVERSATION_ID = "conversation_id";

    private static java.lang.ref.WeakReference<IncomingCallActivity> showing = new java.lang.ref.WeakReference<>(null);

    static void closeIfShowing(String id) {
        IncomingCallActivity screen = showing.get();
        if (screen == null || !id.equals(screen.callId)) return;
        screen.stopRingtone();
        screen.stopVibration();
        screen.finish();
    }

    private String callId;
    private String callerName;
    private String callerUsername;
    private String callerAvatar;
    private String conversationId;
    private String callType;
    private boolean isVideo;
    private MediaPlayer ringtone;
    private AudioManager audioManager;
    private Object ringFocus;
    private Vibrator vibrator;

    // UI references
    private TextView callerText;
    private TextView usernameText;
    private TextView initialText;
    private ImageView avatarView;
    private Button answerBtn;
    private Button declineBtn;
    private Button messageBtn;
    private View ringOuter;
    private View ringInner;
    private volatile boolean avatarLoaded;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        callId = getIntent().getStringExtra(CALL_ID);
        if (!AlixMessagingService.validId(callId) || CallService.isQuiet(callId)) {
            finish();
            return;
        }
        showing = new java.lang.ref.WeakReference<>(this);
        callerName = getIntent().getStringExtra(CALLER_NAME);
        if (callerName == null) callerName = getIntent().getStringExtra("caller_name");
        callerUsername = getIntent().getStringExtra(CALLER_USERNAME);
        callerAvatar = getIntent().getStringExtra(CALLER_AVATAR);
        conversationId = getIntent().getStringExtra(CONVERSATION_ID);
        callType = getIntent().getStringExtra(CALL_TYPE);
        isVideo = "video".equals(callType);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                            | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.parseColor("#F5F8FB"));
        getWindow().setNavigationBarColor(Color.parseColor("#F5F8FB"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }

        if (callerName == null || callerName.isEmpty()) {
            callerName = getString(R.string.incoming_call_unknown);
        }

        setTheme(R.style.AppTheme_NoActionBar);
        setContentView(isVideo ? R.layout.activity_incoming_call_video
                : R.layout.activity_incoming_call_voice);

        callerText = findViewById(R.id.caller_name);
        usernameText = findViewById(R.id.caller_username);
        initialText = findViewById(R.id.avatar_initial);
        avatarView = findViewById(R.id.avatar);
        answerBtn = findViewById(R.id.answer_button);
        declineBtn = findViewById(R.id.decline_button);
        messageBtn = findViewById(R.id.message_button);
        ringOuter = findViewById(R.id.ring_outer);
        ringInner = findViewById(R.id.ring_inner);

        callerText.setText(callerName);
        if (callerUsername != null && !callerUsername.isEmpty()) {
            usernameText.setText("@" + callerUsername);
            usernameText.setVisibility(View.VISIBLE);
        }
        if (initialText != null) {
            initialText.setText(initial(callerName));
        }

        if (callerAvatar != null && callerAvatar.startsWith("http")) {
            loadAvatar(callerAvatar);
        }

        if (conversationId != null && !conversationId.isEmpty()) {
            messageBtn.setVisibility(View.VISIBLE);
            messageBtn.setOnClickListener(v -> showQuickReply());
        }

        // The foreground service already rings while it listens. Only ring here
        // when this screen was opened without it (for example an FCM push),
        // otherwise two ringtones play over each other.
        if (!CallService.isRingingNow()) startRingtone();

        answerBtn.setOnClickListener(v -> joinCall());
        declineBtn.setOnClickListener(v -> declineCall());

        findViewById(android.R.id.content).setFocusableInTouchMode(true);
        findViewById(android.R.id.content).setOnKeyListener((v, key, event) -> {
            if (key == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
                declineCall();
                return true;
            }
            return false;
        });

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            setTaskDescription(new android.app.ActivityManager.TaskDescription(
                    getString(isVideo ? R.string.incoming_video_call : R.string.incoming_voice_call),
                    null,
                    Color.parseColor("#0B8F76")));
        }

        startPulse();
        startVibration();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            setTaskDescription(new android.app.ActivityManager.TaskDescription(
                    getString(isVideo ? R.string.incoming_video_call : R.string.incoming_voice_call),
                    null,
                    Color.parseColor("#0B8F76")));
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        stopRingtone();
        stopVibration();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (isFinishing() || CallService.isQuiet(callId)) {
            finish();
            return;
        }
        if (!CallService.isRingingNow() && ringtone == null) startRingtone();
        else if (ringtone != null && !ringtone.isPlaying()) ringtone.start();
        startPulse();
        startVibration();
    }

    @Override
    protected void onStop() {
        super.onStop();
        stopRingtone();
        stopVibration();
    }

    @Override
    protected void onDestroy() {
        if (showing.get() == this) showing.clear();
        stopRingtone();
        stopVibration();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        declineCall();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_CALL) {
            joinCall();
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_ENDCALL) {
            declineCall();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    // ------------------------------------------------------------ visuals

    private static String initial(String name) {
        if (name == null) return "";
        String trimmed = name.trim();
        if (trimmed.isEmpty()) return "";
        return trimmed.substring(0, 1).toUpperCase(Locale.ROOT);
    }

    /** Soft breathing rings behind the avatar, in the brand green. */
    private void startPulse() {
        if (ringOuter == null || ringInner == null) return;
        ringInner.setAlpha(0.55f);
        ringOuter.setAlpha(0.3f);
        ringInner.animate().scaleX(1.08f).scaleY(1.08f).alpha(0.7f)
                .setDuration(1100).setStartDelay(0)
                .withEndAction(() -> ringInner.animate().scaleX(1f).scaleY(1f).alpha(0.4f)
                        .setDuration(1100).start())
                .start();
        ringOuter.animate().scaleX(1.12f).scaleY(1.12f).alpha(0.55f)
                .setDuration(1400).setStartDelay(200)
                .withEndAction(() -> ringOuter.animate().scaleX(1f).scaleY(1f).alpha(0.2f)
                        .setDuration(1400).start())
                .start();
    }

    private void loadAvatar(final String urlText) {
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlText);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(6000);
                conn.setInstanceFollowRedirects(true);
                if (conn.getResponseCode() != 200) return;
                try (InputStream in = conn.getInputStream()) {
                    Bitmap bitmap = BitmapFactory.decodeStream(in);
                    if (bitmap == null) return;
                    runOnUiThread(() -> {
                        if (isFinishing() || isDestroyed()) return;
                        avatarLoaded = true;
                        avatarView.setImageBitmap(bitmap);
                        avatarView.setScaleType(ImageView.ScaleType.CENTER_CROP);
                        if (initialText != null) initialText.setVisibility(View.GONE);
                    });
                }
            } catch (Exception ignored) {
                /* keep the initials placeholder */
            } finally {
                if (conn != null) conn.disconnect();
            }
        }, "alix-avatar").start();
    }

    // ------------------------------------------------------------ actions

    /** Join the call via the normal ALIX WebView UI. */
    private void joinCall() {
        stopRingtone();
        stopVibration();
        CallService.quietIncoming(this, callId);
        startActivity(NotificationActionReceiver.answerIntent(this, callId, callType));
        finish();
    }

    /** Decline the call and dismiss the notification. */
    private void declineCall() {
        stopRingtone();
        stopVibration();
        publishCallEvent("declined");
        Toast.makeText(this, R.string.call_declined, Toast.LENGTH_SHORT).show();
        finish();
        dismissSelf();
    }

    /** Quick reply: send a message, then decline the call. */
    private void showQuickReply() {
        EditText input = new EditText(this);
        input.setHint(R.string.call_message_hint);
        input.setTextColor(Color.parseColor("#0F1E2E"));
        input.setHintTextColor(Color.parseColor("#6B7C93"));
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        input.setPadding(pad, pad / 2, pad, pad / 2);

        new AlertDialog.Builder(this)
                .setTitle(R.string.call_message)
                .setView(input)
                .setPositiveButton(R.string.call_message_send, (dialog, which) -> {
                    String text = input.getText().toString().trim();
                    if (text.isEmpty()) return;
                    sendQuickReply(text);
                    declineCall();
                })
                .setNegativeButton(R.string.call_message_cancel, null)
                .show();
    }

    private void sendQuickReply(String text) {
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                String base = "https://alix.alphaandomegacollege.org";
                URL url = new URL(base + "/api/conversations/" + conversationId + "/messages");
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("Content-Type", "application/json");
                String cookie = android.webkit.CookieManager.getInstance().getCookie(base);
                if (cookie != null) conn.setRequestProperty("Cookie", cookie);
                String body = "{\"body\":\"" + jsonEscape(text) + "\"}";
                conn.getOutputStream().write(body.getBytes("UTF-8"));
                conn.getOutputStream().close();
                if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 300) {
                    runOnUiThread(() -> Toast.makeText(this, R.string.call_message_sent, Toast.LENGTH_SHORT).show());
                }
            } catch (Exception ignored) {
                /* call is being declined anyway */
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private static String jsonEscape(String value) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"': out.append("\\\""); break;
                case '\\': out.append("\\\\"); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                default:
                    if (c < 0x20) out.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
                    else out.append(c);
            }
        }
        return out.toString();
    }

    /** Send a call event to the API (decline / answer). */
    private void publishCallEvent(String event) {
        new Thread(() -> {
            try {
                String base = "https://alix.alphaandomegacollege.org";
                URL url = new URL(base + "/api/calls/" + callId + "/" + event);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setRequestProperty("Content-Type", "application/json");
                String cookie = android.webkit.CookieManager.getInstance().getCookie(base);
                if (cookie != null) conn.setRequestProperty("Cookie", cookie);
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.getOutputStream().close();
                conn.getResponseCode();
                conn.disconnect();
            } catch (Exception ignored) {
                /* the call UI is closing anyway */
            }
        }).start();
    }

    /** Dismiss the call notification and stop the ringtone/service. */
    private void dismissSelf() {
        Intent svc = new Intent(this, CallService.class);
        svc.setAction("com.alix.app.CALL_DISMISS");
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        } catch (Exception ignored) {
            /* service already gone: nothing left to dismiss */
        }
        stopRingtone();
    }

    /** Play the ringing sound with transient audio focus. */
    private void startRingtone() {
        if (ringtone != null) return;
        try {
            audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (audioManager != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build();
                    AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                            .setAudioAttributes(attrs)
                            .setAcceptsDelayedFocusGain(false)
                            .build();
                    ringFocus = req;
                    audioManager.requestAudioFocus(req);
                } else {
                    audioManager.requestAudioFocus(null, AudioManager.STREAM_RING,
                            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
                }
            }
            ringtone = MediaPlayer.create(this,
                    android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE));
            if (ringtone != null) {
                ringtone.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
                ringtone.setLooping(true);
                ringtone.start();
            }
        } catch (Exception ignored) {
            /* if the ringtone fails, continue without sound */
        }
    }

    /** Stop the ringing sound and release audio focus. */
    private void stopRingtone() {
        if (ringtone != null) {
            try {
                ringtone.stop();
            } catch (Exception ignored) {
                /* not playing */
            }
            ringtone.release();
            ringtone = null;
        }
        if (audioManager != null) {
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
    }

    private void startVibration() {
        if (vibrator != null && vibrator.hasVibrator()) return;
        try {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            long[] pattern = {0, 600, 800};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
            } else {
                vibrator.vibrate(pattern, 0);
            }
        } catch (Exception ignored) {
            /* haptics are optional */
        }
    }

    private void stopVibration() {
        if (vibrator != null) {
            try {
                vibrator.cancel();
            } catch (Exception ignored) {
                /* ignore */
            }
            vibrator = null;
        }
    }

    // ------------------------------------------------------------ callbacks

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String action = intent.getAction();
        if ("com.alix.app.CALL_DISMISS".equals(action)) {
            declineCall();
        }
    }

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) {
            getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                            | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                            | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                            | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }
}
