import {advanceCourse} from './astra-terminal-v160.mjs';
import {PerspectiveCamera} from '../vendor/three/three.module.min.js';
import {deckScene,clearDeck} from './decks-art-v160.mjs';
import {lifts,deckMetric,doorApproach,doorway,equip,canStep,rememberCrewLocation,readCrewLocation,poseToShip,poseFromShip,createLiftState,advanceLift,liftEnd,liftLayout,BRIDGE_LIFT,CREW_RADIUS} from './decks-state-v160.mjs';
import {carrierRestStatus} from './carrier-rest-v155.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
export function bindDecks(world){
 const root=document.getElementById('crash');
 if(!root||!document.head?.append||!world.handlers?.signal||root.querySelector('#crew-decks'))return;
 const m=world.m,ui=document.createElement('div'),css=document.createElement('style');
 css.textContent=`
 #crash.crew-active>:not(#world-host):not(#crew-decks){visibility:hidden!important;pointer-events:none!important}
 #crew-decks{position:absolute;inset:0;z-index:90;touch-action:none;user-select:none;outline:none}
 #crew-decks button,#crew-decks output{padding:9px 12px;background:#0c121bee;color:#ffdf76;border:1px solid #b39e60;border-radius:7px;font:600 12px system-ui;min-height:42px;touch-action:none}
 #crew-decks output{position:absolute;top:12px;left:12px;box-sizing:border-box;max-width:calc(100% - 130px);color:#fff;pointer-events:none;line-height:1.4}
 #crew-decks .actions{position:absolute;top:12px;right:12px}
 #crew-decks .use{position:absolute;bottom:13%;left:50%;transform:translateX(-50%);max-width:50%;background:#ffdf76;color:#0c121b}
 #crew-decks .pad{position:absolute;left:24px;bottom:22px;width:102px;height:102px;border:2px solid #fff8;border-radius:50%;background:#0c121b77;touch-action:none}
 #crew-decks .pad i{position:absolute;left:31px;top:31px;width:36px;height:36px;border-radius:50%;background:#ffdf76;pointer-events:none}
 @media(pointer:fine){#crew-decks .pad{display:none}}
 @media(max-height:420px){#crew-decks output{font-size:11px;padding:5px 9px}}
 #crew-decks[hidden],#crew-decks button[hidden]{display:none!important}`;
 ui.id='crew-decks';ui.tabIndex=-1;ui.hidden=true;
 ui.innerHTML='<output></output><div class="actions"><button type="button" class="pause" aria-label="Pause and save mission">Pause · P</button></div><button type="button" class="use"></button><div class="pad"><i></i></div>';
 document.head.append(css);root.append(ui);
 const info=ui.querySelector('output'),use=ui.querySelector('.use'),pad=ui.querySelector('.pad');
 const camera=new PerspectiveCamera(72,1,.045,125),keys=new Set();
 let scene,preview,previewKey,area,index=0,room=0,x,z,yaw,pitch,lift,last,raf,action,joy,drag,jx=0,jy=0,carry=null;
 const ready=()=>!world.disposed&&!world.overlay&&!root.hidden&&m.player?.healthPercent>0&&isCarrierVisit(m)&&m.carrierVisit.mode==='carrier'&&!m.astraFlight?.active&&!carrierRestStatus(m);
 function release(){keys.clear();joy=drag=null;jx=jy=0;carry=null;pad.firstChild.style.transform='';}
 function checkpoint(){rememberCrewLocation(m,{area,index,room,x,z,yaw,pitch,lift});}
 function pauseDeck(){if(!scene||world.disposed||world.overlay!=='decks')return;checkpoint();release();world.onPause({capture:false,reason:'Crew position and lift motion saved.'});}
 function clearPreview(){if(preview){preview.removeFromParent();clearDeck(preview);}preview=null;previewKey=null;}
 function close(nativePose=null,preserve=false){
  if(!scene)return;release();cancelAnimationFrame(raf);clearPreview();clearDeck(scene);scene=null;
  ui.hidden=true;root.classList.remove('crew-active');if(!preserve)rememberCrewLocation(m,null);
  if(world.disposed||preserve)return;
  if(nativePose)world.returnCrewBridge(nativePose);
  if(world.overlay==='decks')world.toggle(null);
  world.last=0;world.acc=0;world.cameraFrame?.();world.updateHUD();
 }
 function attachNative(fresh){
  if(fresh?.userData.area!=='passage'||fresh.userData.borrowed)return;
  const native=world._carrierView?.deck;if(!native)return;
  world.ensureCrewPassage?.();
  const hidden=native.getObjectByName('Astra pressure passage extension');
  fresh.userData.borrowed=[{object:native,parent:native.parent,hidden,visible:hidden?.visible,alive:()=>!world._carrierView?.disposed&&!world.disposed}];
  if(hidden)hidden.visible=false;fresh.add(native);
 }
 function makeScene(p){
  const fresh=deckScene(p.area,p.index,p.room,Array.isArray(m.crewKits)&&m.crewKits.includes(p.room),p.lift);
  fresh.userData.area=p.area;attachNative(fresh);return fresh;
 }
 function load(p,entry=null){
  clearPreview();clearDeck(scene);scene=makeScene(p);
  ({area,index,room,x,z,yaw,pitch}=p);lift=p.lift?{...p.lift}:null;
  if(entry){const d=scene.userData.doors.find(d=>{const q=doorway(d,scene.userData.metric);return Math.hypot(q.x-entry.x,q.z-entry.z)<1e-5;});if(d)scene.userData.open(d,1);}
  action=null;use.hidden=true;checkpoint();ui.focus({preventScroll:true});
 }
 function start(saved=null,pose=null,input={}){
  if(!ready()||scene)return false;
  if(!keys.size&&(input.forward||input.right))carry={f:input.forward||0,r:input.right||0};
  world.release();world.overlay='decks';if(document.pointerLockElement)document.exitPointerLock?.();
  root.classList.add('crew-active');ui.hidden=false;
  load(saved||{area:'passage',index:0,room:0,...poseFromShip(deckMetric('passage'),pose||{x:3.2,z:-.85,yaw:0,pitch:0})});
  last=performance.now();raf=requestAnimationFrame(frame);return true;
 }
 world.enterCrewDeck=(pose,input)=>start(null,pose,input);
 function destination(d){
  if(d.kind==='native')return null;
  if(d.kind==='lift'||d.kind==='bridge')return {area:'lift',index:d.index,room:0,lift:createLiftState('upper')};
  if(d.kind==='hall'||d.kind==='bridge-lift')return {area:'lift',index:d.kind==='bridge-lift'?BRIDGE_LIFT:index,room:0,lift:createLiftState('lower')};
  if(d.kind==='lift-exit')return {area:d.area,index:d.index,room:0};
  if(d.kind==='suite')return {area:'suite',index,room:d.room};
  return {area:'corridor',index,room:0};
 }
 function showNeighbor(d){
  const p=d&&destination(d),key=p?JSON.stringify([p.area,p.index,p.room,p.lift?.from]):null;
  if(key===previewKey)return;
  clearPreview();if(!p)return;
  preview=makeScene(p);previewKey=key;
  for(const child of [...preview.children])if(child.isLight)preview.remove(child);
  const at=doorway(d,scene.userData.metric),opposite=preview.userData.doors.find(q=>{const pt=doorway(q,preview.userData.metric);return Math.hypot(pt.x-at.x,pt.z-at.z,pt.y-at.y)<1e-5;});
  if(opposite)preview.userData.open(opposite,1);
  scene.add(preview);
 }
 function pass(d,nx,nz){
  const q=scene.userData.metric,position=poseToShip(q,{x:nx,z:nz,yaw,pitch}),entry=doorway(d,q),p=destination(d);
  if(!p){close(position);return;}
  load({...p,...poseFromShip(deckMetric(p.area,p.index,p.room,p.lift),position)},entry);
 }
 function prompt(){
  action=null;const used=Array.isArray(m.crewKits)&&m.crewKits.includes(room),l=lifts[index];
  const message=area==='hall'?'CENTRAL HALL':area==='passage'?'BRIDGE PASSAGE':area==='lift'?'LIFT '+liftLayout(index).name:
   area==='corridor'?'DECK 0'+l.level+' / '+l.name+'  '+l.first+'–'+(l.first+24):'SUITE '+room+(used?' / Kit issued':'');
  if(area==='suite'&&!used&&Math.hypot(x*.33,z*.32+1.14)<.8){action=()=>{if(equip(m,room))load({area,index,room,x,z,yaw,pitch});};use.textContent='Wear suit + oxygen · E';}
  if(info.textContent!==message)info.textContent=message;use.hidden=!action;
 }
 function walk(dt,f,r,run){
  const q=scene.userData.metric,doors=scene.userData.doors;
  let door;
  if(area==='lift'){
   advanceLift(index,lift,x,z,dt);scene.userData.setLift(lift);door=doors.find(d=>d.end===liftEnd(lift));
   showNeighbor(lift.door>0?door:null);if(!['boarding','landed'].includes(lift.phase))return;
  }else{
   door=doors.filter(d=>{const a=doorApproach(d,x,z,q);return a.gap<1.55&&a.cross<(d.halfWidth??.6)+.35;}).sort((a,b)=>doorApproach(a,x,z,q).gap-doorApproach(b,x,z,q).gap)[0];
   scene.userData.slide(door,dt);showNeighbor(door);
  }
  const stride=dt*(run?3.7:2.05)/Math.max(1,Math.hypot(f,r));
  const nx=x+stride*(r*Math.cos(yaw)-f*Math.sin(yaw))/q.sx,nz=z-stride*(f*Math.cos(yaw)+r*Math.sin(yaw))/q.sz;
  const clearance=d=>d.kind==='native'?(world.crewPassageClearance??0):scene.userData.clearance(d);
  if(door){const next=doorApproach(door,nx,nz,q),current=doorApproach(door,x,z,q);
   if(next.gap<0&&next.gap<current.gap&&next.cross+CREW_RADIUS<clearance(door)){pass(door,nx,nz);return;}
  }
  function permitted(a,b){
   if(!canStep(area,a,b,index,room,lift))return false;
   return doors.every(d=>{const v=doorApproach(d,a,b,q);return v.gap>CREW_RADIUS+.045||v.cross>(d.halfWidth??.6)+CREW_RADIUS||v.cross+CREW_RADIUS<clearance(d);});
  }
  if(permitted(nx,z))x=nx;if(permitted(x,nz))z=nz;
 }
 function frame(t){
  if(world.disposed||root.hidden||world.overlay!=='decks'){close(null,world.disposed||root.hidden);return;}
  if(document.hidden){last=t;raf=requestAnimationFrame(frame);return;}
  const elapsed=Math.max(0,Math.min(.25,(t-last)*.001));last=t;advanceCourse(world,{},elapsed);attachNative(scene);attachNative(preview);
  const dt=Math.min(.08,elapsed),k=code=>Number(keys.has(code));yaw+=dt*2*(k('ArrowLeft')-k('ArrowRight'));
  if(area==='passage')world.viewCrewPassage?.(x,z,dt);
  walk(dt,k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown')-jy+(carry?.f||0),k('KeyD')-k('KeyA')+jx+(carry?.r||0),keys.has('ShiftLeft'));
  if(!scene)return;checkpoint();
  const aspect=root.clientWidth/Math.max(1,root.clientHeight);if(aspect!==camera.aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
  const p=poseToShip(scene.userData.metric,{x,z,yaw,pitch});camera.position.set(p.x,p.y+1.61,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  prompt();world.stage.draw(scene,camera,t);raf=requestAnimationFrame(frame);
 }
 ui.querySelector('.pause').onclick=pauseDeck;use.onclick=()=>{if(!use.hidden)action?.();};
 world.listen(window,'keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(!scene){if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code))keys.add(e.code);return;}
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')pauseDeck();else if(e.code==='KeyE')use.click();else keys.add(e.code);
 },{capture:true});
 world.listen(window,'keyup',e=>keys.delete(e.code),{capture:true});world.listen(window,'blur',release);
 world.listen(window,'pointerup',()=>{carry=null;},{capture:true});world.listen(document,'visibilitychange',()=>{if(scene){release();last=performance.now();}});
 ui.onpointerdown=e=>{if(e.target.closest('button'))return;carry=null;ui.setPointerCapture(e.pointerId);if(e.target===pad)joy=e.pointerId;else drag={id:e.pointerId,x:e.clientX,y:e.clientY};ui.onpointermove(e);};
 ui.onpointermove=e=>{
  if(e.pointerId===joy){const b=pad.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,d=Math.max(33,Math.hypot(dx,dy));jx=dx/d;jy=dy/d;pad.firstChild.style.transform='translate('+jx*33+'px,'+jy*33+'px)';}
  else if(e.pointerId===drag?.id){yaw-=(e.clientX-drag.x)*.005;pitch=Math.min(1.28,Math.max(-1.28,pitch-(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY;}
 };
 ui.onlostpointercapture=ui.onpointercancel=ui.onpointerup=e=>{if(e.pointerId===joy){joy=null;jx=jy=0;pad.firstChild.style.transform='';}if(e.pointerId===drag?.id)drag=null;};
 world.handlers.signal.addEventListener('abort',()=>{close(null,true);delete world.enterCrewDeck;ui.remove();css.remove();},{once:true});
 if(m.crewLocation)queueMicrotask(()=>{if(world.disposed||world.handlers.signal.aborted||scene)return;const saved=readCrewLocation(m);if(saved&&ready())start(saved);else if(!saved)rememberCrewLocation(m,null);});
}
