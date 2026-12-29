// ---- Meteorites. From the electric drill on, one comes down every 10 to 20 minutes, a few hundred metres from you, and leaves a rock full of ore.
const FALL_WAIT=[600,1200],FALLS_MAX=3,FALL_TIME=7,FALL_MIX=[['hematite',.45],['malachite',.2],['goldore',.2],['platinumore',.1],['helium',.05]];
const falls=()=>S.falls=Array.isArray(S.falls)?S.falls:[],goodFall=q=>!!q&&typeof q.id=='string'&&q.id.length<24&&Array.isArray(q.u)&&q.u.length==3&&q.u.every(Number.isFinite)&&Math.abs(Math.hypot(...q.u)-1)<.01&&typeof q.b=='string'&&isWorld(q.b)&&q.hp>0&&q.hp<=40;
S.falls=falls().filter(goodFall).slice(-FALLS_MAX);if(!(S.fallIn>0&&S.fallIn<=FALL_WAIT[1]))S.fallIn=rnd(...FALL_WAIT);
const falling=[],fallMesh=new Map();let fallTick=0;
const fallsOn=()=>has(7),fallSpot=q=>{const w=WORLDS[worldId(q.b)],u=new V().fromArray(q.u);return u.multiplyScalar(w.r+terrainHeightXYZ(u.x*w.r,u.y*w.r,u.z*w.r,w.r))};
// Dry land some way off, clear of everything that is built.
function fallPlace(){
 const r=surfaceR,B=S.placed.filter(e=>(e[5]||0)==here).map(e=>globalOf(e).normalize());
 for(let i=0;i<80;i++){const a=rnd(0,TAU),d=rnd(260,850)/r,u=new V(Math.sin(d)*Math.cos(a),Math.cos(d),Math.sin(d)*Math.sin(a)).applyQuaternion(frame).normalize(),h=terrainHeightXYZ(u.x*r,u.y*r,u.z*r,r);
  if(here==0&&(h<SEA+1||h>200)||B.some(b=>b.angleTo(u)*r<90)||falls().some(q=>q.b==globeKey()&&new V().fromArray(q.u).angleTo(u)*r<60))continue;return u.toArray().map(n=>+n.toFixed(8))}
 return null
}
function startFall(q,tell){
 if(falling.some(f=>f.q.id==q.id)||falls().some(f=>f.id==q.id))return;const up=new V().fromArray(q.u),side=new V(.31,.83,-.46).cross(up).normalize().applyAxisAngle(up,q.u[0]*40),from=up.clone().multiplyScalar(1500).addScaledVector(side,2300);
 const g=new T.Group(),glowM=(c,o,b=T.NormalBlending)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:b,depthWrite:false,fog:false}),head=mesh(new T.SphereGeometry(11,16,12),new T.MeshBasicMaterial({color:0xffb040,fog:false,transparent:true}),0,0,0,g),halo=mesh(new T.SphereGeometry(20,18,14),glowM(0xff4a00,.6),0,0,0,g);
 for(const [r,l,c,o] of [[19,190,0xff3000,.75],[16,340,0xff4a08,.6],[11,560,0xff7018,.5]]){const t=mesh(new T.ConeGeometry(r,l,14,1,true).translate(0,l/2,0),glowM(c,o),0,0,0,g);t.castShadow=t.receiveShadow=false}head.castShadow=halo.castShadow=false;g.traverse(o=>{o.frustumCulled=false});spaceRoot.add(g);
 falling.push({q,from,t:0,g});say('Look up! A meteorite is coming down');if(opts.sound){tone(210,3,'sine',.03,60);burst(3,.05,500,160)}
 if(tell&&typeof Net=='object'&&Net.on)Net.x('fall',{n:q.id,b:q.b,u:q.u,hp:q.hp})
}
function landFall(f){
 const q=f.q,w=bodyState(q.b,spaceClock),p=fallSpot(q).add(w.p),L=falls();L.push(q);while(L.length>FALLS_MAX)L.shift();
 blast(p.clone().addScaledVector(new V().fromArray(q.u),1),w.v,5);showFalls();
 const d=!fly&&globeKey()==q.b?new V().fromArray(q.u).angleTo(globalAt(pos.x,0,pos.z).normalize())*surfaceR:null;say('A meteorite hit '+(d==null?worldText(q.b):'the ground '+kmText(d)+' away')+(markFor('Meteorites')=='never'?'':'. Follow the marker')+' and mine it');save()
}
// The rock itself is a deposit like any other, but it is glowing and holds a mix of ore.
function fallRock(q){
 const g=new T.Group(),stone=mat(0x2b2623,{roughness:.9}),ember=new T.MeshBasicMaterial({color:0xff6a2a}),a=q.u[1]*60;
 const m=mesh(new T.IcosahedronGeometry(1.15,1),stone,0,.5,0,g),p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.38*Math.abs(Math.sin(x*3.1+y*2.3+a)*Math.cos(z*2.7-y));p.setXYZ(i,x*k*1.2,y*k,z*k)}m.geometry.computeVertexNormals();
 for(let i=0;i<9;i++)mesh(STONES[i%STONES.length],i%3?stone:iron,Math.cos(i*.7+a)*(1.9+i%2*.6),.1,Math.sin(i*.7+a)*(1.9+i%2*.6),g).scale.setScalar(.45+i%3*.14);
 for(const [x,y,z,k] of [[.6,1,.55,goldM],[-.8,.6,.5,iron],[.2,1.15,-.6,cu],[-.35,1.2,.2,platM]])mesh(STONES[2],k,x,y,z,g).scale.setScalar(.34);
 for(const [x,y,z] of [[1.1,.45,.6],[-.6,.85,.9],[.1,.35,1.2],[-1,.4,-.6],[.8,.6,-.9]])mesh(new T.SphereGeometry(.1,8,6),ember,x,y,z,g).castShadow=false;
 const burnt=mesh(new T.CircleGeometry(3.4,30).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x120d0a,transparent:true,opacity:.55,depthWrite:false}),0,.1,0,g);burnt.castShadow=false;
 g.userData={type:'meteorite',fall:q,hp:q.hp,global:q.u.slice()};return g
}
function dropRock(id){const g=fallMesh.get(id);if(!g)return;sc.remove(g);const i=nodes.indexOf(g);if(i>=0)nodes.splice(i,1);g.traverse(o=>{if(o.geometry&&!STONES.includes(o.geometry))o.geometry.dispose()});fallMesh.delete(id)}
function showFalls(){
 const want=new Set();for(const q of falls()){if(q.b!=globeKey())continue;const l=localAt(new V().fromArray(q.u).multiplyScalar(surfaceR));if(l.y< -60||Math.hypot(l.x,l.z)>150)continue;want.add(q.id);let g=fallMesh.get(q.id);if(!g){g=fallRock(q);fallMesh.set(q.id,g)}
  if(g.parent!==sc)sc.add(g);if(!nodes.includes(g))nodes.push(g);g.position.set(l.x,H(l.x,l.z)-.05,l.z);g.userData.global=globalAt(l.x,g.position.y,l.z).toArray()}
 for(const id of [...fallMesh.keys()])if(!want.has(id))dropRock(id)
}
function mineFall(n){
 const q=n.userData.fall,k=Math.round((has(7)?3:has(0)?2:1)+(has(14)?1:0)+bonus('h'));let r=Math.random(),i=0;while(i<FALL_MIX.length-1&&(r-=FALL_MIX[i][1])>0)i++;const got=FALL_MIX[i][0],gain=got=='platinumore'?Math.max(1,Math.ceil(k/2)):k;
 S.inv[got]+=gain;q.hp--;n.userData.hp=q.hp;play('ore');say('+'+gain+' '+LABEL(got));n.scale.setScalar(.94);setTimeout(()=>n.scale.setScalar(1),90);
 if(q.hp<=0){S.falls=falls().filter(f=>f!==q);dropRock(q.id);if(!SB)S.inv.science+=3;play('bell');say('+'+gain+' '+LABEL(got)+(SB?'':', +3 science')+' · the meteorite is used up');save()}
}
const fallMarks=name=>falls().filter(q=>q.b==name).map(q=>[fallSpot(q),'● Meteorite']);
function meteorStep(dt){
 for(const f of [...falling]){
  f.t+=dt;const k=Math.min(1,f.t/FALL_TIME),w=bodyState(f.q.b,spaceClock),p=fallSpot(f.q).addScaledVector(f.from,1-k).add(w.p),back=f.from.clone().normalize();f.g.position.copy(p);f.g.quaternion.setFromUnitVectors(new V(0,1,0),back);f.g.scale.setScalar((1+2.4*(1-k))*(.93+.07*Math.sin(f.t*47)));
  if(Math.random()<dt*(G.view?24:9))cloud(p.clone().addScaledVector(back,rnd(60,260)),w.v.clone().addScaledVector(anyDir(),3),{size:rnd(24,40),grow:9,life:rnd(3,5),fire:1.6,op:.75});
  if(k<1)continue;falling.splice(falling.indexOf(f),1);spaceRoot.remove(f.g);f.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});landFall(f)
 }
 // Only time spent playing counts, never time warp. It waits while you are in a ship, on the map or at the station.
 if(fallsOn()&&!falling.length){S.fallIn-=dt;if(S.fallIn<=0&&!fly&&!mapOpen&&!S.aboard&&!wreckCam){S.fallIn=rnd(...FALL_WAIT);const u=fallPlace();if(u)startFall({id:Date.now().toString(36)+(Math.random()*1e5|0),b:globeKey(),u,hp:Math.round(rnd(14,24))},true);else S.fallIn=30}}
 if((fallTick-=dt)<=0){fallTick=.4;showFalls()}
}
// A friend's meteorite comes down for everyone. Each player mines their own share of it.
function gotFall(m){const q={id:String(m.n),b:m.b,u:m.u,hp:m.hp};if(!goodFall(q)||falling.length>2)return;S.fallIn=Math.max(S.fallIn,FALL_WAIT[0]);startFall(q,false)}
