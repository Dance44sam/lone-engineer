// ---- Quicksaves: a snapshot of the whole world at any moment, even in the middle of a landing. The last two are kept.
const quickOn=()=>!Net_on()&&!noSave,quickKey=n=>KEY+(n?'_quick2':'_quick');
function quickRead(n=0){try{const s=localStorage[quickKey(n)];if(!s)return null;const a=s.indexOf('|'),b=s.indexOf('|',a+1),t=+s.slice(0,a);return t>0&&b>0?{t,where:decodeURIComponent(s.slice(a+1,b)),raw:s.slice(b+1)}:null}catch(e){return null}}
const quickAge=q=>{const s=Math.max(0,Math.round((Date.now()-q.t)/1000));return s<60?s+' s ago':s<5400?Math.round(s/60)+' min ago':s<172800?Math.round(s/3600)+' h ago':Math.round(s/86400)+' days ago'};
const quickTell=t=>{say(t);if(fly)notify(t)};
function quickSave(){
 if(!quickOn()){quickTell('Quicksaves only work when you play alone');return false}if(air&&!air.boat){quickTell('Land the plane first, then quicksave');return false}
 save();const where=fly?fly.name+' · '+(fly.inside?'inside the station':vehiclePlace(fly)):air?'In a boat':'On foot on '+worldText(globeKey()),s=Date.now()+'|'+encodeURIComponent(where)+'|'+JSON.stringify({...S,quickAt:{g:globalAt(pos.x,py,pos.z).toArray(),y:yaw,p:pitch,w:globeKey(),l:fly?[fly.lookX||0,fly.lookY||0]:null}}),old=quickRead();
 // Two presses in a row count as one, so the older snapshot survives.
 try{if(old&&Date.now()-old.t>2e4)localStorage[quickKey(1)]=localStorage[quickKey(0)]}catch(e){}
 for(let n=0;n<3;n++)try{localStorage[quickKey(0)]=s;play('clank',.25);quickTell(document.body.classList.contains('touch')?'Quicksaved. Load it from the pause menu':'Quicksaved. F9 loads it');return true}catch(e){if(n)Recover.room();else try{localStorage.removeItem(quickKey(1))}catch(e){}}
 quickTell('There is no room left for a quicksave. Delete a world you do not need');return false
}
let quickArmed=0;
function quickLoad(n=0,sure=false){
 if(!quickOn()){quickTell('Quicksaves only work when you play alone');return}const q=quickRead(n);if(!q){quickTell('There is no quicksave yet. F5 makes one');return}
 if(!sure&&performance.now()-quickArmed>4000){quickArmed=performance.now();quickTell('Press F9 again to go back to the quicksave from '+quickAge(q));return}
 try{localStorage[KEY]=q.raw;sessionStorage.le_quick=KEY;sessionStorage.le_resume=(SB?'sand':'camp')+':'+Solo.id}catch(e){quickTell('The quicksave could not be loaded');return}noSave=true;location.reload()
}
function quickMenu(add){
 const touch=document.body.classList.contains('touch'); if(!quickOn())return;const plane=air&&!air.boat;add('Quicksave',plane?'Land the plane first':(touch?'Keeps':'F5 · keeps')+' this exact moment',b=>{if(!plane&&quickSave())showPause()}).disabled=!!plane;
 for(const n of [0,1]){const q=quickRead(n);if(!q)continue;let t=0;add(n?'Load the quicksave before that':'Load quicksave',quickAge(q)+' · '+q.where+(n||touch?'':' · F9'),b=>{if(performance.now()-t>4000){t=performance.now();b.firstChild.textContent='Press again. You lose everything since then';return}quickLoad(n,true)})}
}
// A loaded moment waits for you, because it may be seconds before a landing.
const quickWait=()=>{pauseGame();if(paused){const s=document.createElement('small');s.id='quickNote';s.style.cssText='text-align:center;grid-column:1/-1';s.textContent='The quicksave is loaded. Press Resume when you are ready.';pausePanel.firstChild.firstChild.after(s)}};
// Normal saves do not keep where you stand and look. A quicksave does.
{const at=S.quickAt;delete S.quickAt;if(fromQuick&&at&&Array.isArray(at.g)&&[...at.g,at.y,at.p].every(Number.isFinite)){
 if(!fly&&!mapOpen&&at.w==globeKey()){const l=localAt(new V(...at.g));if(Math.hypot(l.x,l.z)<4000){pos.set(l.x,0,l.z);py=l.y;vy=0;yaw=at.y;pitch=at.p}}
 if(fly&&at.l?.every(Number.isFinite)){fly.lookX=fly.viewX=at.l[0];fly.lookY=fly.viewY=at.l[1]}}}
if(fromQuick){if(loading)loading.after=quickWait;else quickWait()}
