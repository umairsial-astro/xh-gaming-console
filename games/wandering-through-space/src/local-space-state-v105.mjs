// Civilian game transition only. All dynamics, duration and energy costs are
// fictional game abstractions. This is not a real launch/orbit/entry model.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(v,d)=>Number.isFinite(v)?v:d;
const wrap=x=>((x+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const phases=['ascent','orbit','descent'];
export const LOCAL_SPACE=Object.freeze({worldId:'unknown-world-01',bodyRadiusM:3400000,solarDaySeconds:91200,
 stagingAltitudeM:180000,clockRate:30,ascentRealSeconds:15,descentRealSeconds:14,
 launchEnergyCost:4,returnEnergyCost:4,orbitReservePercent:6,minLaunchAltitudeM:1.5,minAirSeconds:900,
 // This is a readable animation speed rather than actual orbit sampling.
 orbitVisualRadPerSec:.065,orbitEnergyPerRealSec:.018,oxygenReserveSeconds:21600});
export function isLocalSpace(m){return m?.spaceTravel?.version===1&&phases.includes(m.spaceTravel.phase);}
const validAnchor=a=>a&&[a.x,a.z,a.altitudeM,a.heading,a.playerYaw,a.playerPitch].every(Number.isFinite)&&a.altitudeM>=LOCAL_SPACE.minLaunchAltitudeM;
const flight=m=>m?.surface?.flight;
const air=m=>m?.surface?.cabins?.ship;
export function restoreLocalSpace(m,{extentM=Infinity,ceilingM=170}={}){
 if(!m)return null;
 const old=m.spaceTravel;
 if(!isLocalSpace(m))return null;
 const a=old.anchor,f=flight(m);
 if(!validAnchor(a)||Math.abs(a.x)>extentM||Math.abs(a.z)>extentM||a.altitudeM>ceilingM||!f||m.worldId!==LOCAL_SPACE.worldId){
  delete m.spaceTravel;if(m.phase==='space')m.phase='surface';return null;
 }
 const min=LOCAL_SPACE.minLaunchAltitudeM,max=LOCAL_SPACE.stagingAltitudeM;
 const maxDuration=old.phase==='ascent'?LOCAL_SPACE.ascentRealSeconds:LOCAL_SPACE.descentRealSeconds;
 const s={version:1,worldId:m.worldId,phase:old.phase,
  anchor:{x:a.x,z:a.z,altitudeM:a.altitudeM,heading:wrap(a.heading),playerYaw:wrap(a.playerYaw),playerPitch:clamp(a.playerPitch,-1.4,1.4),...(Number.isFinite(a.sourceGroundM)?{sourceGroundM:a.sourceGroundM}:{}),groundFrame:a.groundFrame||null},
  legRealSeconds:clamp(finite(old.legRealSeconds,0),0,maxDuration),
  legDurationSeconds:clamp(finite(old.legDurationSeconds,maxDuration),1,maxDuration),
  startAltitudeM:clamp(finite(old.startAltitudeM,a.altitudeM),a.altitudeM,max),
  altitudeM:clamp(finite(old.altitudeM,a.altitudeM),min,max),
  angleRad:wrap(finite(old.angleRad,0)),lookYaw:wrap(finite(old.lookYaw,0)),lookPitch:clamp(finite(old.lookPitch,0),-.75,.75),
  elapsedRealSeconds:Math.max(0,finite(old.elapsedRealSeconds,0)),
  returnReason:typeof old.returnReason==='string'?old.returnReason.slice(0,80):'',returnCharged:old.returnCharged===true,
 };
 // Keep existing local anchor and flight authority during the excursion.
 f.x=a.x;f.z=a.z;f.altitudeM=a.altitudeM;f.heading=s.anchor.heading;f.piloting=true;f.landing=false;f.preparing=false;
 f.vx=f.vz=f.speedMps=f.climbMps=f.yawRate=f.bank=f.pitch=f.plume=0;
 m.surface.interior=null;if(m.surface.rover)m.surface.rover.driving=false;
 m.spaceTravel=s;m.phase='space';return s;
}
export function canBeginAscent(m,{accessStowed=true}={}){
 if(!m||m.worldId!==LOCAL_SPACE.worldId)return {ok:false,message:'Local-space art is available only for the unidentified world in this build.'};
 if(isLocalSpace(m))return {ok:false,message:'Expedition already in local space.'};
 const f=flight(m),a=air(m);
 if(!f?.piloting||f.altitudeM<LOCAL_SPACE.minLaunchAltitudeM||f.landing||f.preparing)return {ok:false,message:'Pilot Surveyor and climb clear of the ground first.'};
 if(![f.x,f.z,f.altitudeM,f.heading].every(Number.isFinite))return {ok:false,message:'Local position is unavailable.'};
 if(!accessStowed)return {ok:false,message:'Close Surveyor access and stow the stairs first.'};
 if(!(m.player?.healthPercent>0)||m.vehicle?.conditionPercent<=0)return {ok:false,message:'Surveyor and crew need repair before departure.'};
 if(f.energyPercent<LOCAL_SPACE.launchEnergyCost+LOCAL_SPACE.orbitReservePercent)return {ok:false,message:'Not enough game energy for launch plus a reserved return.'};
 if(!a||a.airSeconds<LOCAL_SPACE.minAirSeconds||a.powerPercent<10)return {ok:false,message:'Insufficient cabin reserve for this game excursion. Refill and restore cabin power.'};
 return {ok:true,message:'Begin compressed local-space transit (fictional game simulation).'};
}
export function beginLocalAscent(m,options={}){
 const permit=canBeginAscent(m,options);if(!permit.ok)return permit;
 if(Math.abs(flight(m).x)>(options.extentM??Infinity)||Math.abs(flight(m).z)>(options.extentM??Infinity)||flight(m).altitudeM>(options.ceilingM??170))return {ok:false,message:'Invalid local flight position.'};
 const f=flight(m),p=m.player;
 const a={x:f.x,z:f.z,altitudeM:f.altitudeM,heading:f.heading,playerYaw:finite(p.yawRad,0),playerPitch:finite(p.pitchRad,0)};
 m.spaceTravel={version:1,worldId:m.worldId,phase:'ascent',anchor:a,legRealSeconds:0,legDurationSeconds:LOCAL_SPACE.ascentRealSeconds,startAltitudeM:a.altitudeM,
  altitudeM:a.altitudeM,angleRad:0,lookYaw:0,lookPitch:0,elapsedRealSeconds:0,returnReason:'',returnCharged:false};
 f.energyPercent=clamp(f.energyPercent-LOCAL_SPACE.launchEnergyCost,0,100);
 restoreLocalSpace(m,options);return {ok:true,message:permit.message};
}
function smooth(t){return t*t*(3-2*t);}
function transitionAltitude(a,b,t){// visual compressed interpolation over altitude decades
 const w=smooth(clamp(t,0,1));return Math.expm1(Math.log1p(a)*(1-w)+Math.log1p(b)*w);
}
export function requestLocalReturn(m,reason='manual'){
 if(!isLocalSpace(m))return {ok:false,message:'No local-space expedition active.'};
 const s=m.spaceTravel,f=flight(m);
 if(s.phase==='descent')return {ok:false,message:'Return underway.'};
 const progress=s.phase==='ascent'?clamp(s.legRealSeconds/s.legDurationSeconds,0,1):1;
 s.startAltitudeM=s.altitudeM;s.phase='descent';s.legRealSeconds=0;
 s.legDurationSeconds=Math.max(2,LOCAL_SPACE.descentRealSeconds*progress);s.returnReason=reason==='reserve'?'reserve':'manual';
 if(!s.returnCharged){f.energyPercent=clamp(f.energyPercent-LOCAL_SPACE.returnEnergyCost,0,100);s.returnCharged=true;}
 return {ok:true,message:reason==='reserve'?'Reserved game return initiated.':'Returning to saved local position.'};
}
export function addLocalSpaceLook(m,deltaYaw,deltaPitch){
 if(!isLocalSpace(m)||!Number.isFinite(deltaYaw)||!Number.isFinite(deltaPitch))return false;
 const s=m.spaceTravel;s.lookYaw=clamp(s.lookYaw+deltaYaw,-Math.PI*.8,Math.PI*.8);s.lookPitch=clamp(s.lookPitch+deltaPitch,-.75,.75);return true;
}
function completeReturn(m,terrainHeight){
 const s=m.spaceTravel,f=flight(m),a=s.anchor,p=m.player;
 let y=terrainHeight(a.x,a.z);if(!Number.isFinite(y))throw Error('Return needs finite local terrain height');
 f.x=a.x;f.z=a.z;f.altitudeM=a.altitudeM;f.heading=a.heading;
 f.piloting=true;f.landing=f.preparing=false;f.vx=f.vz=f.speedMps=f.climbMps=f.yawRate=f.bank=f.pitch=f.plume=0;
 p.positionM=[a.x,y+a.altitudeM,a.z];p.yawRad=a.playerYaw;p.pitchRad=a.playerPitch;p.bodyYawRad=a.playerYaw;
 delete m.spaceTravel;m.phase='surface';
}
export function stepLocalSpace(m,dt,{paused=false,terrainHeight=()=>NaN}={}){
 if(!isLocalSpace(m)||paused||!Number.isFinite(dt)||dt<=0||dt>.1||m.player.healthPercent<=0)return {active:isLocalSpace(m),event:null};
 const s=m.spaceTravel,f=flight(m),cab=air(m),p=m.player;
 if(!cab||!f)return {active:true,event:'state-invalid'};
 // Reserve both return computation and cabin air. Do not trap the player in orbit.
 if(s.phase!=='descent'&&(f.energyPercent<=LOCAL_SPACE.orbitReservePercent||cab.airSeconds<520||cab.powerPercent<7))requestLocalReturn(m,'reserve');
 const gameDt=dt*LOCAL_SPACE.clockRate,airUsed=cab.powerPercent>0?Math.min(gameDt,Math.max(0,cab.airSeconds)):0;
 cab.airSeconds=Math.max(0,cab.airSeconds-airUsed);cab.powerPercent=clamp(cab.powerPercent-gameDt/(4*3600*1.25)*100,0,100);
 if(airUsed<gameDt){p.oxygenPercent=clamp(p.oxygenPercent-(gameDt-airUsed)/LOCAL_SPACE.oxygenReserveSeconds*100,0,100);if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-gameDt*100/180,0,100);}
 s.elapsedRealSeconds+=dt;m.elapsedSimulationSeconds=Math.max(0,finite(m.elapsedSimulationSeconds,0))+gameDt;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/LOCAL_SPACE.solarDaySeconds);
 let event=null;
 if(s.phase==='orbit'){
  s.altitudeM=LOCAL_SPACE.stagingAltitudeM;s.angleRad=wrap(s.angleRad+dt*LOCAL_SPACE.orbitVisualRadPerSec);
  f.energyPercent=clamp(f.energyPercent-dt*LOCAL_SPACE.orbitEnergyPerRealSec,0,100);
 }else{
  s.legRealSeconds=Math.min(s.legDurationSeconds,s.legRealSeconds+dt);
  const t=s.legRealSeconds/s.legDurationSeconds,target=s.phase==='ascent'?LOCAL_SPACE.stagingAltitudeM:s.anchor.altitudeM;
  s.altitudeM=transitionAltitude(s.startAltitudeM,target,t);
  if(t>=1-1e-8){
   if(s.phase==='ascent'){s.altitudeM=LOCAL_SPACE.stagingAltitudeM;s.phase='orbit';s.legRealSeconds=0;event='orbit-entered';}
   else{completeReturn(m,terrainHeight);return {active:false,event:'surface-returned'};}
  }
 }
 return {active:true,event};
}
export function localSpaceTelemetry(m){
 if(!isLocalSpace(m))return null;const s=m.spaceTravel,f=flight(m),c=air(m);
 return {title:s.phase==='orbit'?'LOCAL ORBIT VIEW':s.phase==='ascent'?'COMPRESSED ASCENT':'COMPRESSED RETURN',
  phase:s.phase,altitudeM:s.altitudeM,reference:'Illustrative unknown world • fictional orbit and time-compressed route',bodyRadiusM:LOCAL_SPACE.bodyRadiusM,
  clockRate:LOCAL_SPACE.clockRate,progress:s.phase==='orbit'?1:clamp(s.legRealSeconds/s.legDurationSeconds,0,1),energyPercent:f.energyPercent,hullPercent:m.vehicle?.conditionPercent??0,cabinAirSeconds:c?.airSeconds??0,
  anchor:{x:s.anchor.x,z:s.anchor.z},returnLabel:s.phase==='descent'?'Returning…':s.phase==='ascent'?'Abort and return':'Return to local terrain',
  pressurePa:s.phase==='orbit'?0:null,windMps:s.phase==='orbit'?0:null,simulationNote:'No measured geography, no real orbit solver. Visual route and ship scale are illustrative.'};
}
