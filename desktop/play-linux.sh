#!/bin/sh
# Starts Pickaxe to Orbit on Linux. Nothing has to be installed.
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
# The game runs shut in, so it cannot reach the rest of the computer. Some systems, such as Ubuntu 24.04, only allow that with a helper that belongs to the system.
# The helper needs a path without spaces, so it gets a place of its own. That is done once, and also works for later versions.
BOX=/usr/local/lib/pickaxe-to-orbit/chrome-sandbox
if command -v unshare >/dev/null 2>&1 && ! unshare -Ur true 2>/dev/null; then
 if [ -u "$BOX" ] && [ "$(stat -c %u "$BOX")" = 0 ]; then export CHROME_DEVEL_SANDBOX="$BOX"
 else
  echo "This Linux needs a permission before the game can start safely. Run this once in a terminal:" >&2
  echo >&2
  echo " sudo install -D -o root -g root -m 4755 \"$HERE/sandbox-helper\" $BOX" >&2
  echo >&2
  echo "Then start the game again." >&2
  command -v notify-send >/dev/null 2>&1 && notify-send "Pickaxe to Orbit" "One permission is needed first. Start the game from a terminal to see how."
  exit 1
 fi
fi
exec "$HERE/Pickaxe to Orbit" "$@"
