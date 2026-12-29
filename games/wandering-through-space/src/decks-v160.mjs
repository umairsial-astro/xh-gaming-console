import {deckScene,clearDeck} from './decks-art-v160.mjs';
import {frameCrewWalk} from './crew-walk-view-v167.mjs';
import {lifts,deckMetric,doorApproach,doorway,equip,canStep,rememberCrewLocation,readCrewLocation,poseToShip,poseFromShip,createLiftState,advanceLift,liftEnd,liftLayout,BRIDGE_LIFT,CREW_RADIUS,PASSAGE_OUTLINE} from './decks-state-v160.mjs';
import {carrierRestStatus} from './carrier-rest-v155.mjs';
import {isCarrierVisit,carrierLook,canWalkCarrier} from './carrier-state-v124-dock.mjs';
import {STANCES,normalizeStance,wrapYaw} from './stance-v096.mjs';

// Physical compartments share the native input, clock, camera and render loop.
export function bindDecks(world){
 if(world.crewDeck||!world.handlers?.signal)return world.crewDeck;
 const root=world.root||document.getElementById('crash'),m=world.m;
 let scene=null,preview=null,previewKey=null,area,index=0,room=0,x=0,z=0,yaw=0,pitch=0,lift=null;
 let distanceM=0,speedMps=0,verticalMps=0;
 const ready=()=>!world.disposed&&!world.overlay&&!root?.hidden&&m.player?.healthPercent>0&&isCarrierVisit(m)&&m.carrierVisit.mode==='carrier'&&!m.astraFlight?.active&&!carrierRestStatus(m);
 const position=()=>scene?poseToShip(scene.userData.metric,{x,z,yaw,pitch}):null;
 const checkpoint=()=>{if(scene)rememberCrewLocation(m,{area,index,room,x,z,yaw,pitch,lift});};
 function syncLook(){const p=position();if(p)Object.assign(m.player,{yawRad:p.yaw,pitchRad:p.pitch});}
 function detachShared(from){
  if(!from)return;
  const home=world._carrierView?.scene||world.scene;
  for(const object of [world.camera,world.player,world._carrierView?.shadow]){
   if(!object)continue;let parent=object.parent;while(parent&&parent!==from)parent=parent.parent;
   if(parent){object.removeFromParent();home?.add(object);}
  }
 }
 function clearPreview(){if(preview){detachShared(preview);preview.removeFromParent();clearDeck(preview);}preview=null;previewKey=null;}
 function close(nativePose=null,preserve=false){
  if(!scene)return;checkpoint();detachShared(scene);clearPreview();clearDeck(scene);scene=null;
  if(nativePose&&!preserve)world._carrierDistance=(world._carrierDistance||0)+distanceM;
  distanceM=speedMps=verticalMps=0;if(!preserve)rememberCrewLocation(m,null);
  if(world.disposed||preserve)return;if(nativePose)world.returnCrewBridge?.(nativePose);world.updateHUD?.();
 }
 function attachNative(fresh){
  if(fresh?.userData.area!=='passage'||fresh.userData.borrowed)return;
  const native=world._carrierView?.deck;if(!native)return;world.ensureCrewPassage?.();
  const hidden=native.getObjectByName('Astra pressure passage extension');
  fresh.userData.borrowed=[{object:native,parent:native.parent,hidden,visible:hidden?.visible,alive:()=>!world._carrierView?.disposed&&!world.disposed}];
  if(hidden)hidden.visible=false;fresh.add(native);
 }
 function ensureNative(){if(!world._carrierView&&!world._carrierLoad&&!world._carrierError)world.loadCarrier?.();attachNative(scene);attachNative(preview);}
 function makeScene(p){
  const fresh=deckScene(p.area,p.index,p.room,Array.isArray(m.crewKits)&&m.crewKits.includes(p.room),p.lift);
  fresh.userData.area=p.area;fresh.userData.crew={area:p.area,index:p.index,room:p.room,lift:p.lift};attachNative(fresh);return fresh;
 }
 function load(p,entry=null){
  detachShared(scene);clearPreview();clearDeck(scene);({area,index,room,x,z,yaw,pitch}=p);lift=p.lift?{...p.lift}:null;scene=makeScene({...p,lift});
  if(entry){const d=scene.userData.doors.find(d=>{const q=doorway(d,scene.userData.metric);return Math.hypot(q.x-entry.x,q.z-entry.z)<1e-5;});if(d)scene.userData.open(d,1);}
  syncLook();checkpoint();
 }
 function start(saved=null,pose=null){
  if(!ready()||scene)return false;
  distanceM=world._carrierDistance||0;speedMps=world._carrierSpeed||0;verticalMps=world._carrierVertSpeed||0;world._carrierDistance=0;
  load(saved||{area:'passage',index:0,room:0,...poseFromShip(deckMetric('passage'),pose||{x:3.2,z:-.85,yaw:0,pitch:0})});
  // Native keys, pointer lock and captured joystick fingers survive entry.
  ensureNative();world.updateHUD?.();return true;
 }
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
  if(key===previewKey)return;clearPreview();if(!p)return;
  preview=makeScene(p);previewKey=key;for(const child of [...preview.children])if(child.isLight)preview.remove(child);
  const at=doorway(d,scene.userData.metric),opposite=preview.userData.doors.find(q=>{const pt=doorway(q,preview.userData.metric);return Math.hypot(pt.x-at.x,pt.z-at.z,pt.y-at.y)<1e-5;});
  if(opposite)preview.userData.open(opposite,1);scene.add(preview);
 }
 function pass(d,nx,nz){
  const q=scene.userData.metric,p=poseToShip(q,{x:nx,z:nz,yaw,pitch}),entry=doorway(d,q),next=destination(d);
  if(!next){close(p);return;}
  load({...next,...poseFromShip(deckMetric(next.area,next.index,next.room,next.lift),p)},entry);
 }
 const clearance=(s,d)=>d.kind==='native'?(world.crewPassageClearance??0):s.userData.clearance(d);
 function permitted(s,a,b){
  const p=s.userData.crew,q=s.userData.metric;
  if(!canStep(p.area,a,b,p.index,p.room,p.lift))return false;
  return s.userData.doors.every(d=>{const v=doorApproach(d,a,b,q);return v.gap>CREW_RADIUS+.045||v.cross>(d.halfWidth??.6)+CREW_RADIUS||v.cross+CREW_RADIUS<clearance(s,d);});
 }
 function canWalk(shipX,shipZ){
  if(!scene)return false;
  for(const s of [scene,preview]){
   if(!s||Math.abs(s.userData.metric.y-scene.userData.metric.y)>.1)continue;
   const p=poseFromShip(s.userData.metric,{x:shipX,z:shipZ});if(permitted(s,p.x,p.z))return true;
  }
  return !!((scene.userData.area==='passage'||preview?.userData.area==='passage')&&shipZ>=-.85&&canWalkCarrier(m.carrierVisit,shipX,shipZ));
 }
 function walk(input,dt){
  const q=scene.userData.metric,doors=scene.userData.doors;let door;
  if(area==='lift'){
   advanceLift(index,lift,x,z,dt);scene.userData.setLift(lift);door=doors.find(d=>d.end===liftEnd(lift));showNeighbor(lift.door>0?door:null);
  }else{
   door=doors.filter(d=>{const a=doorApproach(d,x,z,q);return a.gap<1.55&&a.cross<(d.halfWidth??.6)+.35;}).sort((a,b)=>doorApproach(a,x,z,q).gap-doorApproach(b,x,z,q).gap)[0];
   scene.userData.slide(door,dt);showNeighbor(door);
  }
  const clamp=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0,f=clamp(input.forward),r=clamp(input.right);
  const stride=1.45*STANCES[normalizeStance(m.player.stance)].speed*dt/Math.max(1,Math.hypot(f,r));
  const nx=x+stride*(r*Math.cos(yaw)-f*Math.sin(yaw))/q.sx,nz=z-stride*(f*Math.cos(yaw)+r*Math.sin(yaw))/q.sz;
  if(f||r){const from=position(),to=poseToShip(q,{x:nx,z:nz});m.player.bodyYawRad=wrapYaw(Math.atan2(from.x-to.x,from.z-to.z));}
  if(door){const next=doorApproach(door,nx,nz,q),current=doorApproach(door,x,z,q);
   if(next.gap<0&&next.gap<current.gap&&next.cross+CREW_RADIUS<clearance(scene,door)){pass(door,nx,nz);return;}
  }
  // Closed lift doors constrain crossing; the passenger can still walk/look.
  if(permitted(scene,nx,z))x=nx;if(permitted(scene,x,nz))z=nz;
 }
 function step(input={},dt){
  if(!scene||!ready()||document.hidden||!(dt>0&&dt<=.1&&Number.isFinite(dt)))return {distanceM:0,speedMps:0,verticalMps:0};
  ensureNative();const before=position();if(area==='passage')world.viewCrewPassage?.(x,z,dt);walk(input,dt);
  const after=position()||{x:m.carrierVisit.x,y:0,z:m.carrierVisit.z},moved=Math.hypot(after.x-before.x,after.z-before.z);
  speedMps=moved/dt;verticalMps=(after.y-before.y)/dt;
  if(scene)distanceM+=moved;
  else{world._carrierDistance=(world._carrierDistance||0)+moved;world._carrierSpeed=speedMps;world._carrierVertSpeed=verticalMps;}
  syncLook();checkpoint();return {distanceM:moved,speedMps,verticalMps};
 }
 function look(dx,dy){
  if(!scene||world.overlay)return;
  const p=position(),proxy={carrierVisit:{yaw:p.yaw,pitch:p.pitch},player:m.player};carrierLook(proxy,dx,dy,world.settings);
  ({yaw,pitch}=poseFromShip(scene.userData.metric,{...p,yaw:proxy.carrierVisit.yaw,pitch:proxy.carrierVisit.pitch}));checkpoint();
 }
 function view(){return scene?{scene,pose:position(),distanceM,speedMps,canWalk,floorAt:()=>scene.userData.metric.y,collisionRoots:[scene]}:null;}
 function frame(t=0,input=world.input?.()||{}){if(scene){ensureNative();syncLook();frameCrewWalk(world,view(),t,input);distanceM=0;}}
 function description(){
  const used=Array.isArray(m.crewKits)&&m.crewKits.includes(room),l=lifts[index];
  const name=area==='hall'?'Central hall':area==='passage'?'Bridge passage':area==='lift'?'Lift '+liftLayout(index).name:area==='corridor'?'Deck '+l.level+' / '+l.name+' · Suites '+l.first+'–'+(l.first+24):'Suite '+room;
  const available=area==='suite'&&!used&&Math.hypot(x*.33,z*.32+1.14)<.8;
  return {name,available,detail:area==='lift'?(lift.phase==='moving'?'Lift moving · ':lift.phase==='closing'?'Doors closing · ':lift.phase==='opening'?'Doors opening · ':'')+'Walk through the open door at your landing':area==='hall'?'Lifts A–D lead to crew suites; Bridge lift returns to transit':area==='passage'?'Follow the passage to the crew lift or return through the bridge hatch':area==='suite'?(used?'Crew suit and oxygen issued':'Crew suit and oxygen at the wall locker'):'Suite doors open as you approach'};
 }
 function use(){
  if(!scene||!ready()||!description().available||!equip(m,room))return false;
  load({area,index,room,x,z,yaw,pitch});world.updateHUD?.();return true;
 }
 function mapContext(){return scene?{localLabel:'Crew deck',description:'Local Astra crew compartment plan and independent astronomical reference atlas.'}:null;}
 function updateMapUI(){
  if(!scene||world.atlasBridge?.active)return false;
  const d=description(),get=id=>document.getElementById(id),set=(id,text)=>{const node=get(id);if(node)node.textContent=text;};
  set('map-title','Astra / '+d.name);set('map-subtitle','CREW DECK PLAN / METRES');
  for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale']){const node=get(id);if(node)node.hidden=true;}
  set('waypoint-label','White arrow: you and facing direction. Doors open as you approach; lifts connect the bridge, hall and crew decks.');
  return true;
 }
 function hud(){
  if(!scene)return false;
  const d=description(),get=id=>document.getElementById(id),set=(id,text)=>{const node=get(id);if(node)node.textContent=text;};
  set('objective',d.name+' · Explore Astra');set('objective-distance',d.detail);set('coordinates','ASTRA / '+d.name);
  // Base carrier HUD describes the last native corridor position. Replace
  // only the accessible name while this real compartment is active; normal
  // carrier HUD resumes ownership when the passenger crosses back.
  const host=get('world-host'),label='Walkable Astra · '+d.name+'; WASD or joystick moves, drag to look, '+(d.available?'E issues the crew suit and oxygen, ':'')+'M opens crew deck plan, Escape pauses.';
  if(host&&host.getAttribute?.('aria-label')!==label)host.setAttribute('aria-label',label);
  set('world-controls','WASD walk · Mouse look · E use · C crouch · Z prone · M map · Esc pause');set('interaction-text',d.available?'E · Wear suit + oxygen':'');
  const button=get('world-interact');if(button){button.hidden=!d.available;button.disabled=!d.available;button.setAttribute('aria-label','Wear crew suit and oxygen');}
  updateMapUI();set('radar-caption','CREW DECK PLAN');
  get('world-map')?.setAttribute('aria-label','Expand current Astra crew deck plan');
  return true;
 }
 function map(canvas,large=false){
  if(!scene)return false;const ctx=canvas?.getContext('2d');if(!ctx)return false;
  const q=scene.userData.metric,l=area==='lift'?liftLayout(index):null;
  const [hx,hz]=area==='hall'?[13,10]:area==='corridor'?[2.5,40]:area==='suite'?[4,4]:l?[l.w/2,l.d/2]:[0,0];
  const polygon=(area==='passage'?PASSAGE_OUTLINE:[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]]).map(([x,z])=>poseToShip(q,{x,z}));
  const minX=Math.min(...polygon.map(p=>p.x)),maxX=Math.max(...polygon.map(p=>p.x)),minZ=Math.min(...polygon.map(p=>p.z)),maxZ=Math.max(...polygon.map(p=>p.z));
  const W=canvas.width,H=canvas.height,pad=large?36:10,top=large?42:10,scale=Math.min((W-pad*2)/(maxX-minX),(H-pad-top)/(maxZ-minZ));
  const ox=W/2-(minX+maxX)*scale/2,oz=(H+top-pad)/2-(minZ+maxZ)*scale/2,point=p=>[ox+p.x*scale,oz+p.z*scale];
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#10191e';ctx.fillRect(0,0,W,H);ctx.beginPath();
  polygon.forEach((p,i)=>{const [x,z]=point(p);if(i)ctx.lineTo(x,z);else ctx.moveTo(x,z);});ctx.closePath();ctx.fillStyle='#385564';ctx.fill();ctx.strokeStyle='#9aaab0';ctx.lineWidth=1;ctx.stroke();
  for(const door of scene.userData.doors){
   const p=doorway(door,q),[a,b]=point(p);ctx.fillStyle=clearance(scene,door)>CREW_RADIUS?'#8ec8a1':'#cda56c';ctx.beginPath();ctx.arc(a,b,large?4:2,0,Math.PI*2);ctx.fill();
   if(large){ctx.font='11px system-ui';ctx.textAlign=p.normal[0]>.2?'right':p.normal[0]<-.2?'left':'center';ctx.fillStyle='#e1e8e9';ctx.fillText(door.label,a-p.normal[0]*9,b-p.normal[1]*13+4);}
  }
  const p=position(),[a,b]=point(p),dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw),size=large?7:4;
  ctx.beginPath();ctx.moveTo(a+dx*size,b+dz*size);ctx.lineTo(a-dx*size*.6-dz*size*.55,b-dz*size*.6+dx*size*.55);ctx.lineTo(a-dx*size*.6+dz*size*.55,b-dz*size*.6-dx*size*.55);ctx.closePath();ctx.fillStyle='#f3f6f5';ctx.fill();
  if(large){ctx.font='13px system-ui';ctx.textAlign='left';ctx.fillStyle='#d3d9d9';ctx.fillText(description().name+' / '+q.y.toFixed(2)+' m deck elevation',12,21);}
  return true;
 }
 const controller={get active(){return !!scene;},get scene(){return scene;},get view(){return view();},step,frame,use,hud,look,close,map,mapContext,updateMapUI,checkpoint};
 world.crewDeck=controller;world.enterCrewDeck=pose=>start(null,pose);
 world.handlers.signal.addEventListener('abort',()=>{close(null,true);delete world.enterCrewDeck;if(world.crewDeck===controller)delete world.crewDeck;},{once:true});
 if(m.crewLocation)queueMicrotask(()=>{if(world.disposed||world.handlers.signal.aborted||scene)return;const saved=readCrewLocation(m);if(saved&&ready())start(saved);else if(!saved)rememberCrewLocation(m,null);});
 return controller;
}
