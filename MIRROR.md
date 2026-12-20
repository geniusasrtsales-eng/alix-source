# Live mirror

This tree mirrors the production deployment of `alix-app` as served on
`https://alix.alphaandomegacollege.org` on 2026-12-10.

## Snapshot

- Worker version: `24b97ba6-4565-4a81-83ef-209acb35583b` (deployed 2026-12-09 18:30 UTC)
- `worker-deployed/worker.js` — exact live `_worker.js` (42,316 bytes,
  sha256 `a18d33122e2023a0761cf17ad1d5e3be6b219d5621784fc6312b82ede9d780fc`)
- `frontend-deployed/public/` — live static files: `index.html` plus every
  file served by the worker (`/assets` files were fetched over HTTP and
  hash-compared; HTML pages came from the deployment API).
- `frontend-deployed/public/assets/index-ALIX.js` — live bundle
  (sha256 `a89271abd49bbcdba2de43044eaf97ba34a2b1d277adea24bf6b500684cbacb1`)

## Rebuild

```sh
./scripts/alix-rebuild/build-index-alix.sh
```

The recovered `index-CAT.js` base plus the regenerated
`scripts/alix-rebuild/index-alix.patch` reproduce the live bundle
byte-for-byte (verified against the hash above). The patch now includes the
edits that were only present in the deployed bundle (route-chunk retry,
shuffled feed, story text slides, reel swipe/mute, admin actions, etc.).

## Layout

- `frontend-deployed/public` — deployed frontend (source of truth for live).
- `worker-deployed` — deployed edge worker + its `wrangler.jsonc`.
- `frontend/`, `backend/`, `shared/`, `worker-source/`, `database/` — the
  source archive that was downloaded from `/source`. Note: `frontend/src`
  is an older standalone React app and does **not** compile to the live
  `index-ALIX.js`; it is kept for reference only.
- `pending-edits/` — overlay files that were built locally but are absent
  from the current live deployment (MFA card, standalone new-chat page).

## Important

The live deployment is a rollback ("patched build") made at 18:23 UTC on
2026-12-09. It predates the MFA/security work and the standalone
`/messages/new/` page; those are not part of this snapshot.
