// Presentation-only directional camera aid for this fictional browser game.
// The existing game observer, source positions and heading are NOT edited.
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {heading} from './navigation-flight-v160.mjs';
import {gameBodyCenter} from './game-celestial-reference-v177.mjs';
const X=new T.Vector3(1,0,0), MIN_AUTO_RADIUS=.006, EXTERIOR_FOV_HALF=62*Math.PI/360;
const bodyRadius=id=>BODIES.find(b=>b.id===id&&!b.region)?.radiusKm;
export function selectedStationDirection(f,root,epoch=Date.now(),targetId=f?.target){
 if(!targetId||!Array.isArray(f.position)||!root?.quaternion)return null;
 const c=gameBodyCenter(f,targetId,epoch);
 if(!Array.isArray(c)||c.length!==3||!c.every(Number.isFinite))return null;
 const delta=new T.Vector3(...c).sub(new T.Vector3(...f.position)),rangeKm=delta.length();
 if(rangeKm<=0||!Number.isFinite(rangeKm))return null;
 const basis=new T.Quaternion().setFromUnitVectors(X,new T.Vector3(...heading(f)).normalize()).invert().premultiply(root.quaternion);
 return {direction:delta.multiplyScalar(1/rangeKm).applyQuaternion(basis),rangeKm};
}
export function faceStationTarget(world,epoch=Date.now(),targetId=world?.m?.astraNavigation?.target){
 if(world?.overlay||!world?.activeAstra?.()||!world._carrierView?.deck||!world._astraPilotVisual?.root)return null;
 const f=world.m.astraNavigation,q=world.m.astraFlight,look=selectedStationDirection(f,world._astraPilotVisual.root,epoch,targetId);
 if(!look)return null;
 aimExterior(q,look,targetId);
 world.settings.camera='third-person';world._stationViewTarget=targetId;world._stationExteriorTracking=true;
 // Neither seated look angle nor any navigation/course data is changed.
 return {rangeKm:look.rangeKm,target:targetId,yaw:q.cameraYaw,elevation:q.cameraElevation};
}
// No target preview is offered for an illustrative region, or a body that
// is not present in this mission's current dated/legacy rendered sky.
export function canFrameStationTarget(world,id){
 const controller=world?._stationSkyViews?.get(world.activeScene?.());
 return !!(!world?.disposed&&world?.activeAstra?.()&&world._carrierView?.deck&&world._astraPilotVisual?.root&&controller?.samples?.some(s=>s.id===id&&!s.visualInside));
}

// Keep the target at its genuine angular radius. Small lateral elevation
// reveals it above the hull; move the chase nearer its line of sight as its
// true diameter approaches the 62° field of view, never resize the disk.
function aimExterior(q,look,id){
 const behind=look.direction.clone().negate(),yaw=Math.atan2(behind.x,behind.z),pitch=Math.asin(T.MathUtils.clamp(behind.y,-1,1));
 const angular=Math.asin(Math.min(1,(bodyRadius(id)||0)/look.rangeKm));
 const offset=Math.max(0,Math.min(.22,EXTERIOR_FOV_HALF-angular-.035));
 q.cameraYaw=yaw;q.cameraElevation=T.MathUtils.clamp(pitch+offset,-1.45,1.45);
}
export function releaseStationExteriorTracking(world){
 if(world?.settings?.camera==='third-person')world._stationExteriorTracking=false;
}
export function trackStationExterior(world,root,epoch=Date.now()){
 if(world?.settings?.camera!=='third-person'||!world?.activeAstra?.()||!root)return false;
 const host=world.stage?.host?.dataset;
 if(world._stationExteriorTracking===false){if(host)host.stationTargetTracking='manual orbit';return false;}
 const f=world.m.astraNavigation,id=world._stationViewTarget||f?.target,q=world.m.astraFlight,radius=bodyRadius(id);
 // Respect the actual sky body subset chosen by the saved reference.
 const sample=world._stationSkyViews?.get(world.activeScene?.())?.samples?.find(s=>s.id===id&&!s.visualInside);
 if(!radius||!sample||!q){if(host)host.stationTargetTracking='waiting for contact';return false;}
 const look=selectedStationDirection(f,root,epoch,id);
 if(!look||radius>=look.rangeKm||(!world._stationViewTarget&&radius/look.rangeKm<MIN_AUTO_RADIUS)){if(host)host.stationTargetTracking='distant contact';return false;}
 aimExterior(q,look,id);if(host)host.stationTargetTracking='automatic · '+id;return true;
}
