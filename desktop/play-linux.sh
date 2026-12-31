#!/bin/sh
# Starts Pickaxe to Orbit on Linux. Nothing has to be installed.
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
BOX="$HERE/chrome-sandbox"
# The game runs shut in, so it cannot reach the rest of the computer. Some systems, such as Ubuntu 24.04, only allow that after a one-time permission.
if command -v unshare >/dev/null 2>&1 && ! unshare -Ur true 2>/dev/null && ! { [ -u "$BOX" ] && [ "$(stat -c %u "$BOX")" = 0 ]; }; then
 echo "This Linux needs a permission before the game can start safely. Run this once in a terminal:" >&2
 echo >&2
 echo " sudo chown root '$BOX' && sudo chmod 4755 '$BOX'" >&2
 echo >&2
 echo "Then start the game again." >&2
 command -v notify-send >/dev/null 2>&1 && notify-send "Pickaxe to Orbit" "One permission is needed first. Start the game from a terminal to see how."
 exit 1
fi
exec "$HERE/Pickaxe to Orbit" "$@"
