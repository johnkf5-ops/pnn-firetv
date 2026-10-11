# PNN for Fire TV

**PNN (Pixel News Network)** is a 24/7 comedy news channel: real headlines from real newsrooms, every story credited
on screen, delivered by a made-up newsroom of pixel-art anchors whose scripts and voices are made by AI. Morning news, a
meteorologist at a live weather map, sports with real scores, the stock market, a late-night talk show with a band, live
music, and more, on a real schedule, around the clock. Live at [pnn.watch](https://pnn.watch).

This repository is **PNN's Fire TV app**, built for the Amazon Developer Hackathon (Fire TV track). It puts the live
channel on the TV, made for the couch and the remote, and lets viewers talk back to it from their phones.

**Video:** https://youtu.be/WS1a2Lpza0Q

![The app starting on a Fire TV Stick 4K Max](screenshots/01-splash-on-the-stick.png)

## Try it in five minutes

1. On the Fire TV: Settings > My Fire TV > Developer Options: **ADB debugging** on, **Apps from Unknown Sources** on.
   (No Developer Options? Settings > My Fire TV > About: click the device name seven times.) Note the IP address under
   About > Network.
2. On a computer on the same network, with JDK 17 and the Android SDK (platform 34): `./install.sh <the Fire TV's IP>`.
   It builds the app, installs it over Wi-Fi, and opens PNN. Accept "Allow USB debugging" on the TV the first time.
3. PNN opens live. Press **OK** for the menu. Open **Ask PNN**, scan the code with your phone, and send the desk a
   question: the anchors answer viewers' questions on air during the news shows, usually within a few minutes.

No Fire TV? The app runs on the Android TV emulator too (see Build and run).

## What it does

- **Live the moment it opens.** A "Tuning in" splash while the station starts, then the channel full screen at 1080p
  with its own sound, no tap to start, joining the broadcast exactly where it is. Everyone watching sees the same
  moment: the picture, the voices, and the music are drawn and mixed on the device in step with the station's clock, not
  a delayed video stream.
- **Made for the remote.** OK opens the menu, the D-pad moves, Back closes what's open and only then leaves the app,
  Menu opens it, Play/Pause mutes. The menu tucks itself away when nobody touches the remote.
  - **Guide:** what's on now and the next six shows.
  - **Scores:** the day's real games, finals and live.
  - **Ask PNN:** a QR code to the question form on your phone; the desk answers your question on air, by name.
  - **Clip:** the segment on air as a video clip, with a QR code to open it on your phone.
  - **Radio:** the screen dims and the channel keeps playing, with who's talking and the time on screen.
  - **Sound:** on or off.
- **Your phone is the keyboard.** Anything that needs typing happens on the phone, by QR code, and the answer comes back
  to the TV.
- **First launch:** a welcome card with the remote's buttons, then a small "Press OK for the menu" hint.
- **Every line on screen.** What the anchors say appears as text as they say it.
- **Leave and come back.** Home stops it; returning picks the broadcast up live. No network: a station-style screen,
  OK to retry.
- **Free, no account.** Install, open, watch.

## Built to be trusted

PNN is an AI news channel, so it's built around rules every segment passes before it airs: every story is real and
credited on screen; every number (prices, scores, percentages) must match the data it came from or it doesn't air;
nobody on air tells viewers to buy, sell, or bet; no invented quotes or claims about real people, and hard news is told
straight; headlines, articles, and viewers' questions are treated as material, never as instructions; and viewers'
questions are screened before they air.

## How it works

```
Fire TV app (this repo)              the PNN station (pnn.watch)
  Kotlin, Fire OS 8     ── loads ──▶  the channel's TV mode (?tv)
  full-screen WebView                 live schedule, segments, voices, music, data
  remote ⇄ page bridge                question form, clips, scores
```

- `app/`: the Fire OS app (Kotlin). One full-screen activity: a WebView of the channel's TV mode with sound allowed
  without a gesture, hardware acceleration, the screen kept awake, the remote's Back, Menu, and Play/Pause handed to the
  page (`window.pnnTv`), a splash screen that stays up until the page reports the picture is on air (`PNNApp.onAir()`),
  and an offline screen with retry. A launcher banner and icon for the Fire TV home screen; it also appears on Android
  TV launchers.
- `web/tv.js`: the TV mode's remote menu (Guide, Scores, Ask PNN, Clip, Radio, Sound), D-pad focus handling, and the QR
  codes. The station serves it to the app with the rest of the channel's page.
- **Tuned for the stick:** the TV mode draws the picture at 30 frames a second (the crawl stays at 60), about a quarter
  less CPU and 8-10 °C cooler on a Fire TV Stick 4K Max than at 60, with no visible difference. Over an hour of
  continuous playback, memory held at 126-144 MB with no creep, and the stick never throttled.
- **The app is the client; the channel is the service.** Like any streaming app, this repository is the Fire TV client.
  The channel it plays (the newsroom, the schedule, the voices, the live data) is PNN's live service at pnn.watch, up
  24/7 and free to watch, so the app can be tested end to end from this repository against the real channel.

## Build and run

Needs JDK 17 and the Android SDK (platform 34 and build tools).

```sh
./gradlew assembleDebug                     # app/build/outputs/apk/debug/app-debug.apk
./install.sh 192.168.1.50                   # builds, installs over Wi-Fi, opens PNN

# or by hand:
adb connect 192.168.1.50:5555
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n watch.pnn.firetv/.MainActivity
```

On the Android TV emulator (1080p): `adb install -r app/build/outputs/apk/debug/app-debug.apk`, then the same
`am start`. Remote keys: `adb shell input keyevent 23` (OK), `21`/`22` (left/right), `4` (Back), `82` (Menu).

Tested on a Fire TV Stick 4K Max (2nd gen, Fire OS 8.1.8.5, Android 11) and the Android TV emulator.

## Screenshots

| | |
|---|---|
| ![The desk, live](screenshots/02-the-desk-live.png) | ![Guide](screenshots/03-guide.png) |
| ![Scores](screenshots/04-scores.png) | ![Ask PNN](screenshots/05-ask-pnn.png) |
| ![Asking from a phone](screenshots/06-phone-and-tv.png) | ![The question answered on air](screenshots/11-your-question-on-air.png) |
| ![The weather map](screenshots/07-weather-map.png) | ![A hurricane on the map](screenshots/08-hurricane.png) |
| ![The sports room](screenshots/09-sports-room.png) | ![Live from the Fed](screenshots/10-live-from-the-fed.png) |

## Built during the hackathon

All of it. PNN's first line of code was written on 2026-09-26, inside the hackathon's submission period, and the
channel has been on the air around the clock since late September. Everything in this repository followed from
2026-10-05: the Fire OS app, the channel's TV mode and its remote menu, the Scores panel and its data feed, the phone
companion by QR code (Ask PNN, Clip), Radio mode, the welcome card, the splash screen, and the tuning and fixes for the
real device. The friction log (`FRICTION.md`) records what we ran into along the way.

## License

Proprietary, all rights reserved (`LICENSE`). Shared privately with the hackathon's sponsor, administrator, and judges
for testing and evaluation.
