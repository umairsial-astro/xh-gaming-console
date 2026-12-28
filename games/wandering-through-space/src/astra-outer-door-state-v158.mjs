// Fictional visual/game collision interlock only; no real spacecraft mechanism.
export const OUTER_HATCH=Object.freeze({dockX:-35.32,garageX:-35.31,dockRadius:7.92,hoverRadius:3.22,openSeconds:.55,closeSeconds:1.05});
const clamp=x=>Math.min(1,Math.max(0,Number(x)||0));
const wanted=(mode,id)=>id==='dock'?['approach','securing','departing'].includes(mode):['hover-launch','hover-return'].includes(mode);
export function outerDoorProgress(s,id){return clamp(s?.outerDoorProgress?.[id]);}
export function restoreOuterDoors(s,old=null){
 s.outerDoorProgress={dock:clamp(old?.dock),garage:clamp(old?.garage)};
 // A previously saved moving craft may already occupy the hatch plane; legacy
 // saves are recovered with hatch open, not by translating the vehicle.
 if(s.mode==='approach'&&s.t>.55||s.mode==='departing')s.outerDoorProgress.dock=1;
 if(s.mode==='hover-launch'&&s.t>.55||s.mode==='hover-return'&&s.t>.55)s.outerDoorProgress.garage=1;
 return s.outerDoorProgress;
}
export function tickOuterDoors(s,dt,{dockX,hoverX}={}){
 if(!s.outerDoorProgress)restoreOuterDoors(s);
 for(const [id,x,c,r]of [['dock',dockX,OUTER_HATCH.dockX,OUTER_HATCH.dockRadius],['garage',hoverX,OUTER_HATCH.garageX,OUTER_HATCH.hoverRadius]]){
  // If actual physical proxy overlaps the shutter's visual travel plane,
  // never close on it. This also guards transient restored or paused states.
  const occupied=Number.isFinite(x)&&Math.abs(x-c)<=r+.20,open=occupied||wanted(s.mode,id)||(id==='dock'&&s.mode==='carrier'&&s.groundAftOpen===true);
  const p=outerDoorProgress(s,id);
  s.outerDoorProgress[id]=clamp(p+(open?1:-1)*Math.max(0,dt)/(open?OUTER_HATCH.openSeconds:OUTER_HATCH.closeSeconds));
 }
 return s.outerDoorProgress;
}
export function outerDoorTransitClear(s,id,nextX){
 const c=id==='dock'?OUTER_HATCH.dockX:OUTER_HATCH.garageX,r=id==='dock'?OUTER_HATCH.dockRadius:OUTER_HATCH.hoverRadius;
 return Math.abs(nextX-c)>r+.20||outerDoorProgress(s,id)>=.99999;
}
