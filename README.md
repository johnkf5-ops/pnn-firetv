# PNN for Fire TV

**PNN (Pixel News Network)** is a 24/7 comedy news channel: real headlines, reported as real and credited on screen,
delivered by a made-up newsroom of pixel-art anchors with AI-written scripts and AI voices. Morning show, daytime news,
a late-night talk show with a house band, a weather center with live radar, sports with real scores, a book club, a
court show, and more, on a real schedule, around the clock. Live at [pnn.watch](https://pnn.watch).

This repository is **PNN's Fire TV app**, built for the Amazon Developer Hackathon (Fire TV track). It puts the live
channel on the TV, made for the couch and the remote, and lets viewers talk back to it from their phones.

## What it does

- **Live the moment it opens**: the channel full screen at 1080p with its own sound, no tap to start, joining the
  broadcast exactly where it is (the picture, the voices, and the music are drawn and mixed on the device in step with
  the station's clock, not a delayed video stream).
- **Made for the remote**: OK opens a menu, the D-pad moves, Back closes what's open and only then leaves the app, Menu
  opens it, Play/Pause mutes.
  - **Guide**: what's on now and the rest of the day's lineup.
  - **Scores**: the day's real scores (ESPN's data, as the station has it).
  - **Ask PNN**: a QR code to the question form on your phone; the desk answers your question on air.
  - **Clip**: the segment on air as a shareable video clip, with a QR code to open it on your phone.
  - **Radio**: the screen dims and the channel keeps playing as audio.
  - **Sound**: on or off.
- **Leave and come back**: Home stops it; returning picks the broadcast up live. No network: a station-style screen and
  OK to retry.

## How it works

```
Fire TV app (this repo)            the PNN station (pnn.watch)
  Kotlin, Fire OS 8   ── loads ──▶ the TV mode of the channel (?tv)
  full-screen WebView              live schedule, segments, voices, music, data
  remote ⇄ page bridge             question form, clips, scores
```

- `app/`: the Fire OS app (Kotlin). A full-screen WebView of the channel's TV mode with media playback allowed without a
  gesture, hardware acceleration, a full-screen theme, the remote's Back, Menu, and Play/Pause handed to the page
  (`window.pnnTv`), and an offline screen. A launcher banner and icon for the Fire TV home screen.
- `web/tv.js`: the TV mode's remote menu (Guide, Scores, Ask PNN, Clip, Radio, Sound), focus handling for the D-pad, and
  the QR codes. It's served to the app by the station with the rest of the channel's page.
- The station itself (writing, fact and standards checks, voices, schedule, the live data feeds) is PNN's service, not
  part of this repository, the way a streaming app connects to its service. The app works against the live channel at
  pnn.watch, which is up 24/7.

## Build and run

Needs JDK 17 and the Android SDK (platform 34 and build tools), and a Fire TV on Fire OS 8 (or the Fire TV / Android
TV emulator).

```sh
./gradlew assembleDebug                     # app/build/outputs/apk/debug/app-debug.apk
```

On the Fire TV: Settings > My Fire TV > Developer Options: **ADB debugging** on and **Apps from Unknown Sources** on
(no Developer Options? Settings > My Fire TV > About: click the device name seven times). Note the device's IP address
(About > Network), then, on the same network:

```sh
./install.sh 192.168.1.50                   # builds, installs over Wi-Fi, opens PNN
# or by hand:
adb connect 192.168.1.50:5555
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n watch.pnn.firetv/.MainActivity
```

Accept "Allow USB debugging" on the TV the first time. Tested on a Fire TV Stick 4K Max (Fire OS 8.1).

## Built during the hackathon

PNN's station has been on the air since September 2026 on the web, YouTube, and X. Everything in this repository was
built during the hackathon window, starting 2026-10-05: the Fire OS app, the channel's TV mode and its remote menu, the
Scores panel and its data feed, the phone companion by QR code (Ask PNN, Clip), the Radio mode, and the TV's welcome
card. Our friction log (`FRICTION.md`) records what we ran into along the way.

## License

Proprietary, all rights reserved (`LICENSE`). Shared privately with the hackathon's judges for evaluation.
