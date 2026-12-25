#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
tools="${BUILD_TOOLS:-$sdk/build-tools/35.0.0}"
jar="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
export PATH="$tools:$PATH"
if [[ ! -r "$jar" || ! -x "$tools/aapt2" ]]; then
  echo 'Set ANDROID_HOME to an SDK containing platform 35 and build-tools 35.0.0.' >&2
  exit 1
fi
mkdir -p build
work=$(mktemp -d "$PWD/build/android.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes"
args=(-source 1.8 -target 1.8 -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -encoding UTF-8 -d "$work/classes" android/src/Main.java)
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -nowarn "${args[@]}"
else
  javac "${args[@]}"
fi
aapt2 compile --dir android/res -o "$work/icons.zip"
mkdir "$work/notices"
cp LICENSE "$work/notices/LICENSE.txt"
aapt2 link -o "$work/base.apk" -I "$jar" --manifest android/AndroidManifest.xml -A ui -A "$work/notices" "$work/icons.zip"
d8 --min-api 26 --lib "$jar" --output "$work" "$work"/classes/app/studylogz/personal/*.class
(cd "$work" && zip -q base.apk classes.dex)
zipalign -f -p 4 "$work/base.apk" "$work/aligned.apk"
# A new local development identity is used unless you supply your own keystore.
if [[ -n "${STUDYLOGZ_KEYSTORE:-}" ]]; then
  apksigner sign --ks "$STUDYLOGZ_KEYSTORE" --out "$work/StudyLogz.apk" "$work/aligned.apk"
else
  keydir="${XDG_CONFIG_HOME:-$HOME/.config}/studylogz-dev"
  umask 077
  mkdir -p "$keydir"
  key="$keydir/debug.p12"
  if [[ ! -f "$key" ]]; then
    keytool -genkeypair -keystore "$key" -alias studylogz -keyalg RSA -keysize 3072 \
      -validity 12000 -storepass android -keypass android -dname 'CN=StudyLogz Debug'
  fi
  apksigner sign --ks "$key" --ks-pass pass:android --out "$work/StudyLogz.apk" "$work/aligned.apk"
fi
apksigner verify --verbose "$work/StudyLogz.apk"
zipalign -c 4 "$work/StudyLogz.apk"
unzip -tq "$work/StudyLogz.apk"
mv "$work/StudyLogz.apk" build/StudyLogz.apk
echo "Created build/StudyLogz.apk"
