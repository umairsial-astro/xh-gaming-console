// Fictional crew spaces, in metres. Their layouts are gameplay geometry, not
// engineering specifications. Navigation and rendering share these footprints.
import {ENV,SITES,terrainHeight,roverSite,shipSite,distance,walkingHeight} from './surface-physics-v104-core.mjs';
import {SHIP_DECK,SHIP_HATCH,shipRoomAt,deckWalk,normalizeDoors,doorTarget,cabinetDistance} from './ship-deck-v101.mjs';
import {ACCESS,accessApproach,accessReady,atThreshold,accessWorld} from './ship-access-v100.mjs';
export {shipRoomAt};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d;
export const CABINS=Object.freeze({
 hab:{name:'Habitat / Field Station 01',width:3.15,length:5.30,height:2.32,entry:[0,1.86],hatch:[0,2.43],air:2*ENV.solarDaySeconds,
  racks:[{id:'oxygen',name:'Suit oxygen station',x:-1.22,z:-1.58,w:.64,d:1.08},{id:'water',name:'Water dispenser',x:1.23,z:-1.62,w:.63,d:.88},{id:'food',name:'Galley supplies',x:1.22,z:-.47,w:.65,d:.95},{id:'rest',name:'Crew sleeping berth',x:-1.09,z:.55,w:.91,d:1.82},{id:'science',name:'Environmental survey console',x:0,z:-2.37,w:1.5,d:.44}]},
 ship:SHIP_DECK
});
const defaults=(kind)=>({airSeconds:CABINS[kind].air,powerPercent:100,waterL:kind==='hab'?12:2,meals:kind==='hab'?8:2,spares:kind==='ship'?2:0,oxygenSeconds:kind==='ship'?3*3600:0});
export function initCabins(m){
 const s=m.surface;
 s.shipDoors=normalizeDoors(s.shipDoors);s.shipDoorProgress=Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,clamp(finite(s.shipDoorProgress?.[d.id],s.shipDoors[d.id]?1:0),0,1)]));s.cabins??={};for(const k of ['hab','ship']){const d=defaults(k),v=s.cabins[k]||{};s.cabins[k]={airSeconds:clamp(finite(v.airSeconds,d.airSeconds),0,d.airSeconds),powerPercent:clamp(finite(v.powerPercent,100),0,100),waterL:clamp(finite(v.waterL,d.waterL),0,d.waterL),meals:clamp(Math.floor(finite(v.meals,d.meals)),0,d.meals),spares:clamp(Math.floor(finite(v.spares,d.spares)),0,d.spares),oxygenSeconds:clamp(finite(v.oxygenSeconds,d.oxygenSeconds),0,d.oxygenSeconds)};}
 const c=s.interior;
 if(!c||!CABINS[c.kind]||c.kind==='hab'&&!s.habDeployed||s.rover?.driving){s.interior=null;return null;}
 c.x=finite(c.x,CABINS[c.kind].entry[0]);c.z=finite(c.z,CABINS[c.kind].entry[1]);if(!canWalk(c.kind,c.x,c.z,.28,doorClearance(s))){[c.x,c.z]=CABINS[c.kind].entry;}return c;
}
export function doorClearance(s){return Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,s.shipDoors?.[d.id]===true&&(s.shipDoorProgress?.[d.id]??1)>=.90]));}
export function canWalk(kind,x,z,pad=.28,doors={}){if(kind==='ship')return deckWalk(x,z,pad,doors);const c=CABINS[kind];if(!c||Math.abs(x)>c.width/2-pad||Math.abs(z)>c.length/2-pad)return false;return !c.racks.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad);}
export function entryTarget(m){
 const p=m.player.positionM,s=m.surface;if(s.rover?.driving)return null;
 const [x,,z]=p;
 const q=shipSite(m);if(accessReady(s)&&atThreshold(q,x,z))return 'ship-enter';
 if(accessApproach(q,x,z)&&accessReady(s))return 'ship-climb';
 if(accessApproach(q,x,z)&&!s.access?.targetOpen)return 'ship-access-open';
 if(accessApproach(q,x,z)&&s.access?.targetOpen&&!accessReady(s))return 'ship-access-wait';
 if(s.habDeployed&&Math.abs(z-SITES.hab.z)<1.75&&x>SITES.hab.x+3.6&&x<SITES.hab.x+6.4)return 'hab-enter';
 return null;
}
export function enterCabin(m,kind){
 if(!CABINS[kind]||kind==='hab'&&!m.surface.habDeployed||m.surface.rover?.driving)return false;
 initCabins(m);const [x,z]=CABINS[kind].entry;m.surface.interior={kind,x,z};m.player.yawRad=0;m.player.pitchRad=0;m.phase='surface';return true;
}
export function enterFromHatch(m){const p=m.player,q=shipSite(m),yaw=Number.isFinite(p.bodyYawRad)?p.bodyYawRad:p.yawRad;if(!accessReady(m.surface)||!atThreshold(q,p.positionM[0],p.positionM[2]))return false;enterCabin(m,'ship');p.yawRad=((yaw-q.yaw-Math.PI+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;p.bodyYawRad=p.yawRad;return true;}
export function exitCabin(m){
 const c=m.surface.interior;if(!c)return false;const site=c.kind==='ship'?shipSite(m):SITES[c.kind],r=roverSite(m);
 if(c.kind==='ship'&&!accessReady(m.surface))return false;const candidates=c.kind==='ship'?[accessWorld(site,ACCESS.thresholdX+.12,ACCESS.centerZ)]:[[site.x+4.65,site.z],[site.x+4.45,site.z-1.4],[site.x+4.45,site.z+1.4]];
 const q=candidates.find(([x,z])=>Math.hypot(x-r.x,z-r.z)>r.r+.5&&Math.abs(x)<ENV.extentM-2&&Math.abs(z)<ENV.extentM-2);if(!q)return false;
 m.player.positionM=[q[0],c.kind==='ship'?walkingHeight(m,...q):terrainHeight(...q),q[1]];m.player.yawRad=c.kind==='ship'?-Math.PI/2+site.yaw:-Math.PI/2;m.player.pitchRad=0;m.surface.interior=null;return true;
}
export function cabinTarget(m){
 const c=m.surface.interior;if(!c)return null;const def=CABINS[c.kind];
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
 if(c.kind==='ship'&&accessReady(s)&&dx<0&&c.x+dx<SHIP_DECK.hatch[0]+.29&&Math.abs(c.z-1.45)<.35){if(exitCabin(m))return;}
 if(canWalk(c.kind,c.x+dx,c.z,.28,doorClearance(s)))c.x+=dx;if(canWalk(c.kind,c.x,c.z+dz,.28,doorClearance(s)))c.z+=dz;
 advanceCabin(m,ENV.playClockRate*dt);
}
function advanceCabin(m,seconds){
 const c=m.surface.interior,res=m.surface.cabins[c.kind],p=m.player;
 m.elapsedSimulationSeconds+=seconds;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 const air=res.powerPercent>0?Math.min(res.airSeconds,seconds):0;res.airSeconds-=air;res.powerPercent=clamp(res.powerPercent-seconds/(CABINS[c.kind].air*1.25)*100,0,100);
 if(seconds>air){p.oxygenPercent=clamp(p.oxygenPercent-(seconds-air)/ENV.oxygenEVASeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-(seconds-air)/180*100,0,100);}
}
export function cabinAction(m,id,wx){
 const s=m.surface,c=s.interior,p=m.player,res=s.cabins[c.kind];
 if(c.kind==='ship'){const door=SHIP_DECK.doors.find(d=>d.id===id);if(door){if(s.shipDoors[id]&&Math.abs(c.z-door.z)<.36)return 'Clear the doorway before closing';s.shipDoors[id]=!s.shipDoors[id];return door.name+(s.shipDoors[id]?' opened':' closed');}}
 if(id==='cabin-access-open'){s.access.targetOpen=true;return 'Opening hull hatch and unfolding steps';}
 if(id==='cabin-exit')return exitCabin(m)?'Hatch crossed · walk down the steps':'Airlock exit blocked or staircase not ready';
 if(id==='oxygen'||id==='ship-oxygen'){const pool=id==='oxygen'?s:res,key=id==='oxygen'?'oxygenReserveSeconds':'oxygenSeconds',take=Math.min(pool[key],(100-p.oxygenPercent)*ENV.oxygenEVASeconds/100);pool[key]-=take;p.oxygenPercent=clamp(p.oxygenPercent+take/ENV.oxygenEVASeconds*100,0,100);return take>.01?'Suit replenished from finite reserve':'No refill needed or reserve empty';}
 if(id==='water'){if(res.waterL<.25)return 'Water supply depleted';res.waterL-=.25;p.healthPercent=clamp(p.healthPercent+2,0,100);return 'Water ration consumed · '+res.waterL.toFixed(2)+' L remaining';}
 if(id==='food'){if(res.meals<1)return 'Food supplies depleted';res.meals-=1;p.healthPercent=clamp(p.healthPercent+4,0,100);return 'Meal ration consumed · '+res.meals+' remaining';}
 if(id==='rest'){if(res.airSeconds<3600||res.powerPercent<=0)return 'Not enough cabin life support to rest';advanceCabin(m,3600);p.healthPercent=clamp(p.healthPercent+12,0,100);return 'Rested one simulation hour';}
 if(id==='science')return 'Survey log · '+(wx?.weather??'Unknown')+' · '+Math.round(wx?.pressurePa??ENV.pressurePa)+' Pa';
 if(id==='diagnostics')return 'Surveyor integrity '+Math.round(m.vehicle.conditionPercent)+'% · grounded';
 if(id==='ship-locker'){if(res.spares<1)return 'Emergency service packs exhausted';if(m.vehicle.conditionPercent>=100)return 'No repair required';res.spares--;m.vehicle.conditionPercent=clamp(m.vehicle.conditionPercent+12,0,100);return 'Fictional maintenance pack applied · integrity '+Math.round(m.vehicle.conditionPercent)+'%';}
 return '';
}
