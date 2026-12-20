#!/usr/bin/env bash
# Rebuild the deployed index-ALIX.js bundle byte-for-byte.
#   base  = prettier(index-CAT.js)  — the pre-ALIX production bundle
#   delta = index-alix.patch        — every recorded ALIX patch, collapsed
set -euo pipefail
cd "$(dirname "$0")/../.."

BASE=frontend-deployed/public/assets/index-CAT.js
OUT=frontend-deployed/public/assets/index-ALIX.js
EXPECTED=75008ea72d7772acda088b5cb89934ad5014a73b45d2c053aa57cf080546a7de

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

npx --yes prettier@3.3.3 --parser babel "$BASE" > "$TMP/index-ALIX.js"
patch -s -p1 -d "$TMP" < scripts/alix-rebuild/index-alix.patch

ACTUAL=$(sha256sum "$TMP/index-ALIX.js" | cut -d' ' -f1)
if [ "$ACTUAL" != "$EXPECTED" ]; then
  echo "hash mismatch: $ACTUAL" >&2
  echo "expected:     $EXPECTED" >&2
  exit 1
fi
cp "$TMP/index-ALIX.js" "$OUT"
echo "index-ALIX.js rebuilt and verified: $ACTUAL"
