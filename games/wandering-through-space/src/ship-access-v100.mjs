// Hull-local coordinate contract for the fictional Surveyor's authored game
// hatch/stairs. All dimensions are presentation/collision coordinates, NOT
// aerospace or mechanical hardware plans.
export const ACCESS=Object.freeze({thresholdX:1.50,sillY:1.94,centerZ:-1.45,bottomX:3.78,bottomY:.12,halfWidth:.52,approachMin:3.67,approachMax:5.65,steps:9,doorTime:.42,stairTime:.85});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,d)=>Number.isFinite(v)?v:d;
export function initAccess(m){const s=m.surface,old=s.access||{};s.access={targetOpen:old.targetOpen===true,door:clamp(finite(old.door,0),0,1),stairs:clamp(finite(old.stairs,0),0,1)};if(s.flight?.piloting)s.access={targetOpen:false,door:0,stairs:0};return s.access;}
export function updateAccess(s,dt){const a=s.access;if(!a)return;
 if(a.targetOpen){a.door=clamp(a.door+dt/ACCESS.doorTime,0,1);if(a.door>=.99)a.stairs=clamp(a.stairs+dt/ACCESS.stairTime,0,1);}
 else{a.stairs=clamp(a.stairs-dt/ACCESS.stairTime,0,1);if(a.stairs<=.01)a.door=clamp(a.door-dt/ACCESS.doorTime,0,1);}
}
export const accessReady=s=>!!s.access?.targetOpen&&s.access.door>=.99&&s.access.stairs>=.99&&!s.flight?.piloting;
export const accessStowed=s=>!s.access?.targetOpen&&(s.access?.door||0)<.005&&(s.access?.stairs||0)<.005;
export function accessLocal(site,x,z){const dx=x-site.x,dz=z-site.z,c=Math.cos(site.yaw),a=Math.sin(site.yaw);return [dx*c-dz*a,dx*a+dz*c];}
export function accessWorld(site,x,z){const c=Math.cos(site.yaw),a=Math.sin(site.yaw);return [site.x+x*c+z*a,site.z-x*a+z*c];}
export function stairLane(site,x,z,pad=0){const [lx,lz]=accessLocal(site,x,z);return lx>=ACCESS.thresholdX-.04&&lx<=ACCESS.bottomX+.12&&Math.abs(lz-ACCESS.centerZ)<=ACCESS.halfWidth-pad;}
export function atThreshold(site,x,z){const [lx,lz]=accessLocal(site,x,z);return lx<=ACCESS.thresholdX+.18&&lx>=ACCESS.thresholdX-.08&&Math.abs(lz-ACCESS.centerZ)<.33;}
export function accessApproach(site,x,z){const [lx,lz]=accessLocal(site,x,z);return lx>=ACCESS.approachMin&&lx<=ACCESS.approachMax&&Math.abs(lz-ACCESS.centerZ)<1.15;}
export function stairHeight(site,x,z){const [lx]=accessLocal(site,x,z),stepRun=(ACCESS.bottomX-ACCESS.thresholdX)/ACCESS.steps,stepRise=(ACCESS.sillY-ACCESS.bottomY)/ACCESS.steps,i=clamp(Math.floor((lx-ACCESS.thresholdX)/stepRun),0,ACCESS.steps-1);return ACCESS.sillY-(i+.5)*stepRise;}
