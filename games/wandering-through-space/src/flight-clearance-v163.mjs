// Fictional game boundary in km around catalog reference spheres. Sampled
// survey regions have no solid surface. Motion between samples is linear.
const difference=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length=v=>Math.sqrt(dot(v,v));
const scale=(v,k)=>v.map(x=>x*k);
const unit=v=>length(v)>0?scale(v,1/length(v)):[0,0,1];
const add=(a,b)=>a.map((x,i)=>x+b[i]);

export function firstEncounter(start,end,bodies,get,previousGet=get){
 let hit=null;
 for(const body of bodies){
  if(body.region)continue;
  const center=get(body.id);
  const a=difference(start,previousGet===get?center:previousGet(body.id));
  const b=difference(end,center);
  const radius=body.radiusKm+1;
  if((a[0]>radius&&b[0]>radius)||(a[0]<-radius&&b[0]<-radius)||
     (a[1]>radius&&b[1]>radius)||(a[1]<-radius&&b[1]<-radius)||
     (a[2]>radius&&b[2]>radius)||(a[2]<-radius&&b[2]<-radius))continue;
  if(dot(a,a)<radius*radius){
   // Recover a legacy overlapping pose on the side it came from.
   return {body,t:0,normal:unit(a)};
  }
  const delta=difference(b,a),distance=length(delta);
  if(!distance||dot(a,delta)>=0)continue;
  // Project from the closer endpoint, retaining the small perpendicular
  // distance even when the full chord is many light years long.
  const dir=scale(delta,1/distance);
  const base=dot(a,a)<=dot(b,b)?a:b;
  const lateral=difference(base,scale(dir,dot(base,dir)));
  const chord2=radius*radius-dot(lateral,lateral);
  if(chord2<=0)continue;
  const half=Math.sqrt(chord2);
  const entry=-dot(a,dir)-half;
  if(entry>distance)continue;
  const t=Math.max(0,entry/distance);
  if(!hit||t<hit.t)hit={body,t,normal:unit(difference(lateral,scale(dir,half)))};
 }
 return hit;
}

// Pick a point on the near side of the angular bisector. Opposite radii
// have no unique bisector, so choose a stable perpendicular in that case.
export function bypass(start,end,center,radius){
 const a=unit(difference(start,center)),b=unit(difference(end,center));
 let side=add(a,b);
 if(length(side)<1e-6)side=Math.abs(a[0])<.8?[0,-a[2],a[1]]:[-a[1],a[0],0];
 // Keep an outward component even when departing from a clearance stop.
 const d=length(difference(start,center));
 const bias=Math.max(0,1.4-d/radius);
 return add(center,scale(unit(add(unit(side),scale(a,2*bias))),radius*2.5));
}
