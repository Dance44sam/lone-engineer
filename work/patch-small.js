const fs=require('fs'),p=__dirname+'/base.html';let s=fs.readFileSync(p,'utf8');
const r=(a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw Error(c+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
// Smaller tanks
r("tank:{height:1,cap:30,","tank:{height:1,cap:20,");r("'mini tank':{height:1,cap:12,","'mini tank':{height:1,cap:8,");r("'large tank':{height:2,cap:65,","'large tank':{height:2,cap:42,");
r("'jumbo tank':{height:3,cap:110,","'jumbo tank':{height:3,cap:70,");r("cap:55,fuel:'hydrogen'","cap:36,fuel:'hydrogen'");r("cap:25,fuel:'xenon'","cap:16,fuel:'xenon'");
r("tankSpec['wide tank']={height:2,cap:200,","tankSpec['wide tank']={height:2,cap:130,");r("tankSpec['wide jumbo tank']={height:4,cap:400,","tankSpec['wide jumbo tank']={height:4,cap:260,");r("tankSpec['plane fuselage']={height:1,cap:25,","tankSpec['plane fuselage']={height:1,cap:17,");
// Small parts
r("const partH=id=>BIG[id]?.[1]??tankSpec[id]?.height??1,partHalf=id=>BIG[id]?.[0]??.5,partUnits=id=>id=='camera'?0:id=='landing leg'?.25:BIG[id]?.[2]??partH(id);",
`// Probe parts, half the size of the others: half width, height, weight in part units, the part it works like, and how much of that part it is worth.
const SMALL={'small probe core':[.25,.5,.25,'probe core',1],'probe battery':[.25,.5,.15,'battery',.4],'probe antenna':[.25,.5,.1,'antenna',.5],'probe tank':[.25,.5,.25,'tank',1],'probe engine':[.25,.5,.35,'engine',1],
 'probe solar panel':[.25,.5,.1,'solar panel',.4],'probe sensor':[.25,.5,.15,'science sensor',1],'probe parachute':[.25,.5,.2,'parachute',.4],'probe decoupler':[.25,.5,.1,'decoupler',1],'probe heat shield':[.25,.5,.25,'heat shield',.4]};
Object.assign(PARTS,{'small probe core':{iron:6,copper:8},'probe battery':{iron:2,copper:2},'probe antenna':{iron:2,copper:2},'probe tank':{iron:2,copper:1},'probe engine':{iron:6,copper:4},'probe solar panel':{copper:5,iron:2},'probe sensor':{iron:3,copper:4},'probe parachute':{wood:8,iron:1},'probe decoupler':{iron:4,copper:2},'probe heat shield':{stone:7,iron:3}});
tankSpec['probe tank']={height:.5,cap:2,fuel:'fuel'};engineSpec['probe engine']={thrust:3,rate:.08,fuel:'fuel'};SHIP.push(...Object.keys(SMALL));
const kin=id=>SMALL[id]?.[3]??id,worth=id=>SMALL[id]?.[4]??1;
const partH=id=>SMALL[id]?.[1]??BIG[id]?.[1]??tankSpec[id]?.height??1,partHalf=id=>SMALL[id]?.[0]??BIG[id]?.[0]??.5,partUnits=id=>id=='camera'?0:id=='landing leg'?.25:SMALL[id]?.[2]??BIG[id]?.[2]??partH(id);`);
r("isDecoupler=id=>id=='decoupler'||id=='wide decoupler',isShield=o=>['heat shield','wide heat shield'].includes(o.userData.id);","isDecoupler=id=>kin(id)=='decoupler'||id=='wide decoupler',isShield=o=>['heat shield','wide heat shield'].includes(kin(o.userData.id)),shieldOf=id=>id=='wide heat shield'?2:kin(id)=='heat shield'?worth(id):0;");
r("(MOD_PARTS[k].type]):k in BIG","(MOD_PARTS[k].type]):k in BIG",0);
r(":k in BIG?has(11)",":k in SMALL?unlocked(SMALL[k][3]):k in BIG?has(11)");
// Looks
r("else if(EXTRA_MAKE[id])EXTRA_MAKE[id](g);",`else if(SMALL[id]){
 const pale=mat(0xe1e7eb),blue=mat(0x2356a1,{metalness:.6}),red=mat(0xd8431f);
 if(id=='small probe core'){mesh(cyl(.23,.23,.34,8),mat(0xc9a24a,{metalness:.5,roughness:.4}),0,.25,0,g);for(const y of [.05,.45])mesh(cyl(.2,.2,.1,8),dark,0,y,0,g);mesh(cyl(.235,.235,.05,8),glow,0,.32,0,g)}
 if(id=='probe battery'){mesh(cyl(.22,.22,.4,16),dark,0,.25,0,g);mesh(cyl(.226,.226,.07,16),mat(0x3989b5),0,.3,0,g);for(const y of [.03,.47])mesh(cyl(.18,.18,.06,16),steel,0,y,0,g)}
 if(id=='probe antenna'){mesh(cyl(.14,.18,.08,14),dark,0,.04,0,g);mesh(cyl(.02,.03,.24),steel,0,.18,0,g);mesh(new T.SphereGeometry(.22,16,8,0,Math.PI*2,0,Math.PI/2),pale,0,.48,0,g).rotation.z=Math.PI}
 if(id=='probe tank'){mesh(cyl(.23,.23,.44,18),pale,0,.25,0,g);for(const y of [.05,.45])mesh(cyl(.245,.245,.06,18),steel,0,y,0,g)}
 if(id=='probe engine'){mesh(cyl(.17,.2,.2,16),steel,0,.4,0,g);mesh(cyl(.09,.21,.3,16),dark,0,.15,0,g);const f=mesh(new T.ConeGeometry(.17,.9,12),flameMat(),0,-.45,0,g);f.rotation.x=Math.PI;f.visible=false;g.userData.flame=f}
 if(id=='probe solar panel'){mesh(cyl(.06,.09,.4,10),steel,0,.2,0,g);mesh(box(.5,.04,.5),blue,0,.42,0,g);for(const x of [-.12,0,.12])mesh(box(.012,.05,.48),steel,x,.42,0,g)}
 if(id=='probe sensor'){mesh(box(.36,.24,.36),dark,0,.12,0,g);mesh(new T.SphereGeometry(.13,14,10),mat(0x387eb8,{metalness:.7,roughness:.2}),0,.33,0,g)}
 if(id=='probe parachute'){mesh(cyl(.16,.23,.26,16),mat(0xe8e4da),0,.13,0,g);mesh(cyl(.165,.165,.05,16),red,0,.25,0,g);mesh(new T.SphereGeometry(.155,16,8,0,6.2832,0,1.57),mat(0xe8e4da),0,.27,0,g).scale.y=.6}
 if(id=='probe decoupler'){mesh(cyl(.21,.21,.42,16),steel,0,.25,0,g);mesh(cyl(.235,.235,.12,16),dark,0,.25,0,g);mesh(cyl(.24,.24,.04,16),glow,0,.25,0,g)}
 if(id=='probe heat shield'){mesh(cyl(.19,.245,.26,20),steel,0,.36,0,g);const d=mesh(new T.SphereGeometry(.25,20,8,0,6.2832,0,1.57),mat(0x3a2418,{roughness:1}),0,.23,0,g);d.rotation.x=Math.PI;d.scale.y=.85}
}
else if(EXTRA_MAKE[id])EXTRA_MAKE[id](g);`);
r("pivot=new V(0,RUNWAY.includes(g.userData.id)?0:.5,0)","pivot=new V(0,RUNWAY.includes(g.userData.id)?0:SMALL[g.userData.id]?.25:.5,0)");
r("tankSpec[id]||BIG[id]?shipBox(g)","tankSpec[id]||BIG[id]||SMALL[id]?shipBox(g)");
r(" ['Engines',id=>!!engineSpec[id]],"," ['Probes',id=>id in SMALL],\n ['Engines',id=>!!engineSpec[id]],");
// What they do
r("e[0]=='probe core'||e[0]=='boat helm'))","kin(e[0])=='probe core'||e[0]=='boat helm'))");
r("f.set.some(o=>o.userData.id=='science sensor')","f.set.some(o=>kin(o.userData.id)=='science sensor')");
r("fly.set.some(o=>o.userData.id=='antenna')","fly.set.some(o=>kin(o.userData.id)=='antenna')");
r("const isBattery=o=>['battery','reserve battery','spaceplane cockpit','marine battery'].includes(o.userData.id)","const isBattery=o=>['battery','reserve battery','spaceplane cockpit','marine battery'].includes(kin(o.userData.id)),cellOf=o=>100*worth(o.userData.id)");
r("n=k=>set.filter(o=>o.userData.id==k).length;\n const mass=Math.max(1,","n=k=>set.reduce((a,o)=>a+(kin(o.userData.id)==k?worth(o.userData.id):0),0);\n // Only a craft without full-size engines can weigh less than the smallest rocket.\n const mass=Math.max(set.some(o=>SMALL[o.userData.id])&&!set.some(o=>engineSpec[o.userData.id]&&!SMALL[o.userData.id])?.1:1,");
r("capacity:100*set.filter(isBattery).length","capacity:Math.round(set.filter(isBattery).reduce((a,o)=>a+cellOf(o),0))");
r("has=(...k)=>f.set.some(o=>k.includes(o.userData.id)),sp=","has=(...k)=>f.set.some(o=>k.includes(kin(o.userData.id))),sp=");
r("lever:sp||has('control lever')","lever:sp||has('control lever')||f.set.some(o=>o.userData.id=='small probe core')");
r("f.set.filter(o=>o.userData.id=='antenna').length||","f.set.reduce((a,o)=>a+(kin(o.userData.id)=='antenna'?worth(o.userData.id):0),0)||");
r("'heat shield':1.8,'wide heat shield':1.8};","'heat shield':1.8,'wide heat shield':1.8};for(const k in SMALL)TOUGH[k]=TOUGH[SMALL[k][3]]||1;");
r("if(on&&isShield(f.set[j])&&side<1.35+big+ahead*.2)","if(on&&isShield(f.set[j])&&side<1.35+big+ahead*.2&&!(SMALL[id]&&partHalf(f.set[i].userData.id)>.3))");
r("['pilot seat','cockpit','probe core','guidance core'].includes(o.userData.id)).sort","['pilot seat','cockpit','probe core','guidance core'].includes(kin(o.userData.id))).sort");
r("!kept.some(o=>o.userData.id=='control lever')||!kept.some(o=>o.userData.id=='antenna')","!kept.some(o=>['control lever','small probe core'].includes(o.userData.id))||!kept.some(o=>kin(o.userData.id)=='antenna')");
r("gone.some(o=>['probe core','guidance core'].includes(o.userData.id))","gone.some(o=>['probe core','guidance core'].includes(kin(o.userData.id)))");
r("BRAINS=['pilot seat','cockpit','spaceplane cockpit','probe core','guidance core']","BRAINS=['pilot seat','cockpit','spaceplane cockpit','probe core','guidance core','small probe core']");
r("hasCore=f=>f.set.some(o=>['probe core','guidance core'].includes(o.userData.id))","hasCore=f=>f.set.some(o=>['probe core','guidance core'].includes(kin(o.userData.id)))");
// Launch check
r("const n=id=>set.filter(p=>p.userData.id==id).length,add=panel(o,'Spacecraft flight check');","const n=id=>set.filter(p=>kin(p.userData.id)==id).length,add=panel(o,'Spacecraft flight check');");
r("n('parachute')&&st.mass/n('parachute')>2.2","n('parachute')&&st.mass/st.chutes>2.2");
r("if(!n('control lever'))W.push(['No control lever','It cannot be steered']);","if(!n('control lever')&&!set.some(p=>p.userData.id=='small probe core'))W.push(['No control lever','It cannot be steered']);");
r("cell=n('battery')||n('reserve battery'),tank=","cell=n('battery')||n('reserve battery')||n('probe battery'),tank=");
// Power and shields kept in the parts
r("return {cap:100*L.length,now:L.reduce((a,o)=>a+(o.userData.e[12]?.pw??100),0),L}","return {cap:L.reduce((a,o)=>a+cellOf(o),0),now:L.reduce((a,o)=>a+(o.userData.e[12]?.pw??100)*worth(o.userData.id),0),L}");
r("near(['solar panel','solar array'],7)","near(['solar panel','solar array','probe solar panel'],7)");
r("if(isBattery(o)){cells++;pw+=c.pw??100}if(isShield(o)){const n=id=='wide heat shield'?2:1;","if(isBattery(o)){cells+=worth(id);pw+=(c.pw??100)*worth(id)}if(isShield(o)){const n=shieldOf(id);");
r("'spaceplane cockpit','marine battery'].includes(id))c.pw","'spaceplane cockpit','marine battery'].includes(kin(id)))c.pw");
r("if(id=='heat shield'||id=='wide heat shield')c.abl","if(shieldOf(id))c.abl");
r("const DEPOT_RANGE=60,tankOf=","// Fuel that no longer fits in a parked craft's tank goes back to the bag.\nfor(const e of S.placed||[]){const c=e[12],t=tankSpec[e[0]];if(c&&t&&c.fuel>t.cap){const k=c.prop||'fuel';S.inv[k]=(S.inv[k]||0)+c.fuel-t.cap;c.fuel=t.cap}}\nconst DEPOT_RANGE=60,tankOf=");
// Guide
r("add('Flight keys: mostly","add('Small probes: the Probes tab has parts half the normal size. They weigh little, so a probe engine and two probe tanks reach orbit on 4 fuel. The small probe core steers without a control lever. A probe antenna reaches half as far as a normal one, and a probe battery holds 40. They also work as a light top stage on a bigger rocket.');\nadd('Flight keys: mostly");
fs.writeFileSync(p,s);console.log('patched')
