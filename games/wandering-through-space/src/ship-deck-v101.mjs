// Fictional single-crew deck: metres, [+X right,+Z aft] from inside.
// The same room geometry, partition openings and furniture footprints serve
// camera collision, navigation and floor-plan rendering.
export const SHIP_DECK=Object.freeze({
 name:'Surveyor / Connected crew deck',width:3.20,length:9.2,height:2.18,
 entry:[-1.12,1.45],hatch:[-1.50,1.45],air:4*3600,
 sections:[{id:'pilot',name:'Pilot flight deck',z0:-4.6,z1:-2.05,width:1.90},{id:'control',name:'Mission control',z0:-2.05,z1:.70,width:3.10},{id:'service',name:'Airlock / service passage',z0:.70,z1:1.95,width:3.00},{id:'crew',name:'Crew quarters / galley',z0:1.95,z1:4.6,width:3.20}],
 doors:[{id:'pilot-door',name:'Pilot deck bulkhead',z:-2.05,width:1.16},{id:'control-door',name:'Control room bulkhead',z:.70,width:1.20},{id:'crew-door',name:'Crew quarters bulkhead',z:1.95,width:1.20}],
 racks:[
  {id:'flight-console',name:'Flight instruments',x:0,z:-4.28,w:1.46,d:.5},
  {id:'seat-l',name:'Pilot station',x:0,z:-3.08,w:.61,d:.66},
  {id:'diagnostics',name:'Flight systems',x:-1.18,z:-.82,w:.54,d:1.34},
  {id:'science',name:'Mission survey station',x:1.18,z:-.83,w:.55,d:1.36},
  {id:'ship-oxygen',name:'Emergency suit oxygen',x:1.10,z:1.30,w:.59,d:.82},
  {id:'rest',name:'Crew berth',x:-1.14,z:3.40,w:.72,d:1.85},
  {id:'water',name:'Galley water',x:1.17,z:2.68,w:.62,d:.83},
  {id:'food',name:'Ration storage',x:1.17,z:3.65,w:.62,d:.88},
  {id:'ship-locker',name:'Emergency stores',x:0,z:4.33,w:1.18,d:.48}
 ]
});
export const SHIP_HATCH=Object.freeze({localX:1.50,localZ:-1.45,entryMin:3.67,entryMax:5.65,halfZ:.52});
export const shipRoomAt=z=>SHIP_DECK.sections.find(r=>z>=r.z0&&z<=r.z1)||SHIP_DECK.sections[0];
export const doorDefaults=()=>Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,false]));
export function normalizeDoors(old){return Object.fromEntries(SHIP_DECK.doors.map(d=>[d.id,old?.[d.id]===true]));}
export function deckWalk(x,z,pad=.28,doors={}){
 if(z<-4.6+pad||z>4.6-pad)return false;
 const room=shipRoomAt(z);if(Math.abs(x)>room.width/2-pad)return false;
 for(const d of SHIP_DECK.doors){if(Math.abs(z-d.z)<pad+.065&&(!doors[d.id]||Math.abs(x)>d.width/2-pad))return false;}
 return !SHIP_DECK.racks.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad);
}
export function doorTarget(c,doors){
 if(c.kind!=='ship')return null;
 return SHIP_DECK.doors.map(d=>({...d,distance:Math.hypot(c.x,c.z-d.z)})).filter(d=>d.distance<.82&&Math.abs(c.x)<.85).sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function cabinetDistance(c,r){return Math.hypot(Math.max(0,Math.abs(c.x-r.x)-r.w/2),Math.max(0,Math.abs(c.z-r.z)-r.d/2));}
