// Packs the standalone folder into a zip where the Linux starter may be run. Run: node work/pack-standalone.js out.zip
const fs=require('fs'),path=require('path'),zlib=require('zlib'),dir=path.join(__dirname,'..','standalone'),files=[];
(function walk(d,r){for(const f of fs.readdirSync(d,{withFileTypes:true}))f.isDirectory()?walk(path.join(d,f.name),r+f.name+'/'):files.push([r+f.name,fs.readFileSync(path.join(d,f.name))])})(dir,'Pickaxe to Orbit/');
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=table[(c^x)&255]^c>>>8;return ~c>>>0};
const now=new Date(),time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1,date=now.getFullYear()-1980<<9|now.getMonth()+1<<5|now.getDate(),out=[],list=[];let at=0;
for(const [name,b] of files){const n=Buffer.from(name),z=zlib.deflateRawSync(b,{level:9}),h=Buffer.alloc(26);h.writeUInt16LE(20,0);h.writeUInt16LE(0x800,2);h.writeUInt16LE(8,4);h.writeUInt16LE(time,6);h.writeUInt16LE(date,8);h.writeUInt32LE(crc(b),10);h.writeUInt32LE(z.length,14);h.writeUInt32LE(b.length,18);h.writeUInt16LE(n.length,22);
 const tail=Buffer.alloc(14);tail.writeUInt32LE(((name.endsWith('.sh')?0o100755:0o100644)<<16)>>>0,6);tail.writeUInt32LE(at,10);
 list.push(Buffer.from('PK\x01\x02\x14\x03','latin1'),h,tail,n);out.push(Buffer.from('PK\x03\x04','latin1'),h,n,z);at+=30+n.length+z.length}
const c=Buffer.concat(list),e=Buffer.alloc(22);e.write('PK\x05\x06',0,'latin1');e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(c.length,12);e.writeUInt32LE(at,16);fs.writeFileSync(process.argv[2],Buffer.concat([...out,c,e]));console.log('packed',files.map(f=>f[0]).join(', '));
