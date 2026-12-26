const fs=require('fs'),path=require('path'),p=__dirname+'/base.html';let s=fs.readFileSync(p,'utf8');
const r=(a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw Error(c+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
r("{name:'Earth',r:R_EARTH,mu:9.8*R_EARTH**2,g:9.8}","{name:'Earth',r:R_EARTH,mu:11*R_EARTH**2,g:11}");
r("-9.8*(R_EARTH/(R_EARTH+h))**2","-E.g*(R_EARTH/(R_EARTH+h))**2");r("st.accel<9.8*1.05","st.accel<E.g*1.05");r("const want=9.8*(b.r/dist)**2","const want=E.g*(b.r/dist)**2");
r("(st.accel/9.8).toFixed(1)+(st.accel<11.5?","(st.accel/E.g).toFixed(1)+(st.accel<E.g*1.17?");
r("Math.pow(v/200,3)","Math.pow(v/212,3)");r(":moon?100:470)",":moon?100:500)");
// Engines
r("'light engine':{thrust:12,rate:.32,","'light engine':{thrust:9,rate:.24,");r("'heavy engine':{thrust:44,rate:1.25,","'heavy engine':{thrust:44,rate:1.5,");r("engineSpec['titan engine']={thrust:130,rate:5.2,","engineSpec['titan engine']={thrust:130,rate:5.8,");
r("engineSpec,{'solid motor':{thrust:22,rate:1,fuel:'solid'},'large solid motor':{thrust:22,rate:1,","engineSpec,{'solid motor':{thrust:24,rate:1,fuel:'solid'},'large solid motor':{thrust:24,rate:1,");
// Craft saved under the old gravity
r("for(const d of S.vehicles)try{unpackVehicle(d)}catch(e){}",`// Earth's gravity changed once. Craft saved before that keep their paths: around Earth they get the matching speed, and near the Moon, another planet or the station they move along with it.
function carryOrbits(list,shards){
 const mu0=(S.gravE||9.8)*E.r**2;if(mu0===E.mu)return;const q=Math.sqrt(E.mu/mu0),Z=new V(0,0,1),R=E.r+STATION_ALT;
 const at=(m,mu,t)=>{const n=Math.sqrt((mu+m.w.mu)/m.far**3),a=t*n+m.ph,c=Math.cos(a)*m.far,s=Math.sin(a)*m.far;return [new V(c,s*m.k,s*m.l),new V(-s*n,c*n*m.k,c*n*m.l)]};
 const move=(p,v,t)=>{
  for(const m of MOVERS){const a=at(m,mu0,t);if(p.distanceTo(a[0])<m.w.soi){const b=at(m,E.mu,t);p.sub(a[0]).add(b[0]);v.sub(a[1]).add(b[1]);return}}
  v.multiplyScalar(q);const w0=Math.sqrt(mu0/R**3),a0=t*w0+1.2;if(p.distanceTo(new V(R*Math.cos(a0),R*Math.sin(a0),0))<3000){const turn=t*w0*(q-1);p.applyAxisAngle(Z,turn);v.applyAxisAngle(Z,turn)}
 };
 for(const d of list)try{if(d.phase!='Flight'||d.moored)continue;const p=vec(d.p),v=vec(d.v);move(p,v,d.t??spaceClock);d.p=p.toArray();d.v=v.toArray();d.node=d.trip=null}catch(e){}
 for(const a of shards)if(Array.isArray(a)&&a.length==8&&a.every(Number.isFinite)){const p=new V(a[0],a[1],a[2]),v=new V(a[3],a[4],a[5]);move(p,v,spaceClock);a.splice(0,6,p.x,p.y,p.z,v.x,v.y,v.z)}
}
carryOrbits(S.vehicles,Array.isArray(S.shards)?S.shards:[]);S.gravE=E.g;
for(const d of S.vehicles)try{unpackVehicle(d)}catch(e){}`);
// Full screen button: only in the main menu and the pause menu
r("</style></head><body>","body.ingame:not(.paused) #full,body.ingame #mapPanel~#full.never{display:none!important}\n</style></head><body>");
r("document.body.appendChild(box);menu.style.display='none';","document.body.appendChild(box);menu.style.display='none';document.body.classList.add('ingame');");
s=s.replace(",body.ingame #mapPanel~#full.never","");
fs.writeFileSync(p,s);
const ed=(f,a,b)=>{const q=path.join(__dirname,f);let t=fs.readFileSync(q,'utf8');if(t.split(a).length!=2)throw Error(f+' '+a);fs.writeFileSync(q,t.replace(a,()=>b))};
ed('net.js','VERSION:7,','VERSION:8,');ed('../server/server.js','PROTOCOL=7,','PROTOCOL=8,');
ed('test44.js','const o=[];let ms=0;for(let i=0;i<16;i++){','const o=[];let ms=0;spaceClock=1000;for(let i=0;i<16;i++){');
console.log('patched')
