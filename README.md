# Lone Engineer

A first-person 3D survival and space game that runs in your browser. Gather resources, build machines, launch rockets, reach the Moon, and play with friends.

## Play

Open the game page linked in this repository's **About** box, or download `index.html` and open it. It needs an internet connection to load its 3D library.

Saves stay in your own browser. A save made with a downloaded file does not show up on the web page, or the other way round.

## Play with friends

Choose **Play with friends** in the main menu. Host a game and send the code, or type in a code you were given. Everyone needs the same version of the game.

Everyone keeps their own base, resources and research, and you see each other's ships and buildings. Press **F2** to team up. Teammates can dock ships that have docking collars (**G**), share fuel and power (**R**), ride along in a free seat (**F**), refuel at each other's launch pads and give each other things. Time warp is off in multiplayer. Players connect directly to each other, so their computers can see each other's internet address.

## Run an always-on server

The server keeps one code open all the time, so nobody has to host.

1. Install [Node.js](https://nodejs.org) 20.10 or newer.
2. Download this repository (**Code**, then **Download ZIP**) and unpack it.
3. On Windows, double-click `Start Server.cmd`. Elsewhere, run `node server/start.js`.

It prints a code and a link to send to friends. No router settings are needed. Type `help` for commands, such as `players`, `say`, `kick`, `mode`, `max` and `stop`.

Settings are in `server-config.txt`, next to `Start Server.cmd`. The server makes it on its first start. You can change the name, welcome message, mode, number of players, code automatic updates and saving. Save the file, then type `reload` in the server window. Commands such as `max 10` update the file too, and updates never overwrite what you wrote.

The server looks for a new version here every 10 minutes and installs it when nobody is playing. It checks every file first, and goes back to the old version if the new one does not start. Turn this off with `autoupdate off`.

### Progress on the server

The server keeps each player's base, resources, research and ships in `server/data/players`. Everyone starts fresh on a server, and sandbox and campaign are kept apart. Bases and ships are only visible to others while their owner is online.

- **Another device:** a player finds their private player key in the Esc menu, and types it in under **I have a player key** when joining. Anyone who has the key can play as them.
- **Lost key:** type `newkey` and the player's name in the server window.
- **Older copies:** one is made about once an hour, and `older-copies` sets how many are kept. `restore` goes back to one.
- **Who is saved:** type `saves`.
- **Safety copy:** copy the `server/data` folder somewhere else now and then.

Whoever runs the server can open and change the saves, and the server does not check how progress was earned. Set `server-saves = off` to leave progress in each player's own browser.

## Changing the game

The game is built from `work/base.html` and the other pieces in `work`. Do not edit `index.html` by hand.

- `node work/build.js` builds the game.
- `node work/release.js 1.0.1` builds it and gives the server a new version number, which makes running servers update.
- `node --experimental-websocket work/measure.js low` measures memory and drawing work on a graphics level.
- `node --experimental-websocket work/test1.js` (up to `test12.js`) runs the tests. They use Microsoft Edge on Windows.
