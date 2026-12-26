<p align="center">
  <img src="ui/logo.svg" width="62" alt="">
</p>

<h1 align="center">StudyLogz</h1>

<p align="center">A free, offline study timer, syllabus annotator and journal for Mac and Android.</p>

## Download StudyLogz 2.1

| Get the app | Requirements | Download size |
| --- | --- | --- |
| **[Download for Mac (.zip)](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.1/StudyLogz-2.1-Mac.zip)** | macOS 13 Ventura or later · Apple silicon or Intel (64-bit) | 3.1 MB |
| **[Download for Android (.apk)](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.1/StudyLogz-2.1-Android.apk)** | Android 8.0 Oreo or later (API 26+) · up-to-date Android System WebView | 2.9 MB |

**Android alternative** — If the APK link fails, [download the Android ZIP](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.1/StudyLogz-2.1-Android.zip) and extract the same signed APK before opening it.

[Verify these downloads with SHA-256](downloads/v2.1/SHA256SUMS) · [Build from source](BUILDING.md)

**New in 2.1** — Export backup and Restore have more space in Settings and stack on narrow screens. Before updating, save a copy of your data with **Settings → Export backup**.

- **Mac** — Unzip the file and move StudyLogz to Applications. This universal build is ad hoc signed and has no Apple notarisation. macOS may block it.
- **Android** — Open the APK on your phone to install or update. This is a direct, independently signed download outside Google Play. It uses the same signing key as the original 2.0 APK.

The packages passed automated tests and signing checks. Physical device testing is still pending.

## About StudyLogz

StudyLogz keeps a timer, an annotated syllabus and a study journal together for each subject. Start a session, switch to your syllabus and mark off topics as you go. When you finish, rate the session and leave yourself a note for next time.

Use it on the **web**, **macOS** or **Android**. No sign-up or backend required.

## Run the browser edition

From the project root, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open [StudyLogz](http://127.0.0.1:8000/) in your browser. To build a single offline HTML file, run `python3 scripts/build-web.py` and open `build/StudyLogz.html`.

For desktop and mobile builds, see the [macOS](BUILDING.md#build-for-mac) and [Android](BUILDING.md#build-for-android) instructions.

## What you can do

- **Logz** — Name your topic, set a countdown or start the stopwatch. Pause whenever you need to. The final five ticks can be muted.
- **Session history** — Rate sessions from 1 to 10, edit notes and search by topic. A rating of 8 or higher gets confetti.
- **Syllabus** — Upload an image, zoom in and annotate it with the pen or highlighter. Undo, redo and export your work.
- **Calendar** — Pick a date to review sessions. See daily totals and keep track of your study streak.
- **Subjects** — Keep up to 15 subjects separate. Use the subject menu to switch between them, rename one or change its icon.
- **Appearance** — Pick one of six themes, including dark mode, and personalise the greeting in Settings.

## Editions and privacy

| Edition | Source | Storage |
| --- | --- | --- |
| Browser and offline HTML | [web](web/) | Browser local storage and IndexedDB |
| Mac | [desktop](desktop/) and [ui](ui/) | Application Support on the Mac |
| Android | [android](android/) and [ui](ui/) | App-private files on the device |

Your study records stay on the device. To transfer them, use **Settings → Export backup** and **Settings → Restore**. A restore replaces the destination records. Save a backup first and keep it private. Devices do not sync automatically.

The Mac and Android apps also display greetings for Indian holidays, including Durga Puja. They periodically check Google Calendar’s public Holidays in India feed while online. They do not access your personal calendar. Turn off holiday wishes and updates in Settings to disable these requests.

## Development

Read the [build guide and source map](BUILDING.md) before editing. The native interface in `ui/` expects an app storage bridge. Use `web/` for a standalone browser preview.

Run `bash scripts/test.sh` with Node.js 22 or 24. See [Contributing](CONTRIBUTING.md) for test coverage and reporting issues.

## Licence

StudyLogz is released under the [MIT License](LICENSE). Bundled fonts, icons and calendar data have separate [third-party notices](THIRD_PARTY.md).
