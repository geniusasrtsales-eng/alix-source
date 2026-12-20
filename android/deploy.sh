#!/usr/bin/env bash
# Deploys the ALIX Android download page + APK to Cloudflare.
#   CLOUDFLARE_API_TOKEN=... ./deploy.sh
# Optional: TARGET=worker|app
#   worker (default) -> alix-download.geraldmariba.workers.dev  (isolated, zero risk)
#   app              -> /download/ path on the existing alix-app worker assets
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

if [ $# -ge 1 ]; then
  CLOUDFLARE_API_TOKEN="$1"
fi
: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN (Workers Scripts:Edit)}"
export CLOUDFLARE_API_TOKEN
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-488f0e313d444c3b287d3ab2d87c2417}"

# Always ship the newest build.
cp -f "$ROOT/dist/alix-1.1.12.apk" "$ROOT/site/alix-1.1.12.apk"

TARGET="${TARGET:-worker}"
case "$TARGET" in
  worker)
    exec npx --yes wrangler@4 deploy --config "$ROOT/wrangler.toml"
    ;;
  app)
    # Publishes the page + APK at /download on the live app worker, using the
    # app's own config so its /api service binding survives the deploy.
    APP="${APP:-$ROOT/../frontend-deployed}"
    mkdir -p "$APP/public/download"
    cp -f "$ROOT/site/alix-1.1.12.apk" "$ROOT/site/logo-192.png" "$APP/public/download/"
    cp -f "$ROOT/site/index.html" "$APP/public/download/index.html"
    ( cd "$APP" && exec npx --yes wrangler@4 deploy --config wrangler.toml )
    ;;
  *)
    echo "TARGET must be 'worker' or 'app'" >&2
    exit 2
    ;;
esac
