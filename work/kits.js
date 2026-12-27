// Ready-made craft for the tests. The game has none, so players build their own. The code runs inside the game, see t.js.
exports.kits="0;window.STARTER=['heavy engine','jumbo tank','decoupler','heat shield','battery','camera','control lever','probe core','antenna','parachute'];\n\
window.SOUNDER=()=>['fins',unlocked('large solid motor')?'large solid motor':'solid motor','instrument nose'];\n\
window.starterCost=function(){const c={};for(const id of STARTER)for(const k in PARTS[id])c[k]=(c[k]||0)+PARTS[id][k];return c};\n\
window.buildStack=function(list,done){\n\
 if(fly||air)return;\n\
 // Use parts already in the bag, and pay materials only for the rest.\n\
 const c={},left={...S.items};for(const id of list){if(left[id]>0){left[id]--;continue}for(const k in PARTS[id])c[k]=(c[k]||0)+PARTS[id][k]}\n\
 if(!can(c))return say('This rocket needs '+need(c));\n\
 let x=Math.round(pos.x-Math.sin(yaw)*4),z=Math.round(pos.z-Math.cos(yaw)*4);\n\
 if(Math.abs(x)>148||Math.abs(z)>148||!moon&&H(x,z)-sag(x,z)<-1.6)return say('Face some open dry ground');\n\
 if(objs.some(o=>!RUNWAY.includes(o.userData.id)&&Math.hypot(o.position.x-x,o.position.z-z)<2.2))return say('No room here. Face an open spot');\n\
 pay(c);let y=surfaceY(x,z),mount=y;\n\
 for(const id of list){if(S.items[id]>0)S.items[id]--;const side=id=='camera',e=[id,x+(side?1:0),side?mount:y,z,side?-Math.PI/2:0,here];if(paintColor&&!side){e[6]=null;e[7]=paintColor}S.placed.push(e);spawn(e);if(!side){mount=y;y+=partH(id)}}\n\
 pick(0);save();say(done)\n\
};\n\
window.orbitalReady=()=>SB||has(flightTech[6])&&STARTER.every(unlocked);window.soundingReady=()=>unlocked('solid motor');\n\
window.buildStarter=function(){if(orbitalReady())return buildStack(STARTER,'Starter rocket built. Press F, choose Launch, then press L');if(soundingReady())return buildSounder();say('Research Solid propellant for your first rocket')};\n\
window.buildSounder=function(){if(!soundingReady())return say('Research Solid propellant first');buildStack(SOUNDER(),'Sounding rocket built. Press F, choose Launch, then press Space')};\n\
window.PLANE_KIT=[['landing gear',0,0,-1],['landing gear',0,0,1],['spaceplane cockpit',0,1,-2],['plane fuselage',0,1,-1],['plane fuselage',0,1,0],['hybrid engine',0,1,1],['left delta wing',-1,1,0],['right delta wing',1,1,0],['tail fin',0,2,1]];\n\
window.buildSpaceplane=function(){\n\
 if(fly||air)return;if(!PLANE_KIT.every(k=>unlocked(k[0])))return say('Research Spaceplanes first. It opens after a Moon landing');\n\
 const c={},left={...S.items};for(const [id] of PLANE_KIT){if(left[id]>0){left[id]--;continue}for(const k in PARTS[id])c[k]=(c[k]||0)+PARTS[id][k]}\n\
 if(!can(c))return say('The spaceplane needs '+need(c));\n\
 const r=Math.round(yaw/(Math.PI/2))*Math.PI/2,q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),r),x=Math.round(pos.x-Math.sin(r)*7),z=Math.round(pos.z-Math.cos(r)*7);\n\
 const at=PLANE_KIT.map(([id,a,h,d])=>{const p=new V(a,0,d).applyQuaternion(q);return [id,Math.round(x+p.x),h,Math.round(z+p.z)]});\n\
 if(at.some(p=>Math.abs(p[1])>148||Math.abs(p[3])>148||!moon&&H(p[1],p[3])-sag(p[1],p[3])<-1.6))return say('Face some open dry ground');\n\
 if(objs.some(o=>!RUNWAY.includes(o.userData.id)&&at.some(p=>Math.hypot(o.position.x-p[1],o.position.z-p[3])<2.4)))return say('No room here. Face an open spot');\n\
 pay(c);const y=Math.max(...at.map(p=>surfaceY(p[1],p[3])));\n\
 for(const [id,px,h,pz] of at){if(S.items[id]>0)S.items[id]--;const e=[id,px,y+h,pz,r,here];if(paintColor){e[6]=null;e[7]=paintColor}S.placed.push(e);spawn(e)}\n\
 pick(0);save();say('Spaceplane built. Press F to board, then L for auto orbit')\n\
};\n\
window.BOAT_KIT=[['boat bow',0,-2],['boat helm',0,-1],['marine battery',0,0],['electric motor',0,1]];\n\
window.buildBoat=function(){\n\
 if(fly||air)return;if(!unlocked('boat helm'))return say('Research Computer to unlock boats');if(moon)return say('There is no water here');\n\
 const c={},left={...S.items};for(const [id] of BOAT_KIT){if(left[id]>0){left[id]--;continue}for(const k in PARTS[id])c[k]=(c[k]||0)+PARTS[id][k]}\n\
 if(!can(c))return say('The boat needs '+need(c));\n\
 let r=0,spot_=null;const r0=Math.round(yaw/(Math.PI/2))*Math.PI/2;\n\
 for(let d=4;d<=70&&!spot_;d+=1.5)for(const turn of [0,1,-1,2]){if(spot_)break;r=r0+turn*Math.PI/2;const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),r);const x=Math.round(pos.x-Math.sin(yaw)*d),z=Math.round(pos.z-Math.cos(yaw)*d),at=BOAT_KIT.map(([id,a,g])=>{const p=new V(a,0,g).applyQuaternion(q);return [id,Math.round(x+p.x),Math.round(z+p.z)]});\n\
  if(at.every(p=>Math.abs(p[1])<150&&Math.abs(p[2])<150&&H(p[1],p[2])<seaAt(p[1],p[2])-.62)&&!objs.some(o=>at.some(p=>Math.hypot(o.position.x-p[1],o.position.z-p[2])<1.8)))spot_=at}\n\
 if(!spot_)return say('Stand at the shore and face open water');\n\
 pay(c);for(const [id,x,z] of spot_){if(S.items[id]>0)S.items[id]--;const e=[id,x,seaAt(x,z)+FLOAT_Y,z,r,0];if(paintColor){e[6]=null;e[7]=paintColor}S.placed.push(e);spawn(e)}\n\
 pick(0);save();say('Boat built'+(Math.hypot(spot_[1][1]-pos.x,spot_[1][2]-pos.z)>14?' in deeper water ahead. Swim out to it':'')+'. Press F next to it to get in')\n\
};\n\
";
