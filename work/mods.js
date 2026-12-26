// ---- Content mods: a small text file (JSON) that adds parts or changes numbers. Mods are only data. Nothing in them is ever run as code.
const Mods={MAX:20,ROOM:12e4,FUELS:['fuel','hydrogen','xenon'],COSTS:['wood','stone','iron','copper','helium','hydrogen','xenon','hematite','malachite','fuel','science'],
 EXAMPLE:{name:'Example mod',author:'Lone Engineer',about:'A big red tank, a small strong engine, a glowing beacon and a cheaper battery',
  parts:[
   {name:'red tank',type:'tank',fuel:'fuel',capacity:90,height:2,weight:2.5,cost:{iron:22,copper:8},color:'#c8452a'},
   {name:'hornet engine',type:'engine',fuel:'fuel',thrust:28,burn:.8,cost:{iron:26,copper:14},color:'#ffcf68'},
   {name:'beacon',type:'block',height:2,cost:{stone:4,copper:2},shape:[{is:'cylinder',size:[.5,1.6,.5],at:[0,.8,0],color:'#dfe6ec'},{is:'sphere',size:[.6,.6,.6],at:[0,1.7,0],color:'#ff5a3c',glow:1}]}],
  change:{battery:{cost:{iron:3,copper:3}},engine:{thrust:22}}},
 num:(v,min,max,d)=>typeof v=='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d,
 text:(v,n)=>String(v??'').replace(/[<>&"'`\u0000-\u001f\u007f]/g,'').trim().slice(0,n),
 color:v=>typeof v=='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:'',
 cost(v){if(!v||typeof v!='object'||Array.isArray(v))return null;const o={};for(const k of Mods.COSTS){const n=Object.hasOwn(v,k)?Mods.num(v[k],0,9999,0):0;if(n>=1)o[k]=Math.round(n)}return o},
 vec:(v,min,max,d)=>Array.isArray(v)&&v.length==3?v.map((n,i)=>Mods.num(n,min,max,d[i])):d,
 // Returns a safe copy, and tells what it had to leave out.
 clean(raw){
  if(!raw||typeof raw!='object'||Array.isArray(raw))throw new Error('This is not a mod file');
  const notes=[],mod={name:Mods.text(raw.name,32),author:Mods.text(raw.author,32),about:Mods.text(raw.about,160),parts:[],change:{}},N=Mods.num;if(!mod.name)throw new Error('The mod needs a name');
  for(const p of Array.isArray(raw.parts)?raw.parts.slice(0,40):[]){
   const name=Mods.text(p&&p.name,24).toLowerCase(),type=p&&p.type;
   if(!/^[a-z0-9][a-z0-9 -]*$/.test(name)||!/[a-z]/.test(name)||name in {}||mod.parts.some(o=>o.name==name)){notes.push('A part has no name, or one that cannot be used: '+(name||'?'));continue}
   if(!['tank','engine','frame','block'].includes(type)){notes.push(name+': type has to be tank, engine, frame or block');continue}
   const height=type=='engine'?1:Math.round(N(p.height,1,4,1)),wide=p.wide===true&&type!='block',o={name,type,height,wide,cost:Mods.cost(p.cost)||{iron:10},color:Mods.color(p.color)||'#c9d2da',weight:N(p.weight,.1,40,height*(wide?4:1)),needs:Mods.text(p.needs,24).toLowerCase(),shape:[]};
   if(type=='tank'||type=='engine')o.fuel=Mods.FUELS.includes(p.fuel)?p.fuel:'fuel';
   if(type=='tank')o.capacity=N(p.capacity,1,1500,30);if(type=='engine'){o.thrust=N(p.thrust,.1,400,20);o.burn=N(p.burn,.001,20,.55)}
   for(const s of Array.isArray(p.shape)?p.shape.slice(0,24):[])if(s&&['box','cylinder','cone','sphere'].includes(s.is))o.shape.push({is:s.is,size:Mods.vec(s.size,.02,4,[1,1,1]),at:Mods.vec(s.at,-3,5,[0,.5,0]),turn:Mods.vec(s.turn,-360,360,[0,0,0]),color:Mods.color(s.color)||o.color,glow:N(s.glow,0,1,0)});
   mod.parts.push(o)}
  if(raw.change&&typeof raw.change=='object')for(const [k,v] of Object.entries(raw.change).slice(0,80)){if(!v||typeof v!='object'||k in {}||k.length>24)continue;const o={},c=Mods.cost(v.cost);if(c)o.cost=c;if(typeof v.thrust=='number')o.thrust=N(v.thrust,.1,400,1);if(typeof v.burn=='number')o.burn=N(v.burn,.001,20,1);if(typeof v.capacity=='number')o.capacity=N(v.capacity,1,1500,1);if(Object.keys(o).length)mod.change[k]=o}
  if(!mod.parts.length&&!Object.keys(mod.change).length)throw new Error('This mod does not add or change anything'+(notes.length?'. '+notes[0]:''));
  return {mod,notes}},
 read(text){if(text.length>Mods.ROOM)throw new Error('That file is too big for a mod');let raw;try{raw=JSON.parse(text.replace(/^\uFEFF/,''))}catch(e){throw new Error('The file has a typing mistake: '+e.message)}return Mods.clean(raw)},
 list(L){const out=[];for(const e of Array.isArray(L)?L.slice(0,Mods.MAX):[])try{out.push({on:e.on!==false,mod:Mods.clean(e.mod).mod})}catch(x){}return out},
 stored(){try{return Mods.list(JSON.parse(localStorage.le_mods||'[]'))}catch(e){return []}},
 keep(L){try{localStorage.le_mods=JSON.stringify(L);return true}catch(e){return false}},
 // Everyone in a shared world plays with the mods of the one who hosts it.
 active:()=>Net.on&&!Net.host?Net.mods:Mods.stored().filter(e=>e.on).map(e=>e.mod),
 pack(){const s=JSON.stringify(Mods.stored().filter(e=>e.on).map(e=>e.mod)),out=[];if(s.length>2&&s.length<=Mods.ROOM*2)for(let i=0;i<s.length;i+=7000)out.push(s.slice(i,i+7000));return out},
 unpack(parts){try{return Mods.list(JSON.parse(parts.join('')||'[]').map(mod=>({mod}))).map(e=>e.mod)}catch(e){return []}}
};
