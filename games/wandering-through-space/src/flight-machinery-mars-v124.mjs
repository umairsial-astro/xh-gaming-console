import {PILOT_AISLE,planPilotApproach,pathLength,pilotPathPose,deckWalk,normalizeDoors} from './ship-deck-v124.mjs';
import {geologyBlocked} from './astra-geology-layout-v127.mjs';
import {habExternalBlocked} from './astra-habitat-v110.mjs';
// Fictional civilian game flight: assisted hover and cinematic inertia only.
// No real propulsion design, navigation guidance or operational claims.
import {ENV,SITES,shipSite,roverSite,terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {enterCabin} from './interior-state-mars-v124.mjs';
import {recordImpact} from './atmosphere-survival-mars-v119.mjs';
import {accessStowed} from './ship-access-v100.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d,wrap=x=>((x+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,approach=(a,b,k)=>a+(b-a)*k;
export const FLIGHT_LIMITS=Object.freeze({ceilingM:170,edgeBufferM:9,horizontalGameMps:10,verticalGameMps:5.2,travelHorizontalGameMps:150,travelVerticalGameMps:15,travelClearanceM:12,travelEdgeSlowM:120});
export function initFlight(m){
 if(!m.surface)return null;const s=m.surface,old=s.flight||{},lim=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;
 const f={x:clamp(finite(old.x,SITES.ship.x),-lim,lim),z:clamp(finite(old.z,SITES.ship.z),-lim,lim),heading:wrap(finite(old.heading,.14)),altitudeM:clamp(finite(old.altitudeM,0),0,FLIGHT_LIMITS.ceilingM),energyPercent:clamp(finite(old.energyPercent,100),0,100),piloting:old.piloting===true,landing:old.landing===true,
 vx:clamp(finite(old.vx,0),s.travel?.mode==='travel'?-150:-12,s.travel?.mode==='travel'?150:12),vz:clamp(finite(old.vz,0),s.travel?.mode==='travel'?-150:-12,s.travel?.mode==='travel'?150:12),speedMps:0,climbMps:clamp(finite(old.climbMps,0),s.travel?.mode==='travel'?-15:-6,s.travel?.mode==='travel'?15:6),yawRate:clamp(finite(old.yawRate,0),-1,1),bank:clamp(finite(old.bank,0),-.28,.28),pitch:clamp(finite(old.pitch,0),-.22,.22),plume:clamp(finite(old.plume,0),0,1),preparing:old.preparing===true&&s.interior?.kind==='ship',cameraDistanceM:clamp(finite(old.cameraDistanceM,Math.hypot(16,4.6)),4,150),seatProgress:clamp(finite(old.seatProgress,0),0,1),prepTime:clamp(finite(old.prepTime,0),0,15),seatRoute:Array.isArray(old.seatRoute)?old.seatRoute.filter(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)).slice(0,6):null,seatFrom:Array.isArray(old.seatFrom)&&old.seatFrom.length===2&&old.seatFrom.every(Number.isFinite)?old.seatFrom:[0,-2.45]};
 if(!f.piloting){f.altitudeM=0;f.landing=false;f.vx=f.vz=f.climbMps=f.yawRate=f.bank=f.pitch=f.plume=0;}else{s.interior=null;if(s.rover)s.rover.driving=false;f.preparing=false;}
 if(f.preparing&&!f.seatRoute?.length){f.preparing=false;f.seatProgress=f.prepTime=0;}f.speedMps=Math.hypot(f.vx,f.vz);const cap=s.travel?.mode==='travel'?FLIGHT_LIMITS.travelHorizontalGameMps:Math.hypot(FLIGHT_LIMITS.horizontalGameMps,5);if(f.speedMps>cap){f.vx*=cap/f.speedMps;f.vz*=cap/f.speedMps;f.speedMps=cap;}s.flight=f;return f;
}
export function clearLanding(m,x,z){
 if(geologyBlocked(x,z,SITES.ship.r+.5))return false;
 const margin=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;if(Math.abs(x)>margin||Math.abs(z)>margin)return false;const checks=[roverSite(m)];if(!m.surface.kitRecovered)checks.push(SITES.kit);if(m.surface.habDeployed&&habExternalBlocked(SITES.hab,x,z,SITES.ship.r+.8))return false;
 if(checks.some(o=>Math.hypot(x-o.x,z-o.z)<SITES.ship.r+o.r+.8))return false;
 const samples=[terrainHeight(x,z),terrainHeight(x+4,z),terrainHeight(x-4,z),terrainHeight(x,z+4),terrainHeight(x,z-4)];return Math.max(...samples)-Math.min(...samples)<2.2;
}
export function requestPilot(m){
 const s=m.surface,f=s.flight,c=s.interior;if(!f||c?.kind!=='ship'||f.energyPercent<=0)return false;
 const route=planPilotApproach([c.x,c.z],normalizeDoors(s.shipDoors));if(!route)return false;f.preparing=true;f.seatRoute=route;f.seatFrom=[c.x,c.z];f.seatProgress=0;f.prepTime=0;s.access.targetOpen=false;return true;
}
export function cancelPilot(m){const f=m.surface.flight,c=m.surface.interior;if(!f.preparing)return false;f.preparing=false;f.seatProgress=f.prepTime=0;if(c&&!deckWalk(c.x,c.z,.28,normalizeDoors(m.surface.shipDoors))){c.x=PILOT_AISLE.seatX;c.z=PILOT_AISLE.frontZ;}f.seatRoute=null;return true;}
export function pilotPreparation(m,dt){
 const s=m.surface,f=s.flight,c=s.interior,p=m.player;if(!f.preparing||!c)return false;
 const doors=normalizeDoors(s.shipDoors),route=f.seatRoute?.length?f.seatRoute:planPilotApproach([c.x,c.z],doors);if(!route){cancelPilot(m);return false;}f.seatRoute=route;f.prepTime+=dt;
 const walkTime=pathLength(route)/PILOT_AISLE.speedMps,faceTime=PILOT_AISLE.turnSeconds,sitTime=PILOT_AISLE.sitSeconds,t=f.prepTime;
 if(t<walkTime){const q=pilotPathPose(route,t*PILOT_AISLE.speedMps);if(!deckWalk(q.x,q.z,.28,doors)){cancelPilot(m);return false;}c.x=q.x;c.z=q.z;const diff=wrap(q.yaw-p.yawRad);p.yawRad=wrap(p.yawRad+diff*Math.min(1,dt*14));f.seatProgress=.42*t/Math.max(.001,walkTime);}
 else if(t<walkTime+faceTime){c.x=PILOT_AISLE.seatX;c.z=PILOT_AISLE.frontZ;p.yawRad=wrap(p.yawRad-wrap(p.yawRad)*Math.min(1,dt*16));f.seatProgress=.42;}
 else{const u=clamp((t-walkTime-faceTime)/sitTime,0,1);c.x=PILOT_AISLE.seatX;c.z=approach(PILOT_AISLE.frontZ,PILOT_AISLE.rootZ,u);p.yawRad=0;f.seatProgress=.42+.58*u;}
 p.bodyYawRad=p.yawRad;p.pitchRad=0;
 if(t>=walkTime+faceTime+sitTime&&accessStowed(s))return beginFlight(m);return false;
}
export function beginFlight(m){
 const s=m.surface,f=s.flight;if(!f||s.interior?.kind!=='ship'||f.energyPercent<=0||!accessStowed(s))return false;
 f.preparing=false;f.seatRoute=null;f.seatProgress=1;f.piloting=true;f.landing=false;f.vx=f.vz=f.climbMps=f.speedMps=f.yawRate=f.bank=f.pitch=f.plume=0;s.interior=null;
 m.player.yawRad=wrap(f.heading+Math.PI);m.player.pitchRad=0;m.player.positionM=[f.x,terrainHeight(f.x,f.z),f.z];return true;
}
export function finishFlight(m){const f=m.surface.flight;if(!f.piloting||f.altitudeM>.015)return false;/* Accepted settled park uses the same zero-clearance state as restored parked saves and crew terrain. */f.altitudeM=0;f.piloting=false;f.landing=false;f.vx=f.vz=f.speedMps=f.climbMps=f.bank=f.pitch=f.plume=0;m.player.positionM=[f.x,terrainHeight(f.x,f.z),f.z];enterCabin(m,'ship');const c=m.surface.interior;if(c){c.x=0;c.z=-2.44;m.player.yawRad=0;m.player.bodyYawRad=0;}return true;}
export function flightAction(m){const f=m.surface.flight;
 if(f.preparing)return cancelPilot(m)?'Pilot preparation cancelled':'';
 if(!f.piloting)return '';if(f.altitudeM<=.015){finishFlight(m);return 'Surveyor parked · pilot deck';}
 if(f.landing){f.landing=false;return 'Landing cancelled · manual flight';}
 if(!clearLanding(m,f.x,f.z))return 'Landing site obstructed · move to clear ground';
 f.landing=true;return 'Landing requested · assisted descent';
}
export function stepFlight(m,input,dt){
 const s=m.surface,f=s.flight,p=m.player;if(!f?.piloting||!Number.isFinite(dt)||dt<=0||dt>.1||p.healthPercent<=0)return;
 const travel=s.travel?.mode==='travel',vertical=clamp(finite(input.forward,0),-1,1),turn=clamp(finite(input.right,0),-1,1),drive=travel?(input.jump?1:0):vertical,strafe=travel?0:clamp(finite(input.strafe,0),-1,1),asc=travel?Math.max(0,vertical):(input.jump?1:0),desc=travel?Math.max(0,-vertical):(input.sprint?1:0),gameDt=ENV.playClockRate*dt;
 // The scene's metre scale is authoritative: displayed speed is observed horizontal displacement / real gameplay time, not a fabricated multiplier.
 // Fictional control response; no real spacecraft propulsion or flight dynamics.
 if(f.energyPercent<=0&&clearLanding(m,f.x,f.z))f.landing=true;const active=f.energyPercent>0&&!f.landing;
 const targetYaw=active?turn*.76:0;f.yawRate=approach(f.yawRate,targetYaw,1-Math.exp(-dt*3.8));const yawDelta=f.yawRate*dt;
 if(f.altitudeM>.35||asc){f.heading=wrap(f.heading-yawDelta);p.yawRad=wrap(p.yawRad-yawDelta);}
 const targetClimb=f.landing?-Math.min(3.2,.75+f.altitudeM*.42):active?(asc-desc)*(travel?FLIGHT_LIMITS.travelVerticalGameMps:FLIGHT_LIMITS.verticalGameMps):0;f.climbMps=approach(f.climbMps,targetClimb,1-Math.exp(-dt*2.7));
 const oldAlt=f.altitudeM,minAlt=travel&&active?1.5:0,newAlt=clamp(oldAlt+f.climbMps*dt,minAlt,FLIGHT_LIMITS.ceilingM);if(minAlt>0&&newAlt<=minAlt&&f.climbMps<0)f.climbMps=0;
 if(newAlt>=oldAlt||newAlt>.15||clearLanding(m,f.x,f.z))f.altitudeM=newAlt;else{f.altitudeM=.15;f.climbMps=0;f.landing=false;}
 if(f.altitudeM<=.001&&f.climbMps<0){if(oldAlt>0)recordImpact(m,Math.abs(f.climbMps),'hull');f.climbMps=0;}f.handoffClimbMps=undefined;if(f.altitudeM>=FLIGHT_LIMITS.ceilingM-.001&&f.climbMps>0){if(travel&&asc>0)f.handoffClimbMps=f.climbMps;f.climbMps=0;}
 const c=Math.cos(f.heading),sn=Math.sin(f.heading),lim=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;
 // The local map has real bounded scene coordinates. A continuous game edge slow-zone prevents full-speed clipping.
 const edgeDistance=Math.min(Math.abs(sn)>.001?(lim-Math.sign(sn)*f.x)/Math.abs(sn):Infinity,Math.abs(c)>.001?(lim-Math.sign(c)*f.z)/Math.abs(c):Infinity);
 const edgeFraction=clamp(edgeDistance/FLIGHT_LIMITS.travelEdgeSlowM,0,1),clearanceFraction=clamp((f.altitudeM-7)/(FLIGHT_LIMITS.travelClearanceM-7),0,1);
 const travelMax=FLIGHT_LIMITS.horizontalGameMps+(FLIGHT_LIMITS.travelHorizontalGameMps-FLIGHT_LIMITS.horizontalGameMps)*clearanceFraction;
 const forward=active&&f.altitudeM>1.25?drive*(travel?travelMax*edgeFraction:FLIGHT_LIMITS.horizontalGameMps):0,side=active&&f.altitudeM>1.25?strafe*5:0;
 const tx=sn*forward+c*side,tz=c*forward-sn*side,k=1-Math.exp(-dt*(f.landing?2.7:1.65));f.vx=approach(f.vx,tx,k);f.vz=approach(f.vz,tz,k);
 const cap=travel&&active?Math.min(travelMax,FLIGHT_LIMITS.travelHorizontalGameMps*edgeFraction+FLIGHT_LIMITS.horizontalGameMps):Math.hypot(FLIGHT_LIMITS.horizontalGameMps,5);
 // Switching out of Travel or descending into the clearance zone cannot retain high cruise velocity.
 const mag=Math.hypot(f.vx,f.vz);if(mag>cap){f.vx*=cap/mag;f.vz*=cap/mag;}
 const oldX=f.x,oldZ=f.z,nx=clamp(f.x+f.vx*dt,-lim,lim),nz=clamp(f.z+f.vz*dt,-lim,lim);
 if(f.altitudeM>7||clearLanding(m,nx,nz)){f.x=nx;f.z=nz;}else{f.vx=f.vz=0;}
 if(travel||mag>cap){f.vx=(f.x-oldX)/dt;f.vz=(f.z-oldZ)/dt;}f.speedMps=Math.hypot(f.vx,f.vz);
 f.bank=approach(f.bank,active?clamp(f.yawRate*.26+strafe*.12,-.28,.28):0,1-Math.exp(-dt*3));f.pitch=approach(f.pitch,active?(travel?vertical*.18:drive*.13):0,1-Math.exp(-dt*2.8));
 f.plume=approach(f.plume,f.altitudeM>.04||asc?clamp(.38+asc*.62+Math.abs(drive)*.12-desc*.15,0,1):0,1-Math.exp(-dt*6));
 p.positionM=[f.x,terrainHeight(f.x,f.z)+f.altitudeM,f.z];m.elapsedSimulationSeconds+=gameDt;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 if(f.altitudeM>0||oldAlt>0)f.energyPercent=clamp(f.energyPercent-gameDt*(.00013+.00011*Math.abs(drive)+.00017*asc),0,100);
 const res=s.cabins.ship,air=res.powerPercent>0?Math.min(res.airSeconds,gameDt):0;res.airSeconds-=air;res.powerPercent=clamp(res.powerPercent-gameDt/(4*3600*1.25)*100,0,100);
 if(gameDt>air){p.oxygenPercent=clamp(p.oxygenPercent-(gameDt-air)/ENV.oxygenEVASeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-gameDt/180*100,0,100);}
 if(f.landing&&f.altitudeM<=.015)finishFlight(m);
}
