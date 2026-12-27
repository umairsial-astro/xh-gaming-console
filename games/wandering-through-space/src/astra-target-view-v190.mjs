// Presentation-only directional camera aid for this fictional browser game.
// The existing game observer, source positions and heading are NOT edited.
import * as T from '../vendor/three/three.module.min.js';
import {heading} from './navigation-flight-v160.mjs';
import {gameBodyCenter} from './game-celestial-reference-v177.mjs';
const X=new T.Vector3(1,0,0);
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
 // Place the exterior camera on the opposite side of the ship from
 // the target. A slight elevated chase offset leaves the hull visible,
 // while keeping the true target in the camera field of view.
 const behind=look.direction.clone().negate();
 const yaw=Math.atan2(behind.x,behind.z),pitch=Math.asin(T.MathUtils.clamp(behind.y,-1,1));
 q.cameraYaw=yaw;q.cameraElevation=T.MathUtils.clamp(pitch+.22,-1.45,1.45);
 world.settings.camera='third-person';world._stationViewTarget=targetId;
 // Neither seated look angle nor any navigation/course data is changed.
 return {rangeKm:look.rangeKm,target:targetId,yaw:q.cameraYaw,elevation:q.cameraElevation};
}
// No target preview is offered for an illustrative region, or a body that
// is not present in this mission's current dated/legacy rendered sky.
export function canFrameStationTarget(world,id){
 const controller=world?._stationSkyViews?.get(world.activeScene?.());
 return !!(!world?.disposed&&world?.activeAstra?.()&&world._carrierView?.deck&&world._astraPilotVisual?.root&&controller?.samples?.some(s=>s.id===id&&!s.visualInside));
}
