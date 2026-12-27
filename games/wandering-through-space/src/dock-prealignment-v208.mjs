// Original explicit assisted game animation only. The existing source-model
// conservative art collision proxy guards any external prelude. This is not
// a real spacecraft procedure, control model or navigation system.
import {astraDockInfo,astraLocal,ASTRA_COLLISION} from './astra-freelight-collision-v143.mjs';
const radius=ASTRA_COLLISION.surveyorRadiusM,lo=ASTRA_COLLISION.sourceMin.map(x=>x-radius),hi=ASTRA_COLLISION.sourceMax.map(x=>x+radius);
const approach=[-70,0,0],yawEnd=-Math.PI/2,TAU=Math.PI*2,finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite),wrap=x=>((x+Math.PI)%TAU+TAU)%TAU-Math.PI,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},interp=(a,b,s)=>a+(b-a)*s;
const inside=p=>p.every((x,i)=>x>=lo[i]&&x<=hi[i]);
// Inclusive segment against the exact existing expanded source model envelope.
// An external art transform is accepted only if every segment is disjoint.
export function clearDockPreludeSegment(a,b){
 if(!finite(a,3)||!finite(b,3)||inside(a)||inside(b))return false;
 let enter=0,exit=1;for(let i=0;i<3;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-12){if(a[i]<lo[i]||a[i]>hi[i])return true;continue;}const x=(lo[i]-a[i])/d,y=(hi[i]-a[i])/d;enter=Math.max(enter,Math.min(x,y));exit=Math.min(exit,Math.max(x,y));if(enter>exit)return true;}return false;
}
function geometry(start,rotation){
 if(!finite(start,3)||!finite(rotation,3)||dist(start,approach)>ASTRA_COLLISION.approachM+1e-8||inside(start)||Math.abs(rotation[0])>1.31||Math.abs(rotation[2])>.31||Math.abs(rotation[1])>Math.PI+1e-8)return null;
 let points=[start.slice(),approach.slice()];if(!clearDockPreludeSegment(...points)){const side=[approach[0],start[1],start[2]];points=[start.slice(),side,approach.slice()];}
 if(!points.slice(1).every((q,i)=>clearDockPreludeSegment(points[i],q)))return null;
 const lengths=points.slice(1).map((q,i)=>dist(points[i],q)),length=lengths.reduce((a,b)=>a+b,0),turn=Math.max(Math.abs(rotation[0]),Math.abs(wrap(yawEnd-rotation[1])),Math.abs(rotation[2])),duration=Math.max(.6,Math.min(4,.45+length/13+turn*.25));
 return {version:1,start:start.slice(),rotation:rotation.slice(),points,lengths,length,duration,elapsed:0};
}
export function buildDockPrelude(m){
 const d=astraDockInfo(m),q=m?.manualSpace;if(!d?.ready||!q||!Number.isFinite(q.heading)||!Number.isFinite(q.pitch)||!Number.isFinite(q.bank))return {ok:false,record:null};
 const rotation=[-q.pitch,wrap(q.heading-(m.astraFlight?.yaw||0)),q.bank],g=geometry(d.local,rotation);if(!g)return {ok:false,record:null};
 // Exact aligned normal legacy request retains original timesteps and visual pose.
 if(g.length<1e-7&&Math.max(Math.abs(rotation[0]),Math.abs(wrap(yawEnd-rotation[1])),Math.abs(rotation[2]))<1e-7)return {ok:true,record:null};
 return {ok:true,record:g};
}
export function restoreDockPrelude(m,old){
 if(old?.version!==1||!Number.isFinite(old.elapsed))return null;const d=astraDockInfo(m),q=m.manualSpace;if(!d?.ready||!q)return null;const rotation=[-q.pitch,wrap(q.heading-(m.astraFlight?.yaw||0)),q.bank],g=geometry(d.local,rotation);if(!g||!finite(old.start,3)||!finite(old.rotation,3)||dist(old.start,g.start)>1e-5||dist(old.rotation,g.rotation)>1e-5||old.elapsed<0||old.elapsed>=g.duration)return null;
 g.elapsed=old.elapsed;return g;
}
export function dockPreludePose(g){
 const p=Math.min(1,Math.max(0,g.elapsed/g.duration)),u=ease(p),r=g.rotation;let at=g.length*u,point=g.points.at(-1).slice();
 for(let i=0;i<g.lengths.length;i++){const l=g.lengths[i];if(l>1e-10&&at<=l){point=g.points[i].map((n,k)=>interp(n,g.points[i+1][k],at/l));break;}at-=l;}
 return {x:point[0],y:point[1],z:point[2],yaw:wrap(r[1]+wrap(yawEnd-r[1])*u),pitch:r[0]*(1-u),bank:r[2]*(1-u),gear:0};
}
export function tickDockPrelude(s,dt){if(!s?.dockPrelude)return false;const g=s.dockPrelude;g.elapsed=Math.min(g.duration,g.elapsed+dt);if(g.elapsed>=g.duration-1e-10)delete s.dockPrelude;return true;}
