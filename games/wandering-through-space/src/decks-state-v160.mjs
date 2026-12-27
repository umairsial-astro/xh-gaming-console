// Crew decks are streamed one compartment at a time. The saved physical
// anchor remains in the main ship, even if a tab closes during a lift ride.
export const lifts=['A','B','C','D'].map((name,i)=>({
 name,x:i%2?10:-10,z:i<2?-10:10,first:1+i*25
}));
export function cabins(i){
 return Array.from({length:25},(_,j)=>({
  room:lifts[i].first+j,x:j%2?2.5:-2.5,z:36-Math.floor(j/2)*6
 }));
}
export function canStep(area,x,z){
 if(area==='hall')return Math.abs(x)<12.6&&Math.abs(z)<9.55;
 if(area==='corridor')return Math.abs(x)<2.08&&Math.abs(z)<39.55;
 return Math.abs(x)<3.48&&Math.abs(z)<3.56&&
  !(x<-1.8&&z<1.4)&&!(x>2.15&&z<1.6)&&z>-2.52;
}
export function equip(m,room){
 if(!Number.isInteger(room)||room<1||room>100)return false;
 const used=Array.isArray(m.crewKits)?m.crewKits:[];
 if(used.includes(room))return false;
 m.crewKits=[...used,room];
 Object.assign(m.player,{suitPercent:100,helmetPercent:100,oxygenPercent:100,crewSuit:room});
 return true;
}
export function transfer(m,garage){
 const s=m.carrierVisit;
 const yaw=garage?Math.atan2(-3.2,-2):-Math.PI/2;
 Object.assign(s,{x:garage?-33.4:11.2,z:garage?7.2:-1.73,yaw,pitch:garage?-.18:0});
 Object.assign(m.player,{yawRad:yaw,bodyYawRad:yaw,pitchRad:s.pitch,stance:'stand'});
}

// The deck pose is secondary to the native carrier visit. It never moves
// either parked vehicle or the physical boarding and return anchor.
export function readCrewLocation(m){
 const p=m?.crewLocation;
 if(p?.version!==1||m.carrierVisit?.version!==1||m.carrierVisit.mode!=='carrier'||
    m.astraFlight?.active||m.player?.healthPercent<=0||m.spaceTravel?.phase!=='orbit')return null;
 const {area,index,room,x,z,yaw,pitch}=p;
 if(!['hall','corridor','suite'].includes(area)||!Number.isInteger(index)||
    index<0||index>=lifts.length||(area==='hall'&&index!==0))return null;
 const first=lifts[index].first;
 if(!Number.isInteger(room)||(area==='suite'?room<first||room>=first+25:room!==0))return null;
 if(![x,z,yaw,pitch].every(Number.isFinite)||Math.abs(pitch)>1.28||!canStep(area,x,z))return null;
 return {area,index,room,x,z,yaw,pitch};
}

export function rememberCrewLocation(m,pose){
 if(!pose){delete m.crewLocation;return;}
 const {area,index,room,x,z,yaw,pitch}=pose;
 m.crewLocation={version:1,area,index,room,x,z,yaw,pitch};
}
