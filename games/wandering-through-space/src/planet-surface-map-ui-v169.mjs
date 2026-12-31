import {syncGaleWalkUI} from './gale-walk-experiment-v325.mjs';
import {syncSurveyLogMapUI} from './survey-log-map-v314.mjs';
import {marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';
import {mountWrightOptical,clearWrightOptical} from './pluto-wright-optical-map-v237.mjs';
import {mountEuropaFom} from './europa-fom-map-v212.mjs';
import {mountSurveyBodyOverview,clearSurveyBodyOverview} from './survey-body-overview-v190.mjs';
import {mountVenusVeneraReference,clearVenusVeneraReference} from './venus-venera-history-v186.mjs';
import {mountGaleREMSReference} from './gale-rems-history-v183.mjs';
const isEnceladusObservation=v=>v?.active===true&&v.kind==='enceladus-aziz-regional-observation';
const isOvdaObservation=v=>v?.active===true&&v.kind==='venus-ovda-regional-observation';
// UI follows the actual active survey scene, not the preserved carrier mission.
export function planetSurfaceMapContext(world){
 const v=world.planetSurface;if(!v?.active)return null;if(isEnceladusObservation(v))return {localLabel:'Aziz vicinity source region',description:'Read-only historical Cassini 20.2 km projected crop; central cross is dataset centre, not player position. No landing or waypoints. Atlas independent.'};if(isOvdaObservation(v))return ovdaMapContext();
 const name=v.field.siteName||v.profile.name;
 return {localLabel:name+' terrain',description:name+' local survey terrain is read-only. Silver marker: return beacon. White marker: your position. The independent celestial atlas cannot change the survey or carrier return anchor.'};
}
export function applyPlanetSurfaceMapUI(world,{local=false,doc=globalThis.document}={}){
 syncSurveyLogMapUI(world,{local,doc});
 syncGaleWalkUI(world,{local,doc});
 const v=world.planetSurface;if(!v?.active){clearWrightOptical(world);return false;}const heritage=doc?.getElementById?.('mars-history-sites');if(heritage)heritage.hidden=true;if(world.atlasBridge?.active||v.field?.siteId!=='pluto-wright-west')clearWrightOptical(world);if(isEnceladusObservation(v)){clearSurveyBodyOverview(world);clearVenusVeneraReference(world);return enceladusMapUI(world,{local,doc});}if(isOvdaObservation(v)){clearSurveyBodyOverview(world);clearVenusVeneraReference(world);return ovdaMapUI(world,{local,doc});}
 const name=v.field.siteName||v.profile.name,$=id=>doc?.getElementById(id);
 const set=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value;};
 set('radar-caption',name.toUpperCase()+' TERRAIN');
 const radar=$('world-map'),aria='Expand '+name+' local terrain map';
 if(radar&&radar.getAttribute('aria-label')!==aria)radar.setAttribute('aria-label',aria);
 if(!local||world.atlasBridge?.active)return true;
 const f=v.field,dest=marsGroundSurveySite(f.siteId)?'your preserved Surveyor ground location':'Astra',range=Math.hypot(v.position.x-v.anchor.x,v.position.z-v.anchor.z);
 set('map-title',name+' / local terrain');
 const metricSuffix=v.id!=='europa'&&f.measuredSourceValidated===true?' · equal X/Z metre scale':'';
 set('map-subtitle',Math.round(f.size.x)+' × '+Math.round(f.size.z)+' m · '+(v.measured?'measured crop':'source reconstruction')+(v.measured&&v.field.sourceEpoch?' · '+v.field.sourceEpoch:'')+metricSuffix);
 if(v.id==='moon'&&f.geographicSourceValidated===true){set('map-subtitle',Math.round(f.size.x)+' × '+Math.round(f.size.z)+' m · '+f.mapSourceLabel+' · '+f.sourceEpoch+metricSuffix);}
 if(v.id==='europa')set('map-subtitle',Math.round(f.size.x)+' × '+Math.round(f.size.z)+' m · '+f.mapSourceLabel+' · ~180 m effective relief · historical '+f.sourceEpoch+' · equal X/Z metre scale');
 if(f.siteId==='pluto-wright-west'||marsGroundSurveySite(f.siteId))set('map-subtitle',Math.round(f.size.x)+' × '+Math.round(f.size.z)+' m · '+f.mapSourceLabel+' · '+f.sourceEpoch);
 const grid=(v.id==='moon'||v.id==='europa'||f.siteId==='pluto-wright-west'||marsGroundSurveySite(f.siteId))&&f.geographicSourceValidated===true?f.coordinateText?.(v.position.x,v.position.z):null;
 set('waypoint-label','White: your position. Silver: return beacon · '+range.toFixed(1)+' m away. '+(range<5?'Close map and use E / Interact to return to '+dest+'.':'Walk within 5 m of the beacon to return to '+dest+'.')+' Local terrain map is read-only.'+(f.measuredSourceValidated===true?' Charcoal: unplotted samples or outside the source map; not a walkability indicator.':'')+(grid?' Game grid: '+grid+(v.id==='europa'||f.siteId==='pluto-wright-west'?' (3-decimal approximate source display; not absolute location). ':' (4-decimal display, not accuracy). ')+(f.registeredUncertainty||'Relative vertical LE 0.77 m; LOLA RMS 1.81 m.')+' Not an exact hardware location.':''));
 for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference']){const el=$(id);if(el)el.hidden=true;}
 mountEuropaFom(world,doc);
 mountWrightOptical(world,doc);
 mountSurveyBodyOverview(world,doc);
 mountGaleREMSReference(world,doc);
 mountVenusVeneraReference(world,doc);
 return true;
}
function ovdaMapContext(){return {localLabel:'Ovda Regio source region',description:'Read-only 38 km source relief crop; central cross marks dataset center, not player position. No landing or waypoints. Celestial atlas is a separate reference.'};}
function ovdaMapUI(w,{local=false,doc=globalThis.document}={}){const v=w.planetSurface;if(!isOvdaObservation(v))return false;const set=(id,text)=>{const x=doc?.getElementById(id);if(x&&x.textContent!==text)x.textContent=text;};set('radar-caption','OVDA REGIO · SOURCE');const radar=doc?.getElementById('world-map');radar?.setAttribute('aria-label','Expand read-only Ovda Regio regional relief map');if(!local||w.atlasBridge?.active)return true;set('map-title','Ovda Regio / source relief');set('map-subtitle','38.31 × 38.43 km tangent relief · source map 39.0 × 39.0 km projected pixel crop, equal axes · 4.501°S / 83.502°E · 600 m source posting, 1–3 km effective');set('waypoint-label','Source bbox 4.316–4.686°S / 83.318–83.687°E. Central cross is source center, not your location. E / Interact returns to Astra. No waypoint or landing.');for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference']){const e=doc?.getElementById(id);if(e)e.hidden=true;}return true;}

function enceladusMapUI(w,{local=false,doc=globalThis.document}={}){const v=w.planetSurface;if(!isEnceladusObservation(v))return false;const set=(id,text)=>{const x=doc?.getElementById(id);if(x&&x.textContent!==text)x.textContent=text;};set('radar-caption','AZIZ VICINITY · SOURCE');const radar=doc?.getElementById('world-map');radar?.setAttribute('aria-label','Expand read-only Enceladus source relief map');if(!local||w.atlasBridge?.active)return true;set('map-title','Enceladus / Aziz vicinity');set('map-subtitle','20.2 × 20.2 km projected · equal projected axes · 200 m source grid (~400 m footprint) · Schenk & McKinnon 2024');set('waypoint-label','Source crop 15.028–19.546°N / 9.231–13.748°E, planetocentric east. Heights relative source triaxial figure, −1,396 to +838 m. Hybrid stereo/control interpolated in places (25–100 m reported vertical precision, varies). Centre cross is dataset centre, not player. Historical grayscale, no live weather. E returns to Astra. No waypoint or landing.');for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference']){const e=doc?.getElementById(id);if(e)e.hidden=true;}return true;}
