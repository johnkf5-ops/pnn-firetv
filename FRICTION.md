# Friction log: PNN for Fire TV

What got in the way while building PNN's Fire TV app, kept as it happens for the Amazon Appstore hackathon's friction
log (up to 10% bonus) and for Amazon's teams. Newest last.

## 2026-10-05: setup on an Apple Silicon Mac, command line only

- **Java for the SDK tools.** Homebrew's `android-commandlinetools` needs Java, and the suggested `temurin` cask installs
  a system package that asks for an admin password, which a scripted or AI-assisted setup can't type. Homebrew's
  `openjdk@17` formula (no password) worked. A note in the Fire TV "set up without Android Studio" docs would help.
- **Two copies of the tools, two SDK roots.** The Homebrew `avdmanager` ignored the SDK the Homebrew `sdkmanager` had
  just installed into (`--sdk_root`): "Package path is not valid" for the Android TV system image. Installing
  `cmdline-tools;latest` into the SDK and using that copy fixed it.
- **A version warning on every build**: "This version only understands SDK XML versions up to 3 but an SDK XML file of
  version 4 was encountered" (AGP 8.7 with the current command-line tools). Harmless, but it looks like an error.
- **Which stick to buy.** The Fire TV Stick 4K Select runs Vega OS, the 4K Max (2nd gen) Fire OS; the product pages
  don't make the OS obvious, and it decides what you can build and test.
- **Inspecting the app's web view.** Playwright's `connectOverCDP` can't attach to an Android WebView ("Browser context
  management is not supported"); the raw DevTools protocol over `adb forward` works. A short "debug your web content
  on Fire TV" recipe (enable `setWebContentsDebuggingEnabled`, `adb forward`, chrome://inspect) would save time.

- **2026-10-05, first install on the real stick** (Fire TV Stick 4K Max, AFTKRT "karat", Fire OS 8.1.8.5, Android 11).
  The owner read out the stick's **MAC address** from About → Network, not its IP: the two sit on the same screen and
  look alike to a non-developer. We found the stick on the network anyway (the Fire TV's MAC prefix in the ARP table,
  then the one address with ADB's port 5555 open) and connected. Our own `install.sh` also failed under zsh: the
  apostrophe in its usage message ("the stick's IP") broke the `${1:?...}` expansion; fixed. After that: one command,
  "Always allow" on the TV, installed and running in about a minute.


## 2026-10-10: the demo video, and a scene that was black on the TV

- **Video in the app's web content plays black.** A short `<video>` in the page (a 3D scene in one of our segments)
  showed a black rectangle on the stick, with its sound and timing fine. Drawing the video into a canvas was black too,
  and `screencap` returns a black screen while a video plays. Severity: high (a whole scene of the show). Workaround:
  the video as a sequence of image frames drawn on the page's canvas. Suggestion: document how inline video works in
  the Fire OS WebView, or make it work as in Chrome on Android.
- **Recording the screen for the demo.** `adb shell screenrecord` is blocked on Fire OS; scrcpy over ADB works but gets
  about 9 frames a second (the stick can't draw the app and encode at once), so anything moving fast stutters.
  Severity: medium. Workaround: scrcpy for the device footage with the crawl hidden, plus the same page rendered frame
  by frame on a computer. Suggestion: allow screen recording in developer mode, or document a capture setup.
- **A song took 36 seconds to start.** A 3-minute MP3 at 44.1 kHz, decoded with Web Audio on the stick, took about 36
  seconds before it could play. Severity: medium. Workaround: re-encoded at 48 kHz; it starts at once. Suggestion: note
  the device's native sample rate, and the cost of resampling, in the media docs.
- **Back on the home screen by accident.** While filming, a second Back press with nothing open left the app (as we
  designed it), and the next key presses landed on the Fire TV home screen. Not a platform bug; noted for anyone
  scripting a demo over ADB: send Menu to close panels, never Back twice.
