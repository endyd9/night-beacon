#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
project="$PWD"
sdk="${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}"
bt="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-36/android.jar"
out="$(mktemp -d)"
mkdir -p "$out/res/drawable-nodpi" "$out/classes" "$out/dex"
cp web/icon.png "$out/res/drawable-nodpi/beacon.png"
"$bt/aapt" package -f -M android/AndroidManifest.xml -S "$out/res" -A web -I "$platform" -F "$out/harbor.apk"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform" -d "$out/classes" android/Beacon.java
"$bt/d8" --lib "$platform" --min-api 26 --output "$out/dex" "$out/classes/game/nightbeacon/harbor/"*.class
cd "$out/dex"
"$bt/aapt" add "$out/harbor.apk" classes.dex
"$bt/zipalign" -f 4 "$out/harbor.apk" "$out/aligned.apk"
ks="${BEACON_KEYSTORE:-$HOME/.android/debug.keystore}"
"$bt/apksigner" sign --ks "$ks" --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out "$out/NightBeacon.apk" "$out/aligned.apk"
"$bt/apksigner" verify --verbose "$out/NightBeacon.apk"
cp "$out/NightBeacon.apk" "$project/../NightBeacon.apk"
