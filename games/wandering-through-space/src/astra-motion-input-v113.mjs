import * as T from '../vendor/three/three.module.min.js';
import {walkingHeight} from './surface-physics-core-mars-v118.mjs';
import {isCarrierVisit,carrierFootY,carrierStairY} from './carrier-state-v124-dock.mjs';
const q=new T.Vector3();
// Optional visual-only contact targets from the exact game collision height.
// This function changes no movement, collision, camera, survival, or save state.
export function enrichAstraMotionInput(world,gait){
 const root=world.player,m=world.m;
 if(!root||!m)return gait;
 const isCarrier=isCarrierVisit(m),carrier=isCarrier?m.carrierVisit:null,inside=!!m.surface?.interior||carrier?.mode==='ship-cabin';
 const footGroundAt=(x,z)=>{
  if(inside)return 0;q.set(x,0,z).applyQuaternion(root.quaternion).add(root.position);
  if(carrier?.mode==='carrier')return carrierFootY(carrier,q.x,q.z)-root.position.y;
  if(isCarrier||m.surface?.flight?.piloting||m.surface?.rover?.driving)return NaN;
  return walkingHeight(m,q.x,q.z)-root.position.y;
 };
 // The actual accepted local carrier displacement along its real stair
 // lane immediately distinguishes up/down even before the next height
 // step. No attempted/blocked movement, look yaw, or floor manipulation.
 const dz=world._carrierStairDeltaZ,carrierDirection=carrier?.mode==='carrier'&&carrier.stairs>.99&&carrierStairY(carrier.x,carrier.z)!==null&&Number.isFinite(dz)&&Math.abs(dz)>1e-6?dz<0?1:-1:null;
 return {...gait,...(carrierDirection===null?{}:{stairsDirection:carrierDirection}),worldFootY:root.position.y,footGroundAt,groundReference:inside?'connected cabin floor':carrier?.mode==='carrier'?'current Astra dock tread':'current Mars source / Surveyor treads'};
}
