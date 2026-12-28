// Read-only presentation of accepted fictional game movement. Source celestial
// centres and mean reference radii are science data; this is not spacecraft
// navigation. Per-tab counters are deliberately not serialized or replayed.
const readings=new WeakMap(),finite=n=>Number.isFinite(n),vector=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const num=(n,d=2)=>finite(n)?n.toLocaleString('en-US',{maximumFractionDigits:d}):'—';
// Saved routes store speed and warp, not a separate demo-mode flag.
// Auto or a multiplied rate is deliberate fictional distance compression.
export const isCompressedGameCourse=f=>!!f?.route&&(f.speed===0||f.warp>1);
export function noteAcceptedGameMotion(f,distanceKm,seconds,mode){
 if(!f||!finite(distanceKm)||distanceKm<0||!finite(seconds)||seconds<=0||!['manual','autopilot'].includes(mode))return;
 let r=readings.get(f);if(!r){r={manual:{km:0,seconds:0},autopilot:{km:0,seconds:0},last:null};readings.set(f,r);}
 r[mode].km+=distanceKm;r[mode].seconds+=seconds;r.last={km:distanceKm,seconds,mode,compressed:mode==='autopilot'&&(f.speed===0||f.warp>1)};
}
export function gameFlightMeasurements(f,body,centre,plan){
 const xyz=vector(f?.position)?f.position.slice():null,r=readings.get(f),range=xyz&&vector(centre)?Math.hypot(...xyz.map((x,i)=>x-centre[i])):null;
 const radius=body&&!body.region&&finite(body.radiusKm)&&body.radiusKm>0?body.radiusKm:null;
 const speed=vector(f?.velocity)?Math.hypot(...f.velocity):null;
 // Game route speed is input, not measurement; direct game-space pace only.
 const rate=plan?.valid&&finite(plan.limitKms)&&plan.limitKms>0?plan.limitKms:null;
 const ideal=rate&&finite(plan?.remainingKm)?plan.remainingKm/rate:null;
 return {xyz,centre:vector(centre)?centre.slice():null,bodyName:body?.name||null,range,radius,relativeRadius:radius!==null&&range!==null?range-radius:null,speed,
  compressedCourse:isCompressedGameCourse(f),acceptedCompressed:r?.last?.compressed===true,accepted:r?.last?r.last.km/r.last.seconds:null,manual:{...(r?.manual||{km:0,seconds:0})},autopilot:{...(r?.autopilot||{km:0,seconds:0})},rate,ideal,planRemainingKm:finite(plan?.remainingKm)?plan.remainingKm:null,covered:finite(f?.coveredKm)?f.coveredKm:null};
}
export function gameMeasurementLines(m,{etaLabel,directEstimate=false}={}){
 const kilometers=n=>num(n,3)+' km', speed=n=>num(n,6)+' km/s',duration=n=>!finite(n)||n<0?'—':(n>0&&n<.000001?n.toExponential(4):num(n,6))+' s'+(n>=60&&etaLabel?' (≈ '+etaLabel(n)+')':'');
 return [
  'Game observer XYZ · heliocentric ecliptic km: '+(m.xyz?m.xyz.map(n=>num(n,3)).join(' / '):'—'),
  (m.bodyName||'Selected body')+' centre XYZ · km: '+(m.centre?m.centre.map(n=>num(n,3)).join(' / '):'—'),
  'Selected centre range: '+kilometers(m.range),
  m.radius===null?'Mean-radius reference: not defined for this region': 'Mean-radius reference offset: '+kilometers(m.relativeRadius)+' (centre range − '+kilometers(m.radius)+'; not terrain altitude)',
  m.compressedCourse?'Current fictional compressed demo rate: '+num(m.speed,6)+' game km/s (not physical craft speed)':'Current game speed: '+speed(m.speed)+(m.speed===null?'':' · '+num(m.speed*1000,3)+' m/s'),
  'Last accepted game step: '+(m.accepted===null?'—':m.acceptedCompressed?num(m.accepted,6)+' game km/s average · fictional compressed demo':speed(m.accepted)+' average'),
  'Recorded course distance: '+kilometers(m.covered)+' (since last course engagement)',
  'This session · manual: '+kilometers(m.manual.km)+' / '+num(m.manual.seconds,3)+' s',
  'This session · autopilot: '+kilometers(m.autopilot.km)+' / '+num(m.autopilot.seconds,3)+' s',
  m.rate===null?'Constant-speed calculation: not available for Auto or invalid pace':'Game pace check: '+kilometers(m.planRemainingKm??(m.ideal===null?null:m.ideal*m.rate))+' ÷ '+speed(m.rate)+' = '+duration(m.ideal)+' at constant speed; '+(directEstimate?'direct estimate excludes game obstacle detours.':'planned route ETA shown separately.'),
  'Coordinates use the selected game catalogue epoch. Motion, speeds and pace are simulated; session time counts accepted flight steps only.'
 ];
}
