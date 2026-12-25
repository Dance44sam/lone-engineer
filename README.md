# Lone Engineer

A first-person 3D survival and space game that runs in your browser. Gather resources, build machines, launch rockets, reach the Moon, and play with friends.

## Play

Open the game page linked in this repository's **About** box, or download `index.html` and open it. It needs an internet connection to load its 3D library.

Saves stay in your own browser. A save made with a downloaded file does not show up on the web page, or the other way round.

## Play with friends

Choose **Play with friends** in the main menu. Host a game and send the code, or type in a code you were given. Everyone needs the same version of the game.

You can see each other move and chat. Buildings and vehicles are not shared yet, and time warp is off in multiplayer. Players connect directly to each other, so their computers can see each other's internet address.

## Run an always-on server

The server keeps one code open all the time, so nobody has to host.

1. Install [Node.js](https://nodejs.org) 20.10 or newer.
2. Download this repository (**Code**, then **Download ZIP**) and unpack it.
3. On Windows, double-click `Start Server.cmd`. Elsewhere, run `node server/start.js`.

It prints a code and a link to send to friends. No router settings are needed. Type `help` for commands, such as `players`, `say`, `kick`, `mode`, `max` and `stop`.

The server looks for a new version here every 10 minutes and installs it when nobody is playing. It checks every file first, and goes back to the old version if the new one does not start. Turn this off with `autoupdate off`.

The server passes on positions and chat, and keeps the shared time. It does not store buildings yet.

## Changing the game

The game is built from `work/base.html` and the other pieces in `work`. Do not edit `index.html` by hand.

- `node work/build.js` builds the game.
- `node work/release.js 1.0.1` builds it and gives the server a new version number, which makes running servers update.
- `node --experimental-websocket work/test1.js` (up to `test5.js`) runs the tests. They use Microsoft Edge on Windows.
