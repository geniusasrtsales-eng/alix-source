<!-- coderabbit-ai-generated:v1 -->

# ALIX web app installation and call alerts

## Release steps

1. Apply `worker-source/migrations/0011_web_push_and_missed_calls.sql` to the API database.
2. Configure the API Worker with the same VAPID key pair for all releases: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (Worker secret), and `VAPID_SUBJECT` (a monitored `mailto:` address or an HTTPS contact URL). Use a standard Web Push tool to generate a new key pair for each environment. Changing keys requires existing installations to enable notifications again.
3. Include `alix-web-push.mjs` as an ES module alongside `worker-source/index.js` in the API version, and deploy the app Worker with the manifest, icons, service worker and versioned assets.
4. Add a once per minute Cron Trigger (`* * * * *`) to the API Worker, preserving existing triggers. This closes expired ringing calls even if everyone left the app. If a participant ends or declines a call, that request handles the state change immediately.
5. Check deployment health, `/manifest.webmanifest`, `/sw.js`, and the Calls page. Test setup and a background alert on a physical iPhone before announcing support.

To regenerate the checked-in push module, run `npm ci --prefix worker-source/web-push` and then `node_modules/.bin/esbuild worker-source/web-push/index.mjs --bundle --format=esm --platform=browser --legal-comments=inline --outfile=worker-source/alix-web-push.mjs` from the repository root. The dependency and its licenses are recorded alongside its source entry point.

## iPhone or iPad

On iOS or iPadOS 16.4 or later, use Safari → Share → Add to Home Screen. Open ALIX from its new icon, sign in there, then open Settings → Notifications → Enable browser notifications. Apple's supported Web Push can alert you when the app is closed. A web alert can open ALIX to view or answer a call; it does not provide the native iPhone incoming call screen or background call media.

Background alerts show generic text and respect message preferences and conversation mute state. Missed calls open call history filtered to Missed. Only signed-in participants can read each call's details.
