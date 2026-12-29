// Fictional item transfers tied to existing finite cabin reserves. No engineering claims.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),num=(x,d)=>Number.isFinite(x)?x:d;
export const RACK_SITE={x:-23.35,z:2.35,w:.90,d:.56};
export const CRADLE_SITE={x:-32.70,z:-2.38,w:.51,d:.32};
// Keep near-nominal damage visible when the repair action is still valid.
// The existing nominal threshold is 99.999%; no simulation values change.
export function conditionPercentLabel(v){const n=clamp(num(v,0),0,100);if(n>=99.5&&n<99.999){const q=Math.round(n*10)/10;return q>=100?'<100%':q.toFixed(1)+'%';}return Math.round(n)+'%';}
export const EQ_CAPS=Object.freeze({water:8,ration:6,patches:4,med:2,tank:1800});
export function equipmentState(m){
 const s=m.surface,e=s.equipment||{},pack=e.pack||{},stock=e.medStock||{};
 return s.equipment={version:1,pack:{water:clamp(Math.trunc(num(pack.water,0)),0,EQ_CAPS.water),ration:clamp(Math.trunc(num(pack.ration,0)),0,EQ_CAPS.ration),patches:clamp(Math.trunc(num(pack.patches,0)),0,EQ_CAPS.patches),med:clamp(Math.trunc(num(pack.med,0)),0,EQ_CAPS.med),tank:clamp(num(pack.tank,0),0,EQ_CAPS.tank)},medStock:{hab:clamp(Math.trunc(num(stock.hab,2)),0,2),ship:clamp(Math.trunc(num(stock.ship,1)),0,1)},held:'scanner'};
}
export function equipmentWalk(x,z,pad=.28){return [RACK_SITE,CRADLE_SITE].every(r=>Math.abs(x-r.x)>=r.w/2+pad||Math.abs(z-r.z)>=r.d/2+pad);}
export function equipmentNear(c,r){return Math.hypot(Math.max(0,Math.abs(c.x-r.x)-r.w/2),Math.max(0,Math.abs(c.z-r.z)-r.d/2))<.72;}
export function equipmentStation(c){if(c?.kind!=='hab')return null;if(equipmentNear(c,RACK_SITE))return 'equipment-rack';if(equipmentNear(c,CRADLE_SITE))return 'equipment-cradle';return null;}
function cabin(m){const c=m.surface.interior;return c&&['ship','hab'].includes(c.kind)&&m.surface.cabins?.[c.kind]?c:null;}
function accessible(m,target,id){
 const c=cabin(m);if(!c||m.spaceTravel?.phase&&m.spaceTravel.phase!=='surface')return false;
 if(id==='tank')return ['oxygen','ship-oxygen','equipment-cradle','repair-equipment'].includes(target);
 if(id==='water')return ['water','equipment-rack'].includes(target);
 if(id==='ration')return ['food','equipment-rack'].includes(target);
 // HAB patches are physically stored on the original rack. Maintenance
 // station repairs still use the same finite station stock directly.
 if(id==='patches')return c.kind==='hab'?target==='equipment-rack':['repair-equipment','equipment-rack','ship-locker'].includes(target);
 if(id==='med')return target==='equipment-rack'||target==='ship-locker';
 return false;
}
export function packEquipment(m,id,target){
 const s=m.surface,c=cabin(m);if(!accessible(m,target,id))return {ok:false,message:'Approach the matching supply station first'};
 const e=equipmentState(m),p=e.pack,r=s.cabins[c.kind];if(p[id]>=EQ_CAPS[id])return {ok:false,message:'Backpack storage limit reached'};
 if(id==='water'){if(r.waterL<.25)return {ok:false,message:'Water supply depleted'};r.waterL-=.25;p.water++;}
 if(id==='ration'){if(r.meals<1)return {ok:false,message:'Meal supply depleted'};r.meals--;p.ration++;}
 if(id==='patches'){if((s.environment?.patchPacks?.[c.kind]||0)<1)return {ok:false,message:'Patch packs exhausted'};s.environment.patchPacks[c.kind]--;p.patches++;}
 if(id==='med'){if(e.medStock[c.kind]<1)return {ok:false,message:'First aid stock depleted'};e.medStock[c.kind]--;p.med++;}
 if(id==='tank'){const pool=c.kind==='hab'?s:r,key=c.kind==='hab'?'oxygenReserveSeconds':'oxygenSeconds',amount=Math.min(pool[key],EQ_CAPS.tank-p.tank);if(amount<=.01)return {ok:false,message:'Oxygen stock depleted'};pool[key]-=amount;p.tank+=amount;return {ok:true,message:'Packed portable oxygen reserve · '+Math.round(amount/60)+' game minutes'};}
 return {ok:true,message:'Packed '+({water:'water pouch',ration:'meal ration',patches:'repair pack',med:'first aid kit'}[id])};
}
export function usePackedEquipment(m,id){
 const s=m.surface,p=m.player,e=equipmentState(m),pack=e.pack;
 if(p.healthPercent<=0||s.rover?.driving||s.flight?.piloting||m.spaceTravel?.phase&&m.spaceTravel.phase!=='surface')return {ok:false,message:'Stop safely before using equipment'};
 if(!pack[id])return {ok:false,message:'Nothing packed'};
 if(id==='tank'){const take=Math.min(pack.tank,(100-p.oxygenPercent)*21600/100);if(take<=.01)return {ok:false,message:'Suit oxygen already full'};pack.tank-=take;p.oxygenPercent=clamp(p.oxygenPercent+take/21600*100,0,100);return {ok:true,message:'Suit oxygen replenished from packed reserve'};}
 if(!cabin(m))return {ok:false,message:'Use consumables inside a sheltered cabin'};
 if(id==='patches'){const key=p.suitPercent<=p.helmetPercent?'suitPercent':'helmetPercent';if(p[key]>=99.999)return {ok:false,message:'Suit and helmet already nominal'};pack.patches--;p[key]=clamp(p[key]+24,0,100);return {ok:true,message:'Packed repair patch applied'};}
 if(p.healthPercent>=99.999)return {ok:false,message:'Health already nominal'};
 const inc={water:2,ration:4,med:12}[id];if(!inc)return {ok:false,message:'Unknown consumable'};
 pack[id]--;p.healthPercent=clamp(p.healthPercent+inc,0,100);return {ok:true,message:'Used packed '+({water:'water pouch',ration:'meal',med:'first aid kit'}[id])};
}
export function packOptions(m,target){return ['tank','water','ration','patches','med'].filter(id=>accessible(m,target,id));}
