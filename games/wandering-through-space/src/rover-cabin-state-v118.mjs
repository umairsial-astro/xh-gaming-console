import {wrapYaw} from './stance-v096.mjs';
const finite=(n,d=0)=>Number.isFinite(n)?n:d,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const ROVER_WALK=Object.freeze({floorY:.72,halfWidth:.23,back:-1.45,front:.19,seatReach:.02,crawlReach:-1.23});
export function canWalkRoverCabin(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=ROVER_WALK.halfWidth&&z>=ROVER_WALK.back&&z<=ROVER_WALK.front;}
export function roverCabinState(m){const r=m.surface?.rover;if(!r||m.spaceTravel||m.carrierVisit||m.surface.interior||m.surface.flight?.piloting||m.surface.flight?.preparing){delete m.roverCabinVisit;return null;}
 const q=m.roverCabinVisit;if(q&&q.version===1&&['access','walk','drive'].includes(q.mode)&&((q.mode==='access'&&!r.driving)||(q.mode!=='access'&&r.driving))){q.x=clamp(finite(q.x),-ROVER_WALK.halfWidth,ROVER_WALK.halfWidth);q.z=clamp(finite(q.z,-1.36),ROVER_WALK.back,ROVER_WALK.front);q.yaw=wrapYaw(finite(q.yaw));q.pitch=clamp(finite(q.pitch),-.66,.66);q.door=clamp(finite(q.door),0,1);q.target=q.target===true;return q;}
 if(r.driving)return m.roverCabinVisit={version:1,mode:'drive',x:0,z:.1,yaw:0,pitch:0,door:0,target:false};delete m.roverCabinVisit;return null;
}
export function nearRoverRear(m,rover){const p=m.player.positionM,dx=p[0]-rover.x,dz=p[2]-rover.z,a=rover.yawRad+Math.PI,c=Math.cos(a),s=Math.sin(a),x=dx*c-dz*s,z=dx*s+dz*c;return z<=-2.85&&z>=-4.65&&Math.abs(x)<=1.44;}
export function startRoverAccess(m){return m.roverCabinVisit={version:1,mode:'access',x:0,z:ROVER_WALK.back,yaw:0,pitch:0,door:0,target:true};}
export function boardRoverCabin(m){const v=roverCabinState(m)||{version:1,door:1};Object.assign(v,{mode:'walk',x:0,z:-1.36,yaw:0,pitch:0,target:false});m.roverCabinVisit=v;m.player.stance='crouch';return v;}
export const ROVER_SEAT_EXIT_MAX_MPS=.22;
// Presentation and the original seat gate use the same threshold.
export function roverSeatExitAllowed(v,r){return !!v&&v.mode==='drive'&&!(Math.abs(r.speedMps)>ROVER_SEAT_EXIT_MAX_MPS);}
export function roverDriverStatus(v,r){
 const canExit=roverSeatExitAllowed(v,r),speed=r.speedMps;
 if(v.door>.015)return {canExit,label:'Securing rear doors · wait to drive'};
 const moving=Math.abs(speed)>1e-6,direction=speed<0?'Reverse':'Forward';
 if(!canExit)return {canExit,label:direction+' · brake to exit'};
 if(moving)return {canExit,label:'Low speed · seat exit available'};
 return {canExit,label:r.chargePercent<=0?'Charge depleted · seat exit available':'Parked · seat exit available'};
}
// Direct straight-line game-grid reference, relative to the rover nose,
// not a terrain-safe route, waypoint replacement or automatic steering.
export function roverGoalBearing(r,site){
 if(![r?.x,r?.z,r?.yawRad,site?.x,site?.z].every(Number.isFinite))return null;
 const dx=site.x-r.x,dz=site.z-r.z,distanceM=Math.hypot(dx,dz);
 if(distanceM<.5)return {distanceM,relativeDegrees:null,label:'At reference'};
 const sin=Math.sin(r.yawRad),cos=Math.cos(r.yawRad),angle=Math.atan2(dx*cos-dz*sin,-dx*sin-dz*cos)*180/Math.PI,abs=Math.abs(angle);
 const distance=distanceM>=1000?(distanceM/1000).toFixed(1)+' km':Math.round(distanceM)+' m';
 const bearing=abs<=8?'ahead':abs>=172?'behind':(angle>0?'right ':'left ')+Math.round(abs)+'°';
 return {distanceM,relativeDegrees:angle,label:distance+' direct · '+bearing};
}
export function leaveRoverSeat(m){const v=roverCabinState(m);if(!roverSeatExitAllowed(v,m.surface?.rover))return false;Object.assign(v,{mode:'walk',x:0,z:.13,yaw:Math.PI,pitch:0,target:false});m.surface.rover.speedMps=0;m.player.stance='crouch';return true;}
export function takeRoverSeat(m){const v=roverCabinState(m);if(!v||v.mode!=='walk'||v.z<ROVER_WALK.seatReach)return false;Object.assign(v,{mode:'drive',target:false,yaw:0,pitch:0});m.player.yawRad=m.surface.rover.yawRad;m.player.pitchRad=0;m.player.stance='stand';return true;}
export function stepRoverCabin(v,input,dt){if(!v)return 0;v.door=clamp(v.door+(v.target?1:-1)*dt/.90,0,1);if(v.mode!=='walk'||v.door>.015)return 0;
 const f=clamp(finite(input.forward),-1,1),r=clamp(finite(input.right),-1,1),norm=Math.max(1,Math.hypot(f,r)),k=.92*dt/norm,dx=(r*Math.cos(v.yaw)+f*Math.sin(v.yaw))*k,dz=(f*Math.cos(v.yaw)-r*Math.sin(v.yaw))*k,oldX=v.x,oldZ=v.z;
 const x=clamp(v.x+dx,-ROVER_WALK.halfWidth,ROVER_WALK.halfWidth),z=clamp(v.z+dz,ROVER_WALK.back,ROVER_WALK.front);if(canWalkRoverCabin(x,v.z))v.x=x;if(canWalkRoverCabin(v.x,z))v.z=z;return Math.hypot(v.x-oldX,v.z-oldZ);
}
