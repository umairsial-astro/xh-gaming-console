import {clearGaleWalkUI,galeWalkModel,drawGaleWalk} from './gale-walk-experiment-v325.mjs';
import {surveyScannerHUD,frameSurveyScanner,clearSurveyScanner} from './survey-scanner-world-v306.mjs';
import {ctxGroundOffer,sameCtxGroundEntry,olympusWeather,syncHiriseGroundPrompt,syncGaleHiriseGroundPrompt} from './mars-olympus-ground-entry-v287.mjs';
import {OLYMPUS_GROUND_SITE,MELAS_GROUND_SITE,HELLAS_GROUND_SITE,AEOLIS_GROUND_SITE,GUSEV_GROUND_SITE,ELYSIUM_MONS_GROUND_SITE,JEZERO_GROUND_SITE,ARGYRE_GROUND_SITE,UTOPIA_GROUND_SITE,EBERSWALDE_GROUND_SITE,JEZERO_HIRISE_GROUND_SITE,GALE_HIRISE_GROUND_SITE,marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';
import {clearWrightOptical} from './pluto-wright-optical-map-v237.mjs';
import {attachMercurySolarDisk,frameMercurySolarDisk,MERCURY_SOLAR_REFERENCE} from './mercury-vacuum-sun-v245.mjs';
import {clearEuropaFom} from './europa-fom-map-v212.mjs';
import {clearSurveyBodyOverview} from './survey-body-overview-v190.mjs';
import {clearVenusVeneraReference} from './venus-venera-history-v186.mjs';
import {clearGaleREMSReference} from './gale-rems-history-v183.mjs';
import {attachPlutoHazeSky,updatePlutoHaze,positionPlutoHaze,plutoWeatherText} from './pluto-survey-haze-v183.mjs';
import {surveyDaySeconds,updateSurveySourceLocation,solarSurveyPresentation} from './survey-solar-clock-v175.mjs';
import {isRegionalObservation,isOvdaObservation,openOvdaObservation,stepOvdaObservation,lookOvdaObservation,frameOvdaObservation,ovdaInstrument,drawOvdaMap,clearOvdaObservation} from './venus-ovda-observation-v173.mjs';
import {isEnceladusObservation,openEnceladusObservation,arrivedEnceladusObservation,enceladusInstrument,clearEnceladusObservation} from './enceladus-regional-v217.mjs';
import {drawSurveyMap} from './planet-survey-map-raster-v172.mjs';
import {surveyLogMapModel,drawSurveyLogMap,clearSurveyLogMapUI,syncSurveyFieldReference,clearSurveyFieldReference,surveyLogOpticalLayer,surveyLogOpticalUnavailable} from './survey-log-map-v314.mjs';
import {gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {arrivedSurveyBody,canSurveyBody} from './planet-survey-authorization-v171.mjs';
import {applyPlanetSurfaceMapUI} from './planet-surface-map-ui-v169.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {loadPlanetModule,loadModel,releaseModel,loadSurveyModel,releaseSurveyModel} from './planetary-assets-v168.mjs';
import {terrainHeightfield} from './planet-heightfield-v168.mjs';
import {updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),write=(id,s)=>{const e=document.getElementById(id);if(e)e.textContent=s;};
const SKY={mercury:0,moon:0,europa:0,pluto:0x030508,mars:0x91735e,venus:0x9a824d,earth:0x7fadc5};
const NIGHT={mercury:0,moon:0,europa:0,pluto:0x010204,mars:0x050406,venus:0x080605,earth:0x030711};
const TAU=Math.PI*2,RAD=Math.PI/180,WEATHER_INTERVAL=.25;
const europaDated=f=>{try{return gameCelestialSource(f,'europa').bodySource==='dated-horizons';}catch{return false;}};
const authorized=(f,id)=>arrivedSurveyBody(f,id,id==='europa'&&europaDated(f));
const wrap=(value,period)=>((value%period)+period)%period;
const smooth=(low,high,value)=>{const t=clamp((value-low)/(high-low),0,1);return t*t*(3-2*t);};

export function surveyClock(id,profile,module){
 const terrain=profile.terrain||{},surface=profile.surface||{},scenario=terrain.climateScenario;
 const latitude=Number.isFinite(terrain.latitudeDeg)?terrain.latitudeDeg:surface.terrainLatitudeDeg;
 const longitude=Number.isFinite(terrain.longitudeDeg)?terrain.longitudeDeg:surface.terrainLongitudeDeg;
 const args={timeSeconds:0};
 // Omit unregistered coordinates. In particular, null must not replace the
 // temperate Earth sampler's own illustrative 45-degree latitude with zero.
 if(Number.isFinite(latitude))args.latitudeDeg=latitude;
 if(Number.isFinite(longitude))args.longitudeDeg=longitude;
 const localEarth=id==='earth'&&typeof module.sampleTerrainWeather==='function';
 const lat=Number.isFinite(latitude)?latitude:scenario?.latitudeDeg??0;
 const lon=Number.isFinite(longitude)?longitude:scenario?.longitudeDeg??0;
 const period=surveyDaySeconds(id,profile);if(!Number.isFinite(period)||period<=0)throw Error('No verified solar period for this surface profile');
 // Earth/Mars/Venus count from midnight; Mercury/Moon/Pluto thermal samplers
 // count from noon. Mars retains its existing afternoon thermal lag.
 const noonPhase=id==='earth'||id==='mars'||id==='venus'?Math.PI:0;
 const startHour=10.5,phase=(startHour/24-.5)*TAU+noonPhase;
 const offset=wrap(phase/TAU-lon/360,1)*period;
 return {args,sample:localEarth?module.sampleTerrainWeather:module.sampleWeather,
  state:{representative:true,live:false,timeOffsetSeconds:offset,solarDaySeconds:period,
   latitudeDeg:lat,longitudeDeg:lon,coordinatesAreIllustrative:!Number.isFinite(latitude)||!Number.isFinite(longitude),
   noonPhaseRad:noonPhase,rotationSign:Math.sign(profile.siderealHours||1),
   elapsedSeconds:0,sampleTimeSeconds:offset,localSolarHours24:startHour,
   note:'Representative solar phase starts at 43.75% of the mean solar day; true Earth-unit elapsed time advances the reference solar day. The equinoctial sky is not a dated ephemeris or live weather.'}};
}

function updateWind(v){
 const q=v.weather,vector=q.windVectorEastNorthMps;
 const east=Array.isArray(vector)?vector[0]:vector?.east,north=Array.isArray(vector)?vector[1]:vector?.north;
 if(Number.isFinite(east)&&Number.isFinite(north)){v.wind.set(east,0,-north);return;}
 const speed=Number.isFinite(q.windMps)?q.windMps:0,angle=(Number.isFinite(q.windDirectionDeg)?q.windDirectionDeg:0)*RAD;
 // Mars's source createMarsDust uses a heading TO +X, increasing toward +Z.
 // All other direction-only profiles use a meteorological FROM bearing.
 if(v.id==='mars')v.wind.set(Math.cos(angle)*speed,0,Math.sin(angle)*speed);
 else v.wind.set(-Math.sin(angle)*speed,0,Math.cos(angle)*speed);
}

function updateEnvironment(v){
 const clock=v.clock,q=v.weather,lat=clock.latitudeDeg*RAD;
 const phase=wrap(clock.sampleTimeSeconds/clock.solarDaySeconds+clock.longitudeDeg/360,1)*TAU-clock.noonPhaseRad;
 const h=phase*clock.rotationSign,s=Math.sin(h),c=Math.cos(h),sl=Math.sin(lat),cl=Math.cos(lat);
 const elevation=cl*c,day=smooth(-.09,.24,elevation),cloud=clamp(Number(q.cloudCover)||0,0,1);
 clock.localSolarHours24=wrap(phase/TAU+.5,1)*24;
 v.sunDirection.set(-s,elevation,sl*c).normalize();v.sun.position.copy(v.sunDirection).multiplyScalar(500);
 const cloudOpacity=v.id==='earth'?cloud*(v.profile.terrain?.weatherEffects?.cloudShadow?.lowCloudOpacityMax??.42):0;
 const attenuation=(1-cloudOpacity)*(v.id==='mars'?1-clamp(Number(q.dustOpacity)||0,0,1)*.55:1);
 v.sun.intensity=(v.id==='venus'?.65:2.6)*Math.pow(Math.max(0,elevation),.45)*attenuation;
 v.ambient.intensity=(['moon','mercury','europa'].includes(v.id)?.007:.025)+day*(v.id==='venus'?.78:['moon','mercury','europa'].includes(v.id)?.09:.43+(v.id==='earth'?cloud*.12:0));
 v.sky.copy(v.nightColor).lerp(v.dayColor,day);
 if(v.id==='earth')v.sky.lerp(v.cloudColor,cloud*.28*day);
 const sky=v.scene.userData.sky;sky.horizon.copy(v.sky);sky.ground.copy(v.sky).multiplyScalar(.5);sky.day=day;if(v.id==='pluto')updatePlutoHaze(v,elevation);
 if(v.scene.fog){v.scene.fog.color.copy(v.sky);v.scene.fog.density=v.id==='venus'?.009:v.id==='mars'?(Math.sqrt(-Math.log(.04))/Math.max(100,Number(q.visibilityMeters)||16000)):.001+cloud*.00045+clamp(Number(q.precipitation)||0,0,8)*.0001;}
 const night=1-smooth(-.13,.06,elevation);
 v.skyOptions.visibility=v.id==='venus'?0:night*(v.id==='pluto'?.85:.94)*(v.id==='earth'?1-cloud*.9:v.id==='mars'?1-clamp(Number(q.dustOpacity)||0,0,1)*.8:1);
 // Measured catalogue positions, with an explicitly illustrative equinoctial
 // orientation. This frame places its RA=0 solar direction at the same phase
 // as the thermal sampler; it makes no dated star/planet alignment claim.
 v.starMatrix.set(-s,c,0,0,cl*c,cl*s,sl,0,sl*c,sl*s,-cl,0,0,0,0,1);
 v.starOrientation.setFromRotationMatrix(v.starMatrix).normalize();
 v.skyOptions.seconds=clock.sampleTimeSeconds;v.skyNeedsUpdate=true;
 if(v.earth){v.earth.wetTarget=clamp((Number(q.precipitation)||0)/3.5,0,1);v.earth.cloudTransmission=1-cloudOpacity;}
}

export function sampleSurfaceWeather(v){
 updateSurveySourceLocation(v);
 v.clock.elapsedSeconds=v.elapsed;v.clock.sampleTimeSeconds=v.clock.timeOffsetSeconds+v.elapsed;
 v.weatherArgs.timeSeconds=v.clock.sampleTimeSeconds;v.weather=v.weatherSampler(v.weatherArgs);
 updateWind(v);updateEnvironment(v);v.nextWeather=v.elapsed+WEATHER_INTERVAL;
}

function prepareEarthMotion(v){
 const meta=v.profile.terrain||{},water=meta.water||{},vegetation=meta.vegetation||{};
 const e={water:[],crowns:[],grass:[],normalMaps:[],swayAxis:new T.Vector3(0,0,-1),swayQuaternion:new T.Quaternion(),
  maxSway:clamp(vegetation.windSwayRadiansMax??.025,0,.025),wetness:0,wetTarget:0,wetMaterial:null,
  wetRoughness:meta.weatherEffects?.rain?.soilWetRoughness??.62,wetColorMultiplier:meta.weatherEffects?.rain?.soilWetColorMultiplier??.78,
  cloudTransmission:1,lastNormalUpdate:-1};
 v.root.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const position=o.geometry.attributes.position;
  if((water.nodes||[]).includes(o.name)){
   position.setUsage(T.DynamicDrawUsage);
   const base=new Float32Array(position.array),phase=new Float32Array(position.count),start=new Float32Array(position.count);
   for(let i=0;i<position.count;i++){phase[i]=base[i*3]*.33+base[i*3+2]*.11;start[i]=Math.sin(phase[i]);}
   e.water.push({mesh:o,position,base,phase,start,
    amplitude:Math.min(water.waveAmplitudeM??.13,o.userData.waveAmplitudeM??.13)* (o.name==='Water_Stream'?.06:.22),
    frequency:TAU/Math.max(1,o.userData.wavePeriodSeconds??water.wavePeriodSeconds??5.7)});
   const materials=Array.isArray(o.material)?o.material:[o.material];
   for(const material of materials)if(material?.normalMap&&!e.normalMaps.includes(material.normalMap))e.normalMaps.push(material.normalMap);
  }else if(/^Coastal_Tree_Foliage_/.test(o.name)&&o.userData.windResponsive){
   e.crowns.push({mesh:o,base:o.quaternion.clone(),phase:o.position.x*.071+o.position.z*.043,
    maxSway:Math.min(e.maxSway,o.userData.maximumSwayRadians??e.maxSway)});
  }else if(o.name==='Coastal_Grass_Foliage'&&o.userData.windResponsive){
   position.setUsage(T.DynamicDrawUsage);
   const base=new Float32Array(position.array),height=new Float32Array(position.count),phase=new Float32Array(position.count),index=o.geometry.index,total=index?index.count:position.count;
   // Each grass blade keeps its root vertices fixed; rotating this combined
   // mesh about the terrain origin would move entire clumps off the ground.
   for(let i=0;i+2<total;i+=3){const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2,low=Math.min(base[a*3+1],base[b*3+1],base[c*3+1]);height[a]=Math.max(height[a],base[a*3+1]-low);height[b]=Math.max(height[b],base[b*3+1]-low);height[c]=Math.max(height[c],base[c*3+1]-low);}
   for(let i=0;i<position.count;i++)phase[i]=base[i*3]*.17+base[i*3+2]*.113;
   e.grass.push({position,base,height,phase});
  }else if(o.name==='Terrain_Ground'&&!Array.isArray(o.material)){
   e.wetMaterial=o.material;e.dryColor=o.material.color.clone();e.dryRoughness=o.material.roughness;
  }
 });
 return e;
}

function stepEarthMotion(v,dt){
 const e=v.earth;if(!e)return;
 const speed=v.wind.length(),strength=clamp(speed/12,0,1),wx=speed>1e-8?v.wind.x/speed:0,wz=speed>1e-8?v.wind.z/speed:0,t=v.elapsed;
 const normalsDue=t-e.lastNormalUpdate>=.15;
 for(const water of e.water){const a=water.position.array,amplitude=water.amplitude*(.3+.7*strength),phase=t*water.frequency;
  for(let i=0;i<water.position.count;i++)a[i*3+1]=water.base[i*3+1]+amplitude*(Math.sin(water.phase[i]-phase)-water.start[i]);
  water.position.needsUpdate=true;if(normalsDue)water.mesh.geometry.computeVertexNormals();
 }
 if(normalsDue)e.lastNormalUpdate=t;
 for(const map of e.normalMaps){map.offset.x=wrap(map.offset.x-v.wind.x*dt*.0008,1);map.offset.y=wrap(map.offset.y+v.wind.z*dt*.0008,1);}
 if(speed>1e-8)e.swayAxis.set(wz,0,-wx);
 for(const crown of e.crowns){const angle=crown.maxSway*strength*(.62+.38*Math.sin(t*1.15+crown.phase));e.swayQuaternion.setFromAxisAngle(e.swayAxis,angle);crown.mesh.quaternion.copy(crown.base).premultiply(e.swayQuaternion);}
 for(const grass of e.grass){const a=grass.position.array;for(let i=0;i<grass.position.count;i++){const d=grass.height[i]*e.maxSway*strength*(.6+.4*Math.sin(t*2.3+grass.phase[i]));a[i*3]=grass.base[i*3]+wx*d;a[i*3+2]=grass.base[i*3+2]+wz*d;}grass.position.needsUpdate=true;}
 e.wetness+=(e.wetTarget-e.wetness)*(1-Math.exp(-dt/9));
 if(e.wetMaterial){e.wetMaterial.color.copy(e.dryColor).multiplyScalar(1-(1-e.wetColorMultiplier)*e.wetness);e.wetMaterial.roughness=e.dryRoughness+(e.wetRoughness-e.dryRoughness)*e.wetness;}
}

function moveSurface(v,x,z,stepHeight){
 const floor=v.field.heightAt(x,z),current=v.field.heightAt(v.position.x,v.position.z);
 if(Number.isFinite(floor)&&floor-current<stepHeight){v.position.x=x;v.position.z=z;return true;}return false;
}
export const deployEnceladusObservation=w=>openEnceladusObservation(w,{releaseModel});
export function deployOvdaObservation(w){return openOvdaObservation(w,{loadModel,releaseModel});}
export function canSurveySurface(id){return canSurveyBody(id);}
export function surfaceInstrument(w){const v=w.planetSurface;if(!v?.active)return;if(isEnceladusObservation(v)){applyPlanetSurfaceMapUI(w);enceladusInstrument(w);return;}if(isOvdaObservation(v)){applyPlanetSurfaceMapUI(w);ovdaInstrument(w);return;}syncHiriseGroundPrompt(w);syncGaleHiriseGroundPrompt(w);const p=v.profile,q=v.weather,ctxSite=marsGroundSurveySite(v.field?.siteId),groundCtx=!!ctxSite,returnLabel=groundCtx?'Surveyor ground location':'Astra',near=Math.hypot(v.position.x-v.anchor.x,v.position.z-v.anchor.z)<5;
 applyPlanetSurfaceMapUI(w);
 // The actual carrier remains parked with its original control owner.
 // Surface UI describes only the foreground survey, not preserved pilot state.
 const root=w.root,host=document.getElementById('world-host'),hud=document.getElementById('world-hud');
 if(root?.dataset){root.dataset.bridgeView='';root.dataset.bridgeDisplay='';}
 if(host){host.setAttribute('aria-label','Interactive '+p.name+' local surface survey; WASD or touch to move, drag to look, E at return beacon to return to '+returnLabel+'.');host.removeAttribute?.('aria-description');}
 if(hud?.dataset)for(const key of ['flight','driving','interior','localSpace'])hud.dataset[key]='false';
 for(const id of ['flight-telemetry','cabin-telemetry','rover-telemetry','precision-mode-button','expedition-retry','solar-light']){const e=document.getElementById(id);if(e)e.hidden=true;}
 write('sol','LOCAL SURVEY');
 // The legacy carrier equipment card is not a held instrument in this scene.
 const eq=document.getElementById('equipped-card');
 if(eq){if(v._surveyEquipmentHidden===undefined)v._surveyEquipmentHidden=!!eq.hidden;eq.hidden=true;}
 const geo=v.measured?v.field.geoAt?.(v.position.x,v.position.z):null,loc=v.field.siteName||p.name,precision=Math.max(1,Math.min(5,Math.trunc(v.field.coordinatePrecision??4))),coord=geo&&Number.isFinite(geo.latitudeDeg)&&Number.isFinite(geo.longitudeDeg)?(v.field.coordinateText?.(v.position.x,v.position.z)||Math.abs(geo.latitudeDeg).toFixed(precision)+'°'+(geo.latitudeDeg<0?'S':'N')+' / '+Math.abs(geo.longitudeDeg).toFixed(precision)+'°'+(geo.longitudeDeg<0?'W':'E')):null;
 write('coordinates',coord?loc.toUpperCase()+' · GRID '+coord:p.name.toUpperCase()+' / LOCAL SURVEY');if((v.id==='moon'||v.id==='europa'||v.field.siteId==='pluto-wright-west'||groundCtx)&&v.field.coordinateTitle)document.getElementById('coordinates')?.setAttribute('title',v.field.coordinateTitle);const time=solarSurveyPresentation(v);write('sol-clock',time.text);document.getElementById('sol-clock')?.setAttribute('title',time.title);
 const mercury=v.id==='mercury',venus=v.id==='venus',pluto=v.id==='pluto'?plutoWeatherText(q):null,wright=v.field.siteId==='pluto-wright-west';
 write('weather-reading',groundCtx?'REP. IDEALIZED PRESSURE '+q.pressurePa.toFixed(1)+' Pa · illustrative thermal cycle · wind/dust not modeled':v.id==='europa'?'THIN O₂ EXOSPHERE · no weather wind modeled · local temperature/radiation unknown':pluto?pluto.reading:mercury?'REP. REGOLITH '+q.temperatureK.toFixed(1)+' K · effectively airless · no wind':venus?'REP. CO₂ '+q.temperatureK.toFixed(1)+' K · '+(q.pressurePa/100000).toFixed(0)+' bar · surface wind '+q.windMps.toFixed(1)+' m/s':'REP. '+(q.temperatureKind||'Temperature')+' '+q.temperatureK.toFixed(1)+' K · '+q.pressurePa.toLocaleString('en',{maximumFractionDigits:1})+' Pa · Wind '+q.windMps.toFixed(1)+' m/s');const we=document.getElementById('weather-reading');if(we)we.setAttribute('title',groundCtx?'Pressure estimate uses 636 Pa reference and 11 km scale height vs historical registered source areoid elevation; illustrative only, no local observed weather or flight model.':v.id==='europa'?'NASA Europa: very thin oxygen atmosphere, intense Jovian radiation; local pressure, temperature and radiation are not predicted here. Representative near-vacuum game visuals only.':pluto?pluto.title:mercury?'Illustrative solid-surface thermal cycle. Mercury exosphere pressure upper bound 5×10⁻¹⁰ Pa; no air temperature or weather wind. '+MERCURY_SOLAR_REFERENCE.label:venus?'Representative surface CO₂, 737 K and 92 bar; upper cloud wind is separate, not applied at ground. No rain at surface; not live weather.':'Representative physics-based scenario; not a measured current forecast or observed local weather.');

 write('objective',groundCtx?ctxSite.title+' · HISTORICAL REGISTERED '+([JEZERO_HIRISE_GROUND_SITE,GALE_HIRISE_GROUND_SITE].includes(ctxSite.siteId)?'HIRISE SURVEY':'CTX SURVEY'):v.id==='europa'?'EUROPA · HISTORICAL LOCAL GAME SURVEY':wright?'PLUTO · WRIGHT MONS HISTORICAL SOURCE SURVEY':pluto?pluto.objective:v.id==='venus'?'VENUS · SHIELDED ROBOTIC SURVEY':p.name.toUpperCase()+' · SURFACE SURVEY');
 write('objective-distance',pluto&&!wright?pluto.detail:v.measured?(v.sourceLabel||'Measured local height data')+' · '+(v.field.environmentLabel||'representative thermal/weather scenario'):'Source-based local reconstruction · geography not registered · simulated weather');
 write('world-controls','WASD / touch: move · Mouse / drag: look · Shift: run · Space: hop · E at beacon: return');
 write('interaction-text',near?'E · Return to '+returnLabel:'Return beacon '+Math.round(Math.hypot(v.position.x-v.anchor.x,v.position.z-v.anchor.z))+' m');
 const action=document.getElementById('world-interact');if(action){action.hidden=false;action.disabled=!near;action.setAttribute('aria-label','Return to '+returnLabel+' at survey beacon');action.removeAttribute?.('title');}
 for(const id of ['expedition-open','expedition-survey','expedition-site','moon-sortie-start','travel-mode-button','local-space-button','astra-speed-control','astra-cruise-hold']){const e=document.getElementById(id);if(e)e.hidden=true;}surveyScannerHUD(w);frameSurveyScanner(w);syncSurveyFieldReference(w);
}
function returnMarker(position){const g=new T.Group();g.name='Survey return beacon';g.position.copy(position);const metal=new T.MeshStandardMaterial({color:0xd9dde1,metalness:.6,roughness:.35}),light=new T.MeshBasicMaterial({color:0xf8fafc});
 const mast=new T.Mesh(new T.CylinderGeometry(.035,.055,2,8),metal);mast.position.y=1;g.add(mast);const lamp=new T.Mesh(new T.SphereGeometry(.12,12,8),light);lamp.position.y=2.1;g.add(lamp);const circle=new T.Mesh(new T.TorusGeometry(1.15,.025,5,48),light);circle.rotation.x=Math.PI/2;circle.position.y=.055;g.add(circle);return g;}
export async function deployPlanetSurface(w,id,{site=null}={}){
 const ctxSite=id==='mars'?marsGroundSurveySite(site):null,groundCtx=!!ctxSite,entry=groundCtx?ctxGroundOffer(w,{site}):null;
 if(site!==null&&!groundCtx&&!((id==='moon'&&site==='tycho-west-flank')||(id==='pluto'&&site==='pluto-wright-west')))return false;
 if(w.disposed||w.overlay||w.planetSurface?.active)return false;
 if(!(groundCtx?entry:authorized(w.m.astraNavigation,id))){w.onNotice(groundCtx?ctxSite.short+' survey requires your actual grounded Surveyor location inside its registered source crop.':'Surface survey requires arrival and station keeping at the requested world.');return false;}
 const priorInteriorDiagnostic=w.stage?.host?.dataset?.interior;
 const token=Symbol(id);w._surfaceLoadToken=token;w.release();w.overlay='planet-loading';syncHiriseGroundPrompt(w);syncGaleHiriseGroundPrompt(w);w.onNotice('Preparing '+id+' terrain and surface instruments…');let root,scene;
 try{const module=id==='europa'?await import('./europa-yelland-survey-v212.mjs'):await loadPlanetModule(id);let p=module.profile;if(!p.terrainUrl)throw new Error('This world currently has an orbital model only');
  let field,measuredSource=false,sourceLabel=null;
  if(groundCtx){
   const load=site===OLYMPUS_GROUND_SITE?(await import('./mars-olympus-ctx-source-v286.mjs')).loadOlympusCtxSurvey:site===MELAS_GROUND_SITE?(await import('./mars-melas-ctx-source-v289.mjs')).loadMelasCtxSurvey:site===HELLAS_GROUND_SITE?(await import('./mars-hellas-ctx-source-v290.mjs')).loadHellasCtxSurvey:site===AEOLIS_GROUND_SITE?(await import('./mars-aeolis-ctx-source-v291.mjs')).loadAeolisCtxSurvey:site===GUSEV_GROUND_SITE?(await import('./mars-gusev-ctx-source-v292.mjs')).loadGusevCtxSurvey:site===ELYSIUM_MONS_GROUND_SITE?(await import('./mars-elysium-mons-ctx-source-v293.mjs')).loadElysiumMonsCtxSurvey:site===JEZERO_GROUND_SITE?(await import('./mars-jezero-ctx-source-v295.mjs')).loadJezeroCtxSurvey:site===ARGYRE_GROUND_SITE?(await import('./mars-argyre-ctx-source-v298.mjs')).loadArgyreCtxSurvey:site===UTOPIA_GROUND_SITE?(await import('./mars-utopia-ctx-source-v299.mjs')).loadUtopiaCtxSurvey:site===EBERSWALDE_GROUND_SITE?(await import('./mars-eberswalde-ctx-source-v301.mjs')).loadEberswaldeCtxSurvey:site===JEZERO_HIRISE_GROUND_SITE?(await import('./mars-jezero-hirise-source-v296.mjs')).loadJezeroHiriseSurvey:site===GALE_HIRISE_GROUND_SITE?(await import('./mars-gale-hirise-source-v297.mjs')).loadGaleHiriseSurvey:null;
   if(!load)throw Error('No verified historical ground source loader for this registered crop');
   const prepared=await load({software:w.software,quality:w.settings.quality});root=prepared.root;field=prepared.field;measuredSource=prepared.measured;sourceLabel=prepared.sourceLabel;
   const x=entry.x,z=entry.z,y=field.heightAt(x,z),at=field.geoAt(x,z);
   if(!at||!Number.isFinite(y)||!Number.isFinite(field.heightAt(x,z+2.3)))throw Error('Actual '+ctxSite.short+' entry lacks registered source footing');
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const h=field.heightAt(x+a,z+b);if(!Number.isFinite(h)||Math.abs(h-field.heightAt(x+a+1,z+b))>.26||Math.abs(h-field.heightAt(x+a,z+b+1))>.26)throw Error('Source survey approach lacks walkable game footing');}
   field.start={x,y,z};if(site===JEZERO_HIRISE_GROUND_SITE){
    field.siteName='Jezero western delta HiRISE close-up';field.sourceLabel+=' · 0.254 m projected historical RED optical (grayscale)';field.mapSourceLabel=field.sourceLabel+' · equal approximate local axes';sourceLabel=field.sourceLabel;
    field.sourceNote+=' Separate HiRISE source chapter at your actual grounded coordinate. Independent HiRISE minus CTX mean −28.747 m; these source heights are not seamlessly aligned. E returns to your exact parked Surveyor MOLA ground state; the CTX survey remains separately available. Saves retain parked MOLA, not this survey camera.';
   }else if(site===GALE_HIRISE_GROUND_SITE){
    field.siteName='Gale Aeolis Palus HiRISE close-up';field.sourceLabel+=' · 0.253 m projected historical RED optical (grayscale)';field.mapSourceLabel=field.sourceLabel+' · equal approximate local axes';sourceLabel=field.sourceLabel;
    field.sourceNote+=' Separate historical source study at your actual grounded Gale game coordinate. Independent HiRISE minus original story DEM mean +7.769 m; no height offset or seamless refinement. Fictional original Surveyor, habitat, rover, objects and original story ground remain outside this close-up; E returns to exact parked story ground. Saves retain original story, not this survey camera.';
   }else field.sourceNote+=' Separate local historical-source chapter at your actual ground coordinates; CTX and MOLA differ in elevation, not seamlessly blended. E returns to your exact parked Surveyor ground state. Saves retain the parked MOLA source location; the separate CTX survey is not a saved flight or suit mission.';
   p={...p,terrain:{...p.terrain,latitudeDeg:at.latitudeDeg,longitudeDeg:at.longitudeDeg},surface:{...p.surface,terrainLatitudeDeg:at.latitudeDeg,terrainLongitudeDeg:at.longitudeDeg}};
  }else if(site==='tycho-west-flank'){
   const {TYCHO,loadTychoSurveyTerrain}=await import('./moon-tycho-survey-v194.mjs');
   const prepared=await loadTychoSurveyTerrain({software:w.software,quality:w.settings.quality});root=prepared.root;field=prepared.field;measuredSource=prepared.measured;sourceLabel=prepared.sourceLabel;
   // Use this selected crop's representative local clock, not Apollo's latitude.
   const at=field.geoAt(field.start.x,field.start.z+2.3)||TYCHO;
   p={...p,surface:{...p.surface,terrainLatitudeDeg:at.latitudeDeg,terrainLongitudeDeg:at.longitudeDeg}};
  }else if(site==='pluto-wright-west'){
   const {loadWrightSurveyTerrain}=await import('./pluto-wright-survey-v236.mjs');
   const prepared=await loadWrightSurveyTerrain({software:w.software,quality:w.settings.quality});root=prepared.root;field=prepared.field;
   if(!root||!field||prepared.measured!==true||field.measuredSourceValidated!==true||field.geographicSourceValidated!==true||!Number.isFinite(field.start?.y)||typeof field.heightAt!=='function')throw Error('Wright Mons registered source validation failed');
   measuredSource=true;sourceLabel=prepared.sourceLabel;
   const at=field.geoAt(field.start.x,field.start.z+2.3);
   if(!at)throw Error('Wright Mons source beacon not registered');
   p={...p,terrain:{...p.terrain,latitudeDeg:at.latitudeDeg,longitudeDeg:at.longitudeDeg},surface:{...p.surface,terrainLatitudeDeg:at.latitudeDeg,terrainLongitudeDeg:at.longitudeDeg}};
  }else if(typeof module.loadSurveyTerrain==='function'){
   const prepared=await module.loadSurveyTerrain({software:w.software,quality:w.settings.quality,loadModel:loadSurveyModel,releaseModel:releaseSurveyModel});root=prepared?.root;field=prepared?.field;
   if(!root||!field||prepared.measured!==true||field.measuredSourceValidated!==true||!Number.isFinite(field.start?.y)||typeof field.heightAt!=='function')throw Error('Registered survey source validation failed');
   measuredSource=true;sourceLabel=prepared.sourceLabel||field.sourceLabel||null;
  }else{root=await loadSurveyModel(p.terrainUrl);if(w.disposed||w._surfaceLoadToken!==token){releaseSurveyModel(root);return false;}root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3());root.position.sub(new T.Vector3(center.x,box.min.y,center.z));root.updateMatrixWorld(true);field=terrainHeightfield(root,w.software?112:176);if(id==='moon'&&typeof module.registerSurveyField==='function'){try{await module.registerSurveyField({root,field});try{const {prepareApolloSurveyOptical}=await import('./moon-apollo-optical-v195.mjs');await prepareApolloSurveyOptical({root,field,software:w.software,quality:w.settings.quality});}catch{}sourceLabel=field.sourceLabel||null;}catch(error){sourceLabel='Measured local height data · geographic registration unavailable';}}}
  if(w.disposed||w._surfaceLoadToken!==token){releaseSurveyModel(root);return false;}
  if(!(groundCtx?sameCtxGroundEntry(w,entry,{loading:true}):authorized(w.m.astraNavigation,id)))throw Error(groundCtx?ctxSite.short+' ground authorization changed while terrain was loading':'Station-keeping authorization changed while terrain was loading');
  const sky=new T.Color(SKY[id]);scene=new T.Scene();scene.background=sky;
  const direction=new T.Vector3(),sun=new T.DirectionalLight(id==='venus'?0xffe5b5:0xfff5e5,0),ambient=new T.HemisphereLight(id==='earth'?0xc0d9ec:0xe7d8ca,0x17191c,.1);
  scene.add(root,sun,ambient);scene.userData.sunDirection=direction;scene.userData.sky={zenith:sky,horizon:sky.clone(),ground:sky.clone().multiplyScalar(.5),day:1,direction};
  if(!['moon','mercury','europa','pluto'].includes(id))scene.fog=new T.FogExp2(sky,id==='venus'?.009:id==='mars'?.0017:.001);
  const anchor=new T.Vector3(field.start.x,field.start.y,field.start.z);scene.add(returnMarker(anchor));
  const timing=surveyClock(id,p,module),starOrientation=new T.Quaternion();
  const v={active:true,id,module,profile:p,priorInteriorDiagnostic,scene,root,field,anchor,position:anchor.clone().add(new T.Vector3(0,0,2.3)),yaw:id==='europa'?-Math.PI/3:0,pitch:0,velocityY:0,jumpDown:false,elapsed:0,
   weather:null,weatherArgs:timing.args,weatherSampler:timing.sample,clock:timing.state,nextWeather:0,wind:new T.Vector3(),
   sun,ambient,sunDirection:direction,sky,dayColor:sky.clone(),nightColor:new T.Color(NIGHT[id]),cloudColor:new T.Color(0xa9b4bc),
   starOrientation,starMatrix:new T.Matrix4(),skyNeedsUpdate:true,
   skyOptions:{body:id,seconds:0,visibility:0,upperOnly:true,mobile:w.software||w.settings.quality==='low',orientation:starOrientation},
   cameraTarget:new T.Vector3(),eyeHeight:id==='venus'?1.15:1.68,measured:measuredSource||id==='moon',sourceLabel,lastHud:-1,particles:null,earth:null};
  if(groundCtx){v.groundEntry=entry;v.weatherSampler=args=>olympusWeather(module,field,v.position,args);}
  scene.userData.surveyClock=v.clock;scene.userData.catalogueOrientation='Illustrative equinoctial solar-phase frame; no dated ephemeris. Star visibility includes representative exposure and atmospheric attenuation.';
  if(id==='earth')v.earth=prepareEarthMotion(v);if(id==='pluto')attachPlutoHazeSky(v,w.software);if(id==='mercury')attachMercurySolarDisk(v);
  sampleSurfaceWeather(v);
  const y=field.heightAt(v.position.x,v.position.z);if(Number.isFinite(y))v.position.y=y;else v.position.copy(anchor);
  if(id==='mars'||id==='earth'){const count=w.software?80:220,a=new Float32Array(count*3);for(let i=0;i<count;i++){a[i*3]=Math.sin(i*37.3)*24;a[i*3+1]=1+(i%23)*.42;a[i*3+2]=Math.cos(i*13.7)*24;}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage));const mat=new T.PointsMaterial({color:id==='mars'?0xc6a07b:0xd1e2ed,size:id==='mars'?.045:.022,transparent:true,opacity:.15,depthWrite:false});const particles=new T.Points(geo,mat);particles.name=id==='mars'?'Wind-borne dust':'Local precipitation';particles.visible=false;scene.add(particles);v.particles=particles;}
  closePlanetSurface(w,true);w.planetSurface=v;w.overlay=null;
  // The registered Gale floor remains unchanged. Demand the same existing
  // measured visual-only MOLA/CTX perimeter used in Astra daylight inspection.
  if(id==='mars'&&!groundCtx&&field.measuredSourceValidated&&field.contextPlayableExtentM){
   const current=()=>v.active&&!w.disposed&&w.planetSurface===v;
   v.galeHorizonTask=import('./astra-gale-horizon-v229.mjs').then(async mod=>{
    if(!current())return null;v.galeHorizonModule=mod;const h=await mod.loadAstraGaleHorizon(v,{isCurrent:current});if(!h||!current())return null;
    v.field.environmentLabel+=' · NASA MOLA / MRO CTX distant visual-only horizon, not walkable';v.field.horizonSource=mod.ASTRA_GALE_HORIZON.source;v.galeHorizonReady=true;
    return h;
   }).catch(()=>null);
  }
  w.release();w.cameraFrame();w.updateHUD();surfaceInstrument(w);w.stage.host.focus?.({preventScroll:true});w.onNotice(id==='venus'?'Venus shielded robotic survey. Local tessera terrain is a reconstruction.':(v.field.siteName||p.name)+' survey ready. E at the beacon returns to '+(groundCtx?'your exact Surveyor ground location.':'Astra.')+(v.field.sourceNote?' '+v.field.sourceNote:''));return true;
 }catch(error){if(scene){releaseCatalogueSky(scene);releaseSurveyModel(scene);}else if(root)releaseSurveyModel(root);if(w._surfaceLoadToken===token){w.overlay=null;w.updateHUD();w.onNotice('Surface survey unavailable: '+error.message);}return false;}
}
export function stepPlanetSurface(w,input,dt){
 const v=w.planetSurface;if(!v?.active||w.overlay||!(dt>0)||!Number.isFinite(dt))return;if(isEnceladusObservation(v)){if(!arrivedEnceladusObservation(w.m.astraNavigation)){closePlanetSurface(w);w.onNotice('Enceladus observation closed because dated station keeping changed.');return;}return stepOvdaObservation(v,input,dt);}if(isOvdaObservation(v)){if(!arrivedSurveyBody(w.m.astraNavigation,'venus')){closePlanetSurface(w);w.onNotice('Ovda observation closed because Venus station keeping changed.');return;}return stepOvdaObservation(v,input,dt);}if(v.id==='europa'&&!authorized(w.m.astraNavigation,'europa')){closePlanetSurface(w);w.onNotice('Europa local survey closed because dated station keeping changed.');return;}if(v.field?.siteId==='pluto-wright-west'&&!authorized(w.m.astraNavigation,'pluto')){closePlanetSurface(w);w.onNotice('Wright Mons local survey closed because Pluto station keeping changed.');return;}if(marsGroundSurveySite(v.field?.siteId)&&!sameCtxGroundEntry(w,v.groundEntry,{active:true})){closePlanetSurface(w);w.onNotice('Registered ground survey closed because the parked ground state changed.');return;}
 v.elapsed+=dt;
 const p=v.position,speed=input.sprint?4.7:2.2,forward=Number(input.forward)||0,right=Number(input.right)||0,length=Math.max(1,Math.hypot(forward,right)),dx=(-Math.sin(v.yaw)*forward+Math.cos(v.yaw)*right)*speed*dt/length,dz=(-Math.cos(v.yaw)*forward-Math.sin(v.yaw)*right)*speed*dt/length;
 const maxStep=Math.max(.32,Math.hypot(dx,dz)*1.5);
 if((dx||dz)&&!moveSurface(v,p.x+dx,p.z+dz,maxStep)){moveSurface(v,p.x+dx,p.z,maxStep);moveSurface(v,p.x,p.z+dz,maxStep);}
 const ground=v.field.heightAt(p.x,p.z),grounded=p.y<=ground+.025;if(input.jump&&!v.jumpDown&&grounded)v.velocityY=2.4;v.jumpDown=!!input.jump;
 v.velocityY-=Math.max(.1,v.profile.gravityMps2||3.7)*dt;p.y+=v.velocityY*dt;if(p.y<ground){p.y=ground;v.velocityY=0;}
 if(v.elapsed>=v.nextWeather)sampleSurfaceWeather(v);
 const q=v.weather;if(v.particles){const dust=v.id==='mars',amount=dust?Number(q.dustOpacity)||0:Number(q.precipitation)||0;v.particles.visible=amount>.01;v.particles.material.opacity=clamp(amount*(dust?.35:.12),0,.65);v.particles.position.copy(p);
  if(v.particles.visible){const a=v.particles.geometry.attributes.position,data=a.array,driftX=v.wind.x*dt,driftZ=v.wind.z*dt;for(let i=0;i<a.count;i++){const j=i*3;data[j]=wrap(data[j]+driftX+24,48)-24;data[j+2]=wrap(data[j+2]+driftZ+24,48)-24;data[j+1]=dust?1+(i%23)*.42+Math.sin(v.elapsed+i)*.2:wrap(data[j+1]-dt*8,12);}a.needsUpdate=true;}}
 stepEarthMotion(v,dt);
 if(Math.floor(v.elapsed*2)!==v.lastHud){v.lastHud=Math.floor(v.elapsed*2);surfaceInstrument(w);}
}
export function lookPlanetSurface(w,dx,dy){const v=w.planetSurface;if(!v?.active)return;if(isRegionalObservation(v))return lookOvdaObservation(v,dx,dy,w.settings);v.yaw-=dx*.0024*(w.settings.sensitivity||1);v.pitch=clamp(v.pitch-dy*.0024*(w.settings.sensitivity||1)*(w.settings.invertY?-1:1),-1.35,1.35);}
export function framePlanetSurface(w){const v=w.planetSurface;if(!v?.active)return false;if(isRegionalObservation(v))return frameOvdaObservation(w);const c=w.camera;if(c.parent!==v.scene)v.scene.add(c);c.up.set(0,1,0);c.position.copy(v.position);c.position.y+=v.eyeHeight;c.lookAt(v.cameraTarget.set(c.position.x-Math.sin(v.yaw)*Math.cos(v.pitch),c.position.y+Math.sin(v.pitch),c.position.z-Math.cos(v.yaw)*Math.cos(v.pitch)));c.near=.08;c.far=Math.max(1000,v.field.size.length()*3,v.galeHorizonReady?18000:0);c.fov=69;c.updateProjectionMatrix();c.updateMatrixWorld(true);if(w.hand)w.hand.visible=false;frameSurveyScanner(w);if(w.dash)w.dash.visible=false;if(w.flightDash)w.flightDash.visible=false;
 if(v.id==='pluto')positionPlutoHaze(v,c);if(v.id==='mercury')frameMercurySolarDisk(v,c);
 if(v.skyNeedsUpdate){updateCatalogueSky(v.scene,c,v.skyOptions);v.skyNeedsUpdate=false;}
 const stars=v.scene.userData.catalogueSky?.asset?.mesh;if(stars)stars.position.copy(c.position);
 if(w.stage?.host){w.stage.host.dataset.interior='planet-surface';w.stage.host.dataset.surfaceBody=v.id;w.stage.host.dataset.surfaceModel='v168';}return true;}
export function usePlanetSurface(w){const v=w.planetSurface;if(!v?.active)return false;if(isRegionalObservation(v)){closePlanetSurface(w);return true;}if(Math.hypot(v.position.x-v.anchor.x,v.position.z-v.anchor.z)<5){closePlanetSurface(w);return true;}w.onNotice('Walk back to the white survey beacon to return to '+(marsGroundSurveySite(v.field.siteId)?'your Surveyor ground location.':'Astra.'));return false;}
export function closePlanetSurface(w,silent=false){clearGaleWalkUI(w,globalThis.document,{forget:true});clearSurveyLogMapUI(w);clearSurveyFieldReference(w);clearWrightOptical(w);clearEuropaFom(w);clearSurveyBodyOverview(w);clearGaleREMSReference(w);clearVenusVeneraReference(w);const v=w.planetSurface;if(!v)return false;clearSurveyScanner(w);clearOvdaObservation(w,v);clearEnceladusObservation(w,v);if((v.id==='moon'||v.id==='europa'||v.field?.siteId==='pluto-wright-west'||marsGroundSurveySite(v.field?.siteId))&&v.field?.coordinateTitle)globalThis.document?.getElementById?.('coordinates')?.removeAttribute?.('title');globalThis.document?.getElementById?.('sol-clock')?.removeAttribute?.('title');globalThis.document?.getElementById?.('weather-reading')?.removeAttribute?.('title');v.active=false;v.galeHorizonModule?.releaseAstraGaleHorizon(v);(marsGroundSurveySite(v.field?.siteId)?w.scene:(w._carrierView?.scene||w.scene)).add(w.camera);releaseCatalogueSky(v.scene);releaseSurveyModel(v.scene);const eq=globalThis.document?.getElementById?.('equipped-card');if(eq&&v._surveyEquipmentHidden!==undefined)eq.hidden=v._surveyEquipmentHidden;w.planetSurface=null;if(w.stage?.host){const data=w.stage.host.dataset;delete data.surfaceBody;delete data.surfaceModel;
 if(data.interior==='planet-surface'){if(v.priorInteriorDiagnostic===undefined)delete data.interior;else data.interior=v.priorInteriorDiagnostic;}}if(!silent&&!w.disposed){w.release();w.cameraFrame();w.updateHUD();w.atlasBridge?.refreshContext?.();if(w.overlay==='map'&&!w.atlasBridge?.active)w.updateWaypoint();w.onNotice(marsGroundSurveySite(v.field?.siteId)?'Returned to your preserved Surveyor ground location.':'Returned to Astra at '+v.profile.name+'.');}return true;}
export function surfaceMap(w,canvas){if(isRegionalObservation(w.planetSurface))return drawOvdaMap(w.planetSurface,canvas);const model=canvas?.id==='large-map'?surveyLogMapModel(w):null;const walk=canvas?.id==='large-map'?galeWalkModel(w):null,layer=model?surveyLogOpticalLayer(w,canvas):null,painted=drawSurveyMap(w.planetSurface,canvas,model?.points.length?(ctx,layout,f)=>drawSurveyLogMap(ctx,layout,f,model):walk?.a?(ctx,layout,f)=>drawGaleWalk(ctx,layout,f,walk):null,layer);if(layer&&!painted)surveyLogOpticalUnavailable(w);return painted;}
