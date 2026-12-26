import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene} from './render-stage-v092.mjs';
import {buildLandscape,configureSurfaceLighting,fitHand} from './surface-art-v092.mjs';
import {makeCrew,poseCrew,makeHandMeter,displayState} from './crew-art-v051.mjs';
import {updateEnvironment,formatSolarHour} from './environment-v05.mjs';
import {loadZ2Crew,poseZ2} from './z2-crew-v062.mjs';
import {makeSurveyor062,placeSurveyor,retireSurveyor} from './surveyor-v062.mjs';
import {Radar,mapSpec,unprojectRadar,setWaypoint,clearWaypoint,currentWaypoint} from './radar-v092.mjs';
import {loadSEV,poseSEV} from './nasa-sev-v071.mjs';
import {makeRoverDash,fitRoverDash,updateRoverDash} from './rover-dash-v073.mjs';
import {CABINS,canWalk} from './interior-state-v091.mjs';
import {makeInterior,drawCabinMap,updateInteriorDisplay} from './interior-art-v081.mjs';
import {conditionsAt,applyWeather} from './weather-v073.mjs';
import {makeFlightDeck,fitFlightDeck,updateFlightDeck} from './flight-art-v09.mjs';
import {SurfaceAudio} from './surface-audio-v09.mjs';
import {makeCrate,makeBeacon} from './surface-props-v1.mjs';
import {makeRover,makeHab} from './models.mjs';
import {ENV,SITES,shipSite,rawTerrain,terrainHeight,ensureSurface,stepSurface,rotateLook,currentTarget,interact,roverSite,roverState,ROVER} from './surface-physics-v091.mjs';
const rDriving=m=>m.surface?.rover?.driving===true;
const $=id=>document.getElementById(id),bound=(x,a,b)=>Math.max(a,Math.min(b,x));
const labels={recover:'Recover habitat kit',deploy:'Deploy habitat',refill:'Refill oxygen',inspect:'Inspect Surveyor',rover:'Board rover','rover-exit':'Exit rover','ship-enter':'Enter Surveyor','hab-enter':'Enter habitat','cabin-exit':'Cycle airlock / exit','oxygen':'Refill suit oxygen','ship-oxygen':'Refill emergency oxygen','water':'Drink water ration','food':'Eat meal ration','rest':'Rest one hour','science':'Read surface survey','diagnostics':'Inspect flight systems','ship-locker':'Apply service pack',pilot:'Pilot Surveyor','flight-land':'Land / return to cabin'};
const place=(o,x,z,y=0)=>{o.position.set(x,terrainHeight(x,z)+y,z);return o;};
export class SurfaceWorld{
 constructor(root,mission,settings,{onPause,onNotice}){
  this.root=root;this.m=ensureSurface(mission);this.settings=settings;this.onPause=onPause;this.onNotice=onNotice;this.stage=new RenderStage($('world-host'),settings.quality);
  this.scene=new T.Scene();this.cabinScene=null;this.camera=new T.PerspectiveCamera(69,1,.08,190);configureSurfaceLighting(this.scene,this.stage);this.audio=new SurfaceAudio(settings);this.radar=new Radar();this.mapMode='local';this.stage.host.dataset.audioState=this.audio.enabled?'awaiting-gesture':'muted';
  const scene=this.scene;this.software=this.stage.mode!=='webgl2';this.landscape=buildLandscape(scene,settings.quality,this.software);
  const q=shipSite(this.m),ship=this.ship=placeSurveyor(makeSurveyor062(this.software),terrainHeight,q.x,q.z,q.yaw);scene.add(ship);
  const rover=this.rover=poseSEV(makeRover(),roverState(this.m),terrainHeight);scene.add(rover);this.stage.host.dataset.roverModel='original fallback loading';
  if(typeof Image!=='undefined')loadSEV({software:this.software}).then(model=>{if(this.disposed){clearScene(model);return;}const prev=this.rover;this.scene.remove(prev);clearScene(prev);this.rover=poseSEV(model,roverState(this.m),terrainHeight);this.scene.add(model);this.stage.host.dataset.roverModel='NASA SEV derivative / '+model.userData.sev.material;this.stage.host.dataset.roverTriangles=String(model.userData.sev.triangles);this.cameraFrame();}).catch(()=>{if(!this.disposed)this.stage.host.dataset.roverModel='original fallback';});
  this.crate=place(makeCrate(),SITES.kit.x,SITES.kit.z);scene.add(this.crate);
  this.beacon=place(makeBeacon(),SITES.hab.x,SITES.hab.z);scene.add(this.beacon);
  this.hab=null;this.player=makeCrew(this.software);scene.add(this.player);this.stage.host.dataset.avatar='original fallback loading';
  if(typeof Image!=='undefined')loadZ2Crew({software:this.software}).then(model=>{if(this.disposed){clearScene(model);return;}const prev=this.player;prev.parent?.remove(prev);clearScene(prev);this.player=model;this.activeScene().add(model);this.stage.host.dataset.avatar='NASA Z2 derivative / '+model.userData.z2Rig.texture;this.cameraFrame();}).catch(()=>{if(!this.disposed)this.stage.host.dataset.avatar='original fallback';});
  // The FPP instrument is a distinct hand-held model, intentionally not a source/info panel.
  this.hand=makeHandMeter(this.software);this.hand.scale.setScalar(.52);scene.add(this.camera);this.camera.add(this.hand);this.hand.position.set(.42,-.48,-.72);this.hand.rotation.set(.30,-.17,.09);this.dash=makeRoverDash();this.camera.add(this.dash);this.flightDash=makeFlightDeck();this.camera.add(this.flightDash);
  this.keys=new Set();this.touch={forward:0,right:0,sprint:false,jump:false};this.pointer=null;this.joystick=null;this.overlay=null;this.wasLocked=false;this.raf=0;this.last=0;this.acc=0;this.lastHUD=0;this.disposed=false;this.distanceFrame=0;this.travelSpeed=0;this.handlers=new AbortController();
  $('world-mode').hidden=!this.software;$('world-mode').textContent='Compatibility mode';
  $('touch-controls').dataset.layout=settings.mobileControls;$('world-controls').textContent='WASD · Mouse/drag · E interact · I backpack · M map · Esc pause';
  this.syncObjects();this.bind();$('world-host').focus({preventScroll:true});this.updateHUD();this.cameraFrame();this.stage.draw(this.activeScene(),this.camera,performance.now()+35);
  this.raf=requestAnimationFrame(t=>this.frame(t));
 }
 listen(o,event,handler,options={}){o.addEventListener(event,handler,{...options,signal:this.handlers.signal});}
 bind(){
  const host=$('world-host'),root=this.root;
  this.listen(root,'pointerdown',()=>this.audio.activate(),{capture:true});
  this.listen(document,'keydown',e=>{this.audio.activate();
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target?.matches?.('input,select,textarea')||this.overlay&&!['KeyI','KeyM'].includes(e.code))return;
   if(['KeyI','KeyM','KeyE','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
   if(e.code==='KeyI'){this.toggle('inventory');return;}if(e.code==='KeyM'){this.toggle('map');return;}if(this.overlay)return;
   if(e.code==='KeyE'){this.use();return;}this.keys.add(e.code);
  });
  this.listen(document,'keyup',e=>this.keys.delete(e.code));
  this.listen(window,'blur',()=>{this.release();this.audio.update(0,{paused:true});});this.listen(document,'visibilitychange',()=>{if(document.hidden){this.release();this.last=0;this.acc=0;this.audio.update(0,{paused:true});}});
  this.listen(host,'pointerdown',e=>{if(this.overlay||e.button!==0)return;if(e.pointerType==='mouse'&&host.requestPointerLock){try{const p=host.requestPointerLock();p?.catch?.(()=>{});}catch{}}
   this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};try{host.setPointerCapture(e.pointerId);}catch{}});
  this.listen(host,'pointermove',e=>{if(document.pointerLockElement===host||this.overlay||!this.pointer||this.pointer.id!==e.pointerId)return;const dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;this.pointer.x=e.clientX;this.pointer.y=e.clientY;rotateLook(this.m,dx,dy,this.settings);});
  const end=e=>{if(this.pointer?.id===e.pointerId)this.pointer=null;};
  this.listen(host,'pointerup',end);this.listen(host,'pointercancel',end);
  this.listen(document,'mousemove',e=>{if(document.pointerLockElement===host&&!this.overlay)rotateLook(this.m,e.movementX,e.movementY,this.settings);});
  this.listen(document,'pointerlockchange',()=>{const locked=document.pointerLockElement===host,was=this.wasLocked;this.wasLocked=locked;if(!locked){this.release();if(was&&!this.overlay&&!this.disposed)this.onPause();}});
  this.listen($('world-pause'),'click',()=>this.onPause());this.listen($('world-interact'),'click',()=>this.use());
  this.listen($('world-pack'),'click',()=>this.toggle('inventory'));this.listen($('world-map'),'click',()=>this.toggle('map'));
  this.listen($('large-map'),'pointerdown',e=>{if(this.m.surface.interior)return;const c=$('large-map'),r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height,box=Math.min(c.width,c.height),spec=mapSpec(this.m,true,this.mapMode),scale=box/(spec.half*2);if(Math.abs(x-c.width/2)>box/2||Math.abs(y-c.height/2)>box/2)return;const v=unprojectRadar(x,y,spec.cx,spec.cz,0,scale,c.width,c.height);setWaypoint(this.m,...v);this.updateWaypoint();this.map(c,true);});
  this.listen($('waypoint-form'),'submit',e=>{e.preventDefault();if(this.m.surface.interior)return;const east=$('waypoint-east').value,north=$('waypoint-north').value;if(east===''||north===''||!Number.isFinite(Number(east))||!Number.isFinite(Number(north)))return;setWaypoint(this.m,Number(east),-Number(north));this.updateWaypoint();this.map($('large-map'),true);});
  this.listen($('map-scale'),'click',()=>{if(this.m.surface.interior)return;this.mapMode=this.mapMode==='local'?'region':'local';this.updateWaypoint();this.map($('large-map'),true);});
  this.listen($('clear-waypoint'),'click',()=>{if(this.m.surface.interior)return;clearWaypoint(this.m);this.updateWaypoint();this.map($('large-map'),true);});
  for(const b of root.querySelectorAll('[data-close-overlay]'))this.listen(b,'click',()=>this.toggle(null));
  const joystick=$('joystick');
  const joy=e=>{const rect=joystick.getBoundingClientRect(),radius=Math.min(rect.width,rect.height)*.32;let x=(e.clientX-rect.left-rect.width/2)/radius,y=(e.clientY-rect.top-rect.height/2)/radius,n=Math.max(1,Math.hypot(x,y));x/=n;y/=n;this.touch.forward=-y;this.touch.right=x;$('stick').style.transform='translate('+x*radius+'px,'+y*radius+'px)';};
  this.listen(joystick,'pointerdown',e=>{if(this.overlay)return;e.preventDefault();this.joystick=e.pointerId;joystick.setPointerCapture(e.pointerId);joy(e);});
  this.listen(joystick,'pointermove',e=>{if(e.pointerId===this.joystick)joy(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])this.listen(joystick,event,e=>{if(e.pointerId===this.joystick){this.joystick=null;this.touch.forward=this.touch.right=0;$('stick').style.transform='';}});
  for(const b of root.querySelectorAll('[data-hold]')){
   const key=b.dataset.hold;this.listen(b,'pointerdown',e=>{e.preventDefault();if(this.overlay)return;b.setPointerCapture(e.pointerId);this.keys.add(key);b.classList.add('held');});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])this.listen(b,event,()=>{this.keys.delete(key);b.classList.remove('held');});
  }
 }
 release(){this.keys.clear();this.pointer=null;this.joystick=null;this.touch.forward=this.touch.right=0;$('stick').style.transform='';this.root.querySelectorAll('.held').forEach(e=>e.classList.remove('held'));}
 toggle(wanted){
  const key=this.overlay===wanted?null:wanted;this.overlay=key;this.release();this.audio.update(0,{paused:!!key});
  if(document.pointerLockElement===$('world-host'))document.exitPointerLock?.();
  $('surface-inventory').hidden=key!=='inventory';$('surface-map').hidden=key!=='map';
  if(key==='inventory')this.inventory();if(key==='map'){this.updateWaypoint();this.map($('large-map'),true);}
  if(key)$(key==='inventory'?'inventory-close':'map-close').focus();else $('world-host').focus({preventScroll:true});
 }
 use(){if(this.overlay||!this.m.player.healthPercent)return;let message=interact(this.m);if(message){this.release();this.syncObjects();this.updateHUD();this.onNotice(message.startsWith('Rover boarded')?'Rover boarded':message);}}
 activeScene(){return this.m.surface.interior&&this.cabinScene?this.cabinScene:this.scene;}
 syncObjects(){const s=this.m.surface;this.crate.visible=!s.kitRecovered;this.beacon.visible=!s.habDeployed;if(s.habDeployed&&!this.hab){this.hab=place(makeHab(),SITES.hab.x,SITES.hab.z);this.scene.add(this.hab);}this.syncCabin(); }
 syncCabin(){const c=this.m.surface.interior,old=this.cabinScene;
  if(c&&old?.userData.interior.kind!==c.kind){if(old){this.scene.add(this.camera,this.player);old.userData.interior.disposed=true;clearScene(old);}this.cabinScene=makeInterior(c.kind,this.software);this.cabinScene.add(this.camera,this.player);}
  else if(!c&&old){this.scene.add(this.camera,this.player);old.userData.interior.disposed=true;clearScene(old);this.cabinScene=null;}
  this.stage.host.dataset.interior=c?.kind||'surface';this.stage.host.dataset.cabinMaterial=this.cabinScene?.userData.interior.materialState||'';
 }
 input(){const k=this.keys,yes=(...keys)=>keys.some(x=>k.has(x))?1:0;return {forward:bound(yes('KeyW','ArrowUp')-yes('KeyS','ArrowDown')+this.touch.forward,-1,1),right:bound(yes('KeyD','ArrowRight')-yes('KeyA','ArrowLeft')+this.touch.right,-1,1),sprint:!!yes('ShiftLeft','ShiftRight'),jump:!!yes('Space')};}
 frame(t){if(this.disposed)return;let dt=this.last?Math.min(.25,(t-this.last)/1000):0;this.last=t;
  if(!this.overlay&&!document.hidden){this.acc=Math.min(.25,this.acc+dt);const input=this.input(),old=this.m.surface.interior?[this.m.surface.interior.x,0,this.m.surface.interior.z]:[...this.m.player.positionM];while(this.acc>=1/60){stepSurface(this.m,input,1/60);this.acc-=1/60;}const pos=this.m.surface.interior?[this.m.surface.interior.x,0,this.m.surface.interior.z]:this.m.player.positionM;this.distanceFrame=Math.hypot(pos[0]-old[0],pos[2]-old[2]);this.travelSpeed=dt>0?this.distanceFrame/dt:0;this.cameraFrame(t,input);this.audio.update(dt,{speed:this.m.surface.rover.driving?Math.abs(this.m.surface.rover.speedMps):this.travelSpeed,sprint:input.sprint,grounded:this.m.surface.grounded,oxygen:this.m.player.oxygenPercent,driving:this.m.surface.rover.driving,inside:!!this.m.surface.interior,flying:!!this.m.surface.flight?.piloting});}else this.audio.update(0,{paused:true});
  if(!document.hidden&&!this.overlay)this.stage.draw(this.activeScene(),this.camera,t);
  if(t-this.lastHUD>120){this.lastHUD=t;this.stage.host.dataset.cliffTexture=this.scene.userData.cliffTexture||'procedural';this.stage.host.dataset.shipMaterial=this.ship.userData.materialState;this.stage.host.dataset.audioState=!this.audio.enabled?'muted':this.audio.ctx?.state||'awaiting-gesture';this.stage.host.dataset.audioSteps=String(this.audio.events);this.stage.host.dataset.cabinSound=String(this.audio.cabinSound);this.stage.host.dataset.surfaceTexture=this.scene.userData.surfaceTexture||'procedural';this.stage.host.dataset.refinedTiles=String(this.scene.userData.refinedTiles||0);this.stage.host.dataset.regionTiles=String(this.scene.userData.regionTiles||0);this.stage.host.dataset.regionExtent=String(ENV.extentM*2);this.stage.host.dataset.terrainSeams=this.scene.userData.terrainSeams||'';this.updateHUD();}
  this.raf=requestAnimationFrame(n=>this.frame(n));
 }
 cameraFrame(t=0,input=this.input()){
  let [x,y,z]=this.m.player.positionM,p=this.m.player,dir=new T.Vector3(-Math.sin(p.yawRad)*Math.cos(p.pitchRad),Math.sin(p.pitchRad),-Math.cos(p.yawRad)*Math.cos(p.pitchRad));
  const flight=this.m.surface.flight,site=shipSite(this.m);if(flight?.piloting){this.flightFrame(flight,dir);return;}this.flightDash.visible=false;this.ship.visible=true;placeSurveyor(this.ship,terrainHeight,site.x,site.z,site.yaw);
  const cabin=this.m.surface.interior;if(cabin){this.cabinFrame(cabin,dir,t,input);return;}if(this.camera.fov!==69){this.camera.fov=69;this.camera.updateProjectionMatrix();}
  const r=roverState(this.m),driving=r.driving,fpp=this.settings.camera==='first-person';this.landscape.updateLOD(x,z);poseSEV(this.rover,r,terrainHeight);this.rover.visible=!driving||!fpp;
  this.player.position.set(x,y,z);this.player.rotation.y=p.yawRad+Math.PI;this.player.visible=!driving&&!fpp;this.hand.visible=!driving&&fpp;this.dash.visible=driving&&fpp;
  if(!driving&&!fpp){const gait={strideDistance:this.distanceFrame,speed:this.travelSpeed,grounded:this.m.surface.grounded,sprint:input.sprint,reduced:this.settings.reducedMotion};if(this.player.userData.z2Rig)poseZ2(this.player,gait);else poseCrew(this.player,gait);}
  if(driving){const aspect=this.stage.host.getBoundingClientRect().width/Math.max(1,this.stage.host.getBoundingClientRect().height);
   if(fpp){fitRoverDash(this.dash,aspect);const fx=-Math.sin(r.yawRad),fz=-Math.cos(r.yawRad);this.camera.position.set(r.x+fx*1.75,y+2.13,r.z+fz*1.75);this.camera.lookAt(this.camera.position.clone().add(dir));this.dash.quaternion.copy(this.camera.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.yawRad));}
   else{let reach=8.2,elevated=false;const safe=(tx,tz)=>Math.hypot(tx-site.x,tz-site.z)>site.r+.5&&(!this.m.surface.habDeployed||Math.hypot(tx-SITES.hab.x,tz-SITES.hab.z)>SITES.hab.r+.5);for(let d=4.1;d<=8.2;d+=.3){const tx=r.x+Math.sin(p.yawRad)*d,tz=r.z+Math.cos(p.yawRad)*d;if(!safe(tx,tz)){reach=Math.max(4.5,d-.4);elevated=d<5.0;break;}}const px=r.x+Math.sin(p.yawRad)*reach,pz=r.z+Math.cos(p.yawRad)*reach,py=Math.max(y+(elevated?7.4:4.2)-Math.sin(p.pitchRad)*2.3,terrainHeight(px,pz)+1.1);this.camera.position.set(px,py,pz);this.camera.lookAt(r.x,y+1.62,r.z);}
  }else if(fpp){const size=this.stage.host.getBoundingClientRect(),aspect=size.width/Math.max(1,size.height),fit=fitHand(aspect),bob=this.settings.reducedMotion||this.travelSpeed<.1?0:.013*Math.sin(t*.009);this.hand.position.set(fit.x,fit.y+bob,fit.z);this.hand.scale.setScalar(fit.scale);this.camera.position.set(x,y+1.61+bob,z);this.camera.lookAt(this.camera.position.clone().add(dir));}
  else{let reach=4.2;const roverPos=roverSite(this.m);for(let i=0;i<18;i++){const d=.25+i*.225,tx=x+Math.sin(p.yawRad)*d,tz=z+Math.cos(p.yawRad)*d;const ship=site;if((Math.hypot(tx-ship.x,tz-ship.z)<ship.r+.25)||Math.hypot(tx-roverPos.x,tz-roverPos.z)<roverPos.r+.25||(this.m.surface.habDeployed&&Math.hypot(tx-SITES.hab.x,tz-SITES.hab.z)<3.6)){reach=Math.max(.42,d-.35);break;}}let angle=p.yawRad;if(reach<1.6){const clear=(tx,tz)=>[site,roverPos,...(this.m.surface.habDeployed?[SITES.hab]:[])].every(o=>Math.hypot(tx-o.x,tz-o.z)>o.r+.38);for(const a of [p.yawRad+Math.PI/3,p.yawRad-Math.PI/3,p.yawRad+Math.PI/2,p.yawRad-Math.PI/2,p.yawRad+Math.PI]){const tx=x+Math.sin(a)*3.4,tz=z+Math.cos(a)*3.4;if(clear(tx,tz)){angle=a;reach=3.4;break;}}}if(reach<1.6){this.player.visible=false;this.camera.position.set(x,y+1.61,z);this.camera.lookAt(this.camera.position.clone().add(dir));}else{const px=x+Math.sin(angle)*reach,pz=z+Math.cos(angle)*reach,py=Math.max(y+2.25-Math.sin(p.pitchRad)*1.25,terrainHeight(px,pz)+.6);this.camera.position.set(px,py,pz);this.camera.lookAt(x+dir.x*1.4,y+1.25+dir.y*1.4,z+dir.z*1.4);}}
  updateEnvironment(this.scene,this.m.elapsedSimulationSeconds,this.camera);applyWeather(this.scene,conditionsAt(this.m.elapsedSimulationSeconds));
  // Visual AO/shadow proxy for the reduced Canvas path; hardware rendering uses actual scene shadow maps.
  if(this.software){const occluders=[{x:site.x,z:site.z,rx:3.3,rz:3.3,height:2.5,opacity:.85},{x:r.x,z:r.z,rx:2.1,rz:2.8,height:1.5,opacity:.8}];if(!driving)occluders.push({x,z,rx:.42,rz:.65,height:.7,opacity:.75});if(this.crate.visible)occluders.push({x:SITES.kit.x,z:SITES.kit.z,rx:.62,rz:.48,height:.30,opacity:.68});if(this.hab)occluders.push({x:SITES.hab.x,z:SITES.hab.z,rx:3.1,rz:2.05,height:1.53,opacity:.8});this.scene.userData.groundOccluders=occluders;}

 }
 flightFrame(f,dir){this.syncCabin();const p=this.m.player,r=roverState(this.m),fpp=this.settings.camera==='first-person';const ground=terrainHeight(f.x,f.z),y=ground+f.altitudeM;
  this.landscape.updateLOD(f.x,f.z);poseSEV(this.rover,r,terrainHeight);this.rover.visible=true;this.player.visible=false;this.hand.visible=false;this.dash.visible=false;this.flightDash.visible=fpp;this.ship.visible=!fpp;this.ship.position.set(f.x,y,f.z);this.ship.rotation.set(0,f.heading,0);
  const size=this.stage.host.getBoundingClientRect(),aspect=size.width/Math.max(1,size.height),fov=fpp&&aspect<.8?82:69;if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
  if(fpp){fitFlightDeck(this.flightDash,aspect);this.camera.position.set(f.x+Math.sin(f.heading)*1.3,y+4.45,f.z+Math.cos(f.heading)*1.3);this.camera.lookAt(this.camera.position.clone().add(dir));}
  else{const px=f.x+Math.sin(p.yawRad)*12,pz=f.z+Math.cos(p.yawRad)*12;this.camera.position.set(px,Math.max(y+7,terrainHeight(px,pz)+2),pz);this.camera.lookAt(f.x,y+2.7,f.z);}
  updateEnvironment(this.scene,this.m.elapsedSimulationSeconds,this.camera);applyWeather(this.scene,conditionsAt(this.m.elapsedSimulationSeconds));if(this.software)this.scene.userData.groundOccluders=[{x:f.x,z:f.z,rx:3.4,rz:3.4,height:2.5+f.altitudeM,opacity:Math.max(.08,.7-f.altitudeM*.008)}];this.stage.host.dataset.flight='piloting';this.stage.host.dataset.altitude=String(f.altitudeM.toFixed(2));updateFlightDeck(this.flightDash,f);
 }
 cabinFrame(c,dir,t,input){const p=this.m.player,def=CABINS[c.kind],fpp=this.settings.camera==='first-person';this.syncCabin();const size=this.stage.host.getBoundingClientRect(),aspect=size.width/Math.max(1,size.height),fov=aspect<.8?92:69;if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}this.player.position.set(c.x,0,c.z);this.player.rotation.y=p.yawRad+Math.PI;this.player.visible=!fpp;this.hand.visible=false;this.dash.visible=false;
  if(!fpp){const gait={strideDistance:this.distanceFrame,speed:this.travelSpeed,grounded:true,sprint:false,reduced:this.settings.reducedMotion};if(this.player.userData.z2Rig)poseZ2(this.player,gait);else poseCrew(this.player,gait);}
  if(fpp){this.camera.position.set(c.x,1.61,c.z);this.camera.lookAt(this.camera.position.clone().add(dir));}
  else{let reach=.40;for(let d=.4;d<1.75;d+=.1){const x=c.x+Math.sin(p.yawRad)*d,z=c.z+Math.cos(p.yawRad)*d;if(!canWalk(c.kind,x,z,.11))break;reach=d;}
   this.camera.position.set(c.x+Math.sin(p.yawRad)*reach,Math.min(def.height-.20,1.85-Math.sin(p.pitchRad)*.28),c.z+Math.cos(p.yawRad)*reach);this.camera.lookAt(c.x+dir.x*.9,1.28+dir.y*.9,c.z+dir.z*.9);this.player.visible=reach>.55;}
 }
 updateHUD(){const p=this.m.player,s=this.m.surface,r=roverState(this.m),driving=r.driving,f=s.flight,flying=!!f?.piloting;
  for(const [id,v] of Object.entries({health:p.healthPercent,suit:p.suitPercent,helmet:p.helmetPercent,oxygen:p.oxygenPercent})){$('hud-'+id).value=v;$('hud-'+id+'-value').textContent=Math.round(v)+'%';}
  $('sol').textContent='SOL '+String(this.m.solIndex).padStart(2,'0');$('sol-clock').textContent=formatSolarHour(this.m.elapsedSimulationSeconds)+' LOCAL';const wx=conditionsAt(this.m.elapsedSimulationSeconds);displayState(this.hand,{temperatureK:wx.temperatureK,pressurePa:wx.pressurePa,oxygen:p.oxygenPercent});
  const cabin=s.interior,interior=!!cabin,def=interior?CABINS[cabin.kind]:null,res=interior?s.cabins[cabin.kind]:null;const x=p.positionM[0],z=p.positionM[2];$('coordinates').textContent=Math.round(x)+' E / '+Math.round(-z)+' N · '+Math.round(wx.temperatureK-273.15)+'°C';
  $('weather-reading').textContent=wx.weather+' · '+wx.windMps.toFixed(1)+' m/s';$('survey-gravity').textContent=wx.gravityMps2.toFixed(2)+' m/s²';$('survey-pressure').textContent=Math.round(wx.pressurePa)+' Pa';$('survey-temp').textContent=Math.round(wx.temperatureK-273.15)+' °C';$('survey-wind').textContent=wx.windMps.toFixed(1)+' m/s / '+wx.bearing+'°';$('survey-visibility').textContent=wx.visibilityM+' m';$('survey-day').textContent=(wx.solarDaySeconds/3600).toFixed(2)+' h';$('survey-radius').textContent=Math.round(wx.radiusM/1000).toLocaleString('en-US')+' km';$('survey-weather').textContent=wx.weather;
  if(interior){updateInteriorDisplay(this.cabinScene,this.m,wx);$('coordinates').textContent=def.name;$('weather-reading').textContent='CABIN · '+(res.airSeconds>0&&res.powerPercent>0?'life support active':'suit reserve only');}
  const ct=$('cabin-telemetry');if(ct){ct.hidden=!interior;if(interior){$('cabin-air').textContent=(res.airSeconds/3600).toFixed(1)+' h';$('cabin-power').textContent=Math.round(res.powerPercent)+'%';$('cabin-water').textContent=res.waterL.toFixed(2)+' L';$('cabin-meals').textContent=String(res.meals);}}
  const target=currentTarget(this.m);$('world-interact').hidden=!target;$('interaction-text').textContent=target?'E  ·  '+(flying?(f.landing?'Cancel landing':f.altitudeM>.01?'Land Surveyor':'Return to cabin'):labels[target]):'';
  let dest=!s.kitRecovered?SITES.kit:!s.habDeployed?SITES.hab:shipSite(this.m);
  const d=Math.hypot(x-dest.x,z-dest.z);$('objective').textContent=p.healthPercent<=0?'Life support lost · Load an earlier save':!s.kitRecovered?'Optional · Recover supplies':!s.habDeployed?'Optional · Establish shelter':'Explore freely · Shelter available';
  $('objective-distance').textContent=p.healthPercent<=0?'':Math.round(d)+' m';if(interior){$('objective').textContent=cabin.kind==='hab'?'Field habitat · Explore and resupply':'Surveyor cabin · Inspect equipment';$('objective-distance').textContent='';}$('world-hud').dataset.danger=p.oxygenPercent<20?'true':'false';
  if(flying){$('objective').textContent='Free local flight · '+(f.landing?'landing':'choose a landing site');$('objective-distance').textContent='';}const ft=$('flight-telemetry');if(ft){ft.hidden=!flying;if(flying){$('flight-alt').textContent=f.altitudeM.toFixed(1)+' m';$('flight-speed').textContent=Math.round(f.speedMps*3.6)+' km/h';$('flight-energy').textContent=Math.round(f.energyPercent)+'%';$('flight-mode').textContent=f.landing?'Landing':f.altitudeM>.01?'Airborne':'Parked';}}this.stage.host.dataset.flight=flying?'piloting':'parked';$('world-hud').dataset.flight=flying?'true':'false';$('world-hud').dataset.driving=driving?'true':'false';$('world-hud').dataset.interior=interior?'true':'false';const label=$('radar-caption');if(label)label.textContent=interior?'FLOOR PLAN':'LOCAL RADAR';$('world-host').setAttribute?.('aria-label',flying?'Fictional civilian flight: WASD translate, Space ascend, Shift descend, E land':interior?'Walkable '+def.name+', WASD move, look around and E interact':driving?'Rover driving view: WASD to drive, Space to brake, E to exit when stopped':'Interactive planetary surface: click or drag to look, WASD to move, Space to jump');$('env-art').toggleAttribute?.('hidden',driving||interior||flying);$('rover-art').toggleAttribute?.('hidden',!driving);$('flight-art')?.toggleAttribute?.('hidden',!flying);$('equipped-label').textContent=flying?'SURVEYOR':interior?'STOWED':driving?'ROVER':'ENV METER';$('equipped-number').textContent=flying?'03':driving?'02':'01';$('equipped-card').setAttribute?.('aria-label',flying?'Surveyor flight controls':interior?'Environmental meter stowed':driving?'Boarded research rover':'Held environmental meter');
  const tele=$('rover-telemetry');if(tele){tele.hidden=!driving;$('rover-speed').textContent=Math.round(Math.abs(r.speedMps)*3.6)+' km/h';$('rover-charge').textContent=Math.round(r.chargePercent)+'%';$('rover-air').textContent=(r.cabinReserveSeconds/3600).toFixed(1)+' h';}
  $('world-controls').textContent=flying?'WASD translate · Mouse look · Space ascend · Shift descend · E land · Esc pause':interior?'WASD move · Mouse/drag look · E interact · M floor plan · Esc pause':driving?'W/S accelerate/reverse · A/D steer · Space brake · E exit · M map · Esc pause':'WASD · Mouse/drag · E interact · I backpack · M map · Esc pause';
  const sprint=this.root.querySelector?.('[data-hold="ShiftLeft"]'),brake=this.root.querySelector?.('[data-hold="Space"]');if(sprint){sprint.hidden=driving||interior;sprint.setAttribute('aria-label',flying?'Descend':'Sprint');sprint.querySelector('use')?.setAttribute('href',flying?'#ic-chevron':'#ic-run');sprint.classList.toggle('descend',flying);}if(brake){brake.hidden=interior;brake.setAttribute('aria-label',flying?'Ascend':driving?'Brake':'Jump');brake.querySelector('use')?.setAttribute('href',flying?'#ic-chevron':driving?'#ic-brake':'#ic-jump');}
  if(driving)updateRoverDash(this.dash,r);if(flying)updateFlightDeck(this.flightDash,f);
  this.map($('mini-map'),false);if(this.overlay==='map')this.map($('large-map'),true);
 }
 inventory(){
  const p=this.m.player,s=this.m.surface;const data=[['Spacesuit',p.suitPercent+'%','Equipped'],['Helmet',p.helmetPercent+'%','Equipped'],['Oxygen',Math.round(p.oxygenPercent)+'%','Life support'],['Environmental meter','100%',s.interior?'Stowed in cabin':rDriving(this.m)?'Stowed in rover':'In hand'],['Habitat kit',s.habDeployed?'Deployed':s.kitRecovered?'100%':'Not collected',s.habDeployed?'Active shelter':'Emergency supplies'],['Habitat oxygen reserve',Math.round(s.oxygenReserveSeconds/3600*100)/100+' h',s.habDeployed?'Available':'Stored']];if(s.flight?.piloting)data.push(['Surveyor flight energy',Math.round(s.flight.energyPercent)+'%','Finite gameplay reserve']);if(s.interior){const v=s.cabins[s.interior.kind];data.push(['Cabin air',(v.airSeconds/3600).toFixed(1)+' h','Finite reserve'],['Cabin water',v.waterL.toFixed(2)+' L','Finite reserve'],['Food rations',String(v.meals),'Stored']);}$('inventory-items').replaceChildren(...data.map(([n,v,status])=>{let r=document.createElement('div');r.className='inventory-row';let a=document.createElement('span'),b=document.createElement('strong'),c=document.createElement('small');a.textContent=n;b.textContent=v;c.textContent=status;r.append(a,b,c);return r;}));
 }
 updateWaypoint(){const inside=!!this.m.surface.interior;const title=$('map-title'),subtitle=$('map-subtitle');if(title)title.textContent=inside?CABINS[this.m.surface.interior.kind].name:this.mapMode==='region'?'Regional exploration chart':this.m.surface.flight?.piloting?'Local flight chart':'Local exploration chart';if(subtitle)subtitle.textContent=inside?'CABIN FLOOR PLAN / LOCAL METRES':this.mapMode==='region'?'UNKNOWN WORLD / REGIONAL METRES':'UNKNOWN WORLD / LOCAL METRES';for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale'])$(id).hidden=inside;$('map-scale').textContent=this.mapMode==='local'?'Regional map · 1.216 km':'Local map · 152 m';const w=currentWaypoint(this.m),label=$('waypoint-label');if(inside){label.textContent='Walk the aisle, approach an equipment station and interact. Orange denotes the exit hatch.';return;}label.textContent=w?'Waypoint: '+Math.round(w.x)+' E / '+Math.round(-w.z)+' N · tap map to relocate' : 'Tap the map or enter coordinates. Fictional survey; global location unknown.';$('clear-waypoint').disabled=!w;$('waypoint-east').value=w?Math.round(w.x):'';$('waypoint-north').value=w?Math.round(-w.z):'';}
 map(c,large){if(this.m.surface.interior)drawCabinMap(c,this.m,large);else this.radar.draw(c,this.m,large,this.mapMode);}
 escape(){if(this.overlay){this.toggle(null);return true;}return false;}
 destroy(){if(this.disposed)return;this.disposed=true;retireSurveyor(this.ship);this.audio.destroy();cancelAnimationFrame(this.raf);this.handlers.abort();this.release();if(document.pointerLockElement===$('world-host'))document.exitPointerLock?.();$('surface-inventory').hidden=true;$('surface-map').hidden=true;if(this.cabinScene){this.scene.add(this.camera,this.player);this.cabinScene.userData.interior.disposed=true;clearScene(this.cabinScene);this.cabinScene=null;}clearScene(this.scene);this.stage.destroy();}
}
