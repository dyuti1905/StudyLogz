#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/makemac.py
app="$PWD/build/StudyLogz.app"
mac="$app/Contents/MacOS/StudyLogz"
if [[ "$(uname -s)" == Darwin ]]; then
  xcrun clang -arch arm64 -arch x86_64 -mmacosx-version-min=13.0 -Oz -fobjc-arc -fblocks \
    desktop/Main.m -framework UserNotifications -framework CoreBluetooth -framework AppKit -framework WebKit -framework Foundation -framework CoreFoundation -o "$mac"
  codesign --force --sign - "$app"
  codesign --verify --strict "$app"
else
  python3 desktop/link.py
  for arch in aarch64 x86_64; do
    zig cc -target "$arch-macos.13.0" -Wl,-headerpad,0x1000 -Oz -fobjc-arc -fblocks \
      desktop/Main.m -Lbuild/lib -lobjc -lCoreFoundation -lFoundation -lUserNotifications -lCoreBluetooth -lAppKit -lWebKit -o "build/Mac-$arch"
  done
  rcodesign macho-universal-create -o "$mac" build/Mac-aarch64 build/Mac-x86_64
  chmod 755 "$mac"
  rcodesign sign "$app"
  (cd build && python3 ../desktop/check.py)
fi
cd build
rm -f StudyLogz-Mac.zip
zip -qr StudyLogz-Mac.zip StudyLogz.app
unzip -tq StudyLogz-Mac.zip
echo 'Created build/StudyLogz-Mac.zip'
