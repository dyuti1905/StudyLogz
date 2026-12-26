# Building StudyLogz

Run commands at the repository root. Use Python 3.9 or newer for the packaging scripts. Generated files go in `build/`.

## Build for the web

Serve `web/` directly over localhost or HTTPS. For a single file you can open offline, run `python3 scripts/build-web.py`. The result is `build/StudyLogz.html`.

The [download website](https://dyuti1905.github.io/StudyLogz/) is separate from the browser edition. GitHub Pages serves the root of the main branch. To preview it, run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Keep links relative to support the project path.

## Where to edit

| Path | Purpose |
| --- | --- |
| `index.html`, `site/`, `downloads/` | Download website, slides and signed packages |
| `ui/progress.js`, `ui/sync.js` | Progress validation, merge rules and Bluetooth workflow |
| `android/src/SyncServer.java` | Bluetooth LE advertisement, encrypted GATT characteristic and phone state |
| `desktop/Bluetooth.h` | Mac CoreBluetooth central and bridge commands |
| `ui/app.js` | Subjects, countdown, stopwatch, five ticks, ratings, notes and calendar |
| `ui/app.css` and `ui/index.html` | Layout, colours, typography and responsive styling |
| `ui/syllabus.js` | Image import, pen, highlighter, zoom, undo and redo |
| `ui/settings.js` | Appearance, name, sound, backup export and restore |
| `ui/holidays.js` and `ui/dates.js` | In-app greetings, holiday feed parser and offline dates |
| `ui/native.js` | Calls the platform layer for storage, calendar updates and file exports |
| `desktop/Main.m` | macOS entry point, window, WKWebView, native file dialogs and storage |
| `desktop/Cocoa.h` | Objective-C declarations used by the original cross-build |
| `android/src/Main.java` | Android Activity, WebView, local assets, file picker and storage |
| `android/AndroidManifest.xml` | Android app ID, SDK levels, launcher, network and Bluetooth permissions |
| `web/` | Earlier browser app using localStorage and IndexedDB |
| `scripts/` and `tests/` | Packaging, optional asset generation and automated checks |

The web edition has its own source files. Changes to `ui/` affect both native apps on the next build. Set your greeting name in **Settings**. Use the subject menu to rename the initial Mathematics subject or add a new one.

## Build for Mac

On a Mac with Xcode Command Line Tools, Python 3 and zip installed, run the following.

```sh
bash scripts/build-mac.sh
open build/StudyLogz.app
```

The script creates a universal app for Intel and Apple silicon targeting macOS 13 or later, plus `build/StudyLogz-Mac.zip`. It uses an ad hoc signature for local development. A Developer ID certificate and Apple notarisation are separate distribution steps.

The original Linux build route is included. Put Zig 0.13.0 and rcodesign 0.29.0 on PATH and run the same build script with Python 3, Bash, zip and unzip. This route generates linker stubs with `desktop/link.py`, builds both architectures, signs the app locally and checks its file and code hashes. Keep source files outside `build/` because that directory is regenerated.

## Build for Android

The command-line build uses Java, the Android SDK and Bash. Install SDK Platform 35 and Android Build Tools 35.0.0 with the Android Studio SDK Manager. The script also uses zip and unzip.

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
bash scripts/build-android.sh
```

Adjust `ANDROID_HOME` if your SDK is elsewhere. The output is `build/StudyLogz.apk`. Minimum API 26, target API 35. Use an up-to-date Android System WebView.

The default compiler is `javac` from a JDK with Java 8 target support, such as JDK 17. To use the original compiler, set `ECJ_JAR` to the absolute path of Eclipse ECJ 3.40.0. The original build ran ECJ on Java 21. You can also set `BUILD_TOOLS` and `ANDROID_JAR` to override the SDK paths.

**Signing and existing installs.** The script creates a development key outside the project in `~/.config/studylogz-dev/debug.p12` unless you set `XDG_CONFIG_HOME`. It uses a public test password. For your own release, supply a private keystore using `STUDYLOGZ_KEYSTORE`. The signing tool will prompt for its password.

A build signed with a different key cannot update that installation in place. Export your study data before changing installations. Keep your own key safe for future updates. Never commit credentials or personal backups.

## Data and holidays

- Export via **Settings → Export backup**. Restore on another device using **Settings → Restore**. Restore replaces the destination records. It includes completed sessions, notes, ratings, subjects and syllabus images with annotation history. Active timers are excluded.
- Mac data lives in `~/Library/Application Support/StudyLogz/`. Android uses its app-private files directory. Changes do not sync automatically.
- Both native apps request the [public Holidays in India calendar](https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics) when an update is due. Users can switch this off in Settings. The bundled snapshot contains dates from 2025 through 2031 with varying coverage. Greetings appear inside the app.
- To update the bundled snapshot, save the public calendar as `holidays.ics`, run `python3 scripts/import-dates.py holidays.ics` and rebuild. Keep the fixture dates used in the tests or update those tests with the snapshot.
- The app icons are included. To regenerate them after editing `ui/logo.svg`, run `python3 scripts/makeicons.py` with CairoSVG installed. See `ui/licenses.txt` and `web/licenses.txt` for the bundled font and icon licences.

## Test and verify

Run `bash scripts/test.sh` with Node.js 22 or 24. The tests check script syntax, timer behaviour, tick scheduling, backup round trips, restored annotations and Puja dates. They simulate the platform bridges in memory.

## Testing Bluetooth

Run `bash scripts/test.sh` with Node.js 22 or newer. The simulated link runs both JavaScript exchange routines. It does not emulate the radios, OS permission prompts or the native Bluetooth implementations.

For a physical test, use disposable study data and finish all timers. Create one shared subject with distinct sessions and one device-only subject. Follow the [pairing steps](README.md#bluetooth-sync-beta). Check the notes, ratings and calendar totals on both devices and repeat to verify that session counts remain stable. Edit a note on one device and a rating on the other, then sync again. Test cancellation, denied permissions, Bluetooth off, and disconnecting mid-transfer before repeating the sync.

Android advertises a custom service. The Mac initiates a connection, writes a six-digit confirmation code and waits for approval on both screens. The encrypted characteristic carries bounded, acknowledged chunks of UTF-8 progress encoded in base64. Both sides validate and merge their snapshots locally. The Mac saves first, then requests the phone save and waits for acknowledgement. The two saves are independent. If a device disconnects between saves, retry to reconcile the histories.

## Publish a new version

The update feed is a static file on the same GitHub Pages site as the downloads. Only a published build should trigger an alert. Development commits alone do not announce an update.

1. Prepend a release to `updates.json`. Increase both the integer build number and the numeric version. Use a short title and write the user-visible changes as separate list entries. Keep the newest release first.
2. Run `python3 scripts/release.py prepare`. This refreshes the Android manifest and bundled offline release notes. macOS reads the same version during packaging.
3. Run `bash scripts/test.sh`, build both native apps as described above and sign Android with the existing release key. Verify both packages on real devices before broad distribution.
4. Run `python3 scripts/release.py package` followed by `python3 scripts/release.py check`. The script prepares the versioned APK, both ZIPs, file hashes, download links and website notes. Review the README highlights and screenshots.
5. Commit the feed, generated files and versioned packages together. Git ignores binary packages by default, so explicitly add just the new version directory with `git add -f downloads/vX.Y/` after substituting the version. Keep signing keys outside the repository. Verify the live downloads and feed after Pages finishes deploying.

The native bridges only open a fixed GitHub Pages download path with a numeric version. Remote notes are treated as text and never as executable JavaScript. Check the Android job with notifications allowed and denied, and test the Mac app both in front and behind another window. Verify duplicate suppression, tapping the alert, skipped releases and offline startup.
