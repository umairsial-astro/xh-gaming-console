// Fictional suit movement: coherent stance speed, camera height and footprint.
export const STANCES=Object.freeze({
 stand:{speed:1,eyeM:1.61,centreM:1.02,footprintM:0},
 crouch:{speed:.56,eyeM:1.18,centreM:.78,footprintM:.19},
 prone:{speed:.27,eyeM:.42,centreM:.32,footprintM:.79}
});
export const normalizeStance=s=>Object.hasOwn(STANCES,s)?s:'stand';
export const wrapYaw=a=>((a+Math.PI)%(2*Math.PI)+Math.PI*2)%(Math.PI*2)-Math.PI;
export function movementYaw(p,input){let f=Number(input.forward)||0,r=Number(input.right)||0;if(Math.hypot(f,r)<.001)return p.bodyYawRad;return Math.atan2(-(r*Math.cos(p.yawRad)-f*Math.sin(p.yawRad)),f*Math.cos(p.yawRad)+r*Math.sin(p.yawRad));}
export function stanceFootprint(x,z,yaw,stance){const reach=STANCES[normalizeStance(stance)].footprintM;if(!reach)return [[x,z]];const dx=Math.sin(yaw),dz=Math.cos(yaw);return [[x,z],[x+dx*reach,z+dz*reach],[x-dx*reach,z-dz*reach]];}
export function stanceInput(input,stance){let f=Number(input.forward)||0,r=Number(input.right)||0,scale=STANCES[normalizeStance(stance)].speed,div=Math.max(1,Math.hypot(f,r));return {...input,forward:f*scale/div,right:r*scale/div,sprint:stance==='stand'&&!!input.sprint,jump:stance==='stand'&&!!input.jump};}
export function nextStance(current){return ['stand','crouch','prone'][(['stand','crouch','prone'].indexOf(normalizeStance(current))+1)%3];}
