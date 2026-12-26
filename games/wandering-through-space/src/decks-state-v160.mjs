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
