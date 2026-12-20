<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:79c003b82115d21b03ca97855e308a235aaaad6b0885e4b3bfb442997159a6a2 -->

# Validating the current ALIX release

The current web Worker and its assets live in `worker-deployed/`. The older mirror in `frontend-deployed/` is missing newer controls and services. Running `python3 scripts/alix-rebuild/bake-layers.py` now writes a historical comparison build to a temporary directory only.

From the repository root with Node 24 and FFmpeg:

```sh
npm ci --prefix tests
npm test --prefix tests
DRY_RUN=1 bash android/deploy.sh
DRY_RUN=1 TARGET=app bash android/deploy.sh
```

These are local checks. The test schema is a disposable subset, not a D1 migration. The Android script compares the packaged APK with the versioned file in android/dist before staging it. The web Worker requires the separate alix-api service (bundle in worker-source/index.js); deploying the web Worker alone will not update that API. Verify the live schema, API bindings, signing keys, and service credentials before staging a release. Check a preview with two test accounts before routing traffic.



<!-- /coderabbit-ai-generated:v1 -->## Current production version

- Version: `96296a4e-ea1d-4d07-825b-0668905f6a39` (2026-12-11 10:15 UTC)
- Previous: `d118387b-9cee-48a6-9210-32b56d6a1a6f`

### This version — update checker + download page

- The update checker (`alix-updates.js`) now also detects a newer web build by
  comparing `index-ALIX.js?v=N` in the page with the published `index.html`.
  Settings → About offers "Refresh now" when one is ready, and a one-time
  in-app card announces it. Native builds still compare `version.json`.
- `/download/` is back to the full showcase page (poster artwork, install
  steps, size/version from `version.json`) instead of the stripped dark card.
  The page reads the version, build number and APK URL from
  `/download/version.json`, so publishing a new APK only requires replacing the
  file and that JSON.
- Android project updated to versionCode 16 / 1.1.14. The signed APK is live
  at `/download/alix-1.1.14.apk` (SHA-256
  `4139e0ae3e6df08fabb8b652d34cd653c8171590db399b8cc6b56deff3c4eb38`). 1.1.14
  replaces the CallStyle notification with one plain call card whose three
  actions (Decline / Mute / Answer) share the row evenly, so the middle button
  is no longer clipped; both the polling service and the FCM handler use the
  same builder and notification id. Web calls (`alix-calls.js` v44) prefetch
  TURN credentials while ringing, reuse the track list from the ring / answer
  / accept payloads, and reuse the 600ms state-poll payload for subscribing
  instead of a second `GET /api/calls/:id`. Pre-creating the peer connections
  during ringing was removed after it left one side publishing an unreachable
  stream on WebView; subscriptions are now keyed by track name *and* publisher
  session, and a muted/ended remote audio track forces the receive side to
  rebuild so a rebuilt publisher cannot leave one person silent. In the two-account browser test the receiver
  reached live audio in 5.5s (from 9.5s) and the caller in 3.4s (from 7.6s);
  the rest of the delay is backend request time (0.5–2.6s per API call).
- 1.1.13 details: Android project updated to versionCode 15 / 1.1.13. The signed APK is live
  at `/download/alix-1.1.13.apk` (SHA-256
  `e987638eee15fdb294fab0d7d40d24fc6a098cf6c84d186942fe2245eb398390`,
  minSdk 24 / target 34) and `version.json` advertises it. 1.1.13 fixes the
  notification Answer button (it now POSTs `/answer` before opening the app),
  wakes/turns on the screen for incoming calls, removes duplicate
  Answer/Decline actions from CallStyle notifications, and fixes a crash when
  the incoming-call screen was opened without a call type.
- Web calls 1.1.13-era bundle: SFU sessions that sat unnegotiated during a long
  ring are no longer reused (`alix-calls.js` v40). The receiver also resumes
  straight into an accepted call from the notification deep link instead of
  showing a stale "Calling…" overlay.
- Signing caveat: the original release keystore was not in the `/source`
  bundle, so this build was signed with a newly generated key. Android will
  refuse to install it over an existing 1.1.11 install until that app is
  uninstalled. Rebuilding with the original keystore is required for in-place
  updates; the build recipe is: SDK at `/tmp/android-sdk`, Gradle 8.7,
  `gradle assembleRelease` (keystore path `android/alix-release.keystore`).

### This version — call reliability + voice notes

- Chat/voice notes: `api.send()` no longer posts `clientId: null`. The message
  schema rejects null with 422, so every voice note uploaded successfully and
  then failed to post ("Upload failed"). Attachments and voice notes now send.
- Calls: the API exposes `GET /api/calls/ice`, minting short-lived Cloudflare
  TURN credentials (`CALLS_TURN_KEY_ID` / `CALLS_TURN_KEY_SECRET`). The client
  loads them before creating either peer connection, so two mobile networks
  behind symmetric NAT get a relay path instead of silence.
- ICE gathering now waits for a relay candidate (up to 2.5s) instead of
  stopping at the first STUN candidate after 1s.
- "Connected" is only shown after the other side's audio track actually
  arrives; until then the call shows "Connecting… / Joining audio…".
- Android shell hook: `AlixApp.setInCall(true/false)` so the native app can
  enter picture-in-picture when a video call is live.
- Android source (from `/source`): new `NotificationActionReceiver`
  (Answer/Decline/Mute), call-style notifications with actions and full-screen
  intent, incoming-call screen no longer crashes by re-typing its window, and
  the foreground service declares `dataSync` on Android 14+.
- API worker bindings after deploy: 19 (all previous 17 plus the two TURN
  secrets); auth and media uploads verified unchanged.

### Previous version (a4781880-c419-4440-8184-36d149a803c9)
- Previous: `04391b32-c24b-4b44-bfcf-1df0dab1bec1`
- Previous live version for rollback: `f4494538-fef8-4e81-a905-3262c4472112`
  (and `7c6e2eb7-4af9-49b6-990d-c5285803aeac` before that)

### This version — Calls page

- `/calls/` is a standalone branded call log (`calls/index.html` +
  `assets/alix-calls-page.js`), reached from the phone icon in the Messages
  header. Grouped Today / Yesterday / This week / Earlier, search, filters
  (All · Incoming · Outgoing · Missed), skeleton loading, cached first paint,
  empty state, light/dark and reduced-motion support.
- Tapping a row opens details (date, start time, result, duration) with Audio,
  Video, Message, Profile and Delete actions. A call-back reuses
  `AlixCalls.start(conversationId, type)` so no media session is duplicated.
- `DELETE /api/calls/history/:id` removes one entry from the caller's own
  history (refused while the call is still ringing/active);
  `DELETE /api/calls/history` clears all finished entries. Messages and active
  calls are untouched. Both verified on production.

### Calls fixes (04391b32)

- Calls: ending a call from the incoming side now ends it for the other
  participant too (the API closed the call only when nobody was left joined);
  a second call while someone is ringing/active is refused with
  "X is on another call" instead of ringing over the top; recent calls are in
  Messages → phone icon (GET /api/calls/history), with call-back buttons.
- Sound engine (`assets/alix-sound.js`, baked): one WebAudio engine for chat,
  recording, notifications, interactions, calls and navigation. No audio
  before the first gesture, no sound while the tab is hidden, duplicate
  realtime events collapse, per-category toggles/volume in Settings →
  Sounds & haptics, with previews.
- Chat hooks: sent/failed message cues, voice-recording start/stop/cancel and
  upload success/failure; incoming message cues while a chat is open.

### Admin round (7c6e2eb7)

- Admin studio: the user table becomes stacked cards on phones (all Verify /
  Set Color / Delete actions on screen, no horizontal overflow), the floating
  Admin tools and Email users buttons stack above the tab bar instead of
  covering it, and the Email users button no longer follows you off /admin.
- Settings (`alix-settings.js`): admins get an "Admin" row that opens
  /admin; the React settings page also has an Admin Studio section.
- `DELETE /api/admin/users/:id` is now handled by the edge worker (admin only,
  cannot delete yourself or another listed admin, cascades through D1).
- `alix.official` is an admin: `ADMIN_USERNAMES` / `ADMIN_EMAILS` on alix-api
  plus the edge worker's admin email list.
- Realtime notifications: `notify()` publishes `{type:"notification"}` to the
  recipient's PresenceHub socket, so the open app refreshes its notification
  feed immediately instead of waiting for the 8s poll.

### Earlier version (33bb4561)

- `alix-interact.js` / `alix-interact.css` (new layers): press feedback on
  buttons and tab items, visible keyboard focus, disabled states, scroll memory
  for back/forward (including Android back), re-tap active tab to scroll top,
  light Android haptics, duplicate-submit guard, and image fade-in so a loading
  feed shows no white boxes.
- `alix-calls.js` (v32): ICE gathering resolves as soon as a reachable
  candidate exists instead of waiting the full second; caller pre-warms both
  SFU sessions and the receive session while the phone rings; local camera
  preview appears immediately; audio/video receivers request a low jitter
  buffer so the delay between the two sides is shorter; failed transports are
  rebuilt (an ICE restart alone never reached the SFU); reconnects on
  network return and foreground; a calm "Connecting video…" placeholder covers
  the stage until the first remote frame is painted.

## Verified on production

Mobile Chromium, signed in as the test account:

- login → feed, 18 cards, zero page errors
- tabs render "For You" / "Following" with the 2px underline
- route changes (Profile ↔ Home ↔ Search) never show the previous screen; the
  route mask reveals the target with its own header/tabs and no leftover
  profile DOM
- messages: one FAB, sheet opens, conversation opens
- settings renders through Security
- chat composer and history render

Calls page (Chromium, 390×844, signed in): 60 history rows across all four
sections, Missed filter, search narrowed to 23, details sheet shows date/start/
result/duration, deleting one row persisted across a reload (60 → 59), no page
errors. Messages header "Calls" button opens `/calls/`.

### Persistent calling — what this repo can and cannot do

Web-side (implemented): the call UI lives in a fixed body-level layer owned by
`window.AlixCalls` (not the chat route), so it survives navigation; the call
session is a server-side record (`calls`, `call_participants`) with a busy
guard and last-participant-leave termination; the timer is derived from the
server `answeredAt`, so minimizing never resets it; media runs over Cloudflare
Realtime SFU with ICE-restart/reconnect handling and TURN candidates from the
`/api/calls/ice` endpoint.

Not buildable here: Android foreground-service calling, Telecom
`ConnectionService`, FCM incoming-call delivery, full-screen intents, the
notification Answer/Decline/Mute actions and Picture-in-Picture all live in the
native Android client, whose source is not in this repository (only the APK
under `/download`). Android also keeps no WebRTC session alive after a
force-stop, so no web-only change can promise WhatsApp-style persistence.

Interaction-layer harness (Chromium, 390×780, touch): press transform applies,
scroll returns to 900px after back, a new route starts at 0, re-tapping the
active tab scrolls to top, a second submit within 900ms is blocked, failed
images are not left hidden, no page errors.

## Email design (2026-12-12)

Transactional emails use one branded HTML layout: white card on light grey,
mint top bar, ALIX logo, eyebrow label, mint button, grey URL fallback box,
warning/neutral note box and a small footer.

- Sender worker: `alix-email` (wrangler.jsonc next to `worker.js`), from
  `ALIX <alix@alphaandomegacollege.org>` via the Cloudflare `send_email`
  binding. Templates: reset, verify account, verified, broadcast, test.
- The API worker `alix-api` now stores and sends an HTML part too (new
  `email_outbox.html` column) but still needs `RESEND_API_KEY` before those
  queue rows can leave; until then only the `alix-email` worker sends.

## Email routing + simpler design (2026-12-18)

- `alix-api` now sends account emails through `alix-email` using a service
  binding (`EMAIL` -> `alix-email`): `POST /api/auth/forgot-password` calls
  `/send-reset`, and registration calls `/send-verify`. The old Resend queue
  path is no longer used for these flows.
- The browser hook in `assets/alix-ui.js` that called `/send-verify` after
  sign-up was removed (bumped to `?v=22`) so the email is sent once, from the
  API.
- Email templates were simplified: neutral light background, white card with
  a thin border, smaller logo header, deep green button, soft URL box, subtle
  note box and a quiet footer. Same templates for reset, verify, verified,
  broadcast and test.
- Deployed: `alix-api` version `c56a3743-1dab-4f5f-bfba-80aea560ebd3`,
  `alix-email` version `16b654d2-0d77-4928-934d-a1a6b786a628`, `alix-app`
  version `bfa8602a-9fdd-4a58-9bd0-042bc0f10ab1`.

## Android 1.1.15 (light call UI + native realtime)

- Built with Gradle 8.7 offline (`gradle assembleRelease`) because the SDK-only `build.sh` lacks the Firebase jars. APK: `android/dist/alix-1.1.15.apk` (versionCode 17).
- New native `RealtimeSocket.java` keeps a persistent WebSocket to `/api/realtime` in `CallService`; polling stays as a fallback (15s while live, fast when down).
- `IncomingCallActivity` uses the light theme, ring pulse, haptics, audio focus, caller avatar/username and a quick-reply action.
- `MainActivity` exposes `AlixApp.setSpeakerphone(boolean)` and `isSpeakerphoneOn()` and sets call audio mode/focus from `setInCall`.
- Deployed to `alix-app` version `a3f5611a-b028-41e2-908a-e0c48ef5d304`; `/download/version.json` and `/download/index.html` point to `alix-1.1.15.apk`; cache purged.
- New signing key generated (`android/alix-release.keystore`): devices on 1.1.14 must uninstall before installing 1.1.15.
- Not tested on a physical device or emulator (no device here).

## Email design system + call answer fixes + home glow (18 Dec 2026)
- `alix-email/src/emails.mjs`: shared ALIX email design system and 60 templates (7 categories). Each template returns subject, responsive table-based HTML and plain text.
- `alix-email/src/worker.mjs` bundles to `alix-email/worker.js` with `npx --yes esbuild src/worker.mjs --bundle --format=esm --outfile=worker.js --platform=neutral`.
- Live routes on `alix-email`: `/preview` (gallery), `/preview?template=<key>` (rendered sample), `GET /admin/templates` (x-alix-key), `POST /send` and `POST /notify` (x-alix-key). Auth flows `/send-reset` and `/send-verify` now use the new design; `/verify-email` sends the verified confirmation email.
- Preview gallery: `alix-email/preview/index.html` plus `preview/emails/<key>.{html,txt}` (regenerate with `node alix-email/tools/preview.mjs`).
- Footer curve asset: `alix-source/worker-deployed/public/email-brand-curve.png`.
- Web calls (`alix-calls.js` v=46): answer button disables while answering, failed answers restore ringing controls, callee auto-joins when state sync shows acceptance, participants events no longer replace ringing controls, caller ring timeout ends the call, realtime fallback no longer recurses.
- Home page: `alix-home-glow.js?v=1` + `alix-home-redesign.css?v=5` add ambient glow, glass header, hero greeting card, pill tabs and elevated cards on home only.
- Android source has `answer=1` deep-link flag and onResume ringtone restart, but the APK was not rebuilt (SDK not present in this session); live 1.1.15 answer race is handled by the web state-sync fix.
