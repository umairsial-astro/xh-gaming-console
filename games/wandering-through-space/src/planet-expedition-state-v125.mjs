import {restoreMoonCabinFields} from './moon-cabin-state-v142.mjs';
import {normalizeMoonSortie} from './moon-sortie-state-v139.mjs';
// Game-only civilian expedition from Astra's bridge.
// Mars is the established origin. Destinations are real bodies, but route, elapsed display time and arrival
// viewpoint are fictional. No trajectories, launch or navigation simulation.
import {isCarrierVisit,canWalkCarrier} from './carrier-state-v124-dock.mjs';
import {astraZone} from './astra-original-carrier-v116.mjs';
import {GIANT_PROFILES,giantObservationProfile} from './giant-observation-profile-v140.mjs';
import {planetResource} from './astra-planets-v104.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),finite=(x,d)=>Number.isFinite(x)?x:d,wrap=x=>((x+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
export const EXPEDITION_TIMING=Object.freeze({outboundRealSeconds:16,returnRealSeconds:14,clockRate:30});
const BODY_PROFILES=Object.freeze({
 ...GIANT_PROFILES,
 mars:Object.freeze({id:'mars',name:'Mars',radiusM:3389500,gravityMps2:3.73,solarDayHours:24.6597,
  atmosphere:'Thin CO₂-rich atmosphere',referencePressurePa:636,referencePressureRangePa:Object.freeze([400,870]),referenceTemperatureK:214,atmosphericCO2Percent:95.1,referenceDensityKgM3:.016,
  surfaceRangeIllustrationK:Object.freeze([184,242]),rangeContext:'Viking 1 site diurnal reference, not global extremes',windExamplesMps:Object.freeze({summer:[2,7],fall:[5,10],dustStorm:[17,30]}),
  referenceSource:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',terrainSource:'MGS MOLA 4 pixels/degree. Median binned observations with interpolated gaps, areoid-relative. Globe uses NASA Trek Viking MDIM2.1 processed optical color; regional relief uses source-derived elevation shading, not optical imagery.',
  terrainScaleM:Math.PI*3389500/720,terrainCredit:'NASA/MGS/MOLA Team/GSFC',
  environmentNote:'Reference surface values only; seasons, elevation and location differ. No current Mars weather or surface simulation yet.'}),
 moon:Object.freeze({id:'moon',name:'Moon',radiusM:1737400,gravityMps2:1.62,solarDayHours:708,
  atmosphere:'Extremely tenuous exosphere; vacuum approximation in game',referencePressurePa:null,referencePressureRangePa:null,referenceTemperatureK:null,atmosphericCO2Percent:null,referenceDensityKgM3:null,
  surfaceRangeIllustrationK:Object.freeze([100,400]),rangeContext:'NASA full sunlight and darkness surface temperature examples, location dependent',windExamplesMps:null,
  referenceSource:'https://science.nasa.gov/moon/facts/',gravitySource:'https://www.nasa.gov/aeronautics/aeronautics-stem/bga/moon/',weatherSource:'https://science.nasa.gov/moon/weather-on-the-moon/',
  terrainSource:'LRO LOLA 4 pixels/degree, elevation relative to 1,737.4 km sphere. LROC WAC processed natural-color mosaic, not live imagery.',terrainScaleM:Math.PI*1737400/720,terrainCredit:'NASA/GSFC/ASU + NASA SVS/Ernie Wright (USRA)',
  environmentNote:'No significant atmospheric wind, weather or air temperature. Surface temperature is not air temperature; lunar space weather is separate.'})
});
export const EXPEDITION_DESTINATIONS=Object.freeze(Object.keys(BODY_PROFILES));
export function environmentProfile(id){return Object.hasOwn(BODY_PROFILES,id)?BODY_PROFILES[id]:null;}
export function expeditionAtBridge(m){
 const c=m?.carrierVisit;return isCarrierVisit(m)&&c.mode==='carrier'&&astraZone(c.x,c.z,.25)==='control'&&canWalkCarrier(c,c.x,c.z);
}
const phases=['outbound','observing','returning'];
export function isPlanetExpedition(m){const s=m?.planetExpedition;return !!s&&s.version===1&&phases.includes(s.phase)&&EXPEDITION_DESTINATIONS.includes(s.bodyId)&&isCarrierVisit(m);}
export function canBeginPlanetExpedition(m,id){
 if(!environmentProfile(id)||(!planetResource(id,'solar-system')&&!giantObservationProfile(id)))return {ok:false,message:'This destination has no verified expedition assets.'};
 if(isPlanetExpedition(m))return {ok:false,message:'Return to Astra’s bridge before choosing another destination.'};
 if(!expeditionAtBridge(m))return {ok:false,message:'Walk to Astra’s control room to choose a destination.'};
 if(!(m.player.healthPercent>0))return {ok:false,message:'Crew needs recovery.'};
 return {ok:true,message:'Destination selected · explicit compressed carrier observation route.'};
}
export function beginPlanetExpedition(m,id){
 const allowed=canBeginPlanetExpedition(m,id);if(!allowed.ok)return allowed;
 m.planetExpedition={version:1,bodyId:id,systemId:'solar-system',phase:'outbound',legSeconds:0,legDuration:EXPEDITION_TIMING.outboundRealSeconds,
  visualFrom:0,elapsedGameSeconds:0,lookYaw:0,lookPitch:0,survey:{progress:0,target:false},detail:{progress:0,target:false},abort:false,anchor:{x:m.carrierVisit.x,z:m.carrierVisit.z}};
 // Carrier, Surveyor, local-space return anchor, unknown-world state and
 // consumables are not reassigned or charged for this staged presentation.
 return allowed;
}
export function restorePlanetExpedition(m){
 if(!m)return null;
 if(!isPlanetExpedition(m)||!expeditionAtBridge(m)){delete m.planetExpedition;return null;}
 const old=m.planetExpedition,a=old.anchor;
 if(!a||![a.x,a.z].every(Number.isFinite)||Math.abs(a.x-m.carrierVisit.x)>.001||Math.abs(a.z-m.carrierVisit.z)>.001){delete m.planetExpedition;return null;}
 const duration=old.phase==='returning'?clamp(finite(old.legDuration,EXPEDITION_TIMING.returnRealSeconds),2,EXPEDITION_TIMING.returnRealSeconds):EXPEDITION_TIMING.outboundRealSeconds;
 m.planetExpedition={version:1,bodyId:old.bodyId,systemId:'solar-system',phase:old.phase,legSeconds:clamp(finite(old.legSeconds,0),0,duration),legDuration:duration,
  visualFrom:clamp(finite(old.visualFrom,old.phase==='returning'?1:0),0,1),elapsedGameSeconds:Math.max(0,finite(old.elapsedGameSeconds,0)),
  lookYaw:wrap(finite(old.lookYaw,0)),lookPitch:clamp(finite(old.lookPitch,0),-1.1,1.1),survey:{progress:clamp(finite(old.survey?.progress,0),0,1),target:old.survey?.target===true},detail:{progress:clamp(finite(old.detail?.progress,0),0,1),target:old.detail?.target===true},abort:old.abort===true,anchor:{x:a.x,z:a.z}};
 if(giantObservationProfile(old.bodyId)){m.planetExpedition.survey={progress:0,target:false};m.planetExpedition.detail={progress:0,target:false};}
 const moon=old.bodyId==='moon'&&old.phase==='observing'?normalizeMoonSortie(old.moonSortie):null;if(moon)m.planetExpedition.moonSortie=restoreMoonCabinFields(moon,old.moonSortie);return m.planetExpedition;
}
export function expeditionVisualProgress(m){
 if(!isPlanetExpedition(m))return 0;const s=m.planetExpedition,t=clamp(s.legSeconds/s.legDuration,0,1);
 return s.phase==='observing'?1:s.phase==='outbound'?t:s.visualFrom*(1-t);
}
export function requestExpeditionReturn(m){
 if(!isPlanetExpedition(m))return {ok:false,message:'No carrier expedition active.'};
 const s=m.planetExpedition;if(s.phase==='returning')return {ok:false,message:'Already returning to Astra.'};
 const amount=expeditionVisualProgress(m);s.abort=s.phase==='outbound';s.phase='returning';s.survey={progress:0,target:false};s.detail={progress:0,target:false};s.visualFrom=amount;s.legSeconds=0;s.legDuration=Math.max(2,EXPEDITION_TIMING.returnRealSeconds*amount);
 return {ok:true,message:s.abort?'Abort requested · returning to Astra’s bridge':'Returning to Astra’s preserved bridge location'};
}
export function lookPlanetExpedition(m,deltaYaw,deltaPitch){
 if(!isPlanetExpedition(m)||![deltaYaw,deltaPitch].every(Number.isFinite))return false;
 const s=m.planetExpedition;s.lookYaw=wrap(s.lookYaw+deltaYaw);s.lookPitch=clamp(s.lookPitch+deltaPitch,-1.1,1.1);return true;
}
export function stepPlanetExpedition(m,dt,{paused=false,destinationReady=false,detailReady=false}={}){
 if(!isPlanetExpedition(m)||paused||!Number.isFinite(dt)||dt<=0||dt>.1)return {active:isPlanetExpedition(m),event:null};
 const s=m.planetExpedition;
 if(!expeditionAtBridge(m))throw Error('Carrier bridge state changed during a frozen expedition.');
 // Expedition clock is separate: original crash-sol/ship/crew values frozen.
 s.elapsedGameSeconds+=dt*EXPEDITION_TIMING.clockRate;
 if(s.phase==='observing'){
  if(giantObservationProfile(s.bodyId))return {active:true,event:null};
  s.survey??={progress:0,target:false};s.detail??={progress:0,target:false};
  if(s.detail.target||s.detail.progress>0){if(!s.detail.target||detailReady)s.detail.progress=clamp(s.detail.progress+dt*(s.detail.target?1:-1)/3,0,1);}
  else s.survey.progress=clamp(s.survey.progress+dt*(s.survey.target?1:-1)/4,0,1);
  return {active:true,event:null};}
 s.legSeconds=Math.min(s.legDuration,s.legSeconds+dt);
 if(s.legSeconds<s.legDuration-1e-8)return {active:true,event:null};
 if(s.phase==='outbound'){
  if(!destinationReady)return {active:true,event:'awaiting-destination'};
  s.phase='observing';s.legSeconds=s.legDuration;return {active:true,event:'destination-reached'};
 }
 delete m.planetExpedition;return {active:false,event:'carrier-returned'};
}
export function expeditionTelemetry(m){
 if(!isPlanetExpedition(m))return null;
 const s=m.planetExpedition,p=environmentProfile(s.bodyId),observing=s.phase==='observing';
 return {destination:p.name,destinationId:s.bodyId,phase:s.phase,progress:clamp(s.legSeconds/s.legDuration,0,1),
  title:observing?p.name.toUpperCase()+(p.visualKind==='radar-disk'?' · RADAR REFERENCE':p.visualKind==='observed-disk'?' · DISK OBSERVATION':p.visualKind==='mapped-atmosphere'?' · ATMOSPHERIC OBSERVATION':' · GLOBE OBSERVATION'):s.phase==='outbound'?(s.bodyId==='mars'?'MARS ORBITAL OBSERVATION':p.name.toUpperCase()+' · CARRIER TRANSIT'):'RETURNING TO ASTRA / MARS',
  survey:s.survey||{progress:0,target:false},detail:s.detail||{progress:0,target:false},routeLabel:p.observationOnly?p.name+' observation · fictional compressed journey, not a trajectory':s.bodyId==='mars'?'Mars orbital observation · illustrative camera route':'Moon expedition from Mars · fictional compressed journey, not a trajectory',clockRate:EXPEDITION_TIMING.clockRate,elapsedGameSeconds:s.elapsedGameSeconds,
  originalWorldId:m.worldId,originName:'Mars / Gale region',anchor:{...s.anchor},profile:observing?p:null,
  note:observing&&p.observationOnly?p.terrainSource:observing?'Verified reference topography, display scale illustrative; no landing or surface physics in this milestone.':'Original Mars crash-site clock, resources and return anchor preserved.',
  returnLabel:s.phase==='returning'?'Returning…':s.phase==='outbound'?'Abort & return to Astra':'Return to Astra'};
}

export const SURVEY_REGIONS=Object.freeze({
 mars:Object.freeze({name:'Gale Crater region',lat:-4.6,lon:137.4,extentM:280000,source:'https://science.nasa.gov/photojournal/proposed-msl-site-in-gale-crater/',coordinateNote:'Representative NASA MSL regional coordinates; not a metre-scale rover landing-site map.'}),
 moon:Object.freeze({name:'Mare Tranquillitatis / Apollo 11 region',lat:.67408,lon:23.47297,extentM:160000,source:'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm',coordinateNote:'Apollo 11 historical site reference. Coarse global LOLA cannot reproduce the landing site at human scale.'})
});
export function toggleRegionalSurvey(m){
 if(!isPlanetExpedition(m)||m.planetExpedition.phase!=='observing')return {ok:false,message:'Reach the destination globe first.'};
 if(giantObservationProfile(m.planetExpedition.bodyId))return {ok:false,message:'No playable landing or site survey is implemented for this observation-only destination.'};
 const s=m.planetExpedition;s.survey??={progress:0,target:false};s.detail??={progress:0,target:false};if(s.detail.target||s.detail.progress>0)return {ok:false,message:'Return to regional survey before leaving it.'};s.survey.target=!s.survey.target;
 return {ok:true,message:s.survey.target?'Zooming to measured regional relief (coarse DEM; no landing).':'Returning to globe observation.'};
}

export function toggleSiteDetail(m){
 if(!isPlanetExpedition(m)||m.planetExpedition.phase!=='observing')return {ok:false,message:'Reach the chosen globe first.'};
 if(giantObservationProfile(m.planetExpedition.bodyId))return {ok:false,message:'No playable landing or site survey is implemented for this observation-only destination.'};
 const s=m.planetExpedition;s.detail??={progress:0,target:false};if(!s.detail.target&&s.detail.progress<=0&&(!s.survey?.target||s.survey.progress<.999))return {ok:false,message:'Open regional survey first.'};
 s.detail.target=!s.detail.target;return {ok:true,message:s.detail.target?'Preparing measured local source crop; not a landing.':'Returning to broader regional relief.'};
}
