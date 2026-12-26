// Surveyor is a fictional civilian exploration craft. This is accessible
// arcade-style local hover gameplay, not real rocket propulsion, flight control
// engineering, atmospheric-entry or orbital simulation.
import {ENV,SITES,shipSite,roverSite,terrainHeight} from './surface-physics-v099-core.mjs';
import {enterCabin} from './interior-state-v099.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d,wrap=x=>((x+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
export const FLIGHT_LIMITS=Object.freeze({ceilingM:68,edgeBufferM:8,horizontalGameMps:7,verticalGameMps:4.5});
export function initFlight(m){
 if(!m.surface)return null;const s=m.surface,old=s.flight||{},lim=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;
 const f={x:clamp(finite(old.x,SITES.ship.x),-lim,lim),z:clamp(finite(old.z,SITES.ship.z),-lim,lim),heading:wrap(finite(old.heading,.14)),altitudeM:clamp(finite(old.altitudeM,0),0,FLIGHT_LIMITS.ceilingM),energyPercent:clamp(finite(old.energyPercent,100),0,100),piloting:old.piloting===true,landing:old.landing===true,speedMps:0,climbMps:0};
 if(!f.piloting){f.altitudeM=0;f.landing=false;}else{s.interior=null;if(s.rover)s.rover.driving=false;}
 s.flight=f;return f;
}
export function clearLanding(m,x,z){
 const margin=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;if(Math.abs(x)>margin||Math.abs(z)>margin)return false;
 const r=roverSite(m),checks=[r];if(!m.surface.kitRecovered)checks.push(SITES.kit);if(m.surface.habDeployed)checks.push(SITES.hab);
 if(checks.some(o=>Math.hypot(x-o.x,z-o.z)<SITES.ship.r+o.r+.8))return false;
 // The game prefers relatively flat terrain for stable placement, not a real
 // operational landing criterion; evaluate the same heightfield as rendering.
 const samples=[terrainHeight(x,z),terrainHeight(x+3,z),terrainHeight(x-3,z),terrainHeight(x,z+3),terrainHeight(x,z-3)];return Math.max(...samples)-Math.min(...samples)<2.2;
}
export function beginFlight(m){
 const f=m.surface.flight;if(!f||m.surface.interior?.kind!=='ship'||f.energyPercent<=0)return false;
 f.piloting=true;f.landing=false;f.speedMps=0;f.climbMps=0;m.surface.interior=null;m.player.yawRad=wrap(f.heading+Math.PI);m.player.pitchRad=0;m.player.positionM=[f.x,terrainHeight(f.x,f.z),f.z];return true;
}
export function finishFlight(m){const f=m.surface.flight;if(!f.piloting||f.altitudeM>.01)return false;f.piloting=false;f.landing=false;f.speedMps=f.climbMps=0;m.player.positionM=[f.x,terrainHeight(f.x,f.z),f.z];return enterCabin(m,'ship');}
export function flightAction(m){
 const f=m.surface.flight;if(!f.piloting)return '';
 if(f.altitudeM<=.01){finishFlight(m);return 'Surveyor parked · crew cabin';}
 if(f.landing){f.landing=false;return 'Landing cancelled · manual flight';}
 if(!clearLanding(m,f.x,f.z))return 'Landing site obstructed · move to clear ground';
 f.landing=true;return 'Landing requested · descend to clear ground';
}
export function stepFlight(m,input,dt){
 const f=m.surface.flight,p=m.player;if(!f?.piloting||!Number.isFinite(dt)||dt<=0||dt>.1||p.healthPercent<=0)return;
 let x=clamp(finite(input.right,0),-1,1),z=clamp(finite(input.forward,0),-1,1),n=Math.hypot(x,z);if(n>1){x/=n;z/=n;}const gameDt=ENV.playClockRate*dt;
 if(f.energyPercent<=0&&clearLanding(m,f.x,f.z))f.landing=true;
 const asc=input.jump?1:0,desc=input.sprint?1:0,oldAlt=f.altitudeM,vertical=f.landing?-1:asc-desc;
 const nextAlt=clamp(oldAlt+vertical*FLIGHT_LIMITS.verticalGameMps*dt,0,FLIGHT_LIMITS.ceilingM);
 if(nextAlt>=oldAlt||nextAlt>.15||clearLanding(m,f.x,f.z))f.altitudeM=nextAlt;else f.altitudeM=.15;
 if(f.altitudeM>1.5&&!f.landing&&f.energyPercent>0){
  const step=FLIGHT_LIMITS.horizontalGameMps*dt,dx=(x*Math.cos(p.yawRad)-z*Math.sin(p.yawRad))*step,dz=(-z*Math.cos(p.yawRad)-x*Math.sin(p.yawRad))*step,lim=ENV.extentM-FLIGHT_LIMITS.edgeBufferM;
  let nx=clamp(f.x+dx,-lim,lim),nz=clamp(f.z+dz,-lim,lim);
  if(f.altitudeM>8||clearLanding(m,nx,nz)){f.speedMps=Math.hypot(nx-f.x,nz-f.z)/dt;f.x=nx;f.z=nz;}else f.speedMps=0;
  f.heading=wrap(p.yawRad+Math.PI);
 }else f.speedMps=0;
 f.climbMps=(f.altitudeM-oldAlt)/dt;p.positionM=[f.x,terrainHeight(f.x,f.z)+f.altitudeM,f.z];m.elapsedSimulationSeconds+=gameDt;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 if(f.altitudeM>0||oldAlt>0)f.energyPercent=clamp(f.energyPercent-gameDt*(.00015+.00013*n+.00018*asc),0,100);
 const res=m.surface.cabins.ship,air=res.powerPercent>0?Math.min(res.airSeconds,gameDt):0;res.airSeconds-=air;res.powerPercent=clamp(res.powerPercent-gameDt/(4*3600*1.25)*100,0,100);
 if(gameDt>air){p.oxygenPercent=clamp(p.oxygenPercent-(gameDt-air)/ENV.oxygenEVASeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-(gameDt-air)/180*100,0,100);}
 if(f.landing&&f.altitudeM<=.001)finishFlight(m);
}
