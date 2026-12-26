import {marsLocalSolar,SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
import {activeGroundCoordinates} from './mars-ground-frame-v134.mjs';
// NASA Mars reference profile plus explicitly simulated game weather/damage.
// No live meteorology, hardware engineering, navigation or operational model.
export const ATMOSPHERE=Object.freeze({worldId:'mars',legacyWorldId:'unknown-world-01',solarDaySeconds:SOLAR_DAY_SECONDS.mars,gravityMps2:3.73,radiusM:3389500,referenceTemperatureK:214,referencePressurePa:636,siteReferenceElevationM:-4501,latitudeDeg:-4.6,longitudeDeg:137.4,gasConstantJkgK:191.18,co2Percent:95.1,playClockRate:30});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q);};
const wave=(t,x,z,period)=>Math.sin(t/period+x*.009+z*.006);
export function conditionsAt(seconds=0,position=[0,0,0],altitudeM=0,solarGeo=null){
 const t=Math.max(0,finite(seconds)),x=finite(Array.isArray(position)?position[0]:position?.x),z=finite(Array.isArray(position)?position[2]:position?.z);
 const sol=t/ATMOSPHERE.solarDaySeconds,geo=solarGeo||activeGroundCoordinates(x,z),clock=marsLocalSolar(t,geo.latitudeDeg,geo.longitudeDeg),hour=clock.hour,day=clock.day;
 const regional=wave(t,x,z,25000),local=wave(t,x,z,1100);
 const dust=clamp(.11+.18*Math.sin(sol*2*Math.PI*1.34-.7)+.61*Math.max(0,Math.sin(sol*2*Math.PI*.44-.9))**4+.045*regional+.022*local,0,.94);
 const temperatureK=clamp(ATMOSPHERE.referenceTemperatureK-23+45*day-9*dust+1.4*regional-.0014*Math.max(0,finite(altitudeM)),145,255);
 // Ideal-gas educational approximation; NASA Mars mean CO2-rich atmospheric reference. Gale height correction illustrative, not current pressure.
 const scaleHeightM=ATMOSPHERE.gasConstantJkgK*temperatureK/ATMOSPHERE.gravityMps2;
 const pressurePa=ATMOSPHERE.referencePressurePa*(1+.022*Math.sin(sol*2*Math.PI-.6))*Math.exp(-(ATMOSPHERE.siteReferenceElevationM+Math.max(0,finite(altitudeM)))/scaleHeightM);
 const densityKgM3=pressurePa/(ATMOSPHERE.gasConstantJkgK*temperatureK);
 const windMps=Math.max(.1,2.2+18*dust*dust+2.2*(.5+.5*Math.sin(sol*9.1+.5))+.55*regional);
 const gustMps=windMps+(1.4+6.5*dust)*(.5+.5*Math.sin(t/76+x*.046-z*.039));
 const bearing=((Math.round(128+70*Math.sin(sol*3.2)+24*Math.sin(sol*11.3)+6*regional)%360)+360)%360;
 // Bearing denotes meteorological origin (from, clockwise from North); world +X east,+Z south.
 const r=bearing*Math.PI/180,windVectorMps=[-gustMps*Math.sin(r),0,gustMps*Math.cos(r)];
 const fogDensity=(.00028+.0068*dust*dust+.0006*(1-day))*Math.sqrt(pressurePa/ATMOSPHERE.referencePressurePa);
 const dynamicPressurePa=.5*densityKgM3*gustMps*gustMps;
 return {temperatureK,pressurePa,densityKgM3,scaleHeightM,windMps,gustMps,bearing,windVectorMps,dynamicPressurePa,dust,fogDensity,visibilityM:Math.round(Math.sqrt(-Math.log(.02))/fogDensity),weather:dust>.58?'Dust storm':dust>.25?'Blowing dust':'Clear / thin haze',day,localSolarHour:hour,daylightSeconds:clock.daylightSeconds,nightSeconds:clock.nightSeconds,solarLongitudeDeg:clock.lsDeg,solarDaySeconds:ATMOSPHERE.solarDaySeconds,gravityMps2:ATMOSPHERE.gravityMps2,radiusM:ATMOSPHERE.radiusM,altitudeM:Math.max(0,finite(altitudeM)),model:'Mars NASA reference / simulated local game weather, not live observations',site:'Gale Crater representative region',referencePressurePa:ATMOSPHERE.referencePressurePa,co2Percent:ATMOSPHERE.co2Percent,referenceSource:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html'};
}
export function initEnvironmentalState(m){
 const s=m.surface??(m.surface={}),old=s.environment||{};
 s.environment={schema:1,thermalLoad:clamp(finite(old.thermalLoad),0,100),patchPacks:{ship:clamp(Math.trunc(finite(old.patchPacks?.ship,4)),0,4),hab:clamp(Math.trunc(finite(old.patchPacks?.hab,4)),0,4)},lastImpactSeconds:finite(old.lastImpactSeconds,-100000),lastNoticeSeconds:finite(old.lastNoticeSeconds,-100000),lastDamage:typeof old.lastDamage==='string'?old.lastDamage:'Nominal',exposureSeconds:Math.max(0,finite(old.exposureSeconds))};return s.environment;
}
const envOf=m=>m.surface?.environment?.schema===1?m.surface.environment:initEnvironmentalState(m);
const decrease=(o,k,v)=>{if(o&&Number.isFinite(o[k]))o[k]=clamp(o[k]-Math.max(0,v),0,100);};
const restore=(o,k,v)=>{if(o&&Number.isFinite(o[k]))o[k]=clamp(o[k]+Math.max(0,v),0,100);};
function status(m,text){const e=envOf(m);e.lastDamage=text;e.lastNoticeSeconds=finite(m.elapsedSimulationSeconds);}
// dt is real simulation step seconds, not wall clock. Apply exactly once per
// normal surface tick after existing oxygen use; cabin/flight/rover exposure
// is protected while their life support is available. No random lethal events.
export function stepEnvironmentalExposure(m,dt,options={}){
 if(!m?.player||!m.surface||!Number.isFinite(dt)||dt<=0||dt>1||m.player.healthPercent<=0)return null;
 const p=m.player,s=m.surface,e=envOf(m),gameDt=dt*ATMOSPHERE.playClockRate,flight=s.flight?.piloting===true;
 const wx=options.weather||conditionsAt(m.elapsedSimulationSeconds,p.positionM,flight?s.flight.altitudeM:0);
 const cabin=s.interior?s.cabins?.[s.interior.kind]:flight?s.cabins?.ship:null;
 const pressurized=cabin?cabin.airSeconds>0&&cabin.powerPercent>0:s.rover?.driving===true&&s.rover.cabinReserveSeconds>0;
 const enclosed=!!s.interior||flight||s.rover?.driving===true;
 // Closed cabin protects from exterior dust; cold stress still develops slowly if cabin has no power.
 const cold=clamp((233-wx.temperatureK)/22,0,1),heat=clamp((wx.temperatureK-300)/24,0,1);
 const thermal=Math.max(cold,heat),suitDegrade=1-clamp(finite(p.suitPercent,100)/100),helmetDegrade=1-clamp(finite(p.helmetPercent,100)/100);
 const target=pressurized?0:thermal*(25+55*suitDegrade+20*helmetDegrade);
 e.thermalLoad+=(target-e.thermalLoad)*(1-Math.exp(-gameDt/(pressurized?300:900)));e.thermalLoad=clamp(e.thermalLoad,0,100);
 if(!enclosed){
  e.exposureSeconds+=gameDt;
  // Abrasion increases with airborne dust and gust, not Earth's wind loading.
  const abrasion=smooth(.25,.80,wx.dust)*clamp(wx.gustMps/13,0,1.3),sprint=options.sprint?1.3:1;
  decrease(p,'suitPercent',gameDt*.0018*abrasion*sprint);
  decrease(p,'helmetPercent',gameDt*.00135*abrasion);
  decrease(p,'suitPercent',gameDt*.00035*thermal*thermal);
 }
 if(!pressurized&&e.thermalLoad>55)decrease(p,'healthPercent',gameDt*.004*smooth(55,95,e.thermalLoad));
 // A damaged helmet/suit increases existing core oxygen usage; do not drain it twice.
 // Hull abrasion is deliberately much slower; Surveyor starts damaged, no sudden failure.
 if(flight&&wx.dust>.58&&m.vehicle?.conditionPercent>5)decrease(m.vehicle,'conditionPercent',gameDt*.00023*smooth(.58,.94,wx.dust));
 if(!pressurized&&e.thermalLoad>60&&finite(m.elapsedSimulationSeconds)-e.lastNoticeSeconds>180)status(m,'Thermal stress — restore suit or shelter');
 else if(!enclosed&&wx.dust>.60&&finite(m.elapsedSimulationSeconds)-e.lastNoticeSeconds>180)status(m,'Dust abrasion — suit/visor integrity declining');
 return {weather:wx,thermalLoad:e.thermalLoad,pressurized};
}
// Explicit collision/landing hooks. Speed threshold is balancing, not medical
// or vehicle engineering guidance. Normal 2.8 m/s game jump is not penalized.
export function recordImpact(m,speedMps,kind='fall'){
 if(!m?.player||!m.surface||!Number.isFinite(speedMps))return {damage:0};
 const p=m.player,e=envOf(m),speed=Math.abs(speedMps),now=finite(m.elapsedSimulationSeconds);
 const minimum=kind==='fall'?3.45:kind==='hull'?3.4:2.6;
 if(speed<=minimum||now-e.lastImpactSeconds<45)return {damage:0};
 const severity=clamp((speed-minimum)/(kind==='fall'?7:6)),amount=Math.max(.5,severity*severity*(kind==='fall'?25:kind==='hull'?28:12));
 if(kind==='fall'){decrease(p,'healthPercent',amount);decrease(p,'suitPercent',amount*.7);decrease(p,'helmetPercent',amount*.3);}
 else if(kind==='hull'){decrease(m.vehicle,'conditionPercent',amount);decrease(p,'healthPercent',amount*.14);}
 else{decrease(p,'healthPercent',amount*.35);decrease(p,'suitPercent',amount*.22);}
 e.lastImpactSeconds=now;status(m,(kind==='fall'?'Hard fall':kind==='hull'?'Hard landing':'Rover collision')+' · '+amount.toFixed(1)+' damage');
 return {damage:amount,kind,message:e.lastDamage};
}
export function repairEquipment(m,choice='auto'){
 if(!m?.player||!m.surface)return {ok:false,message:'No mission'};
 const s=m.surface,p=m.player,e=envOf(m),kind=s.interior?.kind;
 if(kind!=='ship'&&kind!=='hab')return {ok:false,message:'Use a sheltered maintenance station'};
 if(kind==='hab'&&!s.habDeployed)return {ok:false,message:'Habitat is not deployed'};
 if(choice==='auto')choice=finite(p.suitPercent,100)<=finite(p.helmetPercent,100)?'suit':'helmet';
 if(choice==='hull'){
  if(kind!=='ship')return {ok:false,message:'Hull maintenance is aboard Surveyor'};
  if(!s.cabins?.ship||s.cabins.ship.spares<1)return {ok:false,message:'Hull service packs exhausted'};
  if(m.vehicle.conditionPercent>=99.999)return {ok:false,message:'Hull already nominal'};
  s.cabins.ship.spares--;restore(m.vehicle,'conditionPercent',12);status(m,'Hull service pack applied');
  return {ok:true,message:e.lastDamage};
 }
 const key=choice==='suit'?'suitPercent':choice==='helmet'?'helmetPercent':null;
 if(!key)return {ok:false,message:'Unknown repair selection'};
 if(p[key]>=99.999)return {ok:false,message:'Equipment already nominal'};
 if(e.patchPacks[kind]<1)return {ok:false,message:'Patch packs exhausted'};
 const before=p[key];e.patchPacks[kind]--;restore(p,key,24);
 status(m,(choice==='suit'?'Suit':'Helmet')+' patched +'+(p[key]-before).toFixed(1)+'% · '+e.patchPacks[kind]+' packs left');
 return {ok:true,message:e.lastDamage,remaining:e.patchPacks[kind]};
}
export function repairTarget(m,existing){if((existing==='oxygen'||existing==='ship-oxygen')&&m.player.oxygenPercent>=98&&(m.player.suitPercent<99.5||m.player.helmetPercent<99.5))return 'repair-equipment';return existing;}
