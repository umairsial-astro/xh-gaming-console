import {buildDockPrelude,restoreDockPrelude,dockPreludePose,tickDockPrelude} from './dock-prealignment-v208.mjs';
import {restoreServiceDoors,tickServiceDoors,serviceTarget,serviceTargetLabel,serviceAction,serviceRoomAt} from './astra-crew-services-v196.mjs';
import {carrierCrewRoom,carrierRestTarget,carrierRestLabel,carrierRestAction,carrierRestStatus,tickCarrierRest,cancelCarrierRest} from './carrier-rest-v155.mjs';
import {restoreOuterDoors,tickOuterDoors,outerDoorTransitClear,outerDoorProgress} from './astra-outer-door-state-v158.mjs';
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
import {ASTRA_LAYOUT,canWalkAstra} from './astra-original-carrier-v116.mjs';
import {isLocalSpace,LOCAL_SPACE} from './local-space-state-v105.mjs';
import {PILOT_AISLE,SHIP_DECK,deckWalk,shipRoomAt} from './ship-deck-v124.mjs';
import {ACCESS} from './ship-access-v100.mjs';
import {STANCES,normalizeStance,wrapYaw} from './stance-v096.mjs';
const finite=(v,d)=>Number.isFinite(v)?v:d,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
const modes=['approach','ship-cabin','carrier','securing','departing','hover-launch','hover-flight','hover-return'];
export const CARRIER_TRAVEL=Object.freeze({version:1,dockX:-26,approachX:-70,garageX:-30.2,garageZ:9.2,hoverGateX:-56,shipDockSeconds:6,hoverLaunchSeconds:3,hoverReturnSeconds:4,stairX:-24.55,hatchZ:1.5,stairBottomZ:3.78});
// Fictional local game bounds and speed, not actual vehicle performance.
export const HOVER_GAME=Object.freeze({normalMps:6,boostMps:24,minX:-600,maxX:-54.5,minZ:-300,maxZ:300,maxY:20,boostChargePerSecond:.18});
// .55.7 source station stern min X=-50.4641; native hovercar maximum horizontal radius 3.22m. Game clearance only.
const HOVER_CORRIDOR_VERSION=2,LEGACY_HOVER_GATE=-45;
const hoverLaneHeight=x=>.6*clamp((CARRIER_TRAVEL.garageX-x)/(CARRIER_TRAVEL.garageX-LEGACY_HOVER_GATE));
const inverseSmooth=u=>{u=clamp(u);let lo=0,hi=1;for(let i=0;i<30;i++){const m=(lo+hi)*.5;if(smooth(m)<u)lo=m;else hi=m;}return(lo+hi)*.5;};
export function hoverReturnSeconds(h){const d=Math.hypot((h.from?.[0]??h.x)-CARRIER_TRAVEL.hoverGateX,(h.from?.[1]??h.y)-.6,(h.from?.[2]??h.z)-CARRIER_TRAVEL.garageZ);return Math.min(30,Math.max(CARRIER_TRAVEL.hoverReturnSeconds,2+d/HOVER_GAME.boostMps));}
const defaults=()=>Object.fromEntries(ASTRA_LAYOUT.doors.map(d=>[d.id,false]));const shipDefaults=()=>Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,false]));
const flags=(old,ids)=>Object.fromEntries(Object.keys(ids).map(k=>[k,old?.[k]===true]));const progress=(old,flags)=>Object.fromEntries(Object.keys(flags).map(k=>[k,clamp(finite(old?.[k],flags[k]?1:0))]));
export function isCarrierVisit(m){return isLocalSpace(m)&&m.spaceTravel.phase==='orbit'&&m.carrierVisit?.version===1&&modes.includes(m.carrierVisit.mode);}
// The legacy Surveyor's orbital map is tied to the original Mars local
// source frame, not the native heliocentric station's selected body. Never
// silently release a remote carrier into that unrelated frame.
export function surveyorDispatchScope(m){
 if(m?.astraGroundChapter?.version===1)return {blocked:true,chapter:false,reason:'This local landed game inspection keeps secondary craft parked; use the original orbital chapter for dispatch.'};
 const f=m?.astraNavigation;
 if(!Array.isArray(f?.position)||f.position.length!==3||!f.position.every(Number.isFinite))return {blocked:false,chapter:false};
 const remote=!!f.route||f.lock&&f.lock!=='mars'||!f.lock&&f.target&&f.target!=='mars';
 return {blocked:!!remote,chapter:!remote,reason:remote?'Surveyor’s local flight is currently linked only to the original Mars source chapter, not this station position. Stay aboard. For other worlds use the available station observation/survey; a continuous local flight is not linked yet.':'Local Mars source chapter · preserved local orbital frame, not continuous from the displayed heliocentric station range.'};
}
const st=m=>m.carrierVisit;
const actor=m=>m.player;
// The civilian craft belongs to the mission's persistent Astra, not a single
// visit. Legacy saves migrate their actual saved hover charge once. No charge
// can be created simply by docking, boarding, returning or resuming.
export function persistentHoverCharge(m,legacyCharge=null){const old=m.astraHovercar,stored=old?.version===1&&Number.isFinite(old.chargePercent)?clamp(old.chargePercent,0,100):null,legacy=Number.isFinite(legacyCharge)?clamp(legacyCharge,0,100):null;const charge=stored===null?(legacy??100):legacy===null?stored:Math.min(stored,legacy);if(stored!==null)old.chargePercent=charge;else m.astraHovercar={version:1,chargePercent:charge};return charge;}
function storeHoverCharge(m,s=st(m)){if(!s?.hover||!Number.isFinite(s.hover.charge))return persistentHoverCharge(m);s.hover.charge=persistentHoverCharge(m,s.hover.charge);return s.hover.charge;}

function stateCollision(s){return {userData:{astra:{doorProgress:s.doorProgress,crewServiceProgress:s.crewServices?.progress,dockedCraft:s.mode==='hover-flight'||s.mode==='hover-launch'||s.mode==='hover-return'?'surveyor':'both'}}};}
export function carrierStairY(x,z){if(Math.abs(x-CARRIER_TRAVEL.stairX)>.51||z<ACCESS.thresholdX-.035||z>ACCESS.bottomX+.035)return null;const i=clamp(Math.floor((z-ACCESS.thresholdX)/((ACCESS.bottomX-ACCESS.thresholdX)/ACCESS.steps)),0,ACCESS.steps-1);return ACCESS.sillY-(i+.5)*(ACCESS.sillY-ACCESS.bottomY)/ACCESS.steps;}
export function carrierFootY(s,x,z){return s.stairs>.99?carrierStairY(x,z)??0:0;}
export function canWalkCarrier(s,x,z,opts={}){
 if(![x,z].every(Number.isFinite))return false;
 if(s.stairs>.99&&Math.abs(x-CARRIER_TRAVEL.stairX)<=.25&&z>=ACCESS.thresholdX-.03&&z<=ACCESS.bottomX+.12)return true;
 return canWalkAstra(stateCollision(s),x,z,{radius:opts.radius??.27,height:opts.height??1.76,footY:0});
}
// The native craft has one assigned berth, while flying/assisted transit
// retain their own saved coordinates and charge. No ghost off-bay location
// can coexist with a genuinely parked carrier visit.
export function parkCarrierHovercar(s){Object.assign(s.hover,{x:CARRIER_TRAVEL.garageX,y:0,z:CARRIER_TRAVEL.garageZ,yaw:-Math.PI/2,boost:false});return s.hover;}
export function returnHovercarToGarage(m){const s=st(m);if(!isCarrierVisit(m)||!s.mode.startsWith('hover'))return false;storeHoverCharge(m,s);parkCarrierHovercar(s);s.mode='carrier';s.t=0;s.x=-33.4;s.z=7.20;s.yaw=Math.atan2(s.x-CARRIER_TRAVEL.garageX,s.z-CARRIER_TRAVEL.garageZ);s.pitch=-.18;actor(m).yawRad=actor(m).bodyYawRad=s.yaw;actor(m).pitchRad=s.pitch;return true;}
export function restoreCarrierVisit(m){
 if(!isCarrierVisit(m)){delete m.carrierVisit;return null;}
 const q=st(m),d=flags(q.doors,defaults()),sd=flags(q.shipDoors,shipDefaults());
 const s={version:1,hoverCorridorVersion:HOVER_CORRIDOR_VERSION,mode:q.mode,t:clamp(finite(q.t,0),0,q.mode==='hover-return'?30:10),doors:d,doorProgress:progress(q.doorProgress,d),shipDoors:sd,shipDoorProgress:progress(q.shipDoorProgress,sd),
 seated:q.seated===true&&q.mode==='ship-cabin',hatchTarget:q.hatchTarget===true,hatch:clamp(finite(q.hatch,0)),stairs:clamp(finite(q.stairs,0)),x:finite(q.x,CARRIER_TRAVEL.stairX),z:finite(q.z,4.22),cabinX:finite(q.cabinX,0),cabinZ:finite(q.cabinZ,-2.47),
 yaw:wrapYaw(finite(q.yaw,0)),pitch:clamp(finite(q.pitch,0),-1.3,1.3),hover:{x:clamp(finite(q.hover?.x,CARRIER_TRAVEL.garageX),HOVER_GAME.minX,q.mode==='hover-flight'?HOVER_GAME.maxX:-25),y:clamp(finite(q.hover?.y,0),0,HOVER_GAME.maxY),z:clamp(finite(q.hover?.z,CARRIER_TRAVEL.garageZ),HOVER_GAME.minZ,HOVER_GAME.maxZ),yaw:wrapYaw(finite(q.hover?.yaw,-Math.PI/2)),charge:persistentHoverCharge(m,q.hover?.charge),boost:false,from:Array.isArray(q.hover?.from)&&q.hover.from.length===4&&q.hover.from.every(Number.isFinite)?[clamp(q.hover.from[0],HOVER_GAME.minX,HOVER_GAME.maxX),clamp(q.hover.from[1],.6,HOVER_GAME.maxY),clamp(q.hover.from[2],HOVER_GAME.minZ,HOVER_GAME.maxZ),wrapYaw(q.hover.from[3])]: [CARRIER_TRAVEL.hoverGateX,.6,CARRIER_TRAVEL.garageZ,-Math.PI/2]}};
 // Old garage gate was inside the new supplied hull's stern envelope. Rebase only legacy transit or invalid exterior position.
 if(q.hoverCorridorVersion!==HOVER_CORRIDOR_VERSION&&s.mode.startsWith('hover')){
  const h=s.hover,oldX=finite(q.hover?.x,h.x),oldY=finite(q.hover?.y,h.y),oldZ=finite(q.hover?.z,h.z),oldYaw=wrapYaw(finite(q.hover?.yaw,h.yaw));
  if(s.mode==='hover-flight'&&oldX>HOVER_GAME.maxX){h.x=HOVER_GAME.maxX;s.hoverClearanceRecovery='Saved hovercar moved aft to the new station hull clearance plane; charge and remaining controls preserved.';}
  else if(s.mode==='hover-launch'){
   h.x=clamp(oldX,CARRIER_TRAVEL.hoverGateX,CARRIER_TRAVEL.garageX);h.y=hoverLaneHeight(h.x);h.z=CARRIER_TRAVEL.garageZ;h.yaw=-Math.PI/2;
   s.t=inverseSmooth((CARRIER_TRAVEL.garageX-h.x)/(CARRIER_TRAVEL.garageX-CARRIER_TRAVEL.hoverGateX))*CARRIER_TRAVEL.hoverLaunchSeconds;
  }else if(s.mode==='hover-return'){
   const aligned=oldX>=CARRIER_TRAVEL.hoverGateX&&oldX<=CARRIER_TRAVEL.garageX&&Math.abs(oldZ-CARRIER_TRAVEL.garageZ)<.06&&Math.abs(wrapYaw(oldYaw+Math.PI/2))<.06&&oldY<=.66;
   if(aligned){h.x=oldX;h.y=hoverLaneHeight(h.x);h.z=CARRIER_TRAVEL.garageZ;h.yaw=-Math.PI/2;h.from=[CARRIER_TRAVEL.hoverGateX,.6,CARRIER_TRAVEL.garageZ,-Math.PI/2];s.t=hoverReturnSeconds(h)*(.58+.42*inverseSmooth((h.x-CARRIER_TRAVEL.hoverGateX)/(CARRIER_TRAVEL.garageX-CARRIER_TRAVEL.hoverGateX)));}
   else{h.x=Math.min(h.x,HOVER_GAME.maxX);h.y=clamp(oldY,.6,HOVER_GAME.maxY);h.from=[h.x,h.y,h.z,h.yaw];s.t=0;if(oldX>HOVER_GAME.maxX)s.hoverClearanceRecovery='Saved hovercar return moved aft to clear the new station hull; resuming garage return without charging or changing ownership.';}
  }
 }
 // Repair the exact old v116 dock spawn in saved visits, without changing
 // players who already walked elsewhere or opened the pilot passage.
 if(q.seated===undefined&&s.mode==='ship-cabin'&&Math.abs(s.cabinX)<.06&&Math.abs(s.cabinZ+2.47)<.06&&!s.shipDoors['pilot-door']&&!s.hatchTarget){s.seated=true;s.cabinX=PILOT_AISLE.seatX;s.cabinZ=-3.08;s.yaw=0;s.pitch=0;}
 if(s.mode==='ship-cabin'&&s.seated){s.cabinX=PILOT_AISLE.seatX;s.cabinZ=-3.08;}
 if(!s.mode.startsWith('hover'))parkCarrierHovercar(s);
 restoreServiceDoors(s,q);if(s.mode==='carrier'&&!canWalkCarrier(s,s.x,s.z)){
  // Recover only a formerly lawful saved position now slightly overlapped by
  // the rotated original pilot assembly. Never move other valid source poses.
  const pilotBox=ASTRA_LAYOUT.boxes.find(b=>b.id==='Pilot'),gap=(x,z,cx,cz,sx,sz)=>Math.hypot(Math.max(0,Math.abs(x-cx)-sx/2),Math.max(0,Math.abs(z-cz)-sz/2));
  if(pilotBox&&gap(s.x,s.z,12.7,-1.73,1.92,1.75)>=.27&&gap(s.x,s.z,pilotBox.center[0],pilotBox.center[2],pilotBox.size[0],pilotBox.size[2])<.27){const ox=s.x,oz=s.z;let best=null;for(let i=-15;i<=15;i++)for(let j=-15;j<=15;j++){const d=Math.hypot(i,j)*.03;if(d>.45||best&&d>=best.d)continue;const x=ox+i*.03,z=oz+j*.03;if(canWalkCarrier(s,x,z))best={x,z,d};}if(best){s.x=best.x;s.z=best.z;}}

  // Migrate only a legacy position newly occupied by the fitted furniture/partition. Preserve nearest legal location before considering existing recovery.
  if(!q.crewServices&&s.x>=-10.65&&s.x<=-7.5&&Math.abs(s.z)<=3){const origin=[s.x,s.z],room=serviceRoomAt(...origin),valid=[];for(let x=-10.4;x<=-7.6;x+=.08)for(let z=-2.65;z<=2.65;z+=.08){if(canWalkCarrier(s,x,z))valid.push([x,z]);}valid.sort((a,b)=>((room&&serviceRoomAt(...a)?.id!==room.id)?10:0)-((room&&serviceRoomAt(...b)?.id!==room.id)?10:0)+Math.hypot(a[0]-origin[0],a[1]-origin[1])-Math.hypot(b[0]-origin[0],b[1]-origin[1]));if(valid.length)[s.x,s.z]=valid[0];}
  if(!canWalkCarrier(s,s.x,s.z)){s.x=CARRIER_TRAVEL.stairX;s.z=4.22;}
 }
 if(s.mode==='ship-cabin'&&!s.seated&&!deckWalk(s.cabinX,s.cabinZ,.27,s.shipDoors)){s.cabinX=0;s.cabinZ=-2.43;}
 if(s.mode==='approach'||s.mode==='departing'||s.mode==='securing'){s.hatchTarget=false;if(s.mode!=='securing')s.hatch=s.stairs=0;}
 if(s.mode==='approach'&&q.dockPrelude!==undefined){const prelude=restoreDockPrelude(m,q.dockPrelude);if(!prelude||Math.abs(s.t)>1e-8){delete m.carrierVisit;return null;}s.dockPrelude=prelude;}
 restoreOuterDoors(s,q.outerDoorProgress);m.carrierVisit=s;m.surface.interior=null;return s;
}
export function beginCarrierDock(m,{sourceContinuity=false}={}){
 if(!isLocalSpace(m)||m.spaceTravel.phase!=='orbit'||isCarrierVisit(m))return {ok:false,message:'Docking is available after reaching the local orbit view.'};
 if(!(m.player.healthPercent>0)||m.surface.flight.energyPercent<LOCAL_SPACE.orbitReservePercent)return {ok:false,message:'Surveyor needs its reserved return energy before visiting the carrier.'};
 const visual=sourceContinuity?buildDockPrelude(m):{ok:true,record:null};if(!visual.ok)return {ok:false,message:'Surveyor remains under manual game control. Align near the existing approach and press E again.'};
 const doors=defaults(),shipDoors=shipDefaults();m.carrierVisit={version:1,hoverCorridorVersion:HOVER_CORRIDOR_VERSION,mode:'approach',t:0,doors,doorProgress:progress(null,doors),shipDoors,shipDoorProgress:progress(null,shipDoors),seated:false,hatchTarget:false,hatch:0,stairs:0,x:CARRIER_TRAVEL.stairX,z:4.22,cabinX:0,cabinZ:-2.47,yaw:0,pitch:0,hover:{x:CARRIER_TRAVEL.garageX,y:0,z:CARRIER_TRAVEL.garageZ,yaw:-Math.PI/2,charge:persistentHoverCharge(m),boost:false,from:[CARRIER_TRAVEL.hoverGateX,.6,CARRIER_TRAVEL.garageZ,-Math.PI/2]}};
 if(visual.record)m.carrierVisit.dockPrelude=visual.record;restoreServiceDoors(m.carrierVisit,null);restoreOuterDoors(m.carrierVisit);return {ok:true,message:'Approaching Astra · outer dock hatch opening.'};
}
export function carrierShipPose(s){if(s.mode==='approach'&&s.dockPrelude)return dockPreludePose(s.dockPrelude);const p=s.mode==='approach'?smooth(s.t/CARRIER_TRAVEL.shipDockSeconds):s.mode==='departing'?1-smooth(s.t/CARRIER_TRAVEL.shipDockSeconds):1;return {x:CARRIER_TRAVEL.approachX+(CARRIER_TRAVEL.dockX-CARRIER_TRAVEL.approachX)*p,y:0,z:0,yaw:-Math.PI/2,gear:s.mode==='approach'||s.mode==='departing'?clamp((p-.78)/.22):1};}
export function carrierLook(m,dx,dy,settings={}){const s=st(m);if(!s||!Number.isFinite(dx)||!Number.isFinite(dy))return;
 s.yaw=wrapYaw(s.yaw-dx*.0024*(settings.sensitivity||1));s.pitch=clamp(s.pitch-dy*.0024*(settings.sensitivity||1)*(settings.invertY?-1:1),-1.3,1.3);actor(m).yawRad=s.yaw;actor(m).pitchRad=s.pitch;}
function doorsOpen(s){return Object.fromEntries(Object.keys(s.shipDoors).map(k=>[k,s.shipDoors[k]&&s.shipDoorProgress[k]>.93]));}
const near=(x,z,a,b,d)=>Math.hypot(x-a,z-b)<d;
export function carrierTarget(m){
 if(!isCarrierVisit(m))return null;const s=st(m);
 if(s.mode==='ship-cabin'){
  if(s.seated)return 'leave-seat';
  if(near(s.cabinX,s.cabinZ,-1.15,1.45,.72))return s.hatchTarget?s.stairs>.99?'leave-surveyor':'wait-hatch':'open-surveyor';
  const door=SHIP_DECK.doors.find(d=>Math.hypot(s.cabinX,s.cabinZ-d.z)<.70&&Math.abs(s.cabinX)<.85);if(door)return door.id;
  if(near(s.cabinX,s.cabinZ,0,-2.85,.95))return 'undock';
  return null;
 }
 if(s.mode==='carrier'){
  const rest=carrierRestTarget(m);if(rest)return rest;const services=serviceTarget(s);if(services)return services;
  if(s.stairs>.99&&near(s.x,s.z,CARRIER_TRAVEL.stairX,1.61,.28))return 'enter-surveyor';
  if(near(s.x,s.z,CARRIER_TRAVEL.stairX,4.20,.88)&&s.stairs<.99)return s.hatchTarget?'wait-hatch':'open-surveyor';
  if(s.stairs>.99&&near(s.x,s.z,CARRIER_TRAVEL.stairX,4.20,.88))return null;
  const d=ASTRA_LAYOUT.doors.find(d=>Math.hypot(s.x-d.closed[0],s.z-d.closed[2])<1.20);if(d)return d.id;
  if(s.x>=-33.7&&s.x<=-26.9&&s.z>=7.12&&s.z<=7.83)return 'board-hovercar';
  return null;
 }
 if(s.mode==='hover-flight')return 'return-hovercar';
 return null;
}
export function carrierTargetLabel(m,id=carrierTarget(m)){
 const s=st(m);if(!id)return '';if(id==='undock'){const scope=surveyorDispatchScope(m);if(scope.blocked)return 'Surveyor local dispatch unavailable here · E for details';if(scope.chapter)return 'Undock Surveyor · original Mars local chapter';}if(id.startsWith('sleep-'))return carrierRestLabel(id);if(id.startsWith('service-'))return serviceTargetLabel(s,id);if(ASTRA_LAYOUT.doors.some(d=>d.id===id))return (s.doors[id]?'Close ':'Open ')+(id==='Garage_Hatch'?'garage hatch':'carrier bulkhead '+id.at(-1));
 const ship=SHIP_DECK.doors.find(d=>d.id===id);if(ship)return(s.shipDoors[id]?'Close ':'Open ')+ship.name;
 return {'leave-seat':'Leave pilot seat / open passage','undock':'Undock Surveyor','open-surveyor':'Deploy Surveyor access','wait-hatch':'Opening access…','leave-surveyor':'Cross hatch to stair landing','enter-surveyor':'Enter Surveyor cabin','board-hovercar':'Board civilian hovercar','return-hovercar':'Return hovercar to garage'}[id]||'';
}
export function carrierAction(m,id=carrierTarget(m)){
 if(!isCarrierVisit(m)||!id||id!==carrierTarget(m))return {ok:false,message:'Move within reach of an interaction.'};
 const s=st(m);if(id.startsWith('sleep-'))return carrierRestAction(m,id);if(id.startsWith('service-'))return serviceAction(m,id);if(id==='leave-seat'){
  s.seated=false;s.cabinX=0;s.cabinZ=-2.43;s.yaw=Math.PI;s.pitch=0;s.shipDoors['pilot-door']=true;
  m.player.stance='stand';return {ok:true,message:'Pilot seat cleared · passage opening. Walk straight through to Mission Control, then the marked airlock.'};
 }if(id==='undock'){const scope=surveyorDispatchScope(m);if(scope.blocked)return {ok:false,message:scope.reason};s.hatchTarget=false;s.mode='securing';s.t=0;return {ok:true,message:scope.chapter?'Securing Surveyor access · '+scope.reason:'Securing Surveyor access before undocking.'};}
 if(id==='open-surveyor'){s.hatchTarget=true;return {ok:true,message:'Deploying the actual Surveyor hatch and stairs.'};}
 if(id==='wait-hatch')return {ok:false,message:'Wait for the hatch and staircase to finish.'};
 if(id==='leave-surveyor'){s.mode='carrier';s.x=CARRIER_TRAVEL.stairX;s.z=1.61;s.yaw=-Math.PI;s.pitch=0;return {ok:true,message:'Hatch crossed · walk down the stairs to Astra.'};}
 if(id==='enter-surveyor'){s.mode='ship-cabin';s.cabinX=-1.12;s.cabinZ=1.45;s.yaw=-Math.PI/2;s.pitch=0;return {ok:true,message:'Aboard Surveyor · walk to the pilot deck to undock.'};}
 if(id==='board-hovercar'){if(m?.astraGroundChapter?.version===1)return {ok:false,message:'Hovercar remains parked during the local Mars inspection.'};storeHoverCharge(m,s);if(s.hover.charge<=2)return {ok:false,message:'Hovercar reserve too low for departure · no automatic recharge modeled.'};s.mode='hover-launch';s.t=0;s.yaw=0;s.pitch=0;s.hover.x=CARRIER_TRAVEL.garageX;s.hover.y=0;s.hover.z=CARRIER_TRAVEL.garageZ;s.hover.yaw=-Math.PI/2;s.hover.boost=false;return {ok:true,message:'Hovercar departing garage · external chase view.'};}
 if(id==='return-hovercar'){s.mode='hover-return';s.t=0;s.hover.boost=false;s.hover.from=[s.hover.x,s.hover.y,s.hover.z,s.hover.yaw];return {ok:true,message:'Returning civilian hovercar to its separate garage.'};}
 if(ASTRA_LAYOUT.doors.some(d=>d.id===id)){const d=ASTRA_LAYOUT.doors.find(d=>d.id===id);if(s.doors[id]&&Math.abs(s.x-d.closed[0])<.31&&Math.abs(s.z-d.closed[2])<.96&&id!=='Garage_Hatch'||s.doors[id]&&id==='Garage_Hatch'&&Math.abs(s.z-6.02)<.35&&Math.abs(s.x+29.3)<.95)return {ok:false,message:'Move clear of the doorway first.'};s.doors[id]=!s.doors[id];return {ok:true,message:carrierTargetLabel(m,id).replace(/^Open /,'Closed ').replace(/^Close /,'Opened ')};}
 if(SHIP_DECK.doors.some(d=>d.id===id)){const d=SHIP_DECK.doors.find(d=>d.id===id);if(s.shipDoors[id]&&Math.abs(s.cabinZ-d.z)<.34)return {ok:false,message:'Move clear of the hatch first.'};s.shipDoors[id]=!s.shipDoors[id];return {ok:true,message:d.name+(s.shipDoors[id]?' opening':' closing')};}
 return {ok:false,message:'Interaction unavailable.'};
}
function tickDoor(s,dt){for(const id of Object.keys(s.doors))s.doorProgress[id]=clamp(s.doorProgress[id]+(s.doors[id]?1:-1)*dt/.8);for(const id of Object.keys(s.shipDoors))s.shipDoorProgress[id]=clamp(s.shipDoorProgress[id]+(s.shipDoors[id]?1:-1)*dt/.55);
 if(s.hatchTarget){s.hatch=clamp(s.hatch+dt/.55);if(s.hatch>.99)s.stairs=clamp(s.stairs+dt/1.05);}else{s.stairs=clamp(s.stairs-dt/1.05);if(s.stairs<.01)s.hatch=clamp(s.hatch-dt/.55);}}
export function stepCarrierVisit(m,input,dt){
 if(!isCarrierVisit(m)||!Number.isFinite(dt)||dt<=0||dt>.1||m.player.healthPercent<=0){cancelCarrierRest(m);return null;}
 const s=st(m);
 // Old saves or a course already in progress can contain a local dispatch
 // begun before this guard. Reverse within the same source dock animation.
 // smooth(1-t)=1-smooth(t), so reversing the progress preserves the pose.
 if((s.mode==='securing'||s.mode==='departing')&&surveyorDispatchScope(m).blocked){
  if(s.mode==='departing'){s.mode='approach';s.t=clamp(CARRIER_TRAVEL.shipDockSeconds-s.t,0,CARRIER_TRAVEL.shipDockSeconds);}
  else {s.mode='ship-cabin';s.t=0;}
  return 'astra-remote-dispatch-held';
 }
 tickDoor(s,dt);tickServiceDoors(s,dt);tickOuterDoors(s,dt,{dockX:carrierShipPose(s).x,hoverX:s.hover.x});
 if(s.mode==='approach'&&tickDockPrelude(s,dt)){m.elapsedSimulationSeconds+=dt*LOCAL_SPACE.clockRate;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/SOLAR_DAY_SECONDS.mars);return null;}
 const candidate={...s,t:s.t+dt};let clear=true;
 if(s.mode==='approach'||s.mode==='departing')clear=outerDoorTransitClear(s,'dock',carrierShipPose(candidate).x);
 if(s.mode==='hover-launch'){const u=smooth(candidate.t/CARRIER_TRAVEL.hoverLaunchSeconds);clear=outerDoorTransitClear(s,'garage',CARRIER_TRAVEL.garageX+(CARRIER_TRAVEL.hoverGateX-CARRIER_TRAVEL.garageX)*u);}
 if(s.mode==='hover-return'){const t=clamp(candidate.t/hoverReturnSeconds(s.hover)),u=smooth(t<.58?t/.58:(t-.58)/.42);const x=t<.58?s.hover.from[0]+(CARRIER_TRAVEL.hoverGateX-s.hover.from[0])*u:CARRIER_TRAVEL.hoverGateX+(CARRIER_TRAVEL.garageX-CARRIER_TRAVEL.hoverGateX)*u;clear=outerDoorTransitClear(s,'garage',x);}
 if(clear)s.t+=dt;const rest=tickCarrierRest(m,input,dt,SOLAR_DAY_SECONDS.mars);if(rest?.consumed)return rest.event;m.elapsedSimulationSeconds+=dt*LOCAL_SPACE.clockRate;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/SOLAR_DAY_SECONDS.mars);
 // Carrier supplies are separate fictional staging atmosphere; do not secretly drain the
 // Surveyor's saved return reserve while the crew is visiting the carrier.
 if(s.mode==='approach'&&s.t>=CARRIER_TRAVEL.shipDockSeconds){s.mode='ship-cabin';s.seated=true;s.cabinX=PILOT_AISLE.seatX;s.cabinZ=-3.08;s.t=0;s.yaw=0;s.pitch=0;m.player.stance='stand';return 'astra-docked';}
 if(s.mode==='securing'&&s.hatch<.005&&s.stairs<.005&&outerDoorProgress(s,'dock')>=.99999){s.mode='departing';s.t=0;return 'astra-departing';}
 if(s.mode==='departing'&&s.t>=CARRIER_TRAVEL.shipDockSeconds){storeHoverCharge(m,s);delete m.carrierVisit;return 'astra-undocked';}
 if(s.mode==='ship-cabin'&&s.seated){if(Math.abs(input.forward||0)+Math.abs(input.right||0)>.15){carrierAction(m,'leave-seat');return 'pilot-seat-cleared';}return null;}
 if(s.mode==='carrier'||s.mode==='ship-cabin'){
  const stance=STANCES[normalizeStance(m.player.stance)],f=clamp(finite(input.forward,0),-1,1),r=clamp(finite(input.right,0),-1,1),n=Math.max(1,Math.hypot(f,r)),k=1.45*stance.speed*dt/n,dx=(r*Math.cos(s.yaw)-f*Math.sin(s.yaw))*k,dz=(-f*Math.cos(s.yaw)-r*Math.sin(s.yaw))*k;
  if(Math.hypot(dx,dz)>0)m.player.bodyYawRad=wrapYaw(Math.atan2(-dx,-dz));m.player.yawRad=s.yaw;m.player.pitchRad=s.pitch;
  if(s.mode==='carrier'){if(canWalkCarrier(s,s.x+dx,s.z))s.x+=dx;if(canWalkCarrier(s,s.x,s.z+dz))s.z+=dz;}
  else{const d=doorsOpen(s);if(deckWalk(s.cabinX+dx,s.cabinZ,.27,d))s.cabinX+=dx;if(deckWalk(s.cabinX,s.cabinZ+dz,.27,d))s.cabinZ+=dz;}
 }
 if(rest?.event)return rest.event;
 const h=s.hover;h.boost=false;
 if(s.mode==='hover-launch'){const u=smooth(s.t/CARRIER_TRAVEL.hoverLaunchSeconds);h.x=CARRIER_TRAVEL.garageX+(CARRIER_TRAVEL.hoverGateX-CARRIER_TRAVEL.garageX)*u;h.y=hoverLaneHeight(h.x);h.z=CARRIER_TRAVEL.garageZ;h.yaw=-Math.PI/2;if(s.t>=CARRIER_TRAVEL.hoverLaunchSeconds){s.mode='hover-flight';s.t=0;return 'hover-departed';}}
 if(s.mode==='hover-flight'){const f=clamp(finite(input.forward,0),-1,1),r=clamp(finite(input.right,0),-1,1),charged=h.charge>2+dt*HOVER_GAME.boostChargePerSecond,wantsBoost=!!input.hoverBoost&&charged&&Math.abs(f)>.001,rate=wantsBoost?HOVER_GAME.boostMps:HOVER_GAME.normalMps,oldX=h.x,oldZ=h.z;h.yaw=wrapYaw(h.yaw-r*dt*.7);h.x=clamp(h.x+Math.sin(h.yaw)*f*rate*dt,HOVER_GAME.minX,HOVER_GAME.maxX);h.z=clamp(h.z+Math.cos(h.yaw)*f*rate*dt,HOVER_GAME.minZ,HOVER_GAME.maxZ);h.y=clamp(h.y+((input.jump?1:0)-(input.sprint?1:0))*dt*2,.6,HOVER_GAME.maxY);h.boost=wantsBoost&&Math.hypot(h.x-oldX,h.z-oldZ)>HOVER_GAME.normalMps*Math.abs(f)*dt+1e-6;h.charge=clamp(h.charge-dt*(.045+.04*Math.abs(f)+(h.boost?HOVER_GAME.boostChargePerSecond:0)),0,100);storeHoverCharge(m,s);if(h.charge<2){s.mode='hover-return';s.t=0;h.boost=false;h.from=[h.x,h.y,h.z,h.yaw];}}
 if(s.mode==='hover-return'){const t=clamp(s.t/hoverReturnSeconds(h)),u=smooth(t<.58?t/.58:(t-.58)/.42);if(t<.58){const a=h.from;h.x=a[0]+(CARRIER_TRAVEL.hoverGateX-a[0])*u;h.y=a[1]+(.6-a[1])*u;h.z=a[2]+(CARRIER_TRAVEL.garageZ-a[2])*u;h.yaw=wrapYaw(a[3]+wrapYaw(-Math.PI/2-a[3])*u);}else{h.x=CARRIER_TRAVEL.hoverGateX+(CARRIER_TRAVEL.garageX-CARRIER_TRAVEL.hoverGateX)*u;h.y=hoverLaneHeight(h.x);h.z=CARRIER_TRAVEL.garageZ;h.yaw=-Math.PI/2;}if(t>=1){returnHovercarToGarage(m);return 'hover-returned';}}
 return null;
}
export function carrierPosition(s){if(s.mode==='carrier')return [s.x,carrierFootY(s,s.x,s.z),s.z];if(s.mode==='ship-cabin')return[s.cabinX,0,s.cabinZ];return[s.hover.x,s.hover.y,s.hover.z];}
export function carrierStatus(m){if(!isCarrierVisit(m))return null;const s=st(m);return {mode:s.mode,room:s.mode==='ship-cabin'?(s.seated?'Pilot seat / docked':shipRoomAt(s.cabinZ).name):s.mode==='carrier'?(carrierCrewRoom(s.x,s.z)?.name|| (s.z>6?'Hovercar garage':ASTRA_LAYOUT.zones.find(q=>s.x>=q.minX&&s.x<=q.maxX&&q.id!=='garage')?.id||'dock')):s.mode.startsWith('hover')?'Civilian hovercar':'Surveyor docking',target:carrierTarget(m),rest:carrierRestStatus(m),progress:s.mode==='approach'||s.mode==='departing'?clamp(s.t/CARRIER_TRAVEL.shipDockSeconds):s.mode==='securing'?1-s.stairs:1};}
