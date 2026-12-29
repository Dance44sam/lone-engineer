// Friends see each other's monsters, and everyone can be on any planet. Run: node --experimental-websocket work/test80.js [server|standalone]
const {launch,sleep}=require('./t.js'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');const mode=process.argv[2],via=mode=='server';let bad=0,r_;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x===''?'':JSON.stringify(x))};
(async()=>{let srv,out='',data;const B=await launch(mode=='standalone'?path.join(__dirname,'..','standalone'):undefined);try{const [a,b]=await Promise.all([B.page(),B.page()]);let code;
 const join=(p,n)=>p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`),J=async(p,c)=>JSON.parse(await p.ev('JSON.stringify((()=>{'+c+'})()??null)')),w=(p,c,n,ms=20000)=>p.until('!!__ev('+JSON.stringify(c)+')',ms,n);
 if(via){data=fs.mkdtempSync(path.join(os.tmpdir(),'le-pipe-'));srv=spawn(process.execPath,[path.join(__dirname,'..','server','start.js'),'--no-update'],{env:{...process.env,LE_DATA:data},stdio:['pipe','pipe','pipe']});srv.stdout.on('data',d=>out+=d);for(let i=0;i<200&&!/Code: \w{6}/.test(out);i++)await sleep(100);code=out.match(/Code: (\w{6})/)[1];await join(a,'Aino');await a.until('!!window.__ev',60000,'a joins')}
 else{await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000,'host');code=await a.js('Net.code')}
 await join(b,'Bo');await b.until('!!window.__ev',60000,'bo joins');
 await a.ev("S.monsters=1;nightOn=true;mobNew=1e9;Object.defineProperty(updateSky,'up',{get:()=>-.5,set(){},configurable:true});mobMove=(m,dt)=>{m.up=1};addMob(0,pos.x+6,pos.z-5,1);addMob(1,pos.x-4,pos.z-9,1);0");
 await w(b,"friendMobs(.05).length==2",'the monsters of the friend');await sleep(900);
 const pa=await J(a,'return mobs.map(m=>[m.kind,...globalAt(m.x,m.y,m.z).toArray()])'),pb=await J(b,'return friendMobs(.05).map(m=>[m.kind,...globalAt(m.x,m.y,m.z).toArray()])');const off=Math.max(...pa.map((q,k)=>Math.hypot(...q.map((n,d)=>n-pb[k][d]))));ck('a friend sees them in the same place',off<.4,off);
 ck('they are not the friend\'s own, and the friend has them switched off',await b.ev('!mobs.length&&!S.monsters&&mobHp==100'));
 await a.ev('mobs.length=0;0');await w(b,'friendMobs(.05).length==0','gone');ck('gone for the friend too',true);
 ck('damaged lists are thrown away',await b.ev("!Net.cleanPos({ts:1,g:[0,0,1],f:[0,0,1],v:[0,0,0],k:0,b:0,m:[1,7,0,0,0]}).m&&!Net.cleanPos({ts:1,g:[0,0,1],f:[0,0,1],v:[0,0,0],k:0,b:0,m:'x'}).m"));
 r_=await J(b,"return [WORLDS.length,Net.cleanPos({ts:1,g:[0,0,1],f:[0,0,1],v:[0,0,0],k:0,b:WORLDS.length-1}).b]");ck('friends can be on every planet',r_[0]-1==r_[1],r_);ck('no errors',!a.errs.length&&!b.errs.length,[a.errs[0],b.errs[0]]);
}catch(e){bad++;console.log('FAIL STOPPED',e.message,out.slice(-300))}
console.log(bad?bad+' FAILED':'ALL OK');if(srv)srv.kill();await B.stop();if(data)try{fs.rmSync(data,{recursive:true,force:true})}catch(e){}process.exit(bad?1:0);
function matchNear(A,B){return Math.max(...A.map((L,i)=>Math.hypot(...L[0].map((n,d)=>n-B[i][0][d]))))}})()
