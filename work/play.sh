#!/bin/sh
# Opens the standalone game on Linux, in a window of its own and with its own saves.
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
PAGE="file://$(printf %s "$HERE" | sed 's/%/%25/g;s/ /%20/g;s/#/%23/g;s/?/%3F/g')/index.html"
SAVES="${XDG_DATA_HOME:-$HOME/.local/share}/lone-engineer"
APP=
for b in google-chrome-stable google-chrome microsoft-edge-stable microsoft-edge brave-browser chromium chromium-browser; do
 if command -v "$b" >/dev/null 2>&1; then APP=$b; break; fi
done
if [ -z "$APP" ]; then
 MSG="Pickaxe to Orbit needs Google Chrome, Chromium, Microsoft Edge or Brave. Install one and try again."
 echo "$MSG" >&2
 command -v notify-send >/dev/null 2>&1 && notify-send "Pickaxe to Orbit" "$MSG"
 exit 1
fi
# Chromium from the Snap store, as on Ubuntu, may only write in a folder of its own.
case "$APP" in chromium*) [ -e /snap/bin/chromium ] && SAVES="$HOME/snap/chromium/common/lone-engineer";; esac
[ -n "$LE_TEST_SAVES" ] && SAVES=$LE_TEST_SAVES
mkdir -p "$SAVES"
nohup "$APP" --app="$PAGE" --user-data-dir="$SAVES" --no-first-run --no-default-browser-check --ignore-gpu-blocklist --autoplay-policy=no-user-gesture-required --start-maximized "$@" >/dev/null 2>&1 &
