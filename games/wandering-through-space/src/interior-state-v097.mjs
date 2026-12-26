// Fictional crew spaces, in metres. Their layouts are gameplay geometry, not
// engineering specifications. Navigation and rendering share these footprints.
import {ENV,SITES,terrainHeight,roverSite,shipSite,distance} from './surface-physics-v097-core.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d;
export const CABINS=Object.freeze({
 hab:{name:'Habitat / Field Station 01',width:3.15,length:5.30,height:2.32,entry:[0,1.86],hatch:[0,2.43],air:2*ENV.solarDaySeconds,
  racks:[{id:'oxygen',name:'Suit oxygen station',x:-1.22,z:-1.58,w:.64,d:1.08},{id:'water',name:'Water dispenser',x:1.23,z:-1.62,w:.63,d:.88},{id:'food',name:'Galley supplies',x:1.22,z:-.47,w:.65,d:.95},{id:'rest',name:'Crew sleeping berth',x:-1.09,z:.55,w:.91,d:1.82},{id:'science',name:'Environmental survey console',x:0,z:-2.37,w:1.5,d:.44}]},
 ship:{name:'Surveyor / Crew cabin',width:3.38,length:3.55,height:2.42,entry:[0,1.10],hatch:[0,1.62],air:4*3600,
  racks:[{id:'ship-oxygen',name:'Emergency suit oxygen',x:-1.30,z:-.43,w:.62,d:.87},{id:'ship-locker',name:'Emergency stores',x:1.30,z:-.31,w:.62,d:.83},{id:'diagnostics',name:'Flight status console',x:0,z:-1.52,w:1.75,d:.40},{id:'seat-l',name:'Pilot seating',x:-.96,z:.89,w:.62,d:.60},{id:'seat-r',name:'Mission seating',x:.96,z:.89,w:.62,d:.60}]}
});
const defaults=(kind)=>({airSeconds:CABINS[kind].air,powerPercent:100,waterL:kind==='hab'?12:2,meals:kind==='hab'?8:2,spares:kind==='ship'?2:0,oxygenSeconds:kind==='ship'?3*3600:0});
export function initCabins(m){
 const s=m.surface;
 s.cabins??={};for(const k of ['hab','ship']){const d=defaults(k),v=s.cabins[k]||{};s.cabins[k]={airSeconds:clamp(finite(v.airSeconds,d.airSeconds),0,d.airSeconds),powerPercent:clamp(finite(v.powerPercent,100),0,100),waterL:clamp(finite(v.waterL,d.waterL),0,d.waterL),meals:clamp(Math.floor(finite(v.meals,d.meals)),0,d.meals),spares:clamp(Math.floor(finite(v.spares,d.spares)),0,d.spares),oxygenSeconds:clamp(finite(v.oxygenSeconds,d.oxygenSeconds),0,d.oxygenSeconds)};}
 const c=s.interior;
 if(!c||!CABINS[c.kind]||c.kind==='hab'&&!s.habDeployed||s.rover?.driving){s.interior=null;return null;}
 c.x=finite(c.x,CABINS[c.kind].entry[0]);c.z=finite(c.z,CABINS[c.kind].entry[1]);if(!canWalk(c.kind,c.x,c.z)){[c.x,c.z]=CABINS[c.kind].entry;}return c;
}
export function canWalk(kind,x,z,pad=.28){const c=CABINS[kind];if(!c||Math.abs(x)>c.width/2-pad||Math.abs(z)>c.length/2-pad)return false;return !c.racks.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad);}
export function entryTarget(m){
 const p=m.player.positionM,s=m.surface;if(s.rover?.driving)return null;
 const [x,,z]=p;
 // Exterior hatch directions match the models: sourced Surveyor starboard crew access, habitat +X.
 const q=shipSite(m),dx=x-q.x,dz=z-q.z,a=q.yaw,localX=dx*Math.cos(a)-dz*Math.sin(a),localZ=dx*Math.sin(a)+dz*Math.cos(a);if(localX>3.10&&localX<4.85&&Math.abs(localZ-.25)<1.65)return 'ship-enter';
 if(s.habDeployed&&Math.abs(z-SITES.hab.z)<1.75&&x>SITES.hab.x+3.6&&x<SITES.hab.x+6.4)return 'hab-enter';
 return null;
}
export function enterCabin(m,kind){
 if(!CABINS[kind]||kind==='hab'&&!m.surface.habDeployed||m.surface.rover?.driving)return false;
 initCabins(m);const [x,z]=CABINS[kind].entry;m.surface.interior={kind,x,z};m.player.yawRad=0;m.player.pitchRad=0;m.phase='surface';return true;
}
export function exitCabin(m){
 const c=m.surface.interior;if(!c)return false;const site=c.kind==='ship'?shipSite(m):SITES[c.kind],r=roverSite(m);
 const point=(x,z)=>[site.x+x*Math.cos(site.yaw)+z*Math.sin(site.yaw),site.z-x*Math.sin(site.yaw)+z*Math.cos(site.yaw)];const candidates=c.kind==='ship'?[point(3.45,.25),point(3.7,-.7),point(3.7,1.2)]:[[site.x+4.65,site.z],[site.x+4.45,site.z-1.4],[site.x+4.45,site.z+1.4]];
 const q=candidates.find(([x,z])=>Math.hypot(x-r.x,z-r.z)>r.r+.5&&Math.abs(x)<ENV.extentM-2&&Math.abs(z)<ENV.extentM-2);if(!q)return false;
 m.player.positionM=[q[0],terrainHeight(...q),q[1]];m.player.yawRad=c.kind==='ship'?-Math.PI/2+site.yaw:-Math.PI/2;m.player.pitchRad=0;m.surface.interior=null;return true;
}
export function cabinTarget(m){
 const c=m.surface.interior;if(!c)return null;const def=CABINS[c.kind];
 const hd=Math.hypot(c.x-def.hatch[0],c.z-def.hatch[1]);if(hd<.86)return 'cabin-exit';
 // Select by distance to the actual accessible equipment face.
 const a=def.racks.filter(r=>r.id!=='seat-r').map(r=>({id:r.id,d:Math.hypot(Math.max(0,Math.abs(c.x-r.x)-r.w/2),Math.max(0,Math.abs(c.z-r.z)-r.d/2))})).filter(r=>r.d<.68).sort((a,b)=>a.d-b.d);
 return a[0]?.id==='seat-l'?'pilot':a[0]?.id??null;
}
export function stepCabin(m,input,dt){
 const s=m.surface,c=s.interior,p=m.player;if(!c||!Number.isFinite(dt)||dt<=0||dt>.1||p.healthPercent<=0)return;
 let f=clamp(finite(input.forward,0),-1,1),r=clamp(finite(input.right,0),-1,1),n=Math.hypot(f,r);if(n>1){f/=n;r/=n;}
 const speed=1.10,dx=(r*Math.cos(p.yawRad)-f*Math.sin(p.yawRad))*speed*dt,dz=(-f*Math.cos(p.yawRad)-r*Math.sin(p.yawRad))*speed*dt;
 if(canWalk(c.kind,c.x+dx,c.z))c.x+=dx;if(canWalk(c.kind,c.x,c.z+dz))c.z+=dz;
 advanceCabin(m,ENV.playClockRate*dt);
}
function advanceCabin(m,seconds){
 const c=m.surface.interior,res=m.surface.cabins[c.kind],p=m.player;
 m.elapsedSimulationSeconds+=seconds;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 const air=res.powerPercent>0?Math.min(res.airSeconds,seconds):0;res.airSeconds-=air;res.powerPercent=clamp(res.powerPercent-seconds/(CABINS[c.kind].air*1.25)*100,0,100);
 if(seconds>air){p.oxygenPercent=clamp(p.oxygenPercent-(seconds-air)/ENV.oxygenEVASeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-(seconds-air)/180*100,0,100);}
}
export function cabinAction(m,id,wx){
 const s=m.surface,c=s.interior,p=m.player,res=s.cabins[c.kind];
 if(id==='cabin-exit')return exitCabin(m)?'Airlock cycle complete · outside':'Airlock exit blocked by a parked rover';
 if(id==='oxygen'||id==='ship-oxygen'){const pool=id==='oxygen'?s:res,key=id==='oxygen'?'oxygenReserveSeconds':'oxygenSeconds',take=Math.min(pool[key],(100-p.oxygenPercent)*ENV.oxygenEVASeconds/100);pool[key]-=take;p.oxygenPercent=clamp(p.oxygenPercent+take/ENV.oxygenEVASeconds*100,0,100);return take>.01?'Suit replenished from finite reserve':'No refill needed or reserve empty';}
 if(id==='water'){if(res.waterL<.25)return 'Water supply depleted';res.waterL-=.25;p.healthPercent=clamp(p.healthPercent+2,0,100);return 'Water ration consumed · '+res.waterL.toFixed(2)+' L remaining';}
 if(id==='food'){if(res.meals<1)return 'Food supplies depleted';res.meals-=1;p.healthPercent=clamp(p.healthPercent+4,0,100);return 'Meal ration consumed · '+res.meals+' remaining';}
 if(id==='rest'){if(res.airSeconds<3600||res.powerPercent<=0)return 'Not enough cabin life support to rest';advanceCabin(m,3600);p.healthPercent=clamp(p.healthPercent+12,0,100);return 'Rested one simulation hour';}
 if(id==='science')return 'Survey log · '+(wx?.weather??'Unknown')+' · '+Math.round(wx?.pressurePa??ENV.pressurePa)+' Pa';
 if(id==='diagnostics')return 'Surveyor integrity '+Math.round(m.vehicle.conditionPercent)+'% · grounded';
 if(id==='ship-locker'){if(res.spares<1)return 'Emergency service packs exhausted';if(m.vehicle.conditionPercent>=100)return 'No repair required';res.spares--;m.vehicle.conditionPercent=clamp(m.vehicle.conditionPercent+12,0,100);return 'Fictional maintenance pack applied · integrity '+Math.round(m.vehicle.conditionPercent)+'%';}
 return '';
}
