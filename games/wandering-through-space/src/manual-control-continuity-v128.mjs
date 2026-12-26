// Browser game movement and visual continuity; not spacecraft performance,
// real guidance, navigation, propulsion or orbital mechanics.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const HANDOFF_CAMERA=Object.freeze({targetM:2.8,distanceM:Math.hypot(16,4.6),elevation:Math.atan2(4.6,16),fov:69});
export function manualClimbRate(altitude,{boost=false,precision=false}={}){
 const a=Math.max(170,altitude);if(precision)return 15+3*smooth((a-170)/400);
 const near=15+135*smooth((a-170)/2830);
 // Horizontal boost does not automatically launch or set climb. Explicit
 // Shift+W/S is the player's climb boost; fades into local limits both ways.
 return boost?near+(1200-150)*smooth((a-3000)/7000)*smooth((120000-a)/3000):near;
}
export function manualHorizontalRate(altitude,{boost=false,precision=false}={}){
 if(precision&&!boost)return 18;
 return boost?150+1050*smooth((Math.max(170,altitude)-170)/2830):150;
}
export function handoffCameraPose(camera,ship,outside=true){
 if(!outside||!camera||!ship)return null;
 const origin=ship.position.clone(),pos=camera.position.clone(),d=pos.sub(origin).add({x:0,y:-HANDOFF_CAMERA.targetM,z:0});
 const distance=d.length();if(!Number.isFinite(distance)||distance<1)return null;
 return {cameraYaw:Math.atan2(d.x,d.z),cameraElevation:Math.atan2(d.y,Math.hypot(d.x,d.z)),cameraDistanceM:clamp(distance,4,150),cameraFov:Number.isFinite(camera.fov)?camera.fov:69};
}
export function manualMapPoint(dx,dz,x,y,scale){return [x+dx*scale,y+dz*scale];}
