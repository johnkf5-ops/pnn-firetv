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

