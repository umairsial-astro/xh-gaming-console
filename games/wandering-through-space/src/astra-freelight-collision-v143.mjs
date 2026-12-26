import {astraPosition,astraApproach} from './astra-pilot-state-v127.mjs';
// Conservative collision envelopes measured from both actual shell/garage LODs
// and the real source Surveyor exterior vertex radius. These are fictional game
// collision bounds (not aerospace dimensions, trajectories or operational guidance).
export const ASTRA_COLLISION=Object.freeze({sourceMin:Object.freeze([-40.255001,-3.799447,-10.904625]),sourceMax:Object.freeze([36.000001,16.804834,11.450459]),surveyorRadiusM:7.92,skinM:.035,nearDisplayM:120,approachM:22,stopMps:12});
const f=(n,d=0)=>Number.isFinite(n)?n:d;
export function astraLocal(m,p){const c=astraPosition(m),a=f(m.astraFlight?.yaw),co=Math.cos(a),si=Math.sin(a),x=p[0]-c[0],z=p[2]-c[2];return [co*x-si*z,p[1]-c[1],si*x+co*z];}
export function astraWorld(m,p){const c=astraPosition(m),a=f(m.astraFlight?.yaw),co=Math.cos(a),si=Math.sin(a);return [c[0]+co*p[0]+si*p[2],c[1]+p[1],c[2]-si*p[0]+co*p[2]];}
const r=ASTRA_COLLISION.surveyorRadiusM,lo=ASTRA_COLLISION.sourceMin.map(x=>x-r),hi=ASTRA_COLLISION.sourceMax.map(x=>x+r),inside=p=>p.every((x,i)=>x>=lo[i]&&x<=hi[i]);
export function hullClearance(m,p){const local=astraLocal(m,p);return Math.hypot(...local.map((x,i)=>Math.max(0,lo[i]-x,x-hi[i])));}
export function astraDockInfo(m,p=m?.manualSpace?.positionM,v=m?.manualSpace?.velocityGameMps){if(!p||!v||m.manualSpace?.geodesic||m.manualSpace?.emergency)return null;const local=astraLocal(m,p),approach=astraApproach(m),relative=approach.map((x,i)=>x-p[i]),distance=Math.hypot(...relative),speed=Math.hypot(...v),clearance=hullClearance(m,p),near=distance<=ASTRA_COLLISION.approachM,blocked=inside(local);
 return {local,approach,relative,distance,speed,clearance,near,blocked,visible:clearance<=ASTRA_COLLISION.nearDisplayM||distance<=ASTRA_COLLISION.nearDisplayM,ready:!blocked&&near&&speed<=ASTRA_COLLISION.stopMps&&p[1]>=120000};}
// Swept centre vs conservatively expanded oriented source shell. No tunnelling
// even if a game-frame boost moves entirely past the hull. Only collision stops
// inward translation; heading is never changed, no steering/auto-docking.
export function resolveAstraSweep(m,old,next){
 if(!old?.every(Number.isFinite)||!next?.every(Number.isFinite)||m.manualSpace?.geodesic||m.manualSpace?.emergency||m.carrierVisit)return null;
 const a=astraLocal(m,old),b=astraLocal(m,next),delta=b.map((x,i)=>x-a[i]);
 // Legacy invalid save or previous pass-through: recover to nearest envelope
 // face once. Do not move any farther than local overlap correction.
 if(inside(a)){let axis=0,sign=-1,dist=Infinity;for(let i=0;i<3;i++)for(const s of [-1,1]){const q=Math.abs(a[i]-(s<0?lo[i]:hi[i]));if(q<dist){axis=i;sign=s;dist=q;}}const p=a.slice();p[axis]=sign<0?lo[axis]-ASTRA_COLLISION.skinM:hi[axis]+ASTRA_COLLISION.skinM;return {position:astraWorld(m,p),hit:true,recovered:true,axis};}
 let enter=0,exit=1,axis=-1,sign=0;
 for(let i=0;i<3;i++){const d=delta[i];if(Math.abs(d)<1e-10){if(a[i]<lo[i]||a[i]>hi[i])return null;continue;}const t0=(lo[i]-a[i])/d,t1=(hi[i]-a[i])/d,near=Math.min(t0,t1),far=Math.max(t0,t1);if(near>enter){enter=near;axis=i;sign=d>0?-1:1;}exit=Math.min(exit,far);if(enter>exit)return null;}
 if(axis<0||enter<0||enter>1||exit<0)return null;
 const p=a.map((x,i)=>x+delta[i]*Math.max(0,enter));p[axis]=(sign<0?lo[axis]:hi[axis])+sign*ASTRA_COLLISION.skinM;return {position:astraWorld(m,p),hit:true,recovered:false,axis};
}
