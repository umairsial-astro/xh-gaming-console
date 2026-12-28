import {COMPACT_SOURCE_BOXES} from './astra-compact-collision-v222.mjs';
import {astraPosition,astraApproach} from './astra-pilot-state-v127.mjs';
// Conservative collision envelopes measured from both actual shell/garage LODs
// and the real source Surveyor exterior vertex radius. These are fictional game
// collision bounds (not aerospace dimensions, trajectories or operational guidance).
export const ASTRA_COLLISION=Object.freeze({sourceMin:Object.freeze([-50.47,-5.14,-31.80]),sourceMax:Object.freeze([36.000001,17.16,31.80]),surveyorRadiusM:7.92,skinM:.035,nearDisplayM:120,approachM:22,stopMps:12});
const f=(n,d=0)=>Number.isFinite(n)?n:d;
export function astraLocal(m,p){const c=astraPosition(m),a=f(m.astraFlight?.yaw),co=Math.cos(a),si=Math.sin(a),x=p[0]-c[0],z=p[2]-c[2];return [co*x-si*z,p[1]-c[1],si*x+co*z];}
export function astraWorld(m,p){const c=astraPosition(m),a=f(m.astraFlight?.yaw),co=Math.cos(a),si=Math.sin(a);return [c[0]+co*p[0]+si*p[2],c[1]+p[1],c[2]-si*p[0]+co*p[2]];}
// Exact current indexed exterior-art bounds plus the documented narrow game
// approach protection at the existing explicit dock entrance. Legacy sourceMin
// and sourceMax remain historical diagnostics, not the active broad collider.
const r=ASTRA_COLLISION.surveyorRadiusM,skin=ASTRA_COLLISION.skinM,guard=[[-50.47,-5.14,-6.07],[-35.32,8.73,11.2]],boxes=[...COMPACT_SOURCE_BOXES,guard].map(([lo,hi],i)=>({lo:lo.map(x=>x-r),hi:hi.map(x=>x+r),protection:i===COMPACT_SOURCE_BOXES.length})),inBox=(p,b)=>p.every((x,i)=>x>=b.lo[i]&&x<=b.hi[i]);
export const astraPointBlocked=p=>boxes.some(b=>inBox(p,b));const inside=astraPointBlocked;
export function hullClearance(m,p){const local=astraLocal(m,p);let min=Infinity;for(const {lo,hi} of boxes)min=Math.min(min,Math.hypot(...local.map((x,i)=>Math.max(0,lo[i]-x,x-hi[i]))));return min;}
function hitBox(a,d,{lo,hi,protection}){let enter=0,exit=1,axis=-1,sign=0;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-10){if(a[i]<lo[i]||a[i]>hi[i])return null;continue;}const t0=(lo[i]-a[i])/d[i],t1=(hi[i]-a[i])/d[i],near=Math.min(t0,t1),far=Math.max(t0,t1);if(near>=enter){enter=near;axis=i;sign=d[i]>0?-1:1;}exit=Math.min(exit,far);if(enter>exit)return null;}return enter<=1&&exit>=0&&axis>=0?{enter,axis,sign,face:sign<0?lo[axis]:hi[axis],protection}:null;}
function firstHit(a,d){let h=null;for(const box of boxes){const q=hitBox(a,d,box);if(q&&(!h||q.enter<h.enter))h=q;}return h;}
export function astraSegmentClear(a,b){return !inside(a)&&!inside(b)&&!firstHit(a,b.map((x,i)=>x-a[i]));}
export function astraDockInfo(m,p=m?.manualSpace?.positionM,v=m?.manualSpace?.velocityGameMps){if(!p||!v||m.manualSpace?.geodesic||m.manualSpace?.emergency)return null;const local=astraLocal(m,p),approach=astraApproach(m),relative=approach.map((x,i)=>x-p[i]),distance=Math.hypot(...relative),speed=Math.hypot(...v),clearance=hullClearance(m,p),near=distance<=ASTRA_COLLISION.approachM,blocked=inside(local);
 return {local,approach,relative,distance,speed,clearance,near,blocked,visible:clearance<=ASTRA_COLLISION.nearDisplayM||distance<=ASTRA_COLLISION.nearDisplayM,ready:!blocked&&near&&speed<=ASTRA_COLLISION.stopMps&&p[1]>=120000};}
// Swept centre against the verified compact source union. No tunnelling at
// high game speed, no heading change or automatic transfer. Recover old invalid
// overlapping saves only to the nearest clear axial position across the union.
export function resolveAstraSweep(m,old,next){
 if(!old?.every(Number.isFinite)||!next?.every(Number.isFinite)||m.manualSpace?.geodesic||m.manualSpace?.emergency||m.carrierVisit)return null;
 const a=astraLocal(m,old),b=astraLocal(m,next),d=b.map((x,i)=>x-a[i]);
 if(inside(a)){let best=null;for(let i=0;i<3;i++)for(const s of [-1,1]){const c=a.slice();for(let j=0;j<=boxes.length;j++){const o=boxes.filter(q=>inBox(c,q));if(!o.length)break;c[i]=s<0?Math.min(...o.map(q=>q.lo[i]))-skin:Math.max(...o.map(q=>q.hi[i]))+skin;}const dist=Math.abs(c[i]-a[i]);if(!inside(c)&&(!best||dist<best.dist))best={c,dist,axis:i};}return best?{position:astraWorld(m,best.c),hit:true,recovered:true,axis:best.axis}:null;}
 const h=firstHit(a,d);if(!h)return null;
 let p=a.map((x,i)=>x+d[i]*h.enter);p[h.axis]=h.face+h.sign*skin;
 if(inside(p)){const len=Math.hypot(...d);p=a.map((x,i)=>x+d[i]*Math.max(0,h.enter-skin/Math.max(len,1e-10)));}
 if(inside(p))p=a.slice();
 return {position:astraWorld(m,p),hit:true,recovered:false,axis:h.axis,sign:h.sign,protection:h.protection};
}
