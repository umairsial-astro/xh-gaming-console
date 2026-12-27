import {settings,arrivalOffset,flightDuration,recordMotion} from './flight-plan-v166.mjs';
import {BODIES} from './cosmos-data-v160.mjs';
import {firstEncounter,bypass} from './flight-clearance-v163.mjs';
// Kilometres. Slipstream and station keeping are fictional game mechanics.
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),sub=(a,b)=>add(a,b,-1),len=a=>Math.hypot(...a);
const mul=(a,k)=>a.map(x=>x*k),zero=()=>[0,0,0];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function heading(f){const c=Math.cos(f.pitch);return [Math.sin(f.yaw)*c,Math.sin(f.pitch),-Math.cos(f.yaw)*c];}
export function point(f,v){if(len(v)<.01)return;f.yaw=Math.atan2(v[0],-v[2]);f.pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));}
export function startFlight(body,p){
 const offset=[0,0,body.radiusKm*3.8];
 return {position:add(p,offset),coveredKm:0,speed:0,warp:1,velocity:zero(),target:body.id,yaw:0,pitch:0,lock:body.id,offset,phase:'Station keeping'};
}
export function engage(f,body,p,options={}){
 const config=settings(options);
 if(!config.valid)return false;
 samples.delete(f);
 const delta=sub(p,f.position),approach=arrivalOffset(f.position,p,body.radiusKm,config.arrivalAltitudeKm),dist=len(add(delta,approach));
 f.target=body.id;f.lock=null;
 f.speed=config.speed;f.warp=config.warp;f.arrivalAltitudeKm=config.arrivalAltitudeKm;
 f.coveredKm=0;f.track=[f.position.slice()];
 f.route={start:f.position.slice(),approach,t:0,duration:Math.max(.001,flightDuration(dist,config))};
 f.phase='Ignition';point(f,delta);return true;
}
export function release(f){f.route=null;f.lock=null;f.boost=false;f.phase='Manual';}
// Previous centers stay out of saved slots, so reloads never sweep
// through an entire offline interval.
const samples=new WeakMap();

// A native pilot takes over in metres/second, using the current world position.
// Only the flight computer's own reverse manoeuvre uses a body-relative offset.
export function takeStationControl(f){
 release(f);
 f.velocity=zero();
 delete f.clearanceBody;
 samples.delete(f);
}
export function publishStationPose(m,f,epoch=Date.now()){
 if(!f?.position)return;
 m.astraWorldPose={frame:'heliocentric-ecliptic-km',positionKm:f.position.slice(),velocityKmS:f.velocity.slice(),target:f.target,phase:f.phase,coveredKm:f.coveredKm||0,epochMs:epoch,autopilot:!!f.route};
}

const solid=BODIES.filter(b=>!b.region);
const ease=t=>t*t*(3-2*t);
function stopAtBoundary(f,hit,get){
 const {body,normal}=hit;
 f.clearanceBody=f.target=f.lock=body.id;
 f.offset=mul(normal,body.radiusKm+1.25);
 f.position=add(get(body.id),f.offset);
 f.route=null;f.velocity=zero();f.boost=false;
 samples.delete(f);
 f.phase='Clearance hold';
 point(f,mul(normal,-1));
}

export function step(f,dt,get,keys){
 if(!(dt>0&&Number.isFinite(dt)))return;
 const h=k=>Number(keys.has(k)),yaw=h('KeyD')-h('KeyA'),pitch=h('ArrowUp')-h('ArrowDown'),throttle=h('KeyW')-h('KeyS');
 f.boost=false;
 if(yaw||pitch||throttle||h('Space'))release(f);
 if(f.lock){
  f.position=add(get(f.lock),f.offset);
  samples.delete(f);
  return;
 }
 const centers=new Map();
 for(const b of solid)centers.set(b.id,get(b.id));
 const samplesBefore=samples.get(f),previous=samplesBefore||centers;
 samples.set(f,centers);
 const now=id=>centers.get(id),before=id=>previous.get(id);
 const r=f.route,frame=f.clearanceBody;
 // When leaving a hold, reverse relative to the moving body. Otherwise
 // even slow orbital motion can overtake the first few thrust frames.
 let start=f.position,drift;
 if(frame&&centers.has(frame)){
  if(!samplesBefore)start=add(now(frame),f.offset);
  drift=sub(now(frame),before(frame));
  if(r)delete f.clearanceBody;
 }
 let next,arrival=false;
 if(r){
  const limit=f.speed*f.warp;
  const t0=r.t/r.duration;
  r.t=Math.min(r.duration,r.t+dt);
  const t=r.t/r.duration,goal=get(f.target),end=add(goal,r.approach);
  // Replan from the actual pose, so a diversion cannot snap back to
  // the previous straight line.
  const fraction=t===1?1:clamp((ease(t)-ease(t0))/Math.max(1e-15,1-ease(t0)),0,1);
  let obstruction=firstEncounter(start,end,solid,now);
  // A moving or invalid arrival point may lie inside a guard. In that
  // case let the swept stop intercept the approach rather than orbit forever.
  if(obstruction){
   const b=obstruction.body;
   if(len(sub(end,now(b.id)))<=b.radiusKm+1)obstruction=null;
  }
  if(obstruction){
   // A diversion around a planet can itself cross a nearby moon.
   // Bound the search and leave any unresolved conflict to the stop.
   let b=obstruction.body,via=end;
   for(let turn=0;turn<4;turn++){
    b=obstruction.body;
    via=bypass(start,via,now(b.id),b.radiusKm+1);
    obstruction=firstEncounter(start,via,solid,now);
    if(!obstruction)break;
   }
   const leg=sub(via,start),first=len(leg);
   r.via=via;
   const budget=limit?dt*limit:fraction*(first+len(sub(end,via)));
   next=add(start,leg,Math.min(1,budget/Math.max(first,1e-9)));
   // Do not skip a turn in one long frame.
   if(!limit&&t===1)r.t=r.duration-Math.min(.1,dt);
   f.phase='Avoiding '+b.name;point(f,leg);
  }else{
   delete r.via;
   const leg=sub(end,start),remaining=len(leg);
   arrival=limit?remaining<=limit*dt:t===1;
   next=arrival?end:add(start,leg,limit?limit*dt/remaining:fraction);
   f.phase=limit?'Cruise':t<.5?'Boost':'Retro burn';
   point(f,sub(goal,next));
  }
  if(limit&&!arrival){
   // Re-estimate against the current moving endpoint. A detour or a
   // receding target must never trigger a final jump above the set speed.
   const remaining=r.via?len(sub(next,r.via))+len(sub(end,r.via)):len(sub(end,next));
   r.duration=r.t+Math.max(.001,remaining/limit);
  }
  f.velocity=mul(sub(next,start),1/dt);f.boost=true;
 }else{
  f.yaw+=yaw*dt*1.35;f.pitch=clamp(f.pitch+pitch*dt*1.1,-Math.PI/2,Math.PI/2);
  if(h('Space')){f.velocity=mul(f.velocity,Math.exp(-12*dt));if(len(f.velocity)<.1)f.velocity=zero();f.phase='Braking';}
  else if(throttle){
   const scale=h('ShiftLeft')?Math.max(300,len(sub(get(f.target),start))*.08):90;
   f.velocity=add(f.velocity,heading(f),throttle*dt*scale);f.boost=true;f.phase=throttle>0?'Thrust':'Reverse';
  }else f.phase='Manual coast';
  next=add(start,f.velocity,dt);
  if(drift){
   next=add(next,drift);
   f.offset=sub(next,now(frame));
   if(len(f.offset)>solid.find(b=>b.id===frame).radiusKm+100){
    f.velocity=add(f.velocity,drift,1/dt);
    delete f.clearanceBody;
   }
  }
 }
 // Check each proposed motion including diversions against moving centers.
 // Braking here is a fictional assist, not a physical impact model.
 const hit=firstEncounter(start,next,solid,now,before);
 if(hit){stopAtBoundary(f,hit,now);recordMotion(f,start,f.position);return;}
 recordMotion(f,start,next);
 f.position=next;
 if(arrival){
  f.lock=f.target;f.offset=r.approach;f.route=null;f.velocity=zero();
  f.boost=false;f.phase='Station keeping';
 }
}
export function contacts(f,bodies,get){
 return bodies.map(body=>{const delta=sub(get(body.id),f.position);return {body,delta,range:len(delta)};}).sort((a,b)=>a.range-b.range);
}
export function validFlight(f,lookup){
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const r=f?.route;
 if(!settings(f).valid||f?.speed!=null&&typeof f.speed!=='number'||f?.warp!=null&&typeof f.warp!=='number')return false;
 if(f?.coveredKm!=null&&!(Number.isFinite(f.coveredKm)&&f.coveredKm>=0))return false;
 if(f?.track!=null&&!(Array.isArray(f.track)&&f.track.length>=1&&f.track.length<=64&&f.track.every(vector)))return false;
 if(r?.via!=null&&!vector(r.via))return false;
 return !!(f&&lookup(f.target)&&vector(f.position)&&vector(f.velocity)&&Number.isFinite(f.pitch)&&Number.isFinite(f.yaw)
 &&(!f.clearanceBody||(solid.some(b=>b.id===f.clearanceBody)&&vector(f.offset)))
 &&(!f.lock||(lookup(f.lock)&&vector(f.offset)))&&(!r||(!f.lock&&vector(r.start)&&vector(r.approach)&&Number.isFinite(r.duration)&&Number.isFinite(r.t)&&r.duration>=(f.speed ? .001 : f.warp>1 ? .15 : 4)&&r.duration<=(f.speed?1e15:32)&&r.t>=0&&r.t<r.duration)));
}
