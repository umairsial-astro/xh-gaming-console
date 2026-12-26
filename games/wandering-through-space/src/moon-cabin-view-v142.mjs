import * as T from '../vendor/three/three.module.min.js';
import {ACCESS} from './ship-access-v100.mjs';
import {SHIP_DECK,PILOT_AISLE} from './ship-deck-v124.mjs';
import {syncDoors} from './interior-art-v124.mjs';
import {poseAstraClip,poseUserAstronaut} from './antropik-motion-v113.mjs';
import {applyAstronautFPP,astronautEyeLocal} from './astronaut-fpp-v117.mjs';
import {cockpitAnchor} from './astra-cockpit-art-v127.mjs';
import {updateNativeCockpit} from './astra-cockpit-pilot-v127.mjs';
import {syncNativeMachineRoom} from './native-machine-room-v138.mjs';
import {requestSurveyorGalley} from './surveyor-galley-v132.mjs';
import {requestSurveyorLocker} from './surveyor-locker-v136.mjs';
import {canWalkMoonCabin} from './moon-cabin-state-v142.mjs';
const V=new T.Vector3(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function detachMoonCabinWalk(rec,camera){if(!rec?.cabinWalkActive)return;const {view,cabin}=rec,actor=view.astronaut;applyAstronautFPP({root:actor,camera,enabled:false});view.scene.add(actor);actor.visible=false;view.ship.visible=true;cabin.visible=false;rec.cabinWalkActive=false;rec.cabinLast=null;view.scene.userData.cabinExposureActive=false;}
export function frameMoonCabinWalk(rec,camera,s,settings,dt=.033,t=performance.now()){
 if(!rec?.source||!s.cabin)return false;const {view,cabin,source}=rec,ship=view.ship,actor=view.astronaut,c=s.cabin;
 cabin.position.copy(ship.position).add(new T.Vector3(0,ACCESS.sillY,0).applyQuaternion(ship.quaternion));cabin.quaternion.copy(ship.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI));cabin.visible=true;cabin.add(actor);cabin.updateMatrixWorld(true);syncDoors(cabin,{surface:{shipDoors:c.doors,shipDoorProgress:c.progress}});
 // Reuse source models without running the primary Mars machinery state or
 // inventing simulated supplies. Local cabin station meshes are read-only.
 syncNativeMachineRoom(T,cabin,'ship',{interior:{kind:'ship',x:c.x,z:c.z},software:settings.quality==='low',quality:settings.quality,dt,clock:t,interactive:false});
 if(c.z>1.4){requestSurveyorGalley(cabin,SHIP_DECK.racks,{interactive:false});requestSurveyorLocker(cabin,SHIP_DECK.racks,{interactive:false});}
 const seat=c.mode==='exiting-seat'||c.mode==='seating',first=settings.camera==='first-person';updateNativeCockpit(source,{}, {active:false,travel:false,occupied:seat&&((c.mode==='exiting-seat'?1-c.stage:c.stage)>.65),dt});
 if(seat){const progress=c.mode==='exiting-seat'?c.stage:1-c.stage,anchor=cabin.worldToLocal(cockpitAnchor(source,'ANCHOR_PilotActor')),end=new T.Vector3(PILOT_AISLE.seatX,0,PILOT_AISLE.frontZ),k=progress*progress*(3-2*progress);actor.position.copy(anchor).lerp(end,k);actor.rotation.set(0,Math.PI,0);const clip=c.mode==='exiting-seat'?'seat_exit':'seat_entry',duration=actor.userData.userRig.astraMotion.d.clips[clip].duration;poseAstraClip(actor,clip,c.stage*duration);}
 else{const stride=rec.cabinLast?Math.hypot(c.x-rec.cabinLast[0],c.z-rec.cabinLast[1]):0;actor.position.set(c.x,0,c.z);actor.rotation.set(0,c.yaw+Math.PI,0);poseUserAstronaut(actor,{strideDistance:stride,speed:stride/Math.max(dt,.001),grounded:true,dt,headPitch:c.pitch});}
 rec.cabinLast=[c.x,c.z];actor.visible=true;actor.userData.moonShadowActive=false;ship.visible=false;cabin.updateMatrixWorld(true);
 // Third-person camera is confined to the same verified collision envelope.
 // When no follow-camera path fits the cabin, use a safe eye view, not clipping
 // through a real bulkhead. Keep actual user look direction.
 const eyeLocal=seat?cabin.worldToLocal(actor.localToWorld(astronautEyeLocal(actor)||new T.Vector3(0,1.6,0))):new T.Vector3(c.x,1.65,c.z),dir=new T.Vector3(-Math.sin(c.yaw)*Math.cos(c.pitch),Math.sin(c.pitch),-Math.cos(c.yaw)*Math.cos(c.pitch));
 let fpp=first||seat;let origin=eyeLocal.clone(),target=eyeLocal.clone().add(dir);
 if(!fpp){const pos=new T.Vector3(c.x,1.9,c.z),back=new T.Vector3(Math.sin(c.yaw),0,Math.cos(c.yaw));for(let d=.8;d>=.35;d-=.15){const candidate=pos.clone().addScaledVector(back,d);if(Array.from({length:9},(_,i)=>i/8).every(k=>canWalkMoonCabin(c,pos.x+(candidate.x-pos.x)*k,pos.z+(candidate.z-pos.z)*k))){origin=candidate;target.set(c.x,1.25,c.z);break;}}if(origin===eyeLocal||origin.distanceTo(eyeLocal)<.01)fpp=true;}
 camera.position.copy(cabin.localToWorld(origin));camera.up.set(0,1,0);camera.lookAt(cabin.localToWorld(target));camera.near=fpp?.016:.08;camera.fov=camera.aspect<.8?80:69;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);applyAstronautFPP({root:actor,camera,enabled:fpp});rec.cabinWalkActive=true;rec.cabinFpp=fpp;view.scene.userData.cabinExposureActive=true;view.scene.updateMatrixWorld(true);return true;
}
