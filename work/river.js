// ---- Koivukoski: the river near the first base. Its bed is part of the land (riverAt). This adds foam, boulders, the current and the sound.
const RIVER_NAME='Koivukoski',foamTex=(()=>{
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.clearRect(0,0,256,128);g.lineCap='round';
 // Streaks along the stream, drawn three times over so the picture repeats without a seam.
 for(let i=0;i<230;i++){const x=hash3(i,1,5)*256,y=hash3(i,2,5)*128,l=8+hash3(i,3,5)*46,w=.8+hash3(i,4,5)*3.4,b=(hash3(i,5,5)-.5)*9;g.strokeStyle='rgba(255,255,255,'+(.25+hash3(i,6,5)*.6).toFixed(2)+')';g.lineWidth=w;
  for(const ox of [-256,0,256])for(const oy of [-128,0,128]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+l/2,y+oy+b,x+ox+l,y+oy);g.stroke()}}
 // Only the strength differs from point to point. The colour is white everywhere, or the edges would turn grey.
 const im=g.getImageData(0,0,256,128).data,px=new Uint8Array(im.length);for(let i=0;i<im.length;i+=4){px[i]=px[i+1]=px[i+2]=255;px[i+3]=im[i+3]}
 const t=new T.DataTexture(px,256,128,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const foamMat=mat(0xf4fbff,{map:foamTex,vertexColors:true,transparent:true,depthWrite:false,roughness:.55,emissive:0xffffff,emissiveIntensity:0,flatShading:false,side:T.DoubleSide}),boulderMat=mat(0x6f6d69,{roughness:.8});
const river=new T.Group();river.visible=false;sc.add(river);let riverFrame='',riverNear=0;
const riverPoint=(X,Z,up)=>localAt(new V(X,0,Z).setY(Math.sqrt(R_EARTH*R_EARTH-X*X-Z*Z)).setLength(R_EARTH+SEA+up));
function buildRiver(){
 for(const m of [...river.children]){river.remove(m);m.geometry.dispose()}
 if(here||globalAt(0,0,0).angleTo(new V(0,1,0))*R_EARTH>420)return;
 // The foam lies just above the water, thick in the rapids and thin in the calm pools.
 const P=[],N=[],UV=[],C=[],I=[],across=8,step=1.5,from=RIVER.from-2,n=Math.round((RIVER.to+6-from)/step);
 for(let i=0;i<=n;i++){const X=from+i*step,zc=riverZ(X),slope=riverZ(X+.5)-riverZ(X-.5),q=Math.hypot(1,slope),fast=riverRush(X),w=riverWide(X)+1,end=smooth(from,from+10,X)*(1-smooth(RIVER.to-14,RIVER.to+4,X));
  for(let j=0;j<=across;j++){const v=j/across*2-1,p=riverPoint(X-slope/q*v*w,zc+v*w/q,.05+fast*.05),far=1-smooth(85,146,Math.hypot(p.x,p.z));
   P.push(p.x,p.y,p.z);N.push(0,1,0);UV.push(X/11,v*w/7);C.push(1,1,1,(.14+fast*.86)*end*far*(1-Math.pow(Math.abs(v),4)*.7));
   if(i&&j){const a=i*(across+1)+j,b=a-across-1;I.push(a,b,b-1,a,b-1,a-1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);
 const m=new T.Mesh(g,foamMat);m.receiveShadow=true;m.renderOrder=2;river.add(m);
 // Boulders stand along the sides of the rapids, so a boat still fits through the middle.
 for(let k=0;k<70;k++){const X=RIVER.from+6+hash3(k,3,71)*(RIVER.to-RIVER.from-22);if(riverRush(X)<.45)continue;
  const s=.45+hash3(k,5,71)*.75,side=hash3(k,4,71)<.5?-1:1,p=riverPoint(X,riverZ(X)+side*(riverWide(X)*(.62+hash3(k,6,71)*.5)+.4),0);if(Math.hypot(p.x,p.z)>150)continue;
  const b=new T.Mesh(lumpy(ico(s,1),.16),boulderMat);b.position.copy(p);b.position.y=Math.max(p.y-s*.1,H0(p.x,p.z)+s*.2);b.scale.y=.75;b.rotation.y=hash3(k,7,71)*TAU;b.castShadow=b.receiveShadow=true;river.add(b)}
}
// How the water moves at a place in the walking area: [x, z, speed], or null when it is not the river.
function riverFlow(x,z){
 if(here)return null;const g=globalAt(x,0,z);if(g.y<R_EARTH*.99)return null;const r=riverAt(g.x,g.z);if(!r||r.in<0||H(x,z)>seaAt(x,z)-.25)return null;
 const slope=riverZ(g.x+.5)-riverZ(g.x-.5),d=new V(1,0,slope).normalize().applyQuaternion(frame.clone().invert());
 return [d.x,d.z,(.8+r.rush*2.4)*Math.min(1,r.in/1.5+.3)*(1-smooth(RIVER.to-18,RIVER.to+2,g.x))]
}
function riverPush(dt,free){
 if(jet||onLadder||!air&&py-1.7>seaAt(pos.x,pos.z)+.1||air&&!air.boat)return;const c=riverFlow(pos.x,pos.z);if(!c)return;
 const x=Math.max(-150,Math.min(150,pos.x+c[0]*c[2]*dt)),z=Math.max(-150,Math.min(150,pos.z+c[1]*c[2]*dt));
 // The stream never carries a boat onto the shore.
 if(air?H(x,z)>seaAt(x,z)-.6:!free(x,z))return;pos.x=x;pos.z=z
}
function riverTick(dt){
 const key=here+'|'+frame.toArray().map(v=>v.toFixed(7));if(key!==riverFrame){riverFrame=key;buildRiver()}
 river.visible=river.children.length>0&&water.visible;foamMat.emissiveIntensity=.22*(updateSky.day||0);foamTex.offset.x-=dt*.2;
 let near=0;if(river.visible&&!fly){const g=globalAt(pos.x,0,pos.z);for(let k=-6;k<=6;k++){const X=g.x+k*5;if(X>RIVER.from&&X<RIVER.to)near=Math.max(near,riverRush(X)*(1-Math.min(1,Math.hypot(k*5,g.z-riverZ(X),Math.max(0,py-8))/48)))}}
 riverNear=near
}
