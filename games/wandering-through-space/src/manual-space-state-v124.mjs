import {astraApproach} from './astra-pilot-state-v127.mjs';
import {impact,recoil} from './astra-impact-v160.mjs';
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
import {resolveAstraSweep} from './astra-freelight-collision-v143.mjs';
import {activeGroundFrame,activateGroundFrame,groundTangent,normalizeGroundFrame} from './mars-ground-frame-v134.mjs';
import {destinationGround,prepareGroundHandoff,clearGroundHandoff,globalHandoffPose,finishCanonicalGround} from './mars-ground-handoff-v137.mjs';
import {GLOBAL_FLIGHT,beginGeodesic,normalizeGeodesic,geodesicChartXY,geodesicClearance,insideMappedChart,stepGeodesic,transportToChartPoint,localHeadingToChart,tangentVelocityToChart,chartVelocityToTangent} from './mars-geodesic-flight-v133.mjs';
import {terrainHeight,ENV} from './surface-physics-core-mars-v118.mjs';
import {manualClimbRate,manualHorizontalRate,HANDOFF_CAMERA} from './manual-control-continuity-v128.mjs';
// Fictional browser game traversal. SI-labelled scene coordinates, not an actual
// atmospheric model, spacecraft operation, trajectory or propulsion simulation.
import {LOCAL_SPACE,isLocalSpace,requestLocalReturn} from './local-space-state-v105.mjs';
export const MANUAL=Object.freeze({boundaryM:120000,sceneHandoffM:170,maxAltitudeM:180000,extentM:ENV.extentM,carrier:[0,120300,2000],approach:[-70,120300,2000],nearDockM:22,maxDockGameMps:12,bodyRadiusM:3389500,cruiseGameMps:150,boostGameMps:1200,precisionGameMps:18,verticalTransitGameMps:1200,verticalOrbitGameMps:150,returnGateM:90});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=(n,d=0)=>Number.isFinite(n)?n:d,wrap=x=>((x+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
export const EXPEDITION_PACE=Object.freeze({factor:20,extendedFactor:30,minClearanceM:25000,minDockRangeM:50000});
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export function surveyorChapterBounds(m,extent=ENV.extentM){const a=m?.spaceTravel?.anchor||{x:0,z:0},L=extent-9;return {minX:-L-a.x,maxX:L-a.x,minZ:-L-a.z,maxZ:L-a.z};}
export function manualMappedLocation(m,p=m?.manualSpace?.positionM){
 const a=m?.spaceTravel?.anchor;if(!a||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return null;
 const x=a.x+p[0],z=a.z+p[2];if(m.manualSpace?.geodesic){const g=destinationGround(m,terrainHeight);if(!g)return null;const legacy=geodesicClearance(m.manualSpace.geodesic,Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z),p[1]);return {x:g.ready?g.xy[0]:x,z:g.ready?g.xy[1]:z,terrainM:g.ground,anchorGroundM:Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z),clearanceM:g.agl,coordinates:legacy.coordinates,globalFlight:true,groundPlayable:g.ready,remoteGroundReady:g.ready};}if(Math.abs(x)>ENV.extentM-8||Math.abs(z)>ENV.extentM-8)return null;
 const h=terrainHeight(x,z),anchorGround=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);if(!Number.isFinite(h+anchorGround))return null;
 return {x,z,terrainM:h,anchorGroundM:anchorGround,clearanceM:anchorGround+p[1]-h};
}

// Explicit fictional game pace: ordinary reserve clock, no autonomous motion.
// Never enable it on ground, in precision, near the carrier, or with low reserves.
function expeditionDockClear(m,q=m.manualSpace,position=q?.positionM){
 // A real moved game carrier owns the docking reference; the initial
 // static approach remains valid only before any actual carrier state exists.
 const carrier=m.astraFlight;
 if(carrier!=null&&(carrier.version!==1||!Array.isArray(carrier.positionM)||carrier.positionM.length!==3||!carrier.positionM.every(Number.isFinite)||!Number.isFinite(carrier.yaw)||(carrier.anchorXZ!=null&&(!Array.isArray(carrier.anchorXZ)||carrier.anchorXZ.length!==2||!carrier.anchorXZ.every(Number.isFinite)))))return false;
 const approach=astraApproach(m);
 if(!approach.every(Number.isFinite)||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return false;
 // Geodesic travel has no active local docking envelope. Ordinary chart
 // re-entry re-evaluates the actual carrier distance on the next tick.
 return !!q?.geodesic||distance(position,approach)>EXPEDITION_PACE.minDockRangeM;
}
function expeditionSafe(m,clearance,q=m.manualSpace){const c=m.surface?.cabins?.ship;return !!q&&!q.emergency&&!q.precision&&!m.carrierVisit&&!m.planetExpedition&&m.vehicleControl?.owner==='surveyor'&&m.player?.healthPercent>0&&m.player.oxygenPercent>10&&m.surface?.flight?.energyPercent>LOCAL_SPACE.orbitReservePercent&&c?.airSeconds>520&&c?.powerPercent>7&&clearance>=EXPEDITION_PACE.minClearanceM&&expeditionDockClear(m,q);}
export function expeditionPaceAvailable(m){return isManualSpace(m)&&expeditionSafe(m,manualMappedLocation(m)?.clearanceM??0);}
const paceFactor=n=>n===EXPEDITION_PACE.extendedFactor?EXPEDITION_PACE.extendedFactor:EXPEDITION_PACE.factor;
const clearPace=q=>{delete q.expeditionPace;delete q.expeditionFactor;};
export function setExpeditionPace(m,enabled,factor=EXPEDITION_PACE.factor){if(!isManualSpace(m))return false;const q=m.manualSpace;if(enabled&&(!expeditionPaceAvailable(m)||![EXPEDITION_PACE.factor,EXPEDITION_PACE.extendedFactor].includes(factor)))return false;if(enabled===true){q.expeditionPace=true;if(factor===EXPEDITION_PACE.extendedFactor)q.expeditionFactor=factor;else delete q.expeditionFactor;}else clearPace(q);return q.expeditionPace===true;}

export function isManualSpace(m){return isLocalSpace(m)&&m.manualSpace?.version===1;}
export function restoreManualSpace(m){if(!isLocalSpace(m)){delete m.manualSpace;return null;}const s=m.spaceTravel,q=m.manualSpace;
 // Old orbital saves migrate to the same altitude, not to the carrier. The old anchor stays intact.
 const p=Array.isArray(q?.positionM)&&q.positionM.length===3&&q.positionM.every(Number.isFinite)?q.positionM:[0,Math.max(s.altitudeM,MANUAL.sceneHandoffM),0];
 const v=Array.isArray(q?.velocityGameMps)&&q.velocityGameMps.length===3&&q.velocityGameMps.every(Number.isFinite)?q.velocityGameMps:[0,0,0];
 const geodesic=normalizeGeodesic(q?.geodesic),xy=geodesic?geodesicChartXY(geodesic):null,b=surveyorChapterBounds(m),xx=xy?xy[0]-s.anchor.x:clamp(p[0],b.minX,b.maxX),zz=xy?xy[1]-s.anchor.z:clamp(p[2],b.minZ,b.maxZ),loc=geodesic?destinationGround(m,terrainHeight):manualMappedLocation(m,[xx,p[1],zz]),floor=geodesic?MANUAL.sceneHandoffM+(loc?.ground??terrainHeight(s.anchor.x,s.anchor.z))-(Number.isFinite(s.anchor.sourceGroundM)?s.anchor.sourceGroundM:terrainHeight(s.anchor.x,s.anchor.z)):loc?MANUAL.sceneHandoffM+loc.terrainM-loc.anchorGroundM:MANUAL.sceneHandoffM;
 const restoreLongRange=(q?.expeditionPace===true||q?.expeditionCoast===true)&&!q.emergency&&!m.carrierVisit&&m.vehicleControl?.owner==='surveyor'&&(loc?.clearanceM??loc?.agl??0)>=EXPEDITION_PACE.minClearanceM-2000&&expeditionDockClear(m,{...q,geodesic},[xx,p[1],zz]);
 const restoredFactor=Math.max(q?.expeditionPace===true?paceFactor(q.expeditionFactor):1,q?.expeditionCoast===true?paceFactor(q.expeditionCoastFactor):1);
 const cap=restoreLongRange?MANUAL.boostGameMps*restoredFactor:MANUAL.boostGameMps;
 const state={version:1,positionM:[xx,clamp(p[1],floor,MANUAL.maxAltitudeM),zz],velocityGameMps:[clamp(v[0],-cap,cap),clamp(v[1],-MANUAL.verticalTransitGameMps,MANUAL.verticalTransitGameMps),clamp(v[2],-cap,cap)],heading:wrap(finite(q?.heading,s.anchor.heading)),pitch:clamp(finite(q?.pitch),-.46,.46),yawRate:clamp(finite(q?.yawRate),-.76,.76),bank:clamp(finite(q?.bank),-.30,.30),cameraYaw:wrap(finite(q?.cameraYaw,s.anchor.heading+Math.PI)),cameraElevation:clamp(finite(q?.cameraElevation,HANDOFF_CAMERA.elevation),-1.46,1.46),cameraDistanceM:clamp(finite(q?.cameraDistanceM,HANDOFF_CAMERA.distanceM),4,150),cameraFov:clamp(finite(q?.cameraFov,HANDOFF_CAMERA.fov),45,100),cameraMode:q?.cameraMode==='first-person'?'first-person':'third-person',boost:false,precision:q?.precision===true,reserveWarned:q?.reserveWarned===true,emergency:q?.emergency===true||s.phase==='descent',throttle:0};
 if((cap===MANUAL.boostGameMps||restoredFactor===EXPEDITION_PACE.extendedFactor)&&(q?.expeditionPace===true||q?.expeditionCoast===true)){const speed=Math.hypot(state.velocityGameMps[0],state.velocityGameMps[2]);if(speed>cap){state.velocityGameMps[0]*=cap/speed;state.velocityGameMps[2]*=cap/speed;}}
 if(geodesic)state.geodesic=geodesic;m.manualSpace=state;if(q?.expeditionPace===true&&expeditionPaceAvailable(m))setExpeditionPace(m,true,paceFactor(q.expeditionFactor));if(cap>MANUAL.boostGameMps&&Math.hypot(state.velocityGameMps[0],state.velocityGameMps[2])>MANUAL.boostGameMps){state.expeditionCoast=true;if(restoredFactor===EXPEDITION_PACE.extendedFactor)state.expeditionCoastFactor=restoredFactor;}if(!state.emergency){s.altitudeM=state.positionM[1];s.phase=s.altitudeM>=MANUAL.boundaryM?'orbit':'ascent';}return state;
}
export function beginManualSpace(m,options={}){const f=m?.surface?.flight,p=m?.player;if(!f?.piloting||f.landing||f.preparing||!p||p.healthPercent<=0)return{ok:false,message:'Pilot Surveyor first.'};if(f.altitudeM<MANUAL.sceneHandoffM-.001)return{ok:false,message:'Continue manual climb to the local map ceiling.'};if(!options.accessStowed)return{ok:false,message:'Stow the access stairs before continuing.'};if(f.energyPercent<=0)return{ok:false,message:'No game energy remains to continue climbing.'};if(isLocalSpace(m)||m.worldId!==LOCAL_SPACE.worldId||![f.x,f.z,f.altitudeM,f.heading].every(Number.isFinite)||Math.abs(f.x)>(options.extentM??Infinity)||Math.abs(f.z)>(options.extentM??Infinity)||f.altitudeM>(options.ceilingM??170))return{ok:false,message:'Local position is unavailable.'};
 // Keep authorization and position guards but do not refuse low-reserve manual flight or debit an automatic launch cost. The actual game resource clock continues.
 const velocity=[finite(f.vx),finite(f.handoffClimbMps,finite(f.climbMps)),finite(f.vz)],heading=f.heading,pitch=clamp(finite(f.pitch),-.46,.46),a={x:f.x,z:f.z,altitudeM:f.altitudeM,heading,playerYaw:finite(p.yawRad),playerPitch:finite(p.pitchRad),sourceGroundM:terrainHeight(f.x,f.z),groundFrame:normalizeGroundFrame(m.groundFrame)};
 m.spaceTravel={version:1,worldId:m.worldId,phase:'ascent',anchor:a,legRealSeconds:0,legDurationSeconds:LOCAL_SPACE.ascentRealSeconds,startAltitudeM:a.altitudeM,altitudeM:a.altitudeM,angleRad:0,lookYaw:wrap(f.heading+Math.PI-finite(p.yawRad)),lookPitch:clamp(finite(p.pitchRad),-.46,.46),elapsedRealSeconds:0,returnReason:'',returnCharged:false};m.phase='space';m.surface.interior=null;if(m.surface.rover)m.surface.rover.driving=false;
 m.manualSpace={version:1,positionM:[0,a.altitudeM,0],velocityGameMps:velocity,heading,pitch,yawRate:clamp(-finite(f.yawRate),-.76,.76),bank:clamp(finite(f.bank)*.16,-.30,.30),cameraYaw:wrap(finite(options.cameraPose?.cameraYaw,heading+Math.PI)),cameraElevation:clamp(finite(options.cameraPose?.cameraElevation,HANDOFF_CAMERA.elevation),-1.46,1.46),cameraDistanceM:clamp(finite(options.cameraPose?.cameraDistanceM,HANDOFF_CAMERA.distanceM),4,150),cameraFov:clamp(finite(options.cameraPose?.cameraFov,HANDOFF_CAMERA.fov),45,100),cameraMode:options.cameraMode==='first-person'?'first-person':'third-person',boost:false,precision:false,reserveWarned:false,emergency:false,throttle:0};if(m.groundFrame){const t=groundTangent(m.groundFrame,f.x,f.z);m.manualSpace.geodesic={version:1,radial:t.radial.toArray(),east:t.east.toArray()};}return{ok:true,message:'Continuous manual climb. Release W to coast to a stop.'};}
export function manualStatus(m){if(!isManualSpace(m))return null;const q=m.manualSpace,p=q.positionM,ds=MANUAL.approach.map((x,i)=>x-p[i]);const loc=manualMappedLocation(m,p);return{positionM:p.slice(),globalFlight:!!q.geodesic,groundClearanceM:loc?.clearanceM??p[1],mappedLocation:loc,velocityGameMps:q.velocityGameMps.slice(),speedGameMps:Math.hypot(...q.velocityGameMps),carrierM:MANUAL.carrier.slice(),approachM:MANUAL.approach.slice(),relativeM:ds,carrierRelativeM:MANUAL.carrier.map((x,i)=>x-p[i]),distanceM:Math.hypot(...ds),heading:q.heading,pitch:finite(q.pitch),yawRate:finite(q.yawRate),bank:finite(q.bank),cameraYaw:wrap(finite(q.cameraYaw,q.heading+Math.PI)),cameraElevation:clamp(finite(q.cameraElevation,HANDOFF_CAMERA.elevation),-1.46,1.46),cameraDistanceM:clamp(finite(q.cameraDistanceM,HANDOFF_CAMERA.distanceM),4,150),cameraFov:clamp(finite(q.cameraFov,HANDOFF_CAMERA.fov),45,100),boost:!!q.boost,precision:!!q.precision,expeditionPace:q.expeditionPace===true,expeditionFactor:q.expeditionPace===true?paceFactor(q.expeditionFactor):1,expeditionAvailable:expeditionSafe(m,loc?.clearanceM??0,q),lowReserve:!!q.lowReserve,noFuel:m.surface.flight.energyPercent<=0,altitudeM:p[1],aboveBoundary:p[1]>=MANUAL.boundaryM,emergency:q.emergency,returnDistanceM:Math.hypot(p[0],p[2])};}
export function canManualDock(m){const q=manualStatus(m);return !!q&&!q.globalFlight&&!q.emergency&&q.aboveBoundary&&q.distanceM<=MANUAL.nearDockM&&q.speedGameMps<=MANUAL.maxDockGameMps;}
export function placeAfterUndock(m){if(!isManualSpace(m))return;delete m.manualSpace.geodesic;m.manualSpace.positionM=MANUAL.approach.slice();m.manualSpace.heading=-Math.PI/2;m.manualSpace.pitch=0;m.manualSpace.yawRate=0;m.manualSpace.bank=0;m.manualSpace.cameraYaw=Math.PI/2;m.manualSpace.boost=false;m.manualSpace.precision=false;clearPace(m.manualSpace);delete m.manualSpace.expeditionCoast;delete m.manualSpace.expeditionCoastFactor;m.manualSpace.velocityGameMps=[0,0,0];}
export function orbitManualCamera(m,deltaYaw,deltaElevation){if(!isManualSpace(m)||m.manualSpace.emergency||!Number.isFinite(deltaYaw)||!Number.isFinite(deltaElevation))return false;const q=m.manualSpace;q.cameraYaw=wrap(finite(q.cameraYaw,q.heading+Math.PI)+deltaYaw);q.cameraElevation=clamp(finite(q.cameraElevation,.36)+deltaElevation,-1.46,1.46);return true;}
export function toggleManualPrecision(m){if(!isManualSpace(m)||m.manualSpace.emergency)return false;m.manualSpace.precision=!m.manualSpace.precision;if(m.manualSpace.precision)clearPace(m.manualSpace);return m.manualSpace.precision;}
export function requestManualEmergencyReturn(m,why='manual'){if(!isManualSpace(m))return{ok:false,message:'Not in the high-atmosphere view.'};const result=requestLocalReturn(m,why);if(result.ok){clearGroundHandoff(m);clearPace(m.manualSpace);delete m.manualSpace.expeditionCoast;delete m.manualSpace.expeditionCoastFactor;m.manualSpace.emergency=true;}return result;}
function finishManual(m,options){const a=m.spaceTravel.anchor,f=m.surface.flight,p=m.player,q=m.manualSpace;
 const x=a.x+q.positionM[0],z=a.z+q.positionM[2],oldGround=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:options.terrainHeight(a.x,a.z),ground=options.terrainHeight(x,z);
 if(!Number.isFinite(ground+oldGround)||Math.abs(x)>(options.extentM??Infinity)||Math.abs(z)>(options.extentM??Infinity))return false;
 const altitude=clamp(oldGround+q.positionM[1]-ground,0,options.ceilingM??170),vx=q.velocityGameMps[0],vy=q.velocityGameMps[1],vz=q.velocityGameMps[2];
 Object.assign(f,{x,z,altitudeM:altitude,heading:q.heading,piloting:true,landing:false,preparing:false,vx,vz,speedMps:Math.hypot(vx,vz),climbMps:vy,yawRate:-q.yawRate,bank:clamp(q.bank/.16,-.28,.28),pitch:q.pitch,cameraDistanceM:q.cameraDistanceM,plume:f.plume||0});
 p.positionM=[x,ground+altitude,z];p.yawRad=wrap(q.cameraMode==='first-person'?q.heading+Math.PI-(m.spaceTravel.lookYaw||0):q.cameraYaw);p.pitchRad=q.cameraMode==='first-person'?(m.spaceTravel.lookPitch||0):q.cameraElevation-HANDOFF_CAMERA.elevation;p.bodyYawRad=p.yawRad;delete m.spaceTravel;delete m.manualSpace;m.phase='surface';return true;}
export function stepManualSpace(m,input={},dt,options={}){if(!isManualSpace(m)||!(dt>0&&dt<=.1)||m.manualSpace.emergency||m.player.healthPercent<=0)return null;
 const q=m.manualSpace,s=m.spaceTravel,p=q.positionM,f=m.surface.flight,c=m.surface.cabins.ship,priorLocation=manualMappedLocation(m,p);const altitude=priorLocation?.clearanceM??p[1],oldOrbit=s.phase==='orbit',old=p.slice();
 const low=f.energyPercent<=LOCAL_SPACE.orbitReservePercent||c.airSeconds<520||c.powerPercent<7,warning=low&&!q.reserveWarned;q.reserveWarned=low;q.lowReserve=low;const active=f.energyPercent>0;
 const vertical=active?clamp(finite(input.forward),-1,1):0,turn=active?clamp(finite(input.right),-1,1):0,cruise=active&&(input.jump||(input.sprint&&Math.abs(vertical)<.001))?1:0,boost=active&&!!input.sprint;const turnTarget=active?-turn*.76:0;q.yawRate=finite(q.yawRate)+(turnTarget-finite(q.yawRate))*(1-Math.exp(-dt*4));if(active){const delta=q.yawRate*dt;q.heading=wrap(q.heading+delta);q.cameraYaw=wrap(q.cameraYaw+delta);}const visualRamp=clamp((p[1]-170)/2830,0,1),visualBlend=visualRamp*visualRamp*(3-2*visualRamp),bankTarget=clamp(-q.yawRate*.40,-.30,.30)*(.16+.84*visualBlend);q.bank=finite(q.bank)+(bankTarget-finite(q.bank))*(1-Math.exp(-dt*3.2));q.boost=boost;const desiredPitch=vertical*(p[1]<MANUAL.boundaryM?.18+.25*visualBlend:.24);if(active)q.pitch=finite(q.pitch)+(desiredPitch-finite(q.pitch))*(1-Math.exp(-dt*3.5));
 // Manual input alone controls displacement, with a continuous game rate
 // through the hidden scene-streaming boundary. No automatic travel.
 const verticalRate=manualClimbRate(altitude,{boost,precision:q.precision});
 if(q.expeditionPace===true&&(!expeditionSafe(m,priorLocation?.clearanceM??0,q)||Math.abs(vertical)>.001))clearPace(q);
 const pace=q.expeditionPace===true?paceFactor(q.expeditionFactor):1;
 const commandedSpeed=manualHorizontalRate(altitude,{boost,precision:q.precision})*pace, vx=Math.sin(q.heading)*cruise*commandedSpeed,vz=Math.cos(q.heading)*cruise*commandedSpeed,vy=vertical*verticalRate;
 const k=active?clamp(dt*5,0,1):0,target=[vx,vy,vz];for(let i=0;i<3;i++){q.velocityGameMps[i]+=(target[i]-q.velocityGameMps[i])*k;p[i]+=q.velocityGameMps[i]*dt;}
 const horizontalSpeed=Math.hypot(q.velocityGameMps[0],q.velocityGameMps[2]);if((pace>1||q.expeditionCoast===true)&&horizontalSpeed>MANUAL.boostGameMps+.001){q.expeditionCoast=true;if(pace===EXPEDITION_PACE.extendedFactor||horizontalSpeed>MANUAL.boostGameMps*EXPEDITION_PACE.factor+.001&&q.expeditionCoastFactor===EXPEDITION_PACE.extendedFactor)q.expeditionCoastFactor=EXPEDITION_PACE.extendedFactor;else delete q.expeditionCoastFactor;}else{delete q.expeditionCoast;delete q.expeditionCoastFactor;}
 recoil(m,dt);if(q.burst&&(q.burst.age+=dt)>=1)delete q.burst;
 const collision=!q.geodesic?resolveAstraSweep(m,old,p):null;if(collision){p.splice(0,3,...collision.position);q.astraContact=true;q.astraRecovery=collision.recovered;}else{q.astraContact=false;q.astraRecovery=false;}
 const bounds=surveyorChapterBounds(m,options.extentM??ENV.extentM),a=s.anchor,baseGround=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);let globalStep=false,transition=null;
 if(q.geodesic){
  // p is only a persisted chart projection; the canonical vector owns motion.
  q.geodesic=stepGeodesic(q.geodesic,q.velocityGameMps[0]*dt,q.velocityGameMps[2]*dt);
  const xy=geodesicChartXY(q.geodesic);p[0]=xy[0]-a.x;p[2]=xy[1]-a.z;globalStep=true;
  if(!a.groundFrame&&!m.pendingGroundReady&&insideMappedChart(...xy,64)){
   const t=q.geodesic,heading=localHeadingToChart(t,q.heading,...xy),cameraYaw=localHeadingToChart(t,q.cameraYaw,...xy),velocity=tangentVelocityToChart(t,q.velocityGameMps[0],q.velocityGameMps[2],...xy);
   q.heading=heading;q.cameraYaw=cameraYaw;q.velocityGameMps[0]=velocity[0];q.velocityGameMps[2]=velocity[1];delete q.geodesic;transition='global-chart-entered';
  }else {const g=prepareGroundHandoff(m,terrainHeight);if(g&&g.agl<0)p[1]-=g.agl;}
 }else if(p[0]<bounds.minX||p[0]>bounds.maxX||p[2]<bounds.minZ||p[2]>bounds.maxZ){
  // Crossing starts from the actual previous geographic position. The first
  // endpoint is the un-clamped chart candidate; no camera jump or preview.
  const x=a.x+p[0],z=a.z+p[2],start=beginGeodesic(a.x+old[0],a.z+old[2]),t=transportToChartPoint(start,x,z),g=geodesicClearance(t,baseGround,p[1]);
  if(g.clearanceM>=MANUAL.sceneHandoffM&&altitude>=MANUAL.sceneHandoffM){
   const v=chartVelocityToTangent(t,q.velocityGameMps[0],q.velocityGameMps[2],x,z);q.velocityGameMps[0]=v[0];q.velocityGameMps[2]=v[1];q.geodesic=t;globalStep=true;transition='global-chart-exited';
  }else {p[0]=clamp(p[0],bounds.minX,bounds.maxX);p[2]=clamp(p[2],bounds.minZ,bounds.maxZ);transition='global-minimum-clearance';}
 }
 p[1]=Math.min(p[1],MANUAL.maxAltitudeM);
 if(q.geodesic)prepareGroundHandoff(m,terrainHeight);const nextLocation=manualMappedLocation(m,p);if(q.expeditionPace===true&&!expeditionDockClear(m,q))clearPace(q);
 // No anchor-relative floor or return-column teleport. Actual source ground
 // determines the hidden local scene LOD handoff. Keep the integrated position.
 if(!nextLocation)p[1]=Math.max(p[1],MANUAL.sceneHandoffM);
 if(collision){impact(m,collision);}else if(!globalStep){for(let i=0;i<3;i++)q.velocityGameMps[i]=(p[i]-old[i])/dt;}else q.velocityGameMps[1]=(p[1]-old[1])/dt;q.throttle=boost?1.5:cruise||Math.abs(vertical);s.altitudeM=p[1];s.phase=p[1]>=MANUAL.boundaryM?'orbit':'ascent';s.elapsedRealSeconds+=dt;s.legRealSeconds=clamp(p[1]/MANUAL.boundaryM,0,1)*s.legDurationSeconds;
 const gameDt=dt*LOCAL_SPACE.clockRate,airUsed=c.powerPercent>0?Math.min(gameDt,c.airSeconds):0;c.airSeconds=Math.max(0,c.airSeconds-airUsed);c.powerPercent=clamp(c.powerPercent-gameDt/(4*3600*1.25)*100,0,100);f.energyPercent=clamp(f.energyPercent-dt*(.018+.045*q.throttle),0,100);if(airUsed<gameDt)m.player.oxygenPercent=clamp(m.player.oxygenPercent-(gameDt-airUsed)/LOCAL_SPACE.oxygenReserveSeconds*100,0,100);if(m.player.oxygenPercent<=0)m.player.healthPercent=clamp(m.player.healthPercent-gameDt*100/180,0,100);m.elapsedSimulationSeconds+=gameDt;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/SOLAR_DAY_SECONDS.mars);
 if(q.geodesic&&nextLocation?.remoteGroundReady&&nextLocation.clearanceM<=MANUAL.sceneHandoffM+.001&&vertical<0){if(finishCanonicalGround(m,terrainHeight,MANUAL.sceneHandoffM))return 'surface-returned';}
 if(!q.geodesic&&nextLocation&&nextLocation.clearanceM<=MANUAL.sceneHandoffM+.001&&(vertical<0||(priorLocation?.clearanceM??Infinity)>MANUAL.sceneHandoffM)){if(finishManual(m,options))return 'surface-returned';}
 if(transition)return transition;return !oldOrbit&&s.phase==='orbit'?'orbit-entered':oldOrbit&&s.phase==='ascent'?'atmosphere-entered':warning?'reserve-warning':null;
}
