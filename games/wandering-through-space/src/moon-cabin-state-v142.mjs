import {SHIP_DECK,PILOT_AISLE,deckWalk,doorDefaults,normalizeDoors,doorTarget,shipRoomAt,pilotPathClear,planPilotApproach,pathLength,pilotPathPose} from './ship-deck-v124.mjs';
import {machineWalk} from './machine-state-v113.mjs';
import {ACCESS,accessWorld,atThreshold} from './ship-access-v100.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),f=(v,d=0)=>Number.isFinite(v)?v:d,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const MOON_CABIN=Object.freeze({pad:.28,speed:1.10,airSeconds:4*3600,rate:30,exitSeconds:1.2,seatSeconds:1.2});
export function cabinDoors(c){return Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,c.doors[d.id]&&(c.progress[d.id]??0)>=.90]));}
export function canWalkMoonCabin(c,x,z){const doors=cabinDoors(c);return deckWalk(x,z,MOON_CABIN.pad,doors)&&machineWalk('ship',x,z,MOON_CABIN.pad,doors);}
export function normalizeMoonCabin(raw){if(!raw||raw.version!==1)return null;const c={version:1,mode:['walk','exiting-seat','approaching-seat','seating'].includes(raw.mode)?raw.mode:'walk',x:f(raw.x,PILOT_AISLE.seatX),z:f(raw.z,PILOT_AISLE.frontZ),yaw:wrap(f(raw.yaw,Math.PI)),pitch:clamp(f(raw.pitch),-1.1,1.1),doors:normalizeDoors(raw.doors),progress:Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,clamp(f(raw.progress?.[d.id],raw.doors?.[d.id]?1:0),0,1)])),airSeconds:clamp(f(raw.airSeconds,MOON_CABIN.airSeconds),0,MOON_CABIN.airSeconds),stage:clamp(f(raw.stage),0,1),route:null};
 // Mid-transition saves are restored at the certified walkable aisle, not inside furniture.
 if(c.mode!=='walk'||!canWalkMoonCabin(c,c.x,c.z)){c.mode='walk';c.x=PILOT_AISLE.seatX;c.z=PILOT_AISLE.frontZ;if(!canWalkMoonCabin(c,c.x,c.z)){c.x=0;c.z=PILOT_AISLE.backZ;}}return c;}
export function createMoonCabin(s,{fromHatch=false}={}){const prev=s.cabinRemembered||{},c=normalizeMoonCabin({version:1,mode:'walk',...prev,x:fromHatch?SHIP_DECK.entry[0]:PILOT_AISLE.seatX,z:fromHatch?SHIP_DECK.entry[1]:PILOT_AISLE.frontZ,yaw:fromHatch?-Math.PI/2:Math.PI,pitch:0});if(!fromHatch){c.mode='exiting-seat';c.stage=0;}s.cabin=c;s.ship.accessTarget=false;return c;}
export function moonCabinActive(s){return s?.phase==='parked'&&s.cabin?.version===1;}
export function moonCabinTarget(s){const c=s?.cabin;if(!moonCabinActive(s)||c.mode!=='walk')return null;
 const h=Math.hypot(c.x-SHIP_DECK.hatch[0],c.z-SHIP_DECK.hatch[1]);if(h<.73)return s.ship.access>=.99?'exit':s.ship.accessTarget?'waiting':'hatch';
 const d=doorTarget({...c,kind:'ship'},c.doors);if(d)return d.id;
 const near=Math.hypot(c.x-PILOT_AISLE.seatX,c.z-PILOT_AISLE.frontZ)<1.02||Math.hypot(c.x-PILOT_AISLE.aisleX,c.z-PILOT_AISLE.backZ)<.68;if(near&&shipRoomAt(c.z).id==='pilot')return 'pilot';
 return null;
}
function remember(s){const c=s.cabin;s.cabinRemembered={doors:{...c.doors},progress:{...c.progress},airSeconds:c.airSeconds};delete s.cabin;}
export function cabinActionMoon(s,tile){const c=s.cabin,t=moonCabinTarget(s);if(!t)return {ok:false,message:'Walk near an actual deck door, hatch or pilot seat.'};if(t==='hatch'){s.ship.accessTarget=true;return {ok:true,message:'Actual hull hatch and stairs deploying.'};}if(t==='waiting')return{ok:false,message:'Wait until source stairs are deployed.'};
 if(t==='exit'){const a=s.ship,p=s.player,[x,z]=accessWorld({...a,yaw:a.heading},ACCESS.thresholdX+.12,ACCESS.centerZ),base=tile.heightAt(a.x,a.z);p.x=x;p.z=z;p.y=base+ACCESS.sillY-(ACCESS.sillY-ACCESS.bottomY)/ACCESS.steps*.5;p.yaw=wrap(a.heading-Math.PI/2);p.pitch=0;p.grounded=true;p.vy=0;remember(s);s.phase='eva';return {ok:true,message:'Hull hatch crossed. Walk down the actual deployed stairs.'};}
 if(t==='pilot'){const route=planPilotApproach([c.x,c.z],cabinDoors(c));if(!route||route.some((b,i)=>i&& !routeSegment(c,route[i-1],b)))return {ok:false,message:'Source cockpit aisle blocked. Move to the clear approach.'};c.route=route;c.distance=0;c.mode='approaching-seat';return{ok:true,message:'Walking through the clear pilot aisle to the seat.'};}
 const d=SHIP_DECK.doors.find(d=>d.id===t);if(d){if(c.doors[t]&&Math.abs(c.z-d.z)<.36)return{ok:false,message:'Clear doorway before closing.'};c.doors[t]=!c.doors[t];return{ok:true,message:d.name+(c.doors[t]?' opening.':' closing.')};}
 return {ok:false,message:'No modeled action here.'};
}
function routeSegment(c,a,b){const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.025)||1;for(let i=0;i<=n;i++){const t=i/n;if(!canWalkMoonCabin(c,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;}return true;}
export function moonCabinLook(s,dx,dy){const c=s.cabin;if(c?.mode!=='walk')return;c.yaw=wrap(c.yaw-dx*.0025);c.pitch=clamp(c.pitch-dy*.0025,-1.1,1.1);}
export function stepMoonCabin(s,input,dt){if(!moonCabinActive(s)||!(dt>0&&dt<=.1))return null;const c=s.cabin,p=s.player;for(const d of SHIP_DECK.doors)c.progress[d.id]=clamp(c.progress[d.id]+(c.doors[d.id]?1:-1)*dt/.48,0,1);const useSuit=s.ship.access>.01||c.airSeconds<=0;const seconds=dt*MOON_CABIN.rate;if(useSuit){p.oxygen=Math.max(0,p.oxygen-seconds);if(!p.oxygen)p.health=Math.max(0,p.health-dt);}else c.airSeconds=Math.max(0,c.airSeconds-seconds);
 if(c.mode==='exiting-seat'){c.stage=Math.min(1,c.stage+dt/MOON_CABIN.exitSeconds);if(c.stage>=1){c.mode='walk';c.stage=0;}return{travel:0,seating:true};}
 if(c.mode==='approaching-seat'){const total=pathLength(c.route),dist=Math.min(total,c.distance+dt*MOON_CABIN.speed),next=pilotPathPose(c.route,dist);if(!canWalkMoonCabin(c,next.x,next.z)){c.mode='walk';return{travel:0};}const travel=dist-c.distance;Object.assign(c,next,{distance:dist});if(dist>=total-.001){c.mode='seating';c.stage=0;c.yaw=Math.PI;}return{travel};}
 if(c.mode==='seating'){c.stage=Math.min(1,c.stage+dt/MOON_CABIN.seatSeconds);if(c.stage>=1){remember(s);s.ship.accessTarget=false;return{seated:true,travel:0};}return{travel:0,seating:true};}
 if(p.health<=0)return{travel:0};const fw=clamp(f(input.forward),-1,1),r=clamp(f(input.right),-1,1),n=Math.max(1,Math.hypot(fw,r)),speed=MOON_CABIN.speed,dx=(r*Math.cos(c.yaw)-fw*Math.sin(c.yaw))*speed*dt/n,dz=(-fw*Math.cos(c.yaw)-r*Math.sin(c.yaw))*speed*dt/n;let travel=0;
 for(const [u,v] of [[dx,0],[0,dz]])if(canWalkMoonCabin(c,c.x+u,c.z+v)){c.x+=u;c.z+=v;travel+=Math.hypot(u,v);}return{travel};
}
export function restoreMoonCabinFields(out,raw){if(!out)return out;if(raw?.cabinRemembered){const c=normalizeMoonCabin({version:1,...raw.cabinRemembered});out.cabinRemembered={doors:c.doors,progress:c.progress,airSeconds:c.airSeconds};}if(out.phase==='parked'&&raw?.cabin){const c=normalizeMoonCabin(raw.cabin);if(c)out.cabin=c;}return out;}
