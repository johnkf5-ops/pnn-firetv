#!/bin/zsh
# Build PNN for Fire TV and put it on a Fire TV Stick over Wi-Fi, then open it.
#   firetv/install.sh 192.168.1.50        (the stick's address: Settings > My Fire TV > About > Network)
# On the stick, once: Settings > My Fire TV > Developer Options: "ADB debugging" on, and "Apps from Unknown Sources" on
# (on some sticks Developer Options appears after clicking About > the stick's name seven times). The first time, the TV
# asks to allow this Mac's debugging connection: pick "Always allow from this computer".
set -e
IP=${1:?usage: firetv/install.sh STICK_IP}
cd "$(dirname "$0")"
export JAVA_HOME=${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}
ADB=${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb
./gradlew assembleDebug -q 2>&1 | grep -v "SDK XML" || true
$ADB connect "$IP:5555"
for i in {1..20}; do
  $ADB -s "$IP:5555" get-state 2>/dev/null | grep -q device && break
  echo "waiting for the stick (accept the debugging prompt on the TV)..."
  sleep 3
done
$ADB -s "$IP:5555" install -r app/build/outputs/apk/debug/app-debug.apk
$ADB -s "$IP:5555" shell am start -n watch.pnn.firetv/.MainActivity
echo "PNN is on the TV."
