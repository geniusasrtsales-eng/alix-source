# ALIX live app — Phase 1 audit (2026-11-30)

Scope: the **live** application only.

| Layer | Location | What it is |
|---|---|---|
| Web app | `frontend-deployed/public` | Live bundle `assets/index-ALIX.js` (1,007,354 B, minified, no source), `index-BxDBDGEl.css`, patch scripts `alix-thumbs.js` / `alix-calls.js`, `alix-features.js` (+ source `features/alix-features.jsx`) |
| Edge worker | `frontend-deployed/_worker.js` | Serves assets, proxies `/api` + `/media` via the `API` service binding, `/create` → `/create-studio`, `/download` 301 |
| API | `worker-source/src` (deployed `alix-api`, `alix-db`) | Hono routes, D1, R2 (`alix-media`), Durable Objects `MessengerRoom` / `PresenceHub` / `RateLimiter`, KV `CACHE` |
| Android | `android/` | WebView wrapper (`MainActivity`), polling `CallService`, native `IncomingCallActivity`, built with aapt2 + javac + d8 (no Gradle) |

## Area-by-area status

### 1. Background push notifications — **not implemented**
- No Firebase anywhere: no SDK dependency, no `google-services.json`, no `FirebaseMessagingService`, no token registration, no device table.
- `CallService` is a `dataSync` foreground service that **polls** the API (`poll` / `pollMessages` in `CallService.java`) and posts notifications from that poll. That is why notifications/calls die when the app is swiped away, force-stopped, or the phone reboots.
- Backend has no `devices` table and no FCM sender; `services/email.ts` exists, push does not.

### 2. Incoming calls — partially working, web-only path
- `CallService.handleResult()` rings when the polled call is `status = ringing` with `callerId != me`, then shows a full-screen-intent notification.
- `IncomingCallActivity` provides the native UI (avatar, name, username, answer/decline, ringtone, vibration, lock-screen flags).
- Without FCM there is nothing to wake the device, so the ring only happens while the polling service survives.

### 3. Typing indicators — **absent from the live frontend**
- Zero occurrences of `typing` / `is_typing` in `index-ALIX.js`, so no typing UI ships today.
- Backend support already exists: `durable-objects/messenger.ts` relays `{type:'typing', conversationId, userId, typing}` and `realtime/publish.ts` lists `typing` as an event type. The missing half is the client.

### 4. Reels — layout lives inside the minified bundle
- `/api/reels` is live and returns data (200). Layout/positioning classes are inside `index-ALIX.js`; refinements must be additive CSS/JS patches unless the bundle source is obtained.

### 5. Navigation / Settings overlap
- Bundle CSS (`index-BxDBDGEl.css`) is Tailwind-based with `--surface` / `--border` / `--text-muted` tokens; the bottom bar is fixed with no shared content-offset layer.
- Cannot be assessed visually yet: every authenticated screen needs a login I do not have.

## Defects found and fixed in source this pass

1. **`IncomingCallActivity` did not compile** — `Build.VERSION_CODES.UPSIDE_DOWN_CAKET` (typo, 2 sites).
2. **`IncomingCallActivity` used `ActivityCompat`** with no androidx dependency in this aapt2/javac build — block removed.
3. **Dismiss never reached the service** — `sendBroadcast(Intent(this, CallService.class))`: broadcasts are not delivered to a Service component, so `dismissSelf()` was a no-op.
4. **`CallService` ignored the dismiss command** — `onStartCommand` never read the action, so even a correct start request would not stop the ringtone or clear the notification.
5. **Manifest declared `com.alix.app.NotificationActionReceiver`, which did not exist** — any broadcast to it would have thrown at delivery time.

## Blocked on external configuration (cannot be fabricated)

- **Firebase project**: `google-services.json` (Android), server service-account JSON for FCM HTTP v1, and the AARs for `firebase-messaging` (this build has no Gradle/Maven resolution).
- **Android SDK**: `/tmp/androidsdk` is absent, so `android/build.sh` cannot run here — Java changes above are source-reviewed, not compiled.
- **Live login**: no working live credentials, so authenticated screens (feed, chat, reels, settings) cannot be inspected or screenshot-verified.
