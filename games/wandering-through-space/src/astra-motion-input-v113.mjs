import * as T from '../vendor/three/three.module.min.js';
import {walkingHeight} from './surface-physics-core-mars-v118.mjs';
import {isCarrierVisit,carrierFootY,carrierStairY} from './carrier-state-v124-dock.mjs';
const q=new T.Vector3();
// Optional visual-only contact targets from the exact game collision height.
// This function changes no movement, collision, camera, survival, or save state.
export function enrichAstraMotionInput(world,gait){
 const root=world.player,m=world.m;
 if(!root||!m)return gait;
 const isCarrier=isCarrierVisit(m),carrier=isCarrier?m.carrierVisit:null,inside=!!m.surface?.interior||carrier?.mode==='ship-cabin',groundOutside=carrier?.mode==='carrier'&&!!m.astraGroundChapter?.crewXZ;
 const footGroundAt=(x,z)=>{
  if(inside)return 0;q.set(x,0,z).applyQuaternion(root.quaternion).add(root.position);
  if(groundOutside){const y=world.groundCrewFloor?.(q.x,q.z);return Number.isFinite(y)?y-root.position.y:NaN;}
  if(carrier?.mode==='carrier')return carrierFootY(carrier,q.x,q.z)-root.position.y;
  if(isCarrier||m.surface?.flight?.piloting||m.surface?.rover?.driving)return NaN;
  return walkingHeight(m,q.x,q.z)-root.position.y;
 };
 // The actual accepted local carrier displacement along its real stair
 // lane immediately distinguishes up/down even before the next height
 // step. No attempted/blocked movement, look yaw, or floor manipulation.
 const dz=world._carrierStairDeltaZ,carrierDirection=!groundOutside&&carrier?.mode==='carrier'&&carrier.stairs>.99&&carrierStairY(carrier.x,carrier.z)!==null&&Number.isFinite(dz)&&Math.abs(dz)>1e-6?dz<0?1:-1:null;
 const dx=world._groundCrewDeltaX,groundDirection=groundOutside&&world.groundCrewPose?.()?.kind==='ramp'&&gait.strideDistance>1e-6&&Number.isFinite(dx)&&Math.abs(dx)>1e-6?dx>0?1:-1:null,direction=groundDirection??carrierDirection;
 // The connected carrier controller has one accepted walking pace (1.45m/s
 // before stance scaling), including its local ramp and docked Surveyor.
 // Shift does not accelerate that owner. Keep the actual source walk clip
 // instead of selecting a jogging pose for the same accepted displacement.
 const carrierWalk=carrier?.mode==='carrier'||carrier?.mode==='ship-cabin';
 return {...gait,...(carrierWalk?{sprint:false}:{}),...(direction===null?{}:{stairsDirection:direction}),worldFootY:root.position.y,footGroundAt,groundReference:inside?'connected cabin floor':groundOutside?'current measured Gale terrain / source-fit ramp':carrier?.mode==='carrier'?'current Astra dock tread':'current Mars source / Surveyor treads'};
}
