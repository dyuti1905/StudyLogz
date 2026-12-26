<p align="center">
  <img src="ui/logo.svg" width="62" alt="">
</p>

<h1 align="center">StudyLogz</h1>

<p align="center"><strong>Free, open-source study tracker for Mac, Android and the web</strong></p>

<p align="center">
  <a href="https://dyuti1905.github.io/StudyLogz/">StudyLogz website</a> ·
  <a href="https://dyuti1905.github.io/StudyLogz/#download">Downloads</a> ·
  <a href="https://dyuti1905.github.io/StudyLogz/#releases">Release notes</a>
</p>

**StudyLogz** helps you track study time by subject, annotate your syllabus and remember what to review next. It works offline without an account. This is the official GitHub repository for StudyLogz, maintained by [@dyuti1905](https://github.com/dyuti1905).

## Download StudyLogz 2.3

| Get the app | Requirements | Download size |
| --- | --- | --- |
| **[Download for Mac (.zip)](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.3/StudyLogz-2.3-Mac.zip)** | macOS 13 Ventura or later · Apple silicon or Intel (64-bit) | 3.1 MB |
| **[Download for Android (.apk)](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.3/StudyLogz-2.3-Android.apk)** | Android 8.0 Oreo or later (API 26+) · up-to-date Android System WebView | 2.9 MB |

**Android alternative** — If the APK link fails, [download the Android ZIP](https://raw.githubusercontent.com/dyuti1905/StudyLogz/main/downloads/v2.3/StudyLogz-2.3-Android.zip) and extract the same signed APK before opening it.

[Verify these downloads with SHA-256](downloads/v2.3/SHA256SUMS) · [Build from source](BUILDING.md)

**New in 2.3** — See update alerts and read the changes in each version. Before updating, save a copy of your data with **Settings → Export backup**.

- **Mac** — Unzip the file and move StudyLogz to Applications. This universal build is ad hoc signed and has no Apple notarisation. macOS may block it.
- **Android** — Open the APK on your phone to install or update. This is a direct, independently signed download outside Google Play. It uses the same signing key as the original 2.0 APK.

The packages passed automated tests and signing checks. Physical device testing is still pending.

## About StudyLogz

Start a Pomodoro timer for a topic like trigonometry, then mark off the exercises on your syllabus. When the timer ends, rate the session and leave yourself a note. The next time you open that subject, your notes and study calendar are right there.

[![StudyLogz on Mac showing a trigonometry focus timer, study streak and session history](site/shots/timer.jpg)](https://dyuti1905.github.io/StudyLogz/)

[Explore the Mac and Android screenshots](https://dyuti1905.github.io/StudyLogz/#screenshots)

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

## Update notifications

Install the latest Mac or Android build once. Versions 2.2 and earlier cannot check for updates. From 2.3 onwards, StudyLogz checks the [public release list](https://dyuti1905.github.io/StudyLogz/updates.json) when it opens, periodically while running and when returning to the app after a break. No study data is sent. The list and notification preferences are stored separately from study records.

- Open **Settings → Updates** to check now, see earlier changes, or turn automatic checks off.
- Enable **System notifications** to receive a local alert with release highlights. Allow notifications in system settings when asked. Android can also check in the background on a roughly six-hour schedule, subject to OS limits. On Mac, keep StudyLogz running for system alerts.
- Choose the download button when ready. The app opens the matching package on GitHub Pages. Installation remains manual.

[Read the release notes](https://dyuti1905.github.io/StudyLogz/#releases)

## Bluetooth sync (beta)

1. Install the latest version on both devices. Finish any timers and export a backup from each device. Use matching names for the subjects you want to combine.
2. Turn on Bluetooth. In **Settings → Bluetooth sync** on Android, tap **Make discoverable**. On your Mac, open the same panel and choose **Find phone**.
3. Allow Bluetooth access and accept any system pairing prompts for your devices. Only choose **Codes match** if you see the same six digits in both apps.
4. Keep both apps open until each shows **Progress synced**. If a connection drops, start a new sync on both devices. Repeating a sync recognises previously shared sessions.

Sync is manual. Both apps combine completed sessions, update calendar totals and streaks, and exchange notes and ratings. Each field uses the latest edit time, so keep both device clocks accurate. Individual session deletions also sync. Deleting an entire subject is local. Rename subjects on both devices to keep names aligned, as different names create separate subjects. Syllabuses, preferences and running timers stay local.

Requires a Mac with Bluetooth LE and an Android phone with Bluetooth LE advertising. There is a limit of 15 subjects after merging and a 3 MiB progress snapshot per device. Use a file backup to move larger histories or annotated images. A restore replaces the destination data.

## Editions and privacy

| Edition | Source | Storage |
| --- | --- | --- |
| Browser and offline HTML | [web](web/) | Browser local storage and IndexedDB |
| Mac | [desktop](desktop/) and [ui](ui/) | Application Support on the Mac |
| Android | [android](android/) and [ui](ui/) | App-private files on the device |

Study records are stored locally. Bluetooth transfers go directly between the native apps after you confirm. The browser edition uses file backups. Keep exported files private.

The Mac and Android apps also display greetings for Indian holidays, including Durga Puja. They periodically check Google Calendar’s public Holidays in India feed while online. They do not access your personal calendar. Turn off holiday wishes and updates in Settings to disable these requests.

## Development

Read the [build guide and source map](BUILDING.md) before editing. The native interface in `ui/` expects an app storage bridge. Use `web/` for a standalone browser preview.

Run `bash scripts/test.sh` with Node.js 22 or 24. See [Contributing](CONTRIBUTING.md) for test coverage and reporting issues.

## Licence

StudyLogz is released under the [MIT License](LICENSE). Bundled fonts, icons and calendar data have separate [third-party notices](THIRD_PARTY.md).
