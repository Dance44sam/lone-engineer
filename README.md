# Pickaxe to Orbit

A first-person 3D survival and space game that runs in your browser. Gather resources, build machines, launch rockets, reach the Moon, and play with friends.

## Play

Open the game page linked in this repository's **About** box, or download `index.html` and open it. It needs an internet connection to load its 3D library.

**Create new world** starts a campaign or a sandbox with a name you choose, and **Continue world** lists every world you have. Options, graphics and the help open from the same menu. The help has every topic with search, and F1 opens it in the game.

In a campaign, press **N** for missions. They pay with materials, science and points for your rank, and you can swap any of them. The Moon and the planets are not on the map until your tracking satellites find them: one around Earth finds the Moon, three around Earth and three around the Moon find the first planet, and the others also need satellites around the sun and around planets you have already found. In a sandbox everything shows from the start.

Saves stay in your own browser unless you sign in. Without an account, a save made with a downloaded file does not show up on the web page, or the other way round.

Phones and tablets get touch buttons by themselves. The button with four corners in the main menu and the pause menu opens full screen. iPhones and some iPads only allow that for games on the Home Screen, so there the button explains how to add it. On a slow computer, press **O** and choose a lower graphics level.

### 3D clouds

Both versions can draw clouds with real shape that cast shadows and that you can fly through. They are off at first, because they need a good graphics card. Turn them on in **Settings** (**O**), **Graphics**, **3D clouds**. With them comes weather: clear skies, clouds, rain and thunderstorms that move over the Earth. Friends in the same world with 3D clouds on have the same weather. It can be switched off on the same page.

### Fabulous graphics

**Fabulous** is the graphics level above High, for strong graphics cards. Polished parts and lakes mirror the sky, corners get soft shading, bright things glow, and there is more grass, sharper shadows, a longer view and 3D clouds. Reflections, and soft shading with glow, also have switches of their own. The game never picks Fabulous by itself.

### Beautiful graphics

**Beautiful** is everything in Fabulous plus trees made of real leaves: you see through the gaps, sunlight shines through them and they move in the wind. Ferns, bushes and wild flowers grow between them. The trees also have a switch of their own (**Trees**) in the graphics settings.

### Monsters

Monsters are off unless you switch them on, when you create a world or later in the pause menu. At night, creatures of living rock dig themselves out of the ground and attack you and what you have built. There are more of them every night, and they leave at sunrise. Your tool works as a weapon, they stay away from campfires and lamps, walls hold them back, and with power a shock tower fights them and a repair post mends damage. If you are knocked out you wake up by your nearest campfire. Friends see each other's monsters, but everyone's monsters only go for that player and their own things.

### The standalone version

This is the same game with heavier graphics: light that scatters through the air, glow, and richer skies. It needs a separate graphics card to run well. It works without the internet, except for playing with friends and signing in.

**On Windows** you need nothing else, not even a browser. Download the Windows zip from the [latest release](https://github.com/Dance44sam/picktoorbit/releases/latest), unpack all of it and double-click `Pickaxe to Orbit.exe`.

**On Linux** (64-bit Intel or AMD) you need no browser either. Download the Linux zip, unpack it, open a terminal in the folder and run `sh "Play Pickaxe to Orbit.sh"`. Some systems, such as Ubuntu 24.04, need one permission first. The starter then shows the command to run once.

**For a much smaller download**, use the browser zip from the same page, which is the `standalone` folder. It opens in a browser you already have: Google Chrome, Microsoft Edge, or on Linux also Chromium or Brave. Keep the folder together. On Windows, double-click `Play Pickaxe to Orbit.cmd` in it. On Linux, open a terminal in the folder and run `sh "Play Pickaxe to Orbit.sh"`. Many Linux desktops also let you right-click the file and choose **Run as a Program**. Browsers from Flatpak are not found, and Chromium from the Snap store can only open the game from a folder inside your home folder. Each version opens in its own window and keeps its own saves. To bring a world over, choose **Move saves to another device or version** in the main menu, save the file in one version and load it in the other. The file also holds your player keys, so keep it to yourself.

All versions can play together and use the same servers and mods.

### Delta-v, the Moon and Aurora

Before a launch, the flight check shows how much speed (delta-v) each stage of your rocket can give and which trips that is enough for. Fuel has weight, so stages work better than one big tank. Only the lowest engines fire. When their tanks are empty, the stage drops by itself and the next one lights. Side boosters go together: hang them on radial decouplers, with a liquid engine under a tank or as a solid booster that lights at liftoff and burns to the end. A stage or booster with a probe core and an engine saves some fuel and lands itself, and anything you drop with a core in it stays a probe you can fly. You can also make your own stage plan in the flight check, or with Stages in flight, and Settings can leave the dropping to you (Space). For a ready design, use the hammer on a launch pad: it can put together a small Starship with its booster, 30 m tall. **Auto orbit** flies it up while the booster lands itself, and **Auto land** brings the ship down with its heat tiles first and swings it upright for the landing. Coming back from orbit without a heat shield burns a craft up well above the clouds. Earth is 68 km in radius, and reaching orbit takes at least 1000 m/s, more with weak engines. Going to the Moon and back takes about 1900 m/s. Aurora, an icy planet with thin air, goes around the sun on its own path: target it and choose **Plan a trip**, and the planner waits for the right moment and works out the burn.

The first craft that reaches space (700 m) earns 10 science, and every later one launched from Earth earns 3. When a probe crashes, the camera stays at the wreck until you press **F**. Auto orbit always ends well above the air.

### Trips and signals

- **Planning burns:** open the map (**M**), click your orbit and pull the colored handles. The map shows where you will meet the Moon or another planet and how close you will pass. Target a planet and choose **Plan a trip** to have the burn worked out.
- **Signals:** a craft without a pilot needs a radio path home. The small antenna inside a core reaches about halfway to the Moon, and a normal antenna reaches the Moon well. Planets block it, and any craft with an antenna and power passes it on. Green lines on the map show the links. Settings (**O**) can limit this to your own tracking stations, or turn it off.
- **Heat:** falling back from orbit burns up any craft without a heat shield. The part in front goes first and shelters the rest, then the next one is in front, and so on. Whatever flies behind a heat shield is safe.

### Runways

Research Concrete, open the **Runway** tab in the crafting menu, and place the pieces end to end. R turns a piece. 8 to 10 pieces make about 200 m. In a spaceplane, yellow markers show your runways and an arrow points to the nearest one off screen. O lines up with a runway that is ahead of you and at least 140 m long.

### Planes and parts

In a career, light planes come first: **Light aircraft** is researched just before the first rockets, and gives a light cockpit, delta wings, a propeller and a jet engine. Spaceplanes come after a Moon landing.

Jet engines use very little fuel but only work in air, and the hybrid engine also flies to orbit. There are delta and swept wings, canards, a tailplane, air brakes, a large fuselage and heavy landing gear. In flight, right-click a part (press and hold on a phone) to see its fuel, thrust, charge, weight and heat.

The highest mountains now reach above the clouds. **Settings → Graphics → Ground detail from orbit** makes coasts and mountains sharper from high up.

### Power, boats and side parts

- **Power:** windmills, steam engines, generators and solar panels make power for the machines around them. Cables show what is connected, and power poles reach farther. Powered miners, sawmills and refineries produce more, blast furnaces need no wood, and base batteries keep what is left over. Press **E** on a generator, pole, battery or miner to see what is made and used.
- **Boats:** place a boat dock at the edge of deep water, press **E** and choose a boat. A river with rapids, Koivukoski, runs into the lake near your first base, and its current carries you along.
- **Rovers:** craft a rover, place it on any world and press **F** to drive it at up to about 120 km/h. Put three or more radial wheels on a probe and you can drive it after it lands, for example to a richer place to mine. Cargo containers bring more home.
- **Meteorites:** from the electric drill on, one falls every 10 to 20 minutes near you. Mine it for ore, gold and platinum. Its marker can be hidden in Settings.
- **Turning parts:** **R** turns a part, **V** tips it over, **Shift+V** rolls it and **T** straightens it. Coloured rings around the part show which way each one goes.
- **Side parts:** antennas, batteries, solar panels, sensors, parachutes and small tanks that hang on the side of a craft.

### If a world breaks

The game sets broken things aside and opens the rest of your world. If it cannot open at all, you can repair it, go back to an earlier copy or save it to a file. Bring back what was set aside from the pause menu.

### Capsule, ladders and ore

- **Space capsule:** a cone with three seats, and its own controls, air, battery and small antenna. Press **V** in flight to sit inside, with a live screen and windows you can look out of.
- **Names:** name a craft in the flight check, and rename it later with the pencil in flight or on the map.
- **Solid rockets and ethalox:** the first orbital rockets in career. Solid stages stack on each other, and two of them are enough for orbit. Ethalox comes from wood. Nosecones cut the drag.
- **Quicksaves:** **F5** keeps the exact moment, even in mid-flight, and **F9** twice goes back to it. Both are in the pause menu too. Only when you play alone.
- **Stranded?** Choose *Go back to a base* in the pause menu, and your emergency capsule takes you to any base on Earth or on the world you are on.
- **Floating inside:** press **F** in a space capsule, a Starship or the station's control room to unbuckle, then **WASD**, **Space** and **C** to float around. **F** also uses the chair and the hatch. On a spacewalk, ships and stations are solid.
- **Ladders:** stand next to an access ladder and press **Space** or **W** to climb, **C** or **S** to go down. On a spacewalk, **G** grabs a ladder and lets go again.
- **Ore:** rocks and ore do not come back once they are used up. Iron and copper lie in a few rich patches, and the coloured spots on the ground have ore under them.

## Play with friends

Choose **Play with friends** in the main menu. Host a game and send the code, or type in a code you were given. Everyone needs the same version of the game. Your hosted worlds are listed there, so you can have several and go back to any of them. **Host a singleplayer world** opens a world you play alone, with your base, ships and progress in it, and everything stays in that one world.

Everyone keeps their own base, resources and research, and you see each other's ships and buildings. Press **F2** to team up. Teammates can dock ships that have docking collars (**G**), share fuel and power (**R**), ride along in a free seat (**F**), refuel at each other's launch pads and give each other things. Time warp is off in multiplayer. Players connect directly to each other, so their computers can see each other's internet address.

## The same worlds on all your devices

**Sign in** in the main menu is optional. With an account, the worlds you play alone and the ones you host for friends go online and show up wherever you sign in: the web page, a phone, the standalone version and the desktop app. They go online every few minutes while you play, and when you save and quit.

- **Two devices at once:** if a world was played on two devices, both are kept. The one on the device you are using gets "(copy)" in its name.
- **Without internet:** everything is saved on the device as always and goes online later.
- **Deleting:** a world you delete while signed in is deleted on all your devices.
- **What is kept:** your email address, player name and worlds, in Firebase, a service from Google. **Delete account** on the account page removes all of it.

To run your own copy of the game with accounts, make a Firebase project with email sign-in and a Firestore database, publish the rules in `work/firestore.rules`, and put the project's web key and id in `CLOUD_AT` in `work/cloud.js`. Without them the game has no sign-in button.

## Run an always-on server

The server keeps one code open all the time, so nobody has to host.

1. Install [Node.js](https://nodejs.org) 20.10 or newer.
2. Download the server zip from the [latest release](https://github.com/Dance44sam/picktoorbit/releases/latest) and unpack it.
3. On Windows, double-click `Start Server.cmd`. On Linux, open a terminal in the folder and run `sh "Start Server.sh"`. It works on ordinary 64-bit computers and on 64-bit ARM, such as a Raspberry Pi 4 or 5.

It prints a code and a link to send to friends. No router settings are needed. Type `help` for commands, such as `players`, `say`, `kick`, `mode`, `max` and `stop`.

Settings are in `server-config.txt`, next to `Start Server.cmd`. The server makes it on its first start. You can change the name, welcome message, mode, number of players, code, automatic updates and saving. Save the file, then type `reload` in the server window. Commands such as `max 10` update the file too, and updates never overwrite what you wrote.

The server looks for a new version here every 10 minutes and installs it when nobody is playing. It checks every file first, and goes back to the old version if the new one does not start. Turn this off with `autoupdate off`.

### Progress on the server

The server keeps each player's base, resources, research and ships in `server/data/players`. Everyone starts fresh on a server, and sandbox and campaign are kept apart. Bases and ships are only visible to others while their owner is online.

- **Another device:** a player finds their private player key in the Esc menu, and types it in under **I have a player key** when joining. Anyone who has the key can play as them.
- **Lost key:** type `newkey` and the player's name in the server window.
- **Older copies:** one is made about once an hour, and `older-copies` sets how many are kept. `restore` goes back to one.
- **Who is saved:** type `saves`.
- **Safety copy:** copy the `server/data` folder somewhere else now and then.

Whoever runs the server can open and change the saves, and the server does not check how progress was earned. Set `server-saves = off` to leave progress in each player's own browser.

## Desktop app (Windows and Linux)

The `desktop` folder turns the standalone version into an app with its own window and saves. It works without the internet. To build it, install Node, then in the `desktop` folder run `npm install` and `node build.js`. With Node 20, use `node --experimental-require-module build.js`. Add `linux` at the end to build the Linux version. The finished app is in `desktop/dist`. Close it before you build again.

## Mods

A mod is a small text file that adds parts and planets, or changes numbers. Mods only hold data and cannot run programs. Choose **Mods** in the main menu to add one, and start from [mods/example-mod.json](mods/example-mod.json) or [mods/example-planets.json](mods/example-planets.json).

- **parts:** each has a `name`, a `type` (`tank`, `engine`, `frame` for ships or `block` for buildings), `cost`, `color` and `height` (1 to 4). `wide` makes a ship part two blocks wide, and `weight` is 1 for an ordinary part.
- **Tanks** also have `fuel` (`fuel`, `methalox`, `hydrogen` or `xenon`) and `capacity`. **Engines** have `fuel`, `thrust` and `burn` (fuel per second).
- **needs:** the name of a part in the game. The new part unlocks together with it in a campaign.
- **shape:** up to 24 pieces, each with `is` (`box`, `cylinder`, `cone` or `sphere`), `size`, `at`, `turn` in degrees, `color` and `glow` (0 to 1).
- **change:** new `cost`, `thrust`, `burn` or `capacity` for parts that are already in the game.
- **planets:** up to 8 rocky worlds that circle Earth. Each has a `name`, `radius` in km (0.3 to 5), `gravity` (Earth is 11), `distance` from Earth in km (15 to 200, on a scale where the Moon is at 60; the game stretches it to fit its larger Earth), `angle` and `tilt` of the orbit in degrees, `color` for low ground and `high` for high ground, `rough` and `craters` (0 to 1), `air` (0 for none, Earth is 1) and `sky`, the color of the air. A planet that is too close to another one, or too light to orbit, is left out and the game tells you why. Added planets have no water or trees.

Friends who join you get your mods for that world. On an always-on server, put the files in a folder called `server-mods` next to `server-config.txt`. If you switch a mod off, things made with it wait in your save until you switch it on again.

## Changing the game

The game is built from `work/base.html` and the other pieces in `work`. Do not edit `index.html` by hand.

- `node work/build.js` builds the game.
- `node work/build-standalone.js` builds both versions of the game.
- `node work/release.js 1.0.1` builds it and gives the server a new version number, which makes running servers update.
- `node --experimental-websocket work/measure.js low` measures memory and drawing work on a graphics level.
- `node --experimental-websocket work/test1.js` (up to `test36.js`) runs the tests. They use Microsoft Edge on Windows.
