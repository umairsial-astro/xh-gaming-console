export * from './surface-physics-v099-core.mjs';
import * as surface from './surface-physics-v099-core.mjs';
import {initCabins,entryTarget,enterCabin,cabinTarget,cabinAction,stepCabin,canWalk,doorClearance} from './interior-state-v099.mjs';
import {conditionsAt} from './weather-v073.mjs';
import {STANCES,normalizeStance,stanceFootprint,stanceInput,movementYaw,wrapYaw} from './stance-v096.mjs';
import {initFlight,beginFlight,flightAction,stepFlight} from './flight-v099.mjs';
export function ensureSurface(m){if(m.surface)initFlight(m);surface.ensureSurface(m);initCabins(m);const f=initFlight(m);if(f.piloting){m.player.positionM=[f.x,surface.terrainHeight(f.x,f.z)+f.altitudeM,f.z];m.surface.interior=null;}const p=m.player;p.stance=normalizeStance(p.stance);p.bodyYawRad=Number.isFinite(p.bodyYawRad)?wrapYaw(p.bodyYawRad):p.yawRad;if(f.piloting||m.surface.rover.driving)p.stance='stand';if(!stanceClear(m,p.stance,p.bodyYawRad))p.stance='stand';return m;}
export function currentTarget(m){if(m.surface.flight?.piloting)return 'flight-land';if(m.surface.interior)return cabinTarget(m);const entry=entryTarget(m);if(entry)return entry;const t=surface.currentTarget(m);return t==='refill'?null:t;}
function rawInteract(m){if(m.surface.flight?.piloting)return flightAction(m);const t=currentTarget(m);if(t==='pilot')return beginFlight(m)?'Pilot station · Space ascend · Shift descend':'No flight energy available';if(m.surface.interior)return t?cabinAction(m,t,conditionsAt(m.elapsedSimulationSeconds)):'';if(t==='hab-enter'||t==='ship-enter'){enterCabin(m,t.split('-')[0]);return 'Airlock cycle complete · '+(t.startsWith('hab')?'habitat':'Surveyor');}return t?surface.interact(m):'';}
export function interact(m){const was=[m.surface.interior?.kind||'',!!m.surface.rover.driving,!!m.surface.flight?.piloting].join(':');const res=rawInteract(m);const now=[m.surface.interior?.kind||'',!!m.surface.rover.driving,!!m.surface.flight?.piloting].join(':');if(was!==now){m.player.stance='stand';m.player.bodyYawRad=m.player.yawRad;}return res;}
export function stanceClear(m,stance,yaw,x,z){const c=m.surface.interior,p=m.player;x??=c?c.x:p.positionM[0];z??=c?c.z:p.positionM[2];const points=stanceFootprint(x,z,yaw,stance);if(c)return points.every(([a,b])=>canWalk(c.kind,a,b,.28,doorClearance(m.surface)));return points.every(([a,b])=>surface.canMove(m,a,b)&&Math.abs(surface.terrainHeight(a,b)-surface.terrainHeight(x,z))<.27);}
export function changeStance(m,wanted){const p=m.player,s=m.surface;if(s.rover.driving||s.flight?.piloting||(!s.interior&&!s.grounded))return false;wanted=normalizeStance(wanted);if(wanted!=='stand'&&!stanceClear(m,wanted,p.bodyYawRad))return false;p.stance=wanted;return true;}
export function stepSurface(m,input,dt){
 const s=m.surface,p=m.player;if(s.flight?.piloting){p.stance='stand';stepFlight(m,input,dt);p.bodyYawRad=p.yawRad;return;}if(s.rover.driving){p.stance='stand';surface.stepSurface(m,input,dt);p.bodyYawRad=p.yawRad;return;}
 p.stance=normalizeStance(p.stance);p.bodyYawRad=Number.isFinite(p.bodyYawRad)?p.bodyYawRad:p.yawRad;
 const c=s.interior,x=c?c.x:p.positionM[0],z=c?c.z:p.positionM[2],y=p.positionM[1],target=movementYaw(p,input);
 if(p.stance==='stand'||stanceClear(m,p.stance,target,x,z))p.bodyYawRad=target;
 const control=stanceInput(input,p.stance);
 if(c)stepCabin(m,control,dt);else surface.stepSurface(m,control,dt);
 if(p.stance!=='stand'&&!stanceClear(m,p.stance,p.bodyYawRad)){if(c){c.x=x;c.z=z;}else{p.positionM[0]=x;p.positionM[2]=z;p.positionM[1]=y;}}
}
