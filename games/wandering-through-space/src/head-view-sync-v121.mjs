import * as T from '../vendor/three/three.module.min.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function cameraHeadAngles(actor,camera,{firstPerson=false}={}){
 if(!actor||!camera||!actor.parent||!camera.parent)return {yaw:0,pitch:0};
 actor.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
 // View direction from camera quaternion, not mouse deltas or requested but collision-rejected yaw.
 const d=camera.getWorldDirection(new T.Vector3).transformDirection(actor.matrixWorld.clone().invert());
 if(!d.toArray().every(Number.isFinite))return {yaw:0,pitch:0};
 const yaw=clamp(Math.atan2(d.x,d.z),-1.05,1.05);
 // Third-person orbit has a persistent downward aim toward the avatar; do not bow the head
 // just because the camera looks down from above. Use actual rendered elevation relative to
 // that normal shoulder-camera look, with small dead zone for terrain camera corrections.
 const raw=Math.asin(clamp(d.y,-1,1)),pitch=firstPerson?raw:raw+.34;
 return {yaw:Math.abs(yaw)<.025?0:yaw,pitch:Math.abs(pitch)<.04?0:clamp(pitch,-.46,.46)};
}
