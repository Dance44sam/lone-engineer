// Friends see each other's pipes and power cables. Run: node --experimental-websocket work/test71.js [server]
const {launch,sleep}=require('./t.js'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');const mode=process.argv[2],via=mode=='server';let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x===''?'':JSON.stringify(x))};
(async()=>{let srv,out='',data;const B=await launch(mode=='standalone'?path.join(__dirname,'..','standalone'):undefined);try{const [a,b]=await Promise.all([B.page(),B.page()]);let code;
 const join=(p,n)=>p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`),J=async(p,c)=>JSON.parse(await p.ev('JSON.stringify((()=>{'+c+'})()??null)')),w=(p,c,n,ms=20000)=>p.until('!!__ev('+JSON.stringify(c)+')',ms,n);
 if(via){data=fs.mkdtempSync(path.join(os.tmpdir(),'le-pipe-'));srv=spawn(process.execPath,[path.join(__dirname,'..','server','start.js'),'--no-update'],{env:{...process.env,LE_DATA:data},stdio:['pipe','pipe','pipe']});srv.stdout.on('data',d=>out+=d);for(let i=0;i<200&&!/Code: \w{6}/.test(out);i++)await sleep(100);code=out.match(/Code: (\w{6})/)[1];await join(a,'Aino');await a.until('!!window.__ev',60000,'a joins')}
 else{await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000,'host');code=await a.js('Net.code')}
 // One pipe is there before Bo arrives.
 await a.ev("S.t=ORDER.length;window.put_=(id,x,z)=>{const e=[id,x,H(x,z),z,0,here];S.placed.push(e);spawn(e);return objs[objs.length-1]};window.miner_=put_('5',-6,-9);window.furn_=put_('16',0,-9);window.chest_=put_('chest',6,-9);put_('17',0,-16);S.items.pipe=40;joinPipe(miner_,furn_);0");
 await join(b,'Bo');await b.until('!!window.__ev',60000,'bo joins');await w(b,'matePipes.length==1','the first pipe');ck('a pipe built before joining is seen',true);
 await a.ev('joinPipe(furn_,chest_);0');await w(b,"matePipes.length==2&&matePipes.every(p=>p.points)&&mateCables",'the second pipe and cables');ck('a new pipe and the power cables appear',true);
 const gl="p=>p.points.filter((x,i)=>i%5==0).map(v=>globalAt(v.x,v.y,v.z).toArray())",pa=await J(a,'return pipeList.map('+gl+')'),pb=await J(b,'return matePipes.map('+gl+')');
 const off=Math.max(...pa.map((L,i)=>Math.max(...L.map((q,k)=>Math.hypot(...q.map((n,d)=>n-pb[i][k][d]))))));ck('they lie in exactly the same place',off<.05,off);
 await w(b,"matePipes.some(p=>p.kinds.includes('iron')||p.kinds.includes('copper'))&&matePipes.some(p=>p.kinds.includes('hematite'))",'goods',30000);await b.ev("pos.set(0,0,-2);py=H(0,-2)+1.7;yaw=0;pitch=-.1;0");await sleep(1200);ck('the goods move for the friend too',await b.ev('pipeGoods.count>4&&pipeGoods.visible'));await b.shot('pf-'+(mode||'web')+'.jpg');
 ck('they are not the friend’s own',await b.ev("S.pipes.length==0&&pipeList.length==0&&!objs.length"));
 ck('and cannot be picked up',!await b.ev("(()=>{const q=matePipes[0].points,m=q[q.length>>1];cam.position.copy(m).add(new V(0,1.5,1.5));cam.lookAt(m);cam.updateMatrixWorld(true);return takePipe()})()"));
 // Broken messages are ignored.
 ck('bad data is refused',await b.ev("(()=>{const p=[...Net.players.values()].find(p=>p.lines),r=mateRev;for(const m of [{w:0,i:0,of:1,p:[[1,2]],c:[]},{w:99,i:0,of:1,p:[],c:[]},{w:0,i:0,of:1,p:[[0,0,0,900,0,0,1,1,[]]],c:[]},{w:0,i:0,of:1,p:[[0,0,0,1,0,0,1,1,[77]]],c:[]},{w:0,i:0,of:1,p:null,c:[]},{w:0,i:5,of:1,p:[],c:[]}])gotLines(p,m);return mateRev===r})()"));
 // Bo walks to another area and back; Aino visits the Moon: her pipes at home stay.
 await b.ev("reframe('Earth',new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(60,R_EARTH,40).normalize()));linkPipes();0");const far=await J(b,'return matePipes.map('+gl+')');ck('they stay in place when the walking area moves',matchNear(far,pb)<.6,matchNear(far,pb));
 await a.ev("window.back=frame.clone();reframe('Moon',new T.Quaternion());0");await sleep(3500);ck('they stay while the builder is on the Moon',await b.ev('linkPipes(),matePipes.length')==2);await a.ev("reframe('Earth',back);0");
 await a.ev("dropPipe(S.pipes[0]);0");await w(b,'matePipes.length==1','removal');ck('a removed pipe disappears',true);
 await a.ev("document.dispatchEvent(new Event('x'));Net.leave?Net.leave():0").catch(()=>{});await a.p?.close?.();await a.js("location.href='about:blank'").catch(()=>{});await w(b,'Net.players.size<'+(via?1:2)+'||matePipes.length==0||Net.lost','leaving',25000);await sleep(800);ck('they go when the friend leaves',await b.ev('linkPipes(),matePipes.length==0||!!Net.lost'));
 ck('no errors',!a.errs.length&&!b.errs.length,[a.errs,b.errs].flat().join(' ').slice(0,300));
}catch(e){bad++;console.log('FAIL STOPPED',e.message,out.slice(-300))}
console.log(bad?bad+' FAILED':'ALL OK');if(srv)srv.kill();await B.stop();if(data)try{fs.rmSync(data,{recursive:true,force:true})}catch(e){}process.exit(bad?1:0);
function matchNear(A,B){return Math.max(...A.map((L,i)=>Math.hypot(...L[0].map((n,d)=>n-B[i][0][d]))))}})()
