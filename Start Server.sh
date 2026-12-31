#!/bin/sh
# Starts the Pickaxe to Orbit server on Linux (and Mac).
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
 echo "Install Node.js 20.10 or newer first, with npm: https://nodejs.org" >&2
 exit 1
fi
exec node "$HERE/server/start.js" "$@"
