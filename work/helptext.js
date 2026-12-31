// ---- The help menu: topics by subject, with search and links between them. Works in the main menu and in the game.
// In a topic, "1. " starts a step, "- " a point and "! " a tip. The last item lists topics that belong together.
const HELP=[
['Start here',[
 ['start','What this game is about',`You start with empty hands and end up on other planets, all on your own.
1. Gather wood and stone, then ore.
2. Research better tools and machines.
3. Let miners, pipes and furnaces work for you.
4. Fly light planes, small sounding rockets, and then rockets that reach orbit.
5. Put satellites up to find the Moon and the planets, and go there.
! The box in the top right corner always says what to do next. Press the line under the research to go straight there.`,'gather research tutorial'],
 ['tutorial','Tutorial',`Three short lessons that you can start whenever you like: your first metal, your first small rocket, and your first rocket to orbit. A small box shows one step at a time and moves on when you have done it.
! You can skip a step or stop the lesson at any time. Nothing is lost.`,'start firstorbit'],
 ['gather','Gathering and digging',`Point at a tree, a rock or a deposit and hold the mouse button or E.
- Iron lies in blue ore and copper in red ore. Both need a pickaxe.
- Trees, rocks and ore do not come back once they are used up. When a place runs out, walk on or dig in the coloured ground.
- Point at the ground and hold E to dig. Tools get faster with research.
- The ground within 5 m of water cannot be dug.`,'ovens miners caves'],
 ['research','Research',`Press B to research what the box in the top right corner shows. It lists what it costs and what you have.
- New things to craft are marked in your bag until you have looked at them.
- Some research first needs a flight. The box says which one.
- After the first big rocket the costs grow, so let machines collect for you.`,'missions miners gold'],
 ['build','Crafting and building',`1. Press I to open the bag. Choose a tab and click what you want to make.
2. Pick it in the bar at the bottom, with the number keys or the scroll wheel.
3. Point where it should go and press E or click.
- R turns a part, V tips it over, Shift + V rolls it, and T makes it straight. Shift + R turns the other way.
- L places parts freely, off the grid.
- X picks an aimed part up again. Z switches to taking things apart.
! Shift-click in the bag makes five at once. The pin next to a material keeps its amount on screen.`,'rockets chests paint'],
 ['stuck','I am stuck',`- Far from home: choose Go back to a base in the pause menu.
- A launch went wrong: the pause menu can go back to before the last launch, and F9 twice loads your quicksave.
- A missing material: press the line under the research. It opens the right place or the right topic.
- A craft that will not fly: the flight check lists what is missing. The question mark there explains it.
- A world that will not open: the game sets broken things aside, and can repair the world or open an earlier copy.`,'stranded quicksaves checks'],
 ['phone','Phones and tablets',`- The left circle walks and steers. Drag anywhere else to look, and pinch to zoom in flight.
- Use gathers and presses things. Place puts a part down. Bag opens your things.
- More holds the other actions: missions, jetpack, map and settings.
- In flight, Launch and Stage are one button, and the slider is the throttle. The bar at the bottom scrolls sideways.
- Press and hold on a part of your craft to see its numbers.
! Turn the phone sideways for more room.`,'keys speed']]],
['Base and materials',[
 ['ovens','Ovens and metal',`Press E on an oven to open it. Each ore has its own row, and several can melt at once.
- A kiln melts iron and copper, and needs a burning campfire within 5 m.
- A furnace needs no campfire and also melts gold.
- A blast furnace melts platinum too. With power it needs no wood, and it keeps full speed with many ores at once.
! Join a miner, an oven and a chest with pipes and it all works by itself.`,'pipes power gold'],
 ['miners','Auto miners',`Auto miners dig stone, iron and copper while you do other things. They work much faster with power, and three times faster with the electric drill.
- With the electric drill they also find gold.
- Mining probes do the same on other worlds.`,'pipes power miningprobe'],
 ['pipes','Pipes',`Pipes come with the auto miner research (Machines tab).
1. Hold pipes and press E on where things come from.
2. Press E on where they should go.
- Miner → furnace → chest smelts and collects by itself. A sawmill or a chest can feed wood to a furnace.
- One machine can have many pipes. What does not fit goes to your bag.
- X picks a pipe up.`,'miners ovens chests'],
 ['chests','Chests',`Click something to store it or take it out. Shift-click moves all of it. You can name the chest too.`,'pipes'],
 ['power','Power',`Windmills, steam engines, generators and solar panels make power.
- Machines within 22 m of each other join by themselves. A power pole (Power tab) reaches 48 m.
- Miners, sawmills, refineries and workshops are faster with power.
- Base batteries save what is left over.
- Press E on a generator, pole, battery or miner to see what is made and used.
! Parked craft, boats and rovers charge near a base with power.`,'miners workshop'],
 ['workshop','Workshop: plates, circuits and turbopumps',`Bigger rocket parts need steel plates, circuits and turbopumps. Order them in a workshop (Machines tab, after Rocket engineering).
- A turbopump is itself made of steel plates and a circuit, so plan ahead.
- It works without power, but about three times as fast with 30 kW. Several workshops share the work.`,'power rockets'],
 ['fuels','Fuels and the refinery',`Press E on a refinery to make propellants. It makes plain fuel by itself.
- Ethalox is made from wood and stone. Its engines are cheap and strong, but thirsty.
- Methalox is made from fuel. Its engines go further, and burn blue.
- Hydrolox comes from water and goes further still.
- Hydrogen and xenon drives go furthest, but push weakly or cost more.
! Every fuel needs its own tanks. An engine and its tank must match.`,'hydrolox solids dv'],
 ['hydrolox','Water and hydrolox',`1. Put a water pump at the edge of any water.
2. Join it to an electrolyzer with a pipe, and the electrolyzer to a chest.
3. Give the electrolyzer 25 kW, and choose hydrogen or hydrolox.
- Hydrolox uses the orange tanks.`,'pipes power fuels'],
 ['gold','Gold and platinum',`Deposits are rare on Earth. There is more of both on the Moon and other worlds.
- Gold also turns up more than 5 m down, and in auto miners with the electric drill.
- Platinum turns up below 16 m.
- Gold ore needs a furnace, and platinum ore a blast furnace.
! Meteorites carry both.`,'meteors ovens caves'],
 ['caves','Caves and tunnels',`Look for a ramp that leads into the ground. One is a short walk from where you start. Coloured rock in the walls is ore.
- To dig a tunnel, go down about 4 m, look straight at the wall and hold E.
- Point at the floor to dig down and at the roof to dig up.
- You can build in caves too, but craft need open sky to launch.`,'gather gold'],
 ['monsters','Monsters',`Off unless you switch them on, when you create a world or in the pause menu.
- Creatures of living rock dig themselves up at night, more of them every night. They leave at sunrise.
- Hit them with your tool. They do not come up near campfires and lamps.
- Walls hold them back. A shock tower fights them and a repair post mends damage; both need power.
- If you are knocked out, you wake up by your nearest campfire.`,'power']]],
['Goals',[
 ['missions','Missions, points and medals',`Press N. Three missions are open at a time, and you can swap any of them.
- They pay with materials for your next research, science and points.
- Points raise your rank, and every rank helps you gather more.
! No mission is ever needed to go on.`,'science satellites'],
 ['science','Science',`Later research needs science.
- The first craft that reaches space, above 700 m, gives 10. Later ones from Earth give 3.
- Missions pay science too.
- Put a science sensor and an antenna on a craft. In orbit, press Y to survey and U to send the result home.`,'missions signals'],
 ['satellites','Finding the Moon and the planets',`The Moon and the planets are not on the map until your satellites find them.
- One satellite around Earth finds the Moon.
- Three around Earth and three around the Moon find the first planet.
- The next ones also need satellites around the sun and around planets you have found. The map shows what is missing.
A satellite is any uncrewed craft with an antenna and power, in an orbit that stays above the air. Craft with only a core's own small antenna do not count.`,'firstorbit moon planets'],
 ['meteors','Meteorites',`Once you have the electric drill, one falls every 10 to 20 minutes, a few hundred metres from you and never on your base.
- Follow the marker and mine it for iron, copper, gold and platinum ore.
- Hide the markers in Settings, or in the Markers list on the map.`,'gold rover']]],
['Rockets',[
 ['sounding','Your first small rocket',`Research Solid propellant first. The parts are in the Sounding tab.
1. Stack from the ground up: fins, solid motor, instrument nose.
2. Point at it and press F, then Launch.
3. Press Space. The motor lights at once.
4. It comes down on its own parachute. Walk to it and pick it up.
- Reach 200 m to unlock the large motor, then 700 m to unlock big rockets.
! It has no steering, so build it on flat ground.`,'solids firstorbit'],
 ['firstorbit','Your first rocket to orbit',`This one flies on solid stages alone, and is the cheapest way up. From the ground up:
1. Long solid stage
2. Decoupler
3. Vacuum solid stage
4. Battery
5. Probe core
6. Control lever
7. Antenna
8. Pointed nosecone
Point at it and press F, then Launch. Press L for auto orbit and watch. Press B to go back to your base while the probe stays in orbit.
! With liquid fuel: heavy engine, jumbo tank, decoupler, heat shield, battery, probe core, antenna and parachute. That one can come home again.`,'solids stages home dv'],
 ['rockets','Building a rocket',`A spacecraft needs an engine, a tank with the right fuel, and something that steers: a probe core, or a seat with a control lever.
- Cores have a small control lever, battery and antenna inside. Add the separate parts for longer trips.
- With a seat you also need a control lever, a battery and an antenna, and an oxygen pump for trips over 5 minutes.
- A nosecone at the very front lets it slip through the air. The slanted one is for boosters on the side.
- Fins at the back keep the nose in front.
- Side parts hang on the side of a craft, at the height you point at.
- Heavier ships need more engines and more parachutes.`,'stages dv checks bigrockets'],
 ['checks','The flight check',`Point at a craft and press F. The check shows its weight, push, power and delta-v, and lists what will go wrong.
- Any craft can be launched. If something is wrong, it asks for a second press.
- Thrust to weight must be above 1 to lift off. About 1.5 to 2.5 is good.
- The slider sets how much fuel you take.
- The list of trips shows how far the craft can get.
- Stage lines show which engines fire when.`,'dv stages rockets'],
 ['dv','Delta-v: how far you can go',`Delta-v is how much a rocket can change its speed before its fuel is gone. It decides where you can go.
- Reaching orbit takes about 1000 to 1200 m/s.
- The flight check shows the delta-v of every stage, solid ones too, next to what each trip takes.
- In flight, Stage is what the burning stage has left, and Delta-v is all of it.
- Fuel is heavy, so a bigger tank helps less and less. An extra stage helps more.`,'stages checks firstorbit'],
 ['stages','Stages',`Put a decoupler between two parts, each with its own engine or solid stage. Only the lowest one burns.
- When a stage is empty it drops by itself and the next one lights. Space does the same by hand.
- Settings can turn the automatic part off.
- For your own order, choose Change the stages in the flight check, or Stages in flight. Pick the stage where each engine or solid stage lights and each decoupler lets go.
! Number 1 lights at launch. Each press of Space goes one stage on.`,'boosters dv reusable'],
 ['solids','Solid stages and boosters',`They are strong and cheap, and carry their own propellant, made from wood and stone.
- They light at once with Space, cannot be turned down, and burn to the end.
- Solid stages have a flat top and stack on each other with a decoupler in between.
- The flight display shows how much solid fuel is left.
- Auto orbit can fly them. If there is propellant left in orbit, the ship turns in circles until it is gone.
! They cannot land or make small corrections.`,'stages boosters firstorbit'],
 ['boosters','Side boosters',`1. Put a radial decoupler on the side of a tank.
2. Put a solid booster, or a tank with an engine under it, on the decoupler.
3. Do the same on the other side, so that the rocket stays balanced.
Empty boosters drop off together, before the stage under them.`,'stages solids'],
 ['bigrockets','Big rockets',`Lunar operations unlocks 2-wide parts and the Titan engine, with about three times the push of a heavy engine.
- Narrow and wide parts line up on their centres. The wide adapter makes a neat join.
- Build a launch pad of your own from blocks or walls, as wide as you like. It stays on the ground when the rocket leaves.`,'workshop rockets starship'],
 ['smallprobes','Small probes',`The Probes tab has parts half the normal size. They weigh little and make a good top stage, but a probe engine alone cannot reach orbit.
- A light top stage: probe engine, two probe tanks, probe battery, small probe core and probe antenna.
- A probe antenna reaches half as far as a normal one.`,'rockets signals'],
 ['reusable','Reusable stages',`Put a probe or guidance core in the lower stage or in the side boosters. A stage with a core and an engine saves a little fuel, and lands itself after you drop it.
- With only a parachute it floats down instead.
- Landing legs on the sides allow a harder touchdown. H folds them.
- Go to the stage and press F. Refuel it at a launch pad, or pack it into your bag.`,'stages home pads'],
 ['starship','Starship',`After the Moon landing it has three research steps of its own. Its engines and booster need gold and platinum.
1. Use the hammer on a launch pad to put it together, 29 m tall, or build it from the Starship tab.
2. Launch and press L. The booster drops off and lands on its own.
3. To come home press O. It falls with its black heat tiles first and swings upright just over the ground.`,'gold bigrockets home'],
 ['pads','Launch pads and refuelling',`A new craft takes its fuel from your stores wherever it stands. A craft that has flown can only be refuelled, recharged and get a fresh heat shield within 60 m of a launch pad or oil refinery.
- On the Moon even a new ship needs one of those for its first fuel.`,'reusable transfer']]],
['Flying',[
 ['keysfly','Flying a rocket',`- W and S move the nose down and up, A and D turn, Q and E roll. Settings can swap W and S.
- Shift and Ctrl (or C) change the throttle. Z is full, X is off.
- Space lights the engines, then the next stage, then the parachute. Engines light at once.
- L flies to orbit by itself, and O lands by itself.
- T holds the nose still (SAS). Keys 1 to 0 point it for you.
- Comma and period change the speed of time, and slash stops it.
- V changes the camera. Hold the right mouse button to look around, and scroll to zoom.
- Right-click a part to see its fuel, push and heat.`,'sas keys map'],
 ['sas','SAS: pointing the nose',`Keys 1 to 0 in flight, or the SAS panel.
- 2 prograde, along your motion. 3 retrograde, against it.
- 4 and 5 normal and anti-normal, to tilt the orbit.
- 6 and 7 radial out and in.
- 8 and 9 toward and away from the target.
- 0 match speed: burn to stop drifting relative to the target.
Steering keys take over while you hold them. Pick a target with N or on the map.`,'map docking'],
 ['map','Map and planned burns',`Press M. Ap is the highest point of your orbit and Pe the lowest.
1. Click your orbit where you want to burn.
2. Pull the handles. Yellow is along the path, purple sideways, blue up and down.
3. Choose Aim at it and burn yourself, or Do it for me.
- For another world or craft, choose it as target and press Plan a trip. It plans every burn of the way.
- Comma and period change the speed of time. Space stops it.
- Tab goes through planets and vehicles. Backspace returns to your ship.`,'moon planets sas'],
 ['home','Coming home',`1. Press 3 for retrograde.
2. Burn until the Low reading says ground.
3. Press Space to drop the engine.
4. The heat shield turns into the airflow by itself. Press Space again to arm the parachute.
! O does all of it on engine power instead, if you have the fuel.`,'heat stages'],
 ['heat','Heat on the way down',`The air reaches 700 m up. Going fast through it heats the craft.
- The part in front takes the heat and shelters everything behind it. When it gives way it burns off or explodes, and the next part is in front.
- A heat shield in front stops all of that. Put it at the bottom and point it forward.
- Without a shield a sturdy craft may survive from a low orbit. From the Moon, nearly everything burns.
- Going up is slow enough to be safe.
! At high speed the air turns a craft so its heavy end leads.`,'home'],
 ['signals','Signals and antennas',`A craft without a pilot needs a clear radio path home, or it only carries on with its last orders.
- Planets block signals. Any craft with an antenna and power passes signals on, so a relay high above the Moon covers its far side.
- More antennas, or a tier 2 tracking station, reach further.
- Green lines on the map show the links. Settings can turn this off.`,'satellites map'],
 ['docking','Docking and the station',`1. Choose the station as target and match its speed (0).
2. Line your nose up with the port and move in slowly.
3. Press G to unload modules.
- A tracking module gives the station a control room. From there you see the whole map and can fly every probe.
- Choose Enter the station near the port or the glass dome. F gets you out of the chair.`,'sas transfer spacewalk'],
 ['transfer','Moving fuel, power and cargo',`Fly within 12 m of another vehicle, slower than 3 m/s relative to it, and press R. That is also how you rescue a ship that ran dry.`,'docking miningprobe'],
 ['collisions','Collisions and wreckage',`A gentle touch only pushes craft apart. Above about 2.5 m/s parts break off, and a fast hit destroys the ship.
- If your seat goes, you float free in your suit.
- Shrapnel keeps orbiting for two hours, and shows as orange dots on the map.`,'spacewalk'],
 ['names','Names, kinds and markers',`Type a name in the flight check, or press the pencil next to the name in flight or on the map.
- There you also choose what kind of craft it is, and whether its marker shows automatically, always or never.
- The map list has the same choice for bases, boats and the station, and a button that hides debris.`,'map'],
 ['cameras','Cameras',`V switches between cameras and the seat. Mount a camera on the side of a craft for a view of your own. Hold the right mouse button to turn it and scroll to zoom. Settings has a third-person view.`,'keysfly']]],
['People in space',[
 ['crew','Crewed ships',`Crew habitation comes after an uncrewed orbit. The space capsule is a cone for three with its own seats, control lever, air, battery and small antenna.
- Put a wide heat shield under it and a parachute on top to come home.
- V in flight sits you inside. The screen shows your height, fuel and orbit.
- F unbuckles you and you float around the cabin. When the engines push, you drift to the back. F buckles you up again.
! Without an oxygen pump or a capsule the pilot passes out after 5 minutes.`,'spacewalk heat'],
 ['spacewalk','Spacewalks and repairs',`Press Enter to leave the seat.
- WASD moves you, Shift goes up and C goes down. F next to the ship climbs back in.
- Ships and stations are solid, so push off gently. A hard knock costs suit gas.
- Press R near a ship to work on it: put lost parts back, take parts off or add new ones. A wreck with a new seat or core can fly again.
- G grabs a ladder within about 2 m, and lets go again.`,'crew docking'],
 ['stranded','Getting back to a base',`After a bad landing far away, out of fuel or adrift in space, choose Go back to a base in the pause menu.
- Your own emergency capsule takes you to any base on Earth or on the world you are on.
- You keep your bag, and your craft stays where it is.`,'quicksaves transfer']]],
['Other worlds',[
 ['moon','Going to the Moon',`A satellite around Earth has to find it first.
1. Get to orbit with plenty of delta-v left. The flight check shows what the trip takes.
2. Open the map, choose the Moon as target and press Plan a trip, then Do it for me.
3. Press O to land.
- A small probe can land there but not come back. Plan a second stage for the way home.
- Helium lies on the Moon, and you need a crew to gather it.`,'satellites crew dv'],
 ['planets','The planets',`They go around the sun, and each has its own weather.
- Aurora: icy and uneven, with smooth flats to land on, snow storms, thin air and much helium.
- Ember: hot, with falling ash.
- Sirocco: a desert with sand storms.
- Mire: a swamp with green rain and lightning.
Choose one as target and press Plan a trip. The planner first waits until the planets stand right. The trip takes weeks of game time, so speed time up.`,'satellites map'],
 ['miningprobe','Mining probes',`Put a mining drill on a probe with solar panels or a battery, and land it. It digs by itself while you do other things.
- Every place is rich in something else. Right-click the drill to see.
- A payload rack holds 80 more and a cargo container 200 more.
- Bring it back and land near you to unload, or hand the load over with Transfer (R).
- With three radial wheels low on its sides it drives: W and S, A and D. Stop where you want it to dig.`,'transfer rover']]],
['Getting around',[
 ['rover','Rover',`Craft one in the Machines tab once you have the steam engine. Press F to get in.
- W and S drive, A and D steer, Space brakes. It does up to about 120 km/h on any world.
- It needs no fuel, and charges in sunlight or near a base with power.
- Pick it up with X to take it along in your bag.`,'jetpack miningprobe'],
 ['jetpack','Jetpack and ladders',`Craft the jetpack once (Machines tab), then press J. Shift rises, C or Ctrl descends, and it hovers when you let go. It climbs to 200 m.
- Access ladders stack on top of each other against a wall or a rocket. Space or W climbs, C or S goes down.`,'rover'],
 ['planes','Light planes',`Research Light aircraft. The parts are in the Planes tab, and must all face the same way.
1. Light cockpit in front, then a plane fuselage and a jet engine behind it.
2. A left and a right delta wing, a tail fin on top and landing gear below.
3. Press F to board and Z for full throttle. Pull the nose up above 50 m/s.
4. O lands it for you.
- A propeller instead of the jet makes a slower and cheaper plane.
! Light planes need air, so they cannot reach space.`,'runways spaceplanes'],
 ['spaceplanes','Spaceplanes',`Research them after landing on the Moon. Build one from a spaceplane cockpit in front, fuselage, hybrid engine behind, two wings, a tail fin and landing gear.
1. Press F to board, then L. It rolls, climbs on its wings and then flies as a rocket.
2. To come home press 3, burn until Low says ground, then press O once you are in the air.
- Swept wings lift more. Canards are small wings for the front. Air brakes open when the wheels are out and the throttle is closed.
! With the engine off it glides a long way.`,'planes runways heat'],
 ['runways','Runways',`Research Concrete, then craft runway pieces (Runway tab).
- Point at open ground for the first one and just past its end for the next. They line up by themselves.
- Wheels brake twice as hard on a runway. 8 to 10 pieces are enough for a spaceplane.
- In flight a yellow marker shows the way, and auto land lines up with it.`,'planes'],
 ['boats','Boats and the sea',`Craft a boat dock (Boats tab) and place it at the edge of deep water. Press E on it to choose a boat.
- F gets in and out, W and S drive, A and D steer.
- A recovery ship lifts a floating craft with G and puts it down near a low shore. It holds three.
- You can swim: look down and hold W to dive, and Space brings you up.
- Craft can splash down and float until you collect them. A hard hit breaks them.
- Koivukoski, a river with rapids, runs into the lake near your first base.`,'reusable']]],
['The game itself',[
 ['quicksaves','Saving and quicksaves',`The game saves by itself. F5 keeps this exact moment, even in the middle of a flight, and F9 twice goes back to it.
- The last two are kept, and the pause menu has both.
- They only work when you play alone, and stay on this device.
- Sign in from the main menu to have your worlds on all your devices.`,'stuck stranded'],
 ['paint','Paint',`While you hold a ship part, Paint in the corner colours the parts you place next. No paint goes back to the normal look.`,'build'],
 ['friends','Playing with friends',`1. Choose Play with friends in the main menu.
2. One of you hosts and sends the code to up to 3 friends.
3. The others type the code to join.
- Everyone has their own base, resources and research, and you see each other's ships, buildings, pipes and cables.
- F2 teams you up. Teammates can dock with docking collars (G), share fuel and power (R), ride along in a free seat (F) and give each other things.
- The full stop key opens the chat. Time warp is off.
- Host a singleplayer world opens one of your own worlds, with your base, ships and progress in it. It stays one world: what you do with friends is there when you play alone again.
- Friends keep their own progress in each world they join.
- The Pickaxe to Orbit server keeps a code open all the time and can keep your progress. Your player key in the pause menu lets you continue on another device.`,'mods'],
 ['mods','Mods',`Choose Mods in the main menu to add new parts and worlds from a file. Friends who join you get them too.`,'friends'],
 ['speed','If the game runs slowly',`Open Settings and choose a lower graphics level. Low is made for small laptops and older phones. Auto finds a level by itself.
- Weather can be switched off there too.
- F8 hides everything but the picture, for screenshots.`,'phone'],
 ['keys','All keys','',''] ]]];
const Help={on:false,at:null,past:[],go:{},hint:null,opened:null,closed:null,text:t=>t,
 all:HELP.flatMap(([cat,L])=>L.map(([id,title,text,see])=>({id,title,text,cat,see:(see||'').split(' ').filter(Boolean)}))),
 find(q){
  const W=q.toLowerCase().split(/\s+/).filter(Boolean),keys=controlGroups().flatMap(g=>g[1].map(r=>r.join(' '))).join('\n');
  return Help.all.map(t=>{const T=t.title.toLowerCase(),B=(t.id=='keys'?keys:t.text).toLowerCase();let n=0;for(const w of W){const k=(T.includes(w)?10:0)+(T.startsWith(w)?5:0)+Math.min(5,B.split(w).length-1);if(!k)return null;n+=k}return [n,t]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).map(x=>x[1])
 },
 open(id){
  if(!Help.on){Help.on=true;Help.past=[];Help.back=document.activeElement;Help.opened?.();const e=document.createElement('div');e.id='help';e.setAttribute('role','dialog');e.setAttribute('aria-label','Help');
   e.innerHTML='<div><header><button id="helpBack" aria-label="Back">‹</button><b>Help</b><input id="helpFind" type="search" placeholder="Search" aria-label="Search the help" autocomplete="off"><button id="helpX" aria-label="Close the help">✕</button></header><nav></nav><article tabindex="-1"></article></div>';
   document.body.append(e);e.onclick=x=>{if(x.target===e)Help.close()};const q=s=>e.querySelector(s);q('#helpX').onclick=Help.close;q('#helpBack').onclick=Help.prev;q('#helpFind').oninput=()=>Help.list();for(const k of ['wheel','pointerdown','pointermove','contextmenu'])e.addEventListener(k,x=>x.stopPropagation());
   Help.list()}
  if(id)Help.show(id);else Help.contents()
 },
 close(){if(!Help.on)return;Help.on=false;Help.at=null;document.getElementById('help')?.remove();Help.closed?.();try{Help.back?.focus?.({preventScroll:true})}catch(e){}},
 prev(){const f=document.getElementById('helpFind');if(Help.past.length){Help.at=null;Help.show(Help.past.pop())}else if(Help.at||f.value){f.value='';Help.contents()}else Help.close()},
 contents(){Help.at=null;Help.past=[];document.getElementById('help').classList.remove('reading');Help.list();if(innerWidth>=700&&innerHeight>=420){Help.draw('start')}},
 list(){
  const e=document.getElementById('help'),q=e.querySelector('#helpFind').value.trim(),nav=e.querySelector('nav');nav.textContent='';if(q)e.classList.remove('reading');
  const row=t=>{const b=document.createElement('button');b.textContent=t.title;b.dataset.id=t.id;b.className=t.id==Help.at?'on':'';b.onclick=()=>{Help.past=[];Help.at=null;Help.show(t.id)};nav.append(b)},head=t=>{const b=document.createElement('b');b.textContent=t;nav.append(b)};
  if(q){const L=Help.find(q);head(L.length?L.length+(L.length==1?' topic':' topics'):'Nothing found. Try one word, such as fuel');L.forEach(row);return}
  for(const [cat,L] of HELP){head(cat);L.forEach(t=>row(Help.all.find(a=>a.id==t[0])))}
 },
 show(id){if(!Help.all.some(t=>t.id==id))id='start';if(Help.at&&Help.at!=id)Help.past.push(Help.at);const e=document.getElementById('help');e.classList.add('reading');Help.draw(id);e.querySelector('article').focus({preventScroll:true})},
 draw(id){
  const e=document.getElementById('help'),a=e.querySelector('article'),t=Help.all.find(x=>x.id==id),el=(n,x,c)=>{const d=document.createElement(n);if(x!=null)d.textContent=x;if(c)d.className=c;return d};
  Help.at=id;a.textContent='';a.append(el('small',t.cat),el('h2',t.title));
  const touch=document.body.classList.contains('touch');if(touch&&!['phone','keys'].includes(id)&&/\b(press|hold)\b|WASD|Shift/i.test(t.text)){const p=el('p','The keys named here are for a keyboard. ','helpTip'),b=el('button','See the buttons on a phone');b.onclick=()=>Help.show('phone');p.append(b);a.append(p)}
  let ol=null,ul=null;for(const l of t.text.split('\n')){if(!l)continue;const n=l.match(/^\d+\. (.*)/);if(n){if(!ol){ol=el('ol');a.append(ol)}ul=null;ol.append(el('li',Help.text(n[1])));continue}if(l.startsWith('- ')){if(!ul){ul=el('ul');a.append(ul)}ol=null;ul.append(el('li',Help.text(l.slice(2))));continue}ol=ul=null;a.append(l.startsWith('! ')?el('p',Help.text(l.slice(2)),'helpTip'):el('p',Help.text(l)))}
  if(id=='keys')drawControls(a,controlGroups());
  const acts=(Help.go[id]||[]).filter(g=>!g[2]||g[2]());if(acts.length){const d=el('div',null,'helpGo');for(const [n,f] of acts){const b=el('button',n,'main');b.onclick=()=>{Help.close();f()};d.append(b)}a.append(d)}
  if(t.see.length){const d=el('div',null,'helpSee');d.append(el('small','See also'));for(const s of t.see){const x=Help.all.find(k=>k.id==s),b=el('button',x.title);b.onclick=()=>Help.show(s);d.append(b)}a.append(d)}
  a.scrollTop=0;for(const b of e.querySelectorAll('nav button'))b.classList.toggle('on',b.dataset.id==id);e.querySelector('nav .on')?.scrollIntoView({block:'nearest'})
 }};
// While the help is open, the keys belong to it.
addEventListener('keydown',e=>{
 if(!Help.on)return;e.stopImmediatePropagation();const typing=e.target?.id=='helpFind';
 if(['F1','F5','F9'].includes(e.code))e.preventDefault();if(e.code=='Escape'||e.code=='F1'){e.preventDefault();if(!e.repeat)Help.close();return}
 if(e.code=='Backspace'&&!typing){e.preventDefault();Help.prev();return}
 if(e.code=='ArrowDown'||e.code=='ArrowUp'){const L=[...document.querySelectorAll('#help nav button')],i=L.indexOf(document.activeElement);if(typing||i>=0){e.preventDefault();L[Math.max(0,Math.min(L.length-1,i+(e.code=='ArrowDown'?1:-1)))]?.focus()}return}
 if(e.code=='Enter'&&typing)document.querySelector('#help nav button')?.click();
 if(e.key?.length==1&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/\S/.test(e.key))document.getElementById('helpFind').focus()
},true);
