// Saved walking grids stay local; all transforms and lift paths use ship metres.
export const CREW_RADIUS=.27;
export const BRIDGE_PORT={x:3.2,z:-.85,halfWidth:.86};
export const BRIDGE_LIFT=4;
export const lifts=['A','B','C','D'].map((name,i)=>({name,x:i%2?10:-10,z:i<2?-10:10,first:1+i*25,level:i<2?1:2,side:i%2?1:-1,station:i<2?-14:14}));
const layouts=lifts.map(l=>{const rows=[];for(let row=0;row<14;row++)for(const side of [-1,1]){const z=(364-row*56)/10;if((Math.abs(z)===14&&side===l.side)||(row===13&&side!==l.side))continue;rows.push({room:l.first+rows.length,x:side*2.5,z});}return rows;});
export function cabins(i){return layouts[i];}
const smooth=t=>t*t*(3-2*t);
export function liftLayout(index){
 if(index===BRIDGE_LIFT)return {name:'BRIDGE',x:-2.6,z:-2.92,w:2.2,d:2.1,lower:0,upper:12.15,ends:{lower:{x:1.1,z:0,normal:[1,0],area:'passage',index:0},upper:{x:-1.1,z:0,normal:[-1,0],area:'hall',index:0}}};
 const l=lifts[index];return {name:l.name,x:-10+l.station*.5,z:-l.side*5.84,w:1.4,d:2.58,lower:7.35+(l.level-1)*2.4,upper:12.15,ends:{lower:{x:0,z:l.side*1.29,normal:[0,l.side],area:'corridor',index},upper:{x:l.z<0?.7:-.7,z:0,normal:[l.z<0?1:-1,0],area:'hall',index:0}}};
}
export function createLiftState(from){return {version:1,from,phase:'boarding',progress:0,door:1};}
export function liftEnd(s){return s.phase==='opening'||s.phase==='landed'?(s.from==='upper'?'lower':'upper'):s.from;}
export function liftHeight(index,s){const l=liftLayout(index),from=l[s?.from==='lower'?'lower':'upper'],to=l[s?.from==='lower'?'upper':'lower'];return from+(to-from)*smooth(s?.progress||0);}
export function advanceLift(index,s,x,z,dt){
 const l=liftLayout(index),entry=l.ends[s.from];
 if(s.phase==='boarding'){if((entry.x-x)*entry.normal[0]+(entry.z-z)*entry.normal[1]>=CREW_RADIUS+.16)s.phase='closing';}
 else if(s.phase==='closing'){s.door=Math.max(0,s.door-dt/.65);if(!s.door)s.phase='moving';}
 else if(s.phase==='moving'){s.progress=Math.min(1,s.progress+dt/(Math.abs(l.upper-l.lower)/1.2+1.2));if(s.progress===1)s.phase='opening';}
 else if(s.phase==='opening'){s.door=Math.min(1,s.door+dt/.65);if(s.door===1)s.phase='landed';}
 return s;
}
export function validLiftState(s){return s?.version===1&&['upper','lower'].includes(s.from)&&['boarding','closing','moving','opening','landed'].includes(s.phase)&&Number.isFinite(s.progress)&&s.progress>=0&&s.progress<=1&&Number.isFinite(s.door)&&s.door>=0&&s.door<=1&&(!['boarding','closing'].includes(s.phase)||s.progress===0)&&(!['opening','landed'].includes(s.phase)||s.progress===1)&&(s.phase!=='moving'||s.door===0)&&(!['boarding','landed'].includes(s.phase)||s.door===1);}
export function deckMetric(area,index=0,room=0,lift=null){
 if(area==='passage')return {x:0,y:0,z:0,sx:1,sz:1,sy:1,turn:-Math.PI/2};
 if(area==='lift'){const l=liftLayout(index);return {x:l.x,y:liftHeight(index,lift),z:l.z,sx:1,sz:1,sy:1,turn:-Math.PI/2};}
 const l=lifts[index];if(area==='hall')return {x:-10,y:12.15,z:0,sx:.584,sz:.63,sy:.3,turn:0};
 const base={x:-10,y:7.35+(l.level-1)*2.4,z:-l.side*3.65,sx:.36,sz:.5,sy:.60,turn:0};if(area==='corridor')return base;
 const bay=cabins(index).find(c=>c.room===room),side=Math.sign(bay.x);
 return {...base,x:base.x+bay.z*.5,z:base.z-side*2.18,sx:.33,sz:.32,sy:.67,turn:-side*Math.PI/2};
}
export function poseToShip(q,{x,z,yaw=0,pitch=0}){const a=Math.PI/2+q.turn;return {x:q.x+x*q.sx*Math.cos(a)+z*q.sz*Math.sin(a),y:q.y,z:q.z+z*q.sz*Math.cos(a)-x*q.sx*Math.sin(a),yaw:yaw+a,pitch};}
export function poseFromShip(q,{x,z,yaw=0,pitch=0}){const a=Math.PI/2+q.turn,dx=x-q.x,dz=z-q.z;return {x:(dx*Math.cos(a)-dz*Math.sin(a))/q.sx,z:(dx*Math.sin(a)+dz*Math.cos(a))/q.sz,yaw:yaw-a,pitch};}
export function portals(area,index=0){
 if(area==='hall')return [...lifts.map((l,i)=>({kind:'lift',label:'LIFT '+l.name,x:l.x,z:l.z,index:i})),{kind:'bridge',label:'BRIDGE LIFT',x:5,z:10,index:BRIDGE_LIFT}];
 if(area==='passage')return [{kind:'native',label:'TRANSIT / BRIDGE',x:BRIDGE_PORT.x,z:BRIDGE_PORT.z,normal:[0,1],halfWidth:BRIDGE_PORT.halfWidth},{kind:'bridge-lift',label:'CENTRAL HALL',x:-1.5,z:-2.92,side:true,normal:[-1,0],index:BRIDGE_LIFT}];
 if(area==='lift')return Object.entries(liftLayout(index).ends).map(([end,d])=>({...d,end,side:!!d.normal[0],kind:'lift-exit',label:end==='upper'?'CENTRAL HALL':index===BRIDGE_LIFT?'TRANSIT / BRIDGE':'DECK '+lifts[index].level,halfWidth:.6}));
 if(area==='corridor'){const l=lifts[index];return [{kind:'hall',label:'LIFT '+l.name,x:l.side*2.5,z:l.station,side:true,index},...cabins(index).map(c=>({...c,side:true,kind:'suite',label:'SUITE '+String(c.room).padStart(3,'0')}))];}
 return [{kind:'corridor',label:'CORRIDOR',x:0,z:4}];
}
export function approach(d,x,z){const n=d.normal||(d.side?[Math.sign(d.x),0]:[0,Math.sign(d.z)]),dx=d.x-x,dz=d.z-z;return {gap:dx*n[0]+dz*n[1],cross:Math.abs(dx*n[1]-dz*n[0])};}
export function doorApproach(d,x,z,q){const p=approach(d,x,z);return {gap:p.gap*(d.side?q.sx:q.sz),cross:p.cross*(d.side?q.sz:q.sx)};}
export function doorway(d,q){const n=d.normal||(d.side?[Math.sign(d.x),0]:[0,Math.sign(d.z)]),a=Math.PI/2+q.turn;return {...poseToShip(q,d),normal:[n[0]*Math.cos(a)+n[1]*Math.sin(a),n[1]*Math.cos(a)-n[0]*Math.sin(a)],halfWidth:d.halfWidth??.6};}
export const PASSAGE_OUTLINE=[[-1.5,-3.78],[4.06,-3.78],[4.06,-.85],[2.34,-.85],[2.34,-2.06],[-1.5,-2.06]];
export const PASSAGE_WALLS=[[-1.5,-3.78,4.06,-3.78],[4.06,-3.78,4.06,-.85],[2.34,-.85,2.34,-2.06],[2.34,-2.06,-1.5,-2.06],[-1.5,-3.78,-1.5,-3.52],[-1.5,-2.32,-1.5,-2.06]];
function segmentDistance(x,z,[ax,az,bx,bz]){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-t*dx,z-az-t*dz);}
export function canStep(area,x,z,index=0,room=0,lift=null){
 if(area==='passage'){const inside=(x>=2.34&&x<=4.06&&z>=-3.78&&z<=-.85)||(x>=-1.5&&x<=4.06&&z>=-3.78&&z<=-2.06);return inside&&PASSAGE_WALLS.every(s=>segmentDistance(x,z,s)>=CREW_RADIUS-1e-7);}
 const q=deckMetric(area,index,room||lifts[index]?.first,lift),[hx,hz]=area==='hall'?[13,10]:area==='corridor'?[2.5,40]:area==='suite'?[4,4]:[liftLayout(index).w/2,liftLayout(index).d/2];
 if(Math.abs(x)>hx+1e-7||Math.abs(z)>hz+1e-7)return false;
 for(const [axis,limit,scale] of [['x',hx,q.sx],['z',hz,q.sz]]){const v=axis==='x'?x:z;if((limit-Math.abs(v))*scale>=CREW_RADIUS)continue;if(!portals(area,index).some(d=>!!d.side===(axis==='x')&&Math.sign(d[axis])===Math.sign(v)&&doorApproach(d,x,z,q).cross<(d.halfWidth??.6)-CREW_RADIUS))return false;}
 if(area==='suite'){const px=x*q.sx,pz=z*q.sz,boxes=[[-.88,-.1,.76,2.0],[1.16,-.28,.28,1.48],[0,-1.14,.84,.28]];for(const [cx,cz,w,d] of boxes){const dx=Math.max(0,Math.abs(px-cx)-w/2),dz=Math.max(0,Math.abs(pz-cz)-d/2);if(Math.hypot(dx,dz)<CREW_RADIUS)return false;}}
 return true;
}
export function equip(m,room){if(!Number.isInteger(room)||room<1||room>100)return false;const used=Array.isArray(m.crewKits)?m.crewKits:[];if(used.includes(room))return false;m.crewKits=[...used,room];Object.assign(m.player,{suitPercent:100,helmetPercent:100,oxygenPercent:100,crewSuit:room});return true;}
function legacyStep(area,x,z){
 if(area==='hall')return Math.abs(x)<12.6&&Math.abs(z)<9.55;
 if(area==='corridor')return Math.abs(x)<2.08&&Math.abs(z)<39.55;
 return area==='suite'&&Math.abs(x)<3.48&&Math.abs(z)<3.56&&!(x<-1.8&&z<1.4)&&!(x>2.15&&z<1.6)&&z>-2.52;
}
export function recoverCrewPose(p){
 if(canStep(p.area,p.x,p.z,p.index,p.room,p.lift))return {...p};
 if(!legacyStep(p.area,p.x,p.z))return null;
 const q=deckMetric(p.area,p.index,p.room);
 // Only formerly valid version-one positions are adjusted, by <= 0.95 m,
 // in the same compartment. Invalid numbers/rooms never reach this search.
 for(let r=.025;r<=.951;r+=.025)for(let i=0;i<64;i++){
  const a=i*Math.PI/32,x=p.x+r*Math.cos(a)/q.sx,z=p.z+r*Math.sin(a)/q.sz;
  if(canStep(p.area,x,z,p.index,p.room))return {...p,x,z};
 }
 return null;
}
export function readCrewLocation(m){
 const p=m?.crewLocation;if(p?.version!==1||m.carrierVisit?.version!==1||m.carrierVisit.mode!=='carrier'||m.astraFlight?.active||m.player?.healthPercent<=0||m.spaceTravel?.phase!=='orbit')return null;
 const {area,index,room,x,z,yaw,pitch}=p;
 if(!['hall','corridor','suite','passage','lift'].includes(area)||!Number.isInteger(index)||index<0||index>(area==='lift'?4:3)||(['hall','passage'].includes(area)&&index!==0))return null;
 const first=lifts[index]?.first;if(!Number.isInteger(room)||(area==='suite'?room<first||room>=first+25:room!==0))return null;
 if(![x,z,yaw,pitch].every(Number.isFinite)||Math.abs(pitch)>1.28||(area==='lift'&&!validLiftState(p.lift)))return null;
 return recoverCrewPose({area,index,room,x,z,yaw,pitch,...(area==='lift'?{lift:{...p.lift}}:{})});
}
export function rememberCrewLocation(m,pose){if(!pose){delete m.crewLocation;return;}const {area,index,room,x,z,yaw,pitch,lift}=pose;m.crewLocation={version:1,area,index,room,x,z,yaw,pitch,...(area==='lift'?{lift:{...lift}}:{})};}
