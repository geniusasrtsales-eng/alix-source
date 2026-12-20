#!/usr/bin/env bash
# Builds a signed, installable ALIX APK with the Android SDK tools only (no Gradle).
set -euo pipefail

SDK="${ANDROID_SDK_ROOT:-/tmp/androidsdk}"
BT="$SDK/build-tools/34.0.0"
# d8 from build-tools 34 (R8 8.2) crashes with an NPE when run on a JDK 21 host;
# prefer a newer build-tools d8 when one is installed.
D8="$BT/d8"
for candidate in 35.0.0 36.0.0; do
  if [ -x "$SDK/build-tools/$candidate/d8" ]; then D8="$SDK/build-tools/$candidate/d8"; break; fi
done
PLATFORM="$SDK/platforms/android-34/android.jar"
ROOT="$(cd "$(dirname "$0")" && pwd)"
BUILD="$ROOT/build"
DIST="$ROOT/dist"
KEYSTORE="$ROOT/alix-release.keystore"
KS_PASS="alix-release-2026"
KS_ALIAS="alix"

rm -rf "$BUILD/classes" "$BUILD/gen" "$BUILD/dex" "$BUILD/res.zip" "$BUILD/res-main.zip" "$BUILD/base.apk"
mkdir -p "$BUILD/classes" "$BUILD/gen" "$BUILD/dex" "$DIST"

echo "==> compiling resources"
# Layouts, and any future per-source resources, live under src/main/res; the
# manifest points at values/mipmaps in res/. Both trees must be compiled or the
# generated R.java has no `layout`/`id` classes and the call UI cannot compile.
"$BT/aapt2" compile --dir "$ROOT/res" -o "$BUILD/res.zip"
if [ -d "$ROOT/src/main/res" ]; then
  "$BT/aapt2" compile --dir "$ROOT/src/main/res" -o "$BUILD/res-main.zip"
fi
RES_INPUTS=("$BUILD/res.zip")
if [ -f "$BUILD/res-main.zip" ]; then RES_INPUTS+=("$BUILD/res-main.zip"); fi

"$BT/aapt2" link \
  -o "$BUILD/base.apk" \
  -I "$PLATFORM" \
  --manifest "$ROOT/AndroidManifest.xml" \
  --java "$BUILD/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 19 \
  --version-name 1.1.17 \
  --auto-add-overlay \
  "${RES_INPUTS[@]}"

echo "==> compiling java"
find "$ROOT/src" "$BUILD/gen" -name '*.java' > "$BUILD/sources.txt"
set +e
# Firebase/AndroidX libraries live in the Gradle cache; use them when present
# so the SDK-only build works without a full Gradle sync.
EXTRA_CP=""
if [ -d "$HOME/.gradle/caches/transforms-4" ]; then
  EXTRA_CP="$(find "$HOME/.gradle/caches/transforms-4" -name '*.jar' | paste -sd: -)"
fi
javac -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$PLATFORM:$BT/core-lambda-stubs.jar" \
  ${EXTRA_CP:+-classpath "$EXTRA_CP"} \
  -d "$BUILD/classes" @"$BUILD/sources.txt" 2>&1 | grep -v 'bootstrap class path'
JAVAC=${PIPESTATUS[0]}
set -e
[ "$JAVAC" -eq 0 ] || { echo "javac failed ($JAVAC)"; exit 1; }

echo "==> dexing"
find "$BUILD/classes" -name '*.class' > "$BUILD/classes.txt"
"$D8" --min-api 24 --lib "$PLATFORM" --output "$BUILD/dex" @"$BUILD/classes.txt"

echo "==> packaging"
cp "$BUILD/base.apk" "$BUILD/unsigned.apk"
(cd "$BUILD/dex" && zip -q -X "$BUILD/unsigned.apk" classes.dex)
"$BT/zipalign" -p -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo "==> signing"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v -keystore "$KEYSTORE" -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=ALIX, OU=ALIX, O=ALIX, L=Nairobi, C=KE" >/dev/null
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled true \
  --out "$DIST/alix-1.1.17.apk" "$BUILD/aligned.apk"
"$BT/apksigner" verify --print-certs "$DIST/alix-1.1.17.apk" | head -4

ls -lh "$DIST/alix-1.1.17.apk"
echo "==> built $DIST/alix-1.1.17.apk"
