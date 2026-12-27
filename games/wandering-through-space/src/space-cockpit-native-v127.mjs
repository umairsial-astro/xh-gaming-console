import {ACCESS} from './ship-access-v100.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeInterior} from './interior-art-v124.mjs';
import {clearScene} from './render-stage-v051.mjs';
import {PILOT_SEAT,installPilotControls,posePilotActor} from './pilot-controls-astra-v127.mjs';
import {applyAstronautFPP} from './astronaut-fpp-v117.mjs';
import {manualStatus} from './manual-space-state-v124.mjs';
import {paintTravelExhaust} from './local-space-travel-art-v124.mjs';
// Exact same fictional Surveyor cockpit and source astronaut, in the manual
// space scene's existing metre-to-render factor (not a separate fake backdrop).
export const SPACE_COCKPIT_SCALE=.001;
const V=new T.Vector3(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function fitPilotCanopySightline(cabin){if(!cabin||cabin.userData.nativeAstraCockpit||cabin.userData.pilotSightline)return false;const interior=cabin.userData.interior,root=interior?.root;if(interior?.kind!=='ship'||!root)return false;const at=(x,y,z)=>root.children.find(o=>o.isMesh&&o.position.distanceTo(new T.Vector3(x,y,z))<.001);const base=at(0,.49,-4.28),ledge=at(0,1.03,-4.21);if(!base||!ledge)return false;base.position.y=.42;base.scale.y*=.84/.98;ledge.position.y=.90;for(const d of interior.displays||[]){if(!['FLIGHT / NAV','LIFE SUPPORT','POWER / HULL'].includes(d.label))continue;d.shell.position.y=1.10;d.panel.position.y=1.10;}for(let i=0;i<9;i++){const indicator=at((i-4)*.13,1.115,-4.05);if(indicator)indicator.position.y=.976;}cabin.userData.pilotSightline=true;return true;}
// A single source Surveyor cabin already exists on the ground. Move that
// render-only instance across scene roots instead of waiting for a second GLB.
// Keep its complete owner/pose/lighting information for a reversible return.
function scaleCabinLights(cabin,previous=null){
 cabin.traverse(o=>{
  if(o.isPointLight||o.isHemisphereLight||o.isAmbientLight)previous?.set(o,{intensity:o.intensity,distance:o.distance});
  if(o.isPointLight){o.intensity*=SPACE_COCKPIT_SCALE**2;o.distance*=SPACE_COCKPIT_SCALE;}
  else if(o.isHemisphereLight)o.intensity*=.36;
  else if(o.isAmbientLight)o.intensity*=.28;
 });
}
function restoreCabinLights(cabin,old){
 // The existing async source installer scales any native point lights added
 // after transfer. Existing lights restore their exact captured values.
 if(old.pendingNative)cabin.userData.nativeAstraCockpit?.root?.traverse(o=>{
  if(o.isPointLight&&!old.lights.has(o)){o.intensity/=SPACE_COCKPIT_SCALE**2;o.distance/=SPACE_COCKPIT_SCALE;}
 });
 for(const [light,values] of old.lights){light.intensity=values.intensity;if(light.isPointLight)light.distance=values.distance;}
}
export function createSpaceCockpit(view,software=false,quality='medium',sourceCabin=null){
 const reuse=sourceCabin?.userData?.interior?.kind==='ship'&&!sourceCabin.userData.interior.disposed&&!!(sourceCabin.userData.nativeAstraCockpit||sourceCabin.userData.nativeCockpitPending);
 const cabin=reuse?sourceCabin:makeInterior('ship',software);
 const borrowed=reuse?{name:cabin.name,position:cabin.position.clone(),quaternion:cabin.quaternion.clone(),scale:cabin.scale.clone(),visible:cabin.visible,lights:new Map(),pendingNative:!cabin.userData.nativeAstraCockpit}:null;
 cabin.name='Surveyor / shared local-space pilot cabin';cabin.userData.interior.kind='ship';cabin.userData.nativeCockpitOptions={software,quality};
 // Fit/install in metres before the render root change. A pending source
 // loader already belongs to this cabin and will scale its own lights once.
 if(reuse){installPilotControls(cabin);fitPilotCanopySightline(cabin);cabin.scale.setScalar(SPACE_COCKPIT_SCALE);}
 else{cabin.scale.setScalar(SPACE_COCKPIT_SCALE);installPilotControls(cabin);fitPilotCanopySightline(cabin);}
 scaleCabinLights(cabin,borrowed?.lights);view.scene.add(cabin);
 return{view,cabin,borrowed,hiddenShip:new Map(),lastDisplay:null,active:false};
}
function setShipExhaust(rec,q,t){const v=rec.view,fx=v.travelArt;if(!fx?.group||!v.shipAnchor)return;const group=fx.group,active=(fx.power||0)>.015;v.shipAnchor.visible=active;group.visible=active;const shadow=new Set();group.traverse(o=>shadow.add(o));if(active){v.shipAnchor.traverse(o=>{if(o.isMesh&&!shadow.has(o)){if(!rec.hiddenShip.has(o))rec.hiddenShip.set(o,o.visible);o.visible=false;}});}else restoreExhaust(rec);}
function restoreExhaust(rec){for(const [o,v] of rec.hiddenShip)o.visible=v;rec.hiddenShip.clear();}
function setDisplay(rec,m,q,t){if(rec.lastDisplay!==null&&t-rec.lastDisplay<240)return;rec.lastDisplay=t;const f=m.surface.flight,res=m.surface.cabins.ship,fmt=n=>Math.abs(n)>=1000?(n/1000).toFixed(1)+' km':Math.round(n)+' m';
 for(const display of rec.cabin.userData.interior.displays||[]){const d=display.info;if(!d)continue;const g=d.ctx;g.fillStyle='#101918';g.fillRect(0,0,512,256);g.fillStyle='#93b9b4';g.fillRect(15,12,482,3);g.fillStyle='#dfeeea';g.font='bold 35px system-ui';g.fillText(display.label,18,53);let main='',sub='',bottom='';if(display.label==='FLIGHT / NAV'){main=fmt(q.groundClearanceM??q.altitudeM);sub=Math.round(q.speedGameMps*3.6)+' km/h GAME';bottom=q.aboveBoundary?'MANUAL LOCAL SPACE':'MANUAL GAME CLIMB';}else if(display.label==='LIFE SUPPORT'){main=(res.airSeconds/3600).toFixed(1)+' h';sub='O₂ '+Math.round(m.player.oxygenPercent)+'%';bottom='CABIN AIR';}else if(display.label==='POWER / HULL'){main=Math.round(m.vehicle.conditionPercent)+'%';sub='ENERGY '+Math.round(f.energyPercent)+'%';bottom='HULL INTEGRITY';}else if(display.label==='MISSION CONTROL'){main=fmt(q.distanceM);sub='ASTRA APPROACH';bottom='LOCAL GAME FRAME';}else{main='—';sub='NO MEASURED DATA';bottom='FICTIONAL WORLD MODEL';}g.font='bold 69px monospace';g.fillText(main,18,132);g.fillStyle='#abd0c4';g.font='bold 32px monospace';g.fillText(sub,18,184);g.font='24px system-ui';g.fillText(bottom,18,234);d.map.needsUpdate=true;}
}
export function frameSpaceCockpit(rec,world,input={},t=0){const m=world.m,q=manualStatus(m);if(!q||q.emergency||!rec?.cabin)return false;const cabin=rec.cabin,view=rec.view,cam=world.camera,actor=world.player;if(!actor)return false;
 const lookYaw=m.spaceTravel.lookYaw||0,lookPitch=m.spaceTravel.lookPitch||0;rec.active=true;cabin.visible=true;cabin.position.copy(view.shipAnchor.position).add(new T.Vector3(0,ACCESS.sillY*SPACE_COCKPIT_SCALE,0).applyQuaternion(view.shipAnchor.quaternion));cabin.quaternion.copy(view.shipAnchor.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI));cabin.scale.setScalar(SPACE_COCKPIT_SCALE);cabin.add(cam,actor);cabin.updateMatrixWorld(true);
 const gripInput={...input,jump:input.jump||input.sprint};const posed=posePilotActor(actor,cabin,gripInput,{active:true,travel:true,dt:world.frameDt,headYaw:clamp(-lookYaw,-1.05,1.05),headPitch:clamp(lookPitch,-.46,.46)});
 // Camera child uses cabin metres. The inherited exterior scene remains visible
 // through the true open canopy framing; scale compensation happens in camera view matrix.
 const size=world.stage.host.getBoundingClientRect(),aspect=size.width/Math.max(1,size.height);cam.fov=aspect<.8?86:69;cam.near=.016;cam.far=18000/SPACE_COCKPIT_SCALE;cam.up.set(0,1,0);cam.position.set(...PILOT_SEAT.eye);const yaw=-lookYaw,dir=new T.Vector3(-Math.sin(yaw)*Math.cos(lookPitch),Math.sin(lookPitch),-Math.cos(yaw)*Math.cos(lookPitch));cam.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(cam.position,cam.position.clone().add(dir),V.set(0,1,0)));cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 if(posed){actor.visible=true;world._astraPilotFppActive=applyAstronautFPP({root:actor,camera:cam,enabled:true});}else actor.visible=false;
 // Actual inherited source thruster cards remain attached to the physical source ship;
 // body is hidden only from inside, avoiding self-occlusion. No new vacuum smoke/audio.
 setShipExhaust(rec,q,t);setDisplay(rec,m,q,t);world.stage.host.dataset.spaceCockpit='source Surveyor / exact scene scale';world.stage.host.dataset.pilotGrip=posed?'source-contact':'awaiting source rig';world.stage.host.dataset.interior='local-space-surveyor-cockpit';return true;
}
export function detachSpaceCockpit(rec,world,{dispose=false,restore=false}={}){if(!rec)return;restoreExhaust(rec);const {cabin,view}=rec;if(world.player?.parent===cabin){world.scene.add(world.player);world.player.visible=false;}if(world.camera?.parent===cabin)(world.spaceView?.scene||world.scene).add(world.camera);if(rec.active){applyAstronautFPP({root:world.player,camera:world.camera,enabled:false});world._astraPilotFppActive=false;}rec.active=false;cabin.visible=false;if(world.stage?.host)world.stage.host.dataset.spaceCockpit='off';if(dispose){
  // Restore the identical source and its authored pose in metre scale before
  // inherited local camera/syncCabin runs. Never dispose a cabin now owned by world.
  if(restore&&rec.borrowed&&!world.cabinScene&&!cabin.userData.interior.disposed){
   const old=rec.borrowed;restoreCabinLights(cabin,old);
   cabin.name=old.name;cabin.position.copy(old.position);cabin.quaternion.copy(old.quaternion);cabin.scale.copy(old.scale);cabin.visible=old.visible;
   world.scene.add(cabin);world.cabinScene=cabin;cabin.updateMatrixWorld(true);rec.borrowed=null;return;
  }
  cabin.userData.interior.disposed=true;cabin.removeFromParent();clearScene(cabin);
 }}
