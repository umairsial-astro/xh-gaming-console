import {habSolarState} from './hab-solar-state-v139.mjs';
import {initMachinery,machineWalk,machineTarget} from './machine-state-v113.mjs';
import {equipmentWalk,equipmentStation,equipmentState} from './equipment-state-v110.mjs';
import {HAB_ENTRY,HAB_EXIT,HAB_RACKS,HAB_DOORS,initHabState,habCanWalk,habDoorStates,habTarget,requestHabHatch,stepHabHatches,habExteriorTarget,habExteriorExit,habOuterOpen,habLocal} from './astra-habitat-v110.mjs';
// Fictional crew spaces, in metres. Their layouts are gameplay geometry, not
// engineering specifications. Navigation and rendering share these footprints.
import {ENV,SITES,terrainHeight,roverSite,shipSite,distance,walkingHeight} from './surface-physics-core-mars-v118.mjs';
import {PILOT_AISLE,SHIP_DECK,SHIP_HATCH,shipRoomAt,deckWalk,normalizeDoors,doorTarget,cabinetDistance} from './ship-deck-v124.mjs';
import {ACCESS,accessApproach,accessReady,atThreshold,accessWorld} from './ship-access-v100.mjs';
export {shipRoomAt};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d;
export const CABINS=Object.freeze({
 hab:{name:'Astra Field Habitat',width:6,length:31.4,height:3,entry:HAB_ENTRY,hatch:HAB_EXIT,air:2*ENV.solarDaySeconds,racks:HAB_RACKS},
 ship:SHIP_DECK
});
const defaults=(kind)=>({airSeconds:CABINS[kind].air,powerPercent:100,waterL:kind==='hab'?12:2,meals:kind==='hab'?8:2,spares:kind==='ship'?2:0,oxygenSeconds:kind==='ship'?3*3600:0});
export function initCabins(m){
 const s=m.surface;initHabState(s);equipmentState(m);initMachinery(m);habSolarState(m);
 s.shipDoors=normalizeDoors(s.shipDoors);s.shipDoorProgress=Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,clamp(finite(s.shipDoorProgress?.[d.id],s.shipDoors[d.id]?1:0),0,1)]));s.cabins??={};for(const k of ['hab','ship']){const d=defaults(k),v=s.cabins[k]||{};s.cabins[k]={airSeconds:clamp(finite(v.airSeconds,d.airSeconds),0,d.airSeconds),powerPercent:clamp(finite(v.powerPercent,100),0,100),waterL:clamp(finite(v.waterL,d.waterL),0,d.waterL),meals:clamp(Math.floor(finite(v.meals,d.meals)),0,d.meals),spares:clamp(Math.floor(finite(v.spares,d.spares)),0,d.spares),oxygenSeconds:clamp(finite(v.oxygenSeconds,d.oxygenSeconds),0,d.oxygenSeconds)};}
 const c=s.interior;
 if(!c||!CABINS[c.kind]||c.kind==='hab'&&!s.habDeployed||s.rover?.driving){s.interior=null;return null;}
 c.x=finite(c.x,CABINS[c.kind].entry[0]);c.z=finite(c.z,CABINS[c.kind].entry[1]);if(!canWalk(c.kind,c.x,c.z,.28,doorClearance(s))){
  // Old saves may contain the former cramped pilot coordinates or a
  // mid-seat interpolation; recover locally instead of teleporting to HAB.
  if(c.kind==='ship'&&c.z>=-3.82&&c.z<=-2.30){
   const options=s.flight?.preparing?[[PILOT_AISLE.seatX,PILOT_AISLE.frontZ],[0,PILOT_AISLE.backZ]]:[[0,PILOT_AISLE.backZ],[PILOT_AISLE.aisleX,Math.max(-3.72,Math.min(-2.43,c.z))],[PILOT_AISLE.seatX,PILOT_AISLE.frontZ]];
   const q=options.find(p=>canWalk('ship',p[0],p[1],.28,doorClearance(s)));if(q){[c.x,c.z]=q;if(s.flight?.preparing){s.flight.preparing=false;s.flight.seatRoute=null;s.flight.seatProgress=0;s.flight.prepTime=0;}return c;}
  }
  [c.x,c.z]=CABINS[c.kind].entry;
 }return c;
}
export function doorClearance(s){return {...(s.machinery?.actions||{}),...habDoorStates(s),...Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,s.shipDoors?.[d.id]===true&&(s.shipDoorProgress?.[d.id]??1)>=.90]))};}
export function canWalk(kind,x,z,pad=.28,doors={}){if(kind==='ship')return deckWalk(x,z,pad,doors)&&machineWalk(kind,x,z,pad,doors);if(kind==='hab')return habCanWalk(x,z,pad,doors)&&equipmentWalk(x,z,pad)&&machineWalk(kind,x,z,pad,doors);const c=CABINS[kind];if(!c||Math.abs(x)>c.width/2-pad||Math.abs(z)>c.length/2-pad)return false;return !c.racks.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad);}
export function entryTarget(m){
 const p=m.player.positionM,s=m.surface;if(s.rover?.driving)return null;
 const [x,,z]=p;
 const q=shipSite(m);if(accessReady(s)&&atThreshold(q,x,z))return 'ship-enter';
 if(accessApproach(q,x,z)&&accessReady(s))return 'ship-climb';
 if(accessApproach(q,x,z)&&!s.access?.targetOpen)return 'ship-access-open';
 if(accessApproach(q,x,z)&&s.access?.targetOpen&&!accessReady(s))return 'ship-access-wait';
 if(s.habDeployed&&habExteriorTarget(SITES.hab,x,z))return habOuterOpen(s)?'hab-cross':'hab-hatch-1';
 return null;
}
export function enterCabin(m,kind){
 if(!CABINS[kind]||kind==='hab'&&!m.surface.habDeployed||m.surface.rover?.driving)return false;
 initCabins(m);const [x,z]=CABINS[kind].entry;m.surface.interior={kind,x,z};m.player.yawRad=kind==='hab'?-Math.PI/2:0;m.player.bodyYawRad=m.player.yawRad;m.player.pitchRad=0;m.phase='surface';return true;
}
export function enterFromHatch(m){const p=m.player,q=shipSite(m),yaw=Number.isFinite(p.bodyYawRad)?p.bodyYawRad:p.yawRad;if(!accessReady(m.surface)||!atThreshold(q,p.positionM[0],p.positionM[2]))return false;enterCabin(m,'ship');p.yawRad=((yaw-q.yaw-Math.PI+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;p.bodyYawRad=p.yawRad;return true;}
export function exitCabin(m){
 const c=m.surface.interior;if(!c)return false;const site=c.kind==='ship'?shipSite(m):SITES[c.kind],r=roverSite(m);
 if(c.kind==='ship'&&!accessReady(m.surface)||c.kind==='hab'&&!habOuterOpen(m.surface))return false;const candidates=c.kind==='ship'?[accessWorld(site,ACCESS.thresholdX+.12,ACCESS.centerZ)]:[habExteriorExit(site)];
 const q=candidates.find(([x,z])=>Math.hypot(x-r.x,z-r.z)>r.r+.5&&Math.abs(x)<ENV.extentM-2&&Math.abs(z)<ENV.extentM-2);if(!q)return false;
 m.player.positionM=[q[0],c.kind==='ship'?walkingHeight(m,...q):terrainHeight(...q),q[1]];m.player.yawRad=c.kind==='ship'?-Math.PI/2+site.yaw:Math.PI/2;m.player.pitchRad=0;m.surface.interior=null;return true;
}
export function cabinTarget(m){
 const c=m.surface.interior;if(!c)return null;const def=CABINS[c.kind];if(c.kind==='hab')return equipmentStation(c)||habTarget(c,m.surface)||(machineTarget(c)?'machine-'+machineTarget(c):null);
 const hd=Math.hypot(c.x-def.hatch[0],c.z-def.hatch[1]);if(hd<(c.kind==='ship'?.73:.86))return c.kind==='ship'&&!accessReady(m.surface)?'cabin-access-open':'cabin-exit';
 const door=doorTarget(c,m.surface.shipDoors);
 // Select by distance to the actual accessible equipment face.
 const a=def.racks.filter(r=>r.id!=='seat-r'&&r.id!=='flight-console').map(r=>({id:r.id,d:Math.hypot(Math.max(0,Math.abs(c.x-r.x)-r.w/2),Math.max(0,Math.abs(c.z-r.z)-r.d/2))})).filter(r=>r.d<.68).sort((a,b)=>a.d-b.d);
 if(door&&(!a[0]||door.distance<=a[0].d+.075))return door.id;return a[0]?.id==='seat-l'?'pilot':a[0]?.id??null;
}
export function stepCabin(m,input,dt){
 const s=m.surface,c=s.interior,p=m.player;if(!c||!Number.isFinite(dt)||dt<=0||dt>.1||p.healthPercent<=0)return;
 let f=clamp(finite(input.forward,0),-1,1),r=clamp(finite(input.right,0),-1,1),n=Math.hypot(f,r);if(n>1){f/=n;r/=n;}
 if(c.kind==='ship')for(const d of SHIP_DECK.doors){let value=s.shipDoorProgress[d.id];s.shipDoorProgress[d.id]=clamp(value+(s.shipDoors[d.id]?1:-1)*dt/0.48,0,1);}
 const speed=1.10,dx=(r*Math.cos(p.yawRad)-f*Math.sin(p.yawRad))*speed*dt,dz=(-f*Math.cos(p.yawRad)-r*Math.sin(p.yawRad))*speed*dt;
 if(c.kind==='hab'&&habOuterOpen(s)&&dx<0&&c.x+dx<-33.70&&Math.abs(c.z)<.49){if(exitCabin(m))return;}
 if(c.kind==='ship'&&accessReady(s)&&dx<0&&c.x+dx<SHIP_DECK.hatch[0]+.29&&Math.abs(c.z-1.45)<.35){if(exitCabin(m))return;}
 if(canWalk(c.kind,c.x+dx,c.z,.28,doorClearance(s)))c.x+=dx;if(canWalk(c.kind,c.x,c.z+dz,.28,doorClearance(s)))c.z+=dz;
 advanceCabin(m,ENV.playClockRate*dt);
}
// Match the actual breathing rule, not just the finite storage gauge.
// An exterior-open HAB airlock uses suit oxygen even with cabin air in reserve.
export function cabinAirSource(s,c=s?.interior,res=s?.cabins?.[c?.kind]){
 if(!c||!res)return 'suit';
 if(c.kind==='hab'&&c.x<-28&&habOuterOpen(s))return 'open-airlock';
 return res.powerPercent>0&&res.airSeconds>0?'cabin':'suit';
}
export function cabinAirStatus(s,c=s?.interior,res=s?.cabins?.[c?.kind]){
 const source=cabinAirSource(s,c,res);
 return source==='open-airlock'?'AIRLOCK OPEN · suit O₂ in use':source==='cabin'?'CABIN · life support active':'CABIN · suit reserve only';
}
function advanceCabin(m,seconds){
 const c=m.surface.interior,res=m.surface.cabins[c.kind],p=m.player;
 m.elapsedSimulationSeconds+=seconds;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 const air=cabinAirSource(m.surface,c,res)==='cabin'?Math.min(res.airSeconds,seconds):0;res.airSeconds-=air;res.powerPercent=clamp(res.powerPercent-seconds/(CABINS[c.kind].air*1.25)*100,0,100);
 if(seconds>air){p.oxygenPercent=clamp(p.oxygenPercent-(seconds-air)/ENV.oxygenEVASeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-(seconds-air)/180*100,0,100);}
}
export function cabinAction(m,id,wx){
 const s=m.surface,c=s.interior,p=m.player,res=s.cabins[c.kind];
 if(c.kind==='hab'&&id.startsWith('hab-hatch-'))return requestHabHatch(s,id,c).message;
 if(c.kind==='ship'){const door=SHIP_DECK.doors.find(d=>d.id===id);if(door){if(s.shipDoors[id]&&Math.abs(c.z-door.z)<.36)return 'Clear the doorway before closing';s.shipDoors[id]=!s.shipDoors[id];return door.name+(s.shipDoors[id]?' opened':' closed');}}
 if(id==='cabin-access-open'){s.access.targetOpen=true;return 'Opening hull hatch and unfolding steps';}
 if(id==='cabin-exit')return exitCabin(m)?'Hatch crossed · walk down the steps':'Airlock exit blocked or staircase not ready';
 if(id==='oxygen'||id==='ship-oxygen'){const pool=id==='oxygen'?s:res,key=id==='oxygen'?'oxygenReserveSeconds':'oxygenSeconds',take=Math.min(pool[key],(100-p.oxygenPercent)*ENV.oxygenEVASeconds/100);pool[key]-=take;p.oxygenPercent=clamp(p.oxygenPercent+take/ENV.oxygenEVASeconds*100,0,100);return take>.01?'Suit replenished from finite reserve':'No refill needed or reserve empty';}
 if(id==='water'){if(res.waterL<.25)return 'Water supply depleted';res.waterL-=.25;p.healthPercent=clamp(p.healthPercent+2,0,100);return 'Water ration consumed · '+res.waterL.toFixed(2)+' L remaining';}
 if(id==='food'){if(res.meals<1)return 'Food supplies depleted';res.meals-=1;p.healthPercent=clamp(p.healthPercent+4,0,100);return 'Meal ration consumed · '+res.meals+' remaining';}
 if(id==='rest')return 'Open the crew bunk rest plan and explicitly confirm supply use';
 if(id==='science')return 'Survey log · '+(wx?.weather??'Unknown')+' · '+Math.round(wx?.pressurePa??ENV.pressurePa)+' Pa';
 if(id==='diagnostics')return 'Surveyor integrity '+Math.round(m.vehicle.conditionPercent)+'% · grounded';
 if(id==='ship-locker'){if(res.spares<1)return 'Emergency service packs exhausted';if(m.vehicle.conditionPercent>=100)return 'No repair required';res.spares--;m.vehicle.conditionPercent=clamp(m.vehicle.conditionPercent+12,0,100);return 'Fictional maintenance pack applied · integrity '+Math.round(m.vehicle.conditionPercent)+'%';}
 return '';
}
