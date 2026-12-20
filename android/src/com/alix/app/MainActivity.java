package com.alix.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.database.Cursor;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.provider.ContactsContract;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;

public class MainActivity extends Activity {

    private static final String SITE_HOST = "alix.alphaandomegacollege.org";
    private static final String START_URL = "https://" + SITE_HOST + "/";

    private static final int REQ_FILE = 4201;
    private static final int REQ_STORAGE = 4202;
    private static final int REQ_MEDIA = 4203;
    private static final int REQ_MEDIA_STARTUP = 4204;
    private static final int REQ_NOTIFICATIONS = 4205;
    private static final int REQ_CONTACTS = 4206;

    private static final int NAVY = 0xFF101B35;
    private static final int BLUE = 0xFF2563EB;
    private static final int GREEN = 0xFF16C784;

    private WebView web;
    private ProgressBar progress;
    private PullIndicator indicator;
    private LinearLayout errorView;
    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest pendingPermissionRequest;
    private Uri pendingCameraUri;
    private boolean loadedOnce;
    private static boolean callPermissionsAsked;
    private boolean mainFrameError;
    private int loadErrorAttempts;
    private boolean reloadScheduled;
    private long lastBackAt;
    private String downloadUrlToRetry;
    private volatile boolean inCall;
    private AudioManager callAudioManager;
    private Object callAudioFocus;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawableResource(R.color.brand_navy);
        getWindow().setStatusBarColor(NAVY);
        getWindow().setNavigationBarColor(NAVY);
        getWindow().getDecorView().setSystemUiVisibility(0);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(NAVY);

        web = new WebView(this);
        web.setBackgroundColor(NAVY);
        FrameLayout.LayoutParams webLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        root.addView(web, webLp);

        // The pull indicator is intentionally not attached: the feed reloads
        // only from its own refresh button, never from a scroll gesture.
        indicator = new PullIndicator(this);
        indicator.setAlpha(0f);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(ColorStateList.valueOf(GREEN));
        progress.setBackgroundColor(Color.TRANSPARENT);
        FrameLayout.LayoutParams prLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(2), Gravity.TOP);
        root.addView(progress, prLp);

        errorView = buildErrorView();
        root.addView(errorView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        errorView.setVisibility(View.GONE);

        setContentView(root);
        configureWebView();
        web.loadUrl(startUrl(getIntent()));
        askForCallPermissions(savedInstanceState);
    }

    // ---------------------------------------------------------------- WebView

    @SuppressWarnings("deprecation")
    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadsImagesAutomatically(true);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Lets the web app ask for push registration after a login inside the
        // WebView (which never triggers another page load).
        web.addJavascriptInterface(new Object() {
            @android.webkit.JavascriptInterface
            public void registerPush() {
                runOnUiThread(MainActivity.this::registerPushToken);
            }
        }, "AlixPush");
        // Lets Settings compare the installed build with the published one.
        web.addJavascriptInterface(new Object() {
            /** Called by the web call layer so leaving the app can collapse the
             *  video call into picture-in-picture instead of pausing it. */
            @android.webkit.JavascriptInterface
            public void setInCall(final boolean active) {
                inCall = active;
                runOnUiThread(() -> applyCallAudio(active));
            }

            /** Switch the call output between speaker and the earpiece/headset. */
            public void setSpeakerphone(final boolean on) {
                runOnUiThread(() -> setSpeakerOutput(on));
            }

            /** True while the current communication device is the speaker. */
            public boolean isSpeakerphoneOn() {
                AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                if (am == null) return false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    AudioDeviceInfo device = am.getCommunicationDevice();
                    return device != null && device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
                }
                try {
                    return am.isSpeakerphoneOn();
                } catch (Exception error) {
                    return false;
                }
            }

            @android.webkit.JavascriptInterface
            public boolean inCall() {
                return inCall;
            }

            @android.webkit.JavascriptInterface
            public String versionName() {
                try {
                    return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
                } catch (Exception error) {
                    return "";
                }
            }

            @android.webkit.JavascriptInterface
            public int versionCode() {
                try {
                    android.content.pm.PackageInfo info =
                            getPackageManager().getPackageInfo(getPackageName(), 0);
                    return Build.VERSION.SDK_INT >= 28
                            ? (int) info.getLongVersionCode()
                            : info.versionCode;
                } catch (Exception error) {
                    return 0;
                }
            }
            @android.webkit.JavascriptInterface
            public void openExternal(final String url) {
                runOnUiThread(() -> {
                    try { startExternal(Uri.parse(url)); } catch (Exception ignored) {}
                });
            }

            @android.webkit.JavascriptInterface
            public void shareText(final String text) {
                runOnUiThread(() -> {
                    try {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("text/plain");
                        send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                        startActivity(Intent.createChooser(send, "Share via"));
                    } catch (Exception ignored) {}
                });
            }
        }, "AlixApp");
        // Phone contacts bridge for the Contacts page. Contacts are read only
        // after the user taps "Allow contacts" and the Android permission is granted.
        web.addJavascriptInterface(new Object() {
            @android.webkit.JavascriptInterface
            public void requestContacts() {
                runOnUiThread(MainActivity.this::requestContactsAccess);
            }
        }, "AlixContactsBridge");
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " ALIXApp/1.0");
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        // No overscroll glow/pull feedback; it looked like a loading spinner.
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= 21) {
            cm.setAcceptThirdPartyCookies(web, true);
            CookieManager.setAcceptFileSchemeCookies(true);
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUri(request.getUrl());
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                mainFrameError = false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
            // Register this device for background push once the page (and its
            // session cookie) exists. Safe to call on every page load; the
            // server upserts by token.
            registerPushToken();
                if (!loadedOnce) CallService.ensure(MainActivity.this);
                loadedOnce = true;
                progress.setVisibility(View.GONE);
                if (!mainFrameError && url != null && url.startsWith("http")) {
                    loadErrorAttempts = 0;
                    hideError();
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError err) {
                if (!request.isForMainFrame()) return;
                // Aborted navigations (SPA route changes, cancelled redirects) and
                // unknown transient errors are not real network failures; showing
                // the error screen for them looked like "can't reach ALIX" on
                // perfectly good pages.
                int code = err.getErrorCode();
                String desc = String.valueOf(err.getDescription());
                if (code == WebViewClient.ERROR_UNKNOWN || desc.contains("ERR_ABORTED")) return;
                handleLoadFailure();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request,
                                            WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 500) {
                    handleLoadFailure();
                }
            }

            /**
             * Android can kill the WebView renderer when memory is low. Without
             * this override the whole app process stops with "ALIX keeps
             * stopping". Detach the dead WebView and rebuild the screen instead.
             */
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                try {
                    if (web != null) {
                        ViewGroup parent = (ViewGroup) web.getParent();
                        if (parent != null) parent.removeView(web);
                        web.setWebChromeClient(null);
                        web.destroy();
                    }
                } catch (Exception ignored) {
                }
                web = null;
                if (!isFinishing() && !isDestroyed()) {
                    try {
                        recreate();
                    } catch (Exception ignored) {
                        finish();
                    }
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progress.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
                progress.setProgress(newProgress);
            }

            /**
             * WebRTC inside the WebView asks the app for camera/mic access here;
             * without this grant getUserMedia() fails and calls cannot start.
             */
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean needsCamera = false;
                    boolean needsMic = false;
                    for (String resource : request.getResources()) {
                        if ("android.webkit.resource.VIDEO_CAPTURE".equals(resource)) needsCamera = true;
                        if ("android.webkit.resource.AUDIO_CAPTURE".equals(resource)) needsMic = true;
                    }
                    if ((needsCamera && !granted(android.Manifest.permission.CAMERA))
                            || (needsMic && !granted(android.Manifest.permission.RECORD_AUDIO))) {
                        pendingPermissionRequest = request;
                        java.util.List<String> wanted = new java.util.ArrayList<>();
                        if (needsCamera) wanted.add(android.Manifest.permission.CAMERA);
                        if (needsMic) wanted.add(android.Manifest.permission.RECORD_AUDIO);
                        requestPermissions(wanted.toArray(new String[0]), REQ_MEDIA);
                        return;
                    }
                    request.grant(cleanResources(request.getResources()));
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileCallback != null) {
                    fileCallback.onReceiveValue(null);
                    fileCallback = null;
                }
                fileCallback = callback;
                try {
                    startActivityForResult(buildFileChooser(params), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                }
                return true;
            }

            @Override
            public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setCancelable(false)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setCancelable(false)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String defaultValue,
                                      final JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                input.setText(defaultValue);
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setView(input)
                        .setCancelable(false)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm(input.getText().toString()))
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .show();
                return true;
            }
        });

        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimeType, long contentLength) {
                startDownload(url, userAgent, contentDisposition, mimeType);
            }
        });

        web.setOnLongClickListener(v -> false);
    }

    private void startDownload(String url, String userAgent, String disposition, String mime) {
        if (!url.startsWith("http")) {
            if (url.startsWith("blob:") || url.startsWith("data:")) {
                toast("Opening this file in the browser instead");
                startExternal(Uri.parse(url));
            }
            return;
        }
        if (Build.VERSION.SDK_INT < 29
                && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                != PackageManager.PERMISSION_GRANTED) {
            downloadUrlToRetry = url;
            requestPermissions(new String[]{android.Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_STORAGE);
            return;
        }
        try {
            String name = URLUtil.guessFileName(url, disposition, mime);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            String cookies = CookieManager.getInstance().getCookie(url);
            if (cookies != null) req.addRequestHeader("Cookie", cookies);
            if (userAgent != null) req.addRequestHeader("User-Agent", userAgent);
            req.setMimeType(mime);
            req.setTitle(name);
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
            ((DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(req);
            toast("Downloading \u201c" + name + "\u201d to Downloads");
        } catch (Exception e) {
            toast("Could not start that download");
        }
    }

    /**
     * Camera and microphone are asked for up front on first launch, so the
     * system prompts appear once instead of interrupting the first call. Both
     * are optional: denying them only limits calls to what the phone allows.
     */
    private void askForCallPermissions(Bundle savedInstanceState) {
        if (savedInstanceState == null && !callPermissionsAsked) {
            callPermissionsAsked = true;
            web.postDelayed(this::requestCallPermissions, 1200);
            return;
        }
        requestCallPermissions();
    }

    private void requestCallPermissions() {
        java.util.List<String> wanted = new java.util.ArrayList<>();
        if (!granted(android.Manifest.permission.CAMERA)) wanted.add(android.Manifest.permission.CAMERA);
        if (!granted(android.Manifest.permission.RECORD_AUDIO)) wanted.add(android.Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 33 && !granted("android.permission.POST_NOTIFICATIONS")) {
            wanted.add("android.permission.POST_NOTIFICATIONS");
        }
        if (wanted.isEmpty()) return;
        try {
            requestPermissions(wanted.toArray(new String[0]), REQ_MEDIA_STARTUP);
        } catch (RuntimeException ignored) {
            /* activity not attached yet; the call itself will ask again */
        }
    }

    private boolean granted(String permission) {
        return checkSelfPermission(permission) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    /** Only the resources WebView understands: grants fail on anything else. */
    private String[] cleanResources(String[] resources) {
        java.util.List<String> kept = new java.util.ArrayList<>();
        for (String resource : resources) {
            if ("android.webkit.resource.AUDIO_CAPTURE".equals(resource)
                    || "android.webkit.resource.VIDEO_CAPTURE".equals(resource)) {
                kept.add(resource);
            }
        }
        return kept.toArray(new String[0]);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == REQ_MEDIA) {
            if (pendingPermissionRequest != null) {
                boolean ok = results.length > 0;
                for (int result : results) {
                    if (result != android.content.pm.PackageManager.PERMISSION_GRANTED) ok = false;
                }
                if (ok) pendingPermissionRequest.grant(cleanResources(pendingPermissionRequest.getResources()));
                else pendingPermissionRequest.deny();
                pendingPermissionRequest = null;
            }
        }
        if (req == REQ_MEDIA_STARTUP || req == REQ_NOTIFICATIONS) {
            boolean camera = granted(android.Manifest.permission.CAMERA);
            boolean mic = granted(android.Manifest.permission.RECORD_AUDIO);
            if (!camera || !mic) {
                toast("Calls need camera and microphone — enable them in Settings > ALIX");
            }
            if (Build.VERSION.SDK_INT >= 33 && !granted("android.permission.POST_NOTIFICATIONS")) {
                toast("Allow notifications so incoming calls can ring you");
            }
            CallService.ensure(this);
        }
        if (req == REQ_STORAGE) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                if (downloadUrlToRetry != null) startDownload(downloadUrlToRetry, null, null, null);
            } else {
                toast("Allow file access to save downloads");
            }
            downloadUrlToRetry = null;
        }
        if (req == REQ_CONTACTS) {
            boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) {
                readContactsAndDeliver();
            } else {
                deliverContactsResult("{\"ok\":false,\"error\":\"denied\"}");
            }
        }
    }

    // ------------------------------------------------------------- contacts bridge

    private void requestContactsAccess() {
        if (granted(android.Manifest.permission.READ_CONTACTS)) {
            readContactsAndDeliver();
            return;
        }
        try {
            requestPermissions(new String[]{android.Manifest.permission.READ_CONTACTS}, REQ_CONTACTS);
        } catch (RuntimeException ignored) {
            deliverContactsResult("{\"ok\":false,\"error\":\"error\"}");
        }
    }

    private void deliverContactsResult(final String json) {
        if (web == null) return;
        runOnUiThread(() -> {
            if (web == null) return;
            try {
                String quoted = org.json.JSONObject.quote(json == null ? "{}" : json);
                web.evaluateJavascript("window.AlixContactsCallback && window.AlixContactsCallback(" + quoted + ")", null);
            } catch (Exception ignored) {}
        });
    }

    private void readContactsAndDeliver() {
        new Thread(() -> {
            org.json.JSONArray contacts = new org.json.JSONArray();
            Cursor cursor = null;
            try {
                String[] projection = new String[]{
                        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                        ContactsContract.CommonDataKinds.Phone.NUMBER
                };
                cursor = getContentResolver().query(
                        ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                        projection, null, null,
                        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC");
                if (cursor != null) {
                    int nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME);
                    int numIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);
                    java.util.LinkedHashMap<String, org.json.JSONObject> byKey = new java.util.LinkedHashMap<>();
                    int count = 0;
                    while (cursor.moveToNext() && count < 3000) {
                        String name = nameIdx >= 0 ? cursor.getString(nameIdx) : "";
                        String number = numIdx >= 0 ? cursor.getString(numIdx) : "";
                        if (number == null || number.trim().isEmpty()) continue;
                        String key = (name == null ? "" : name.trim()) + "|" + number.trim();
                        org.json.JSONObject obj = byKey.get(key);
                        if (obj == null) {
                            obj = new org.json.JSONObject();
                            obj.put("name", name == null ? "" : name);
                            obj.put("phones", new org.json.JSONArray());
                            byKey.put(key, obj);
                        }
                        obj.getJSONArray("phones").put(number);
                        count++;
                    }
                    for (org.json.JSONObject obj : byKey.values()) contacts.put(obj);
                }
                org.json.JSONObject result = new org.json.JSONObject();
                result.put("ok", true);
                result.put("contacts", contacts);
                deliverContactsResult(result.toString());
            } catch (Exception e) {
                deliverContactsResult("{\"ok\":false,\"error\":\"error\"}");
            } finally {
                if (cursor != null) {
                    try { cursor.close(); } catch (Exception ignored) {}
                }
            }
        }).start();
    }

    private Intent buildFileChooser(WebChromeClient.FileChooserParams params) {
        boolean imagesOnly = true;
        boolean allowMultiple = false;
        if (params != null) {
            allowMultiple = params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
            String[] types = params.getAcceptTypes();
            if (types != null) {
                for (String t : types) {
                    if (t == null || t.trim().isEmpty()) continue;
                    if (!t.contains("image")) imagesOnly = false;
                }
            }
        }

        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType(imagesOnly ? "image/*" : "*/*");
        if (allowMultiple) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);

        Intent chooser = Intent.createChooser(pick, "Choose file");
        Intent camera = null;
        if (imagesOnly) {
            Intent capture = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
            if (capture.resolveActivity(getPackageManager()) != null) {
                File f = new File(FileShareProvider.captureDir(this),
                        "cap_" + System.currentTimeMillis() + ".jpg");
                pendingCameraUri = FileShareProvider.uriFor(f.getName());
                capture.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, pendingCameraUri);
                capture.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                camera = capture;
            }
        }
        if (camera != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        return chooser;
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE) return;
        Uri[] result = res == RESULT_OK ? resolvePickedUris(data) : null;
        pendingCameraUri = null;
        if (fileCallback != null) {
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    private Uri[] resolvePickedUris(Intent data) {
        // Camera apps that ignore EXTRA_OUTPUT hand back a thumbnail bitmap instead.
        if (data != null && data.getExtras() != null
                && data.getExtras().get("data") instanceof android.graphics.Bitmap) {
            android.graphics.Bitmap bmp = (android.graphics.Bitmap) data.getExtras().get("data");
            try {
                File out = new File(FileShareProvider.captureDir(this),
                        "cap_" + System.currentTimeMillis() + ".jpg");
                java.io.FileOutputStream fos = new java.io.FileOutputStream(out);
                bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 92, fos);
                fos.close();
                return new Uri[]{FileShareProvider.uriFor(out.getName())};
            } catch (Exception ignored) {
                return null;
            }
        }
        if (data != null && data.getClipData() != null) {
            int n = data.getClipData().getItemCount();
            Uri[] uris = new Uri[n];
            for (int i = 0; i < n; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
            return uris;
        }
        if (data != null && data.getData() != null) {
            return new Uri[]{data.getData()};
        }
        if (pendingCameraUri != null) {
            File captured = new File(FileShareProvider.captureDir(this),
                    pendingCameraUri.getLastPathSegment());
            if (captured.length() > 0) return new Uri[]{pendingCameraUri};
        }
        return null;
    }

    // --------------------------------------------------------------- navigation

    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        if (scheme.equals("http") || scheme.equals("https")) {
            String host = uri.getHost() == null ? "" : uri.getHost();
            if (host.equalsIgnoreCase(SITE_HOST)) return false;
            startExternal(uri);
            return true;
        }
        if (scheme.equals("mailto") || scheme.equals("tel") || scheme.equals("sms")
                || scheme.equals("whatsapp") || scheme.equals("intent")
                || scheme.equals("market") || scheme.equals("geo")) {
            startExternal(uri);
            return true;
        }
        // alix:// or unknown schemes: let the site decide
        return !scheme.isEmpty() && !scheme.equals("about") && !scheme.equals("javascript");
    }

    private void startExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            toast("No app can open that link");
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            onBackPressed();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            finish();
            return;
        }
        if (errorView.getVisibility() == View.VISIBLE) {
            hideError();
            web.loadUrl(START_URL);
            return;
        }
        if (web.canGoBack()) {
            web.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackAt < 2000) {
            finish();
        } else {
            lastBackAt = now;
            toast("Press back again to exit ALIX");
        }
    }

    /** Deep links from notifications open the matching screen, even on cold start. */
    private String startUrl(Intent intent) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri == null || uri.getHost() == null || !uri.getHost().equalsIgnoreCase(SITE_HOST)) {
            return START_URL;
        }
        String path = uri.getEncodedPath() == null ? "/" : uri.getEncodedPath();
        if (uri.getEncodedQuery() != null) path += "?" + uri.getEncodedQuery();
        return "https://" + SITE_HOST + path;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent == null || intent.getData() == null) return;
        Uri uri = intent.getData();
        if (uri.getHost() != null && uri.getHost().equalsIgnoreCase(SITE_HOST)) {
            String path = uri.getEncodedPath() == null ? "/" : uri.getEncodedPath();
            if (uri.getEncodedQuery() != null) path += "?" + uri.getEncodedQuery();
            // Stay in the loaded app; a fresh loadUrl would restart it.
            final String target = path.replace("'", "\\'");
            if (loadedOnce) {
                web.evaluateJavascript(
                        "window.AlixNav ? window.AlixNav('" + target + "') : (location.href = '" + target + "')",
                        null);
            } else {
                web.loadUrl("https://" + SITE_HOST + path);
            }
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        try { CookieManager.getInstance().flush(); } catch (Exception ignored) {}
        // Stop WebView timers and media while the app is in the background so
        // the renderer is not killed for using memory or CPU. Calls keep their
        // audio route through the foreground service.
        if (!inCall && web != null) {
            try { web.onPause(); web.pauseTimers(); } catch (Exception ignored) {}
        }
    }

    /** Collapse an active video call into picture-in-picture on home/recents. */
    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        enterCallPip();
    }

    private void enterCallPip() {
        if (!inCall || Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return;
        if (isInPictureInPictureMode()) return;
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                // Android 7 supports PiP without parameters on compatible devices.
                if (getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE)) {
                    enterPictureInPictureMode();
                }
                return;
            }
            android.app.PictureInPictureParams.Builder params =
                    new android.app.PictureInPictureParams.Builder();
            params.setAspectRatio(new android.util.Rational(9, 16));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                // Auto-enter is API 31+; older versions still enter here, just
                // when the user leaves the app.
                params.setAutoEnterEnabled(true);
            }
            enterPictureInPictureMode(params.build());
        } catch (RuntimeException ignored) {
            /* device without PiP support: stay in the app */
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            try { web.resumeTimers(); web.onResume(); } catch (Exception ignored) {}
        }
        if (inCall) applyCallAudio(true);
        // Re-arm ringing after the app comes back from the background.
        if (loadedOnce) {
            CallService.ensure(this);
            registerPushToken();
        }
    }

    /** Fetch the FCM token and hand it to the registration retry loop. */
    private void registerPushToken() {
        try {
            com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(token -> AlixMessagingService.registerToken(MainActivity.this, token))
                .addOnFailureListener(error -> { /* retry on the next page load */ });
        } catch (Exception ignored) {
            /* Firebase not available on this build: in-app calls still work */
        }
    }

    @Override
    protected void onDestroy() {
        try {
            if (web != null) {
                web.setWebChromeClient(null);
                web.setWebViewClient(new WebViewClient());
                web.destroy();
            }
        } catch (Exception ignored) {}
        web = null;
        applyCallAudio(false);
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) getWindow().setStatusBarColor(NAVY);
    }

    // -------------------------------------------------------------- pull to refresh

    private float pullStartY;
    private boolean pulling;
    private long lastPullReloadAt;
    private static final long PULL_RELOAD_COOLDOWN_MS = 8000L;

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        // Scrolling must never show a refresh indicator or reload: the feed has
        // its own reload button.
        if (true) return super.dispatchTouchEvent(ev);
        if (web == null || errorView.getVisibility() == View.VISIBLE) return super.dispatchTouchEvent(ev);
        switch (ev.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                pullStartY = ev.getY();
                pulling = false;
                break;
            case MotionEvent.ACTION_MOVE:
                if (indicator.isSpinning() || ev.getPointerCount() > 1) break;
                // Pull-to-refresh is a home-only gesture; other pages must not reload.
                if (!isHomePage()) break;
                float dy = ev.getY() - pullStartY;
                if (dy > dp(10) && !web.canScrollVertically(-1)) {
                    pulling = true;
                    // A longer, deliberate pull: the old 110dp trigger fired
                    // during ordinary scrolling and reloaded the feed by accident.
                    float max = dp(200);
                    float p = Math.min(1f, (dy - dp(10)) / max);
                    indicator.setPull(p);
                    indicator.setAlpha(Math.min(1f, p * 3f));
                } else if (dy < 0 && pulling) {
                    pulling = false;
                    indicator.setAlpha(0f);
                    indicator.setPull(0f);
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                if (pulling) {
                    pulling = false;
                    // Never reload on a scroll gesture. The feed refreshes itself
                    // and this misfired during ordinary scrolling, making the app
                    // look like it restarted mid-scroll.
                    indicator.animate().alpha(0f).setDuration(140).start();
                    indicator.setPull(0f);
                }
                break;
        }
        return super.dispatchTouchEvent(ev);
    }

    /** True only on the home feed ("/"), where pull-to-refresh is allowed. */
    private boolean isHomePage() {
        String url = web == null ? null : web.getUrl();
        if (url == null) return false;
        try {
            String path = Uri.parse(url).getPath();
            return path == null || path.isEmpty() || path.equals("/");
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------ error UI

    private LinearLayout buildErrorView() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(NAVY);
        box.setPadding(dp(32), dp(32), dp(32), dp(32));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(dp(84), dp(84));
        logoLp.bottomMargin = dp(22);
        box.addView(logo, logoLp);

        TextView title = new TextView(this);
        title.setText("Can\u2019t reach ALIX");
        title.setTextColor(Color.WHITE);
        title.setTextSize(21);
        title.setGravity(Gravity.CENTER);
        box.addView(title);

        TextView body = new TextView(this);
        body.setText("Check your internet connection and try again.");
        body.setTextColor(0xFF9AA4BF);
        body.setTextSize(14);
        body.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams bodyLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bodyLp.topMargin = dp(8);
        bodyLp.bottomMargin = dp(24);
        box.addView(body, bodyLp);

        Button retry = new Button(this);
        retry.setText("Try again");
        retry.setAllCaps(false);
        retry.setTextSize(15);
        retry.setTextColor(Color.WHITE);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(GREEN);
        bg.setCornerRadius(dp(26));
        retry.setBackground(bg);
        retry.setPadding(dp(28), dp(12), dp(28), dp(12));
        retry.setOnClickListener(v -> {
            hideError();
            indicator.startSpin();
            indicator.setAlpha(1f);
            web.loadUrl(START_URL);
        });
        box.addView(retry, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        Button browser = new Button(this);
        browser.setText("Open in browser");
        browser.setAllCaps(false);
        browser.setTextColor(0xFF48E0B0);
        browser.setTextSize(14);
        browser.setBackground(null);
        browser.setOnClickListener(v -> startExternal(Uri.parse(START_URL)));
        LinearLayout.LayoutParams browserLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        browserLp.topMargin = dp(10);
        box.addView(browser, browserLp);

        return box;
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            NetworkInfo info = cm == null ? null : cm.getActiveNetworkInfo();
            return info != null && info.isConnected();
        } catch (Exception e) {
            return true;
        }
    }

    /**
     * Never reload automatically. WebView reports main-frame errors for
     * cancelled navigations and flaky subresources too, and each retry showed
     * the startup screen mid-scroll. Only a genuinely offline device gets the
     * error screen; everything else is left alone so the app keeps its state.
     */
    private void handleLoadFailure() {
        mainFrameError = true;
        loadErrorAttempts += 1;
        if (!isOnline()) showError();
    }

    private void showError() {
        if (errorView.getVisibility() == View.VISIBLE) return;
        errorView.setAlpha(0f);
        errorView.setVisibility(View.VISIBLE);
        errorView.animate().alpha(1f).setDuration(180).start();
    }

    private void hideError() {
        if (errorView.getVisibility() == View.VISIBLE) {
            errorView.animate().alpha(0f).setDuration(140).withEndAction(() -> {
                errorView.setVisibility(View.GONE);
                errorView.setAlpha(1f);
            }).start();
        }
    }

    // ------------------------------------------------------------------ helpers

    private int dp(float v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    /** Small arc spinner used for pull-to-refresh. */
    private static class PullIndicator extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF oval = new RectF();
        private float pull;
        private float rotation;
        private boolean spinning;
        private final android.animation.ValueAnimator animator;

        PullIndicator(Context ctx) {
            super(ctx);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(3f * ctx.getResources().getDisplayMetrics().density);
            paint.setColor(GREEN);
            paint.setStrokeCap(Paint.Cap.ROUND);
            animator = android.animation.ValueAnimator.ofFloat(0f, 360f);
            animator.setDuration(900);
            animator.setRepeatCount(android.animation.ValueAnimator.INFINITE);
            animator.addUpdateListener(a -> {
                rotation = (float) a.getAnimatedValue();
                invalidate();
            });
        }

        void setPull(float p) {
            pull = p;
            invalidate();
        }

        float getPull() {
            return pull;
        }

        boolean isSpinning() {
            return spinning;
        }

        void startSpin() {
            spinning = true;
            if (!animator.isStarted()) animator.start();
            invalidate();
        }

        void stopSpin() {
            spinning = false;
            animator.cancel();
            animate().alpha(0f).setDuration(160).start();
            invalidate();
        }

        @Override
        protected void onDraw(Canvas c) {
            float pad = paint.getStrokeWidth();
            oval.set(pad, pad, getWidth() - pad, getHeight() - pad);
            c.save();
            c.rotate(rotation, getWidth() / 2f, getHeight() / 2f);
            c.drawArc(oval, -90f, Math.max(20f, 340f * Math.min(1f, pull)), false, paint);
            c.restore();
        }
    }

    // ------------------------------------------------------------- call audio

    /** Set the audio mode and focus for an active call, and restore on leave. */
    @SuppressWarnings("deprecation")
    private void applyCallAudio(boolean active) {
        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (am == null) return;
        callAudioManager = am;
        try {
            if (active) {
                am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    if (callAudioFocus == null) {
                        AudioAttributes attrs = new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                .build();
                        AudioFocusRequest req = new AudioFocusRequest.Builder(
                                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                                .setAudioAttributes(attrs)
                                .setAcceptsDelayedFocusGain(false)
                                .build();
                        callAudioFocus = req;
                        am.requestAudioFocus(req);
                    }
                } else {
                    am.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL,
                            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
                }
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } else {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    am.clearCommunicationDevice();
                } else {
                    am.setSpeakerphoneOn(false);
                }
                am.setMode(AudioManager.MODE_NORMAL);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                        && callAudioFocus instanceof AudioFocusRequest) {
                    am.abandonAudioFocusRequest((AudioFocusRequest) callAudioFocus);
                } else {
                    am.abandonAudioFocus(null);
                }
                callAudioFocus = null;
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        } catch (Exception ignored) {
            /* audio routing is best effort */
        }
    }

    @SuppressWarnings("deprecation")
    private void setSpeakerOutput(boolean on) {
        AudioManager am = callAudioManager != null
                ? callAudioManager
                : (AudioManager) getSystemService(AUDIO_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (on) {
                    AudioDeviceInfo speaker = null;
                    for (AudioDeviceInfo device : am.getAvailableCommunicationDevices()) {
                        if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                            speaker = device;
                            break;
                        }
                    }
                    if (speaker != null) am.setCommunicationDevice(speaker);
                } else {
                    am.clearCommunicationDevice();
                }
            } else {
                am.setSpeakerphoneOn(on);
            }
        } catch (Exception ignored) {
            /* audio routing is best effort */
        }
    }
}
