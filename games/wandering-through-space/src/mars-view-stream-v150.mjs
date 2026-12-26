// Camera-aware source-terrain streaming. All surrounding macro cells retain a
// coarse source mesh; only the physically nearby and conservatively visible
// inner macro cells need expensive 4x4 fine mesh children. No holes on turns,
// no change to fixed collision lattice, source transforms or saved coordinates.
import * as T from '../vendor/three/three.module.min.js';
const C=38,M=152,HALF_DIAG=M*Math.SQRT2/2,RAD=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function distanceToRect(x,z,l,t,r,b){return Math.hypot(Math.max(0,l-x,x-r),Math.max(0,t-z,z-b));}
export function captureMarsView(camera,last=null){
 if(!camera?.isCamera||!camera.getWorldDirection||!camera.getWorldPosition)return null;
 camera.updateWorldMatrix(true,false);const p=camera.getWorldPosition(new T.Vector3()),d=camera.getWorldDirection(new T.Vector3()),horizontal=Math.hypot(d.x,d.z),angle=Math.atan2(d.z,d.x),fov=clamp(camera.fov??69,30,110),aspect=clamp(camera.aspect??1.5,.3,3),half=Math.atan(Math.tan(fov*RAD/2)*aspect);
 // Hysteresis keeps a sector through ±22.5° view motion; 30° additional
 // conservative visibility margin covers this and camera/player offsets.
 const yaw=last&&Math.abs(wrap(angle-last.angle))<22.5*RAD?last.angle:Math.round(angle/(Math.PI/8))*(Math.PI/8),steep=horizontal<.36;
 const token=Math.round(yaw/(Math.PI/8))+':'+Number(steep)+':'+Math.ceil(half/(Math.PI/18));
 return {x:p.x,z:p.z,angle:yaw,halfFov:half,steep,token};
}
export function viewMaySeeMacro(ix,iz,view){
 if(!view||view.steep)return true;
 const cx=(ix+.5)*M,cz=(iz+.5)*M,dx=cx-view.x,dz=cz-view.z,d=Math.hypot(dx,dz);if(d<=HALF_DIAG+8)return true;
 const angularRadius=Math.asin(clamp((HALF_DIAG+12)/d,0,1)),angle=Math.abs(wrap(Math.atan2(dz,dx)-view.angle));
 return angle<=Math.min(Math.PI,view.halfFov+angularRadius+30*RAD);
}
// Identical active shared-hysteresis LOD key, without constructing the plan.
export function marsViewPlanKey(x,z,altitude,{software=false,view=null,highMode=altitude>80}={}){const tx=Math.floor(x/C),tz=Math.floor(z/C),radius=highMode?(software?4:5):(software?2:3);return tx+':'+tz+':'+radius+':'+Number(highMode)+':'+(view?.token||'full');}
export function planMarsViewTiles(x,z,altitude,{software=false,extent,view=null,highMode=altitude>80}={}){
 const tx=Math.floor(x/C),tz=Math.floor(z/C),mx=Math.floor(x/M),mz=Math.floor(z/M),radius=highMode?(software?4:5):(software?2:3),want=new Map(),lim=extent/M;
 // Keep physical nearby source rocks/surveyor/rover visually registered with
 // exact close terrain when on ground/landing. Physics still independent.
 const keepRadius=highMode?38:(software?84:113);let visibleInner=0,coarseInner=0;
 for(let iz=mz-radius;iz<=mz+radius;iz++)for(let ix=mx-radius;ix<=mx+radius;ix++){
  if(ix< -lim||ix>=lim||iz< -lim||iz>=lim)continue;
  const inner=Math.max(Math.abs(ix-mx),Math.abs(iz-mz))<=1,near=distanceToRect(x,z,ix*M,iz*M,(ix+1)*M,(iz+1)*M)<=keepRadius,visible=viewMaySeeMacro(ix,iz,view),fine=inner&&(!view||near||(visible&&!highMode));
  if(fine){visibleInner++;for(let j=0;j<4;j++)for(let i=0;i<4;i++){const fx=ix*4+i,fz=iz*4+j,d=Math.max(Math.abs(fx-tx),Math.abs(fz-tz));want.set('f:'+fx+':'+fz,{ix:fx,iz:fz,res:d<=1?16:d<=2?8:4,size:C});}}
  else{if(inner)coarseInner++;want.set('m:'+ix+':'+iz,{ix,iz,res:inner&&visible&&highMode?16:8,size:M});}
 }
 return {want,radius,tx,tz,visibleInner,coarseInner,key:marsViewPlanKey(x,z,altitude,{software,view,highMode})};
}
