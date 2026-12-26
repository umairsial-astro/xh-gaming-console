// Kilometres. Slipstream and station keeping are fictional game mechanics.
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),sub=(a,b)=>add(a,b,-1),len=a=>Math.hypot(...a);
const mul=(a,k)=>a.map(x=>x*k),zero=()=>[0,0,0],unit=a=>len(a)>0?mul(a,1/len(a)):[0,0,-1];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function heading(f){const c=Math.cos(f.pitch);return [Math.sin(f.yaw)*c,Math.sin(f.pitch),-Math.cos(f.yaw)*c];}
export function point(f,v){if(len(v)<.01)return;f.yaw=Math.atan2(v[0],-v[2]);f.pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));}
export function startFlight(body,p){
 const offset=[0,0,body.radiusKm*3.8];
 return {position:add(p,offset),velocity:zero(),target:body.id,yaw:0,pitch:0,lock:body.id,offset,phase:'Station keeping'};
}
export function engage(f,body,p){
 const delta=sub(p,f.position),approach=mul(unit(delta),-body.radiusKm*3.8),dist=len(add(delta,approach));
 f.target=body.id;f.lock=null;
 f.route={start:f.position.slice(),approach,t:0,duration:clamp(4+2*Math.log10(1+dist/1000),4,32)};
 f.phase='Ignition';point(f,delta);
}
export function release(f){f.route=null;f.lock=null;f.boost=false;f.phase='Manual';}
export function step(f,dt,get,keys){
 const h=(k)=>Number(keys.has(k)),yaw=h('KeyD')-h('KeyA'),pitch=h('ArrowUp')-h('ArrowDown'),throttle=h('KeyW')-h('KeyS');
 f.boost=false;
 if(yaw||pitch||throttle||h('Space'))release(f);
 const r=f.route;
 if(r){
  r.t=Math.min(r.duration,r.t+dt);
  const t=r.t/r.duration,s=t*t*(3-2*t),p=get(f.target),end=add(p,r.approach);
  const next=add(end,sub(r.start,end),1-s);
  f.velocity=mul(sub(next,f.position),1/dt);
  f.position=next;point(f,sub(p,next));f.boost=true;
  f.phase=t<.5?'Boost':'Retro burn';
  if(t>=1){f.lock=f.target;f.offset=r.approach;f.route=null;f.velocity=zero();f.boost=false;f.phase='Station keeping';}
 }else if(f.lock){
  f.position=add(get(f.lock),f.offset);
 }else{
  f.yaw+=yaw*dt*1.35;f.pitch=clamp(f.pitch+pitch*dt*1.1,-Math.PI/2,Math.PI/2);
  if(h('Space')){f.velocity=mul(f.velocity,Math.exp(-12*dt));if(len(f.velocity)<.1)f.velocity=zero();f.phase='Braking';}
  else if(throttle){
   const scale=h('ShiftLeft')?Math.max(300,len(sub(get(f.target),f.position))*.08):90;
   f.velocity=add(f.velocity,heading(f),throttle*dt*scale);f.boost=true;f.phase=throttle>0?'Thrust':'Reverse';
  }else f.phase='Manual coast';
  f.position=add(f.position,f.velocity,dt);
 }
}
export function contacts(f,bodies,get){
 return bodies.map(body=>{const delta=sub(get(body.id),f.position);return {body,delta,range:len(delta)};}).sort((a,b)=>a.range-b.range);
}
export function validFlight(f,lookup){
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const r=f?.route;
 return !!(f&&lookup(f.target)&&vector(f.position)&&vector(f.velocity)&&Number.isFinite(f.pitch)&&Number.isFinite(f.yaw)
 &&(!f.lock||(lookup(f.lock)&&vector(f.offset)))&&(!r||(!f.lock&&vector(r.start)&&vector(r.approach)&&Number.isFinite(r.duration)&&Number.isFinite(r.t)&&r.duration>=4&&r.duration<=32&&r.t>=0&&r.t<r.duration)));
}
