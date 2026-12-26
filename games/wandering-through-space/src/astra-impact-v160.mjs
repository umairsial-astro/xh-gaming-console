// Fictional game masses in kg, normal impulse for an inelastic contact.
// The local pilot controller resumes damping after the instant of collision.
export const shipMass=18000, carrierMass=2.4e7;
export function impulse(a,b,n){
 const speed=Math.max(0,a.reduce((v,x,i)=>v+(x-b[i])*n[i],0));
 const j=speed/(1/shipMass+1/carrierMass);
 return {a:a.map((x,i)=>x-j*n[i]/shipMass),b:b.map((x,i)=>x+j*n[i]/carrierMass),heat:.5*j*speed,speed};
}
export function recoil(m,dt){
 const c=m.astraFlight,v=c?.recoil;
 if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))return;
 const decay=Math.exp(-dt*2);
 for(let i=0;i<3;i++){c.positionM[i]+=v[i]*(1-decay)/2;v[i]*=decay;}
 if(Math.hypot(...v)<.0001)delete c.recoil;
}
export function impact(m,hit){
 const q=m.manualSpace;
 if(hit.recovered){q.velocityGameMps=[0,0,0];return;}
 const yaw=m.astraFlight?.yaw||0,cos=Math.cos(yaw),sin=Math.sin(yaw);
 const n=[[cos,0,-sin],[0,1,0],[sin,0,cos]][hit.axis].map(x=>-hit.sign*x);
 const c=m.astraFlight??={version:1,active:false,positionM:[0,120300,2000],anchorXZ:[m.spaceTravel.anchor.x,m.spaceTravel.anchor.z],yaw:0,velocityGameMps:[0,0,0]};
 const result=impulse(q.velocityGameMps,c.recoil||[0,0,0],n);
 q.velocityGameMps=result.a;c.recoil=result.b;
 if(result.speed>32&&(!q.burst||q.burst.age>.6)){
  q.burst={age:0,center:q.positionM.map((x,i)=>x+7.7*n[i]),heat:result.heat};
 }
}
