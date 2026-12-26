#!/usr/bin/env bash
# Deploys the ALIX Android download page + APK to Cloudflare.
#   CLOUDFLARE_API_TOKEN=... ./deploy.sh
# Optional: TARGET=worker|app
#   worker (default) -> alix-download.geraldmariba.workers.dev  (isolated, zero risk)
#   app              -> /download/ path on the existing alix-app worker assets
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

flags=()
if [ "${DRY_RUN:-0}" = 1 ]; then
  flags+=(--dry-run)
else
  if [ $# -ge 1 ]; then
    CLOUDFLARE_API_TOKEN="$1"
  fi
  : "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN (Workers Scripts:Edit)}"
  export CLOUDFLARE_API_TOKEN
fi
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-488f0e313d444c3b287d3ab2d87c2417}"

# The version manifest and APK must match the app's download page.
APP="${APP:-$ROOT/../worker-deployed}"
DOWNLOAD="$APP/public/download"
APK="$(node -e '
  const manifest = require(process.argv[1]);
  const name = "alix-" + manifest.version + ".apk";
  if (!/^alix-[0-9]+[.][0-9]+[.][0-9]+[.]apk$/.test(name) ||
      manifest.url !== "/download/" + name) process.exit(1);
  process.stdout.write(name);
' "$DOWNLOAD/version.json")"
cmp "$ROOT/dist/$APK" "$DOWNLOAD/$APK"

TARGET="${TARGET:-worker}"
case "$TARGET" in
  worker)
    # Mirror the actual /download/ hierarchy in a temporary assets tree.
    STAGE="$(mktemp -d)"
    trap 'rm -rf "$STAGE"' EXIT
    mkdir "$STAGE/download"
    cp "$DOWNLOAD/"{index.html,version.json,*.webp,alix-public-pages.css} "$DOWNLOAD/$APK" "$STAGE/download/"
    sed -E -e 's#href="/(login|register|privacy|terms)?"#href="https://alix.alphaandomegacollege.org/\1"#g' -e 's#href="/about-alix#href="https://alix.alphaandomegacollege.org/about-alix#g' "$DOWNLOAD/index.html" > "$STAGE/index.html"
    cp "$STAGE/index.html" "$STAGE/download/index.html"
    cp "$APP/public/"{favicon-32.png,logo-192.png} "$STAGE/"
    mkdir "$STAGE/assets"
    cp "$APP/public/assets/alix-dark-theme.css" "$STAGE/assets/"
    npx --yes wrangler@4 deploy "${flags[@]}" --config "$ROOT/wrangler.toml" --assets "$STAGE"
    ;;
  app)
    node "$ROOT/../scripts/check-web-assets.mjs" "$APP/public"
    ( cd "$APP" && exec npx --yes wrangler@4 deploy "${flags[@]}" --config wrangler.jsonc )
    ;;
  *)
    echo "TARGET must be 'worker' or 'app'" >&2
    exit 2
    ;;
esac
