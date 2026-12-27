// Local game survey uses representative mean solar phase, NOT live ephemeris.
// Source NASA/NSSDC planetary fact sheets: https://nssdc.gsfc.nasa.gov/planetary/factsheet/
// Mercury: https://science.nasa.gov/mercury/facts/
// Venus: https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html
// No orbital/operational spacecraft model. These are game calendar labels.
import {SOLAR_DAY_SECONDS,formatDurationSeconds} from './planet-solar-time-v147.mjs';
const wrap=(n,m)=>((n%m)+m)%m;
export function surveyDaySeconds(id,profile){
 const h=profile?.solarDayHours;
 // Match the active profile thermal sampler when it supplies its period.
 if(id==='earth')return SOLAR_DAY_SECONDS.earth;
 return Number.isFinite(h)&&h>0?h*3600:SOLAR_DAY_SECONDS[id];
}
export function updateSurveySourceLocation(v){
 if(!v.measured||v.field?.measuredSourceValidated!==true||!v.field.geoAt)return false;
 const q=v.field.geoAt(v.position.x,v.position.z);
 if(!Number.isFinite(q?.latitudeDeg)||!Number.isFinite(q?.longitudeDeg))return false;
 v.clock.latitudeDeg=q.latitudeDeg;v.clock.longitudeDeg=q.longitudeDeg;
 v.weatherArgs.latitudeDeg=q.latitudeDeg;v.weatherArgs.longitudeDeg=q.longitudeDeg;
 v.clock.coordinatesAreIllustrative=false;return true;
}
export function solarSurveyPresentation(v){
 const id=v.id||v.profile?.id||v.profile?.name?.toLowerCase(),c=v.clock,period=c.solarDaySeconds||surveyDaySeconds(id,v.profile);
 if(!Number.isFinite(period)||period<=0)return {text:'REP. SOLAR PHASE · period unavailable',title:'No verified solar period for this profile.'};
 const fraction=wrap(Number(c.localSolarHours24)||0,24)/24,elapsed=fraction*period,unit=period>=172800?'Earth d':'h';
 const display=s=>unit==='Earth d'?(s/86400).toFixed(2):String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s%3600/60)).padStart(2,'0');
 const full=unit==='Earth d'?(period/86400).toFixed(2)+' Earth d':formatDurationSeconds(period);
 const daylight=fraction>=.25&&fraction<.75,light=daylight?'DAY':'NIGHT';
 return {text:'REP. LOCAL '+display(elapsed)+' / '+full+' · '+light+' · SURVEY '+Math.floor(v.elapsed)+' s',
 title:'Elapsed Earth time since representative local solar midnight; mean solar day '+formatDurationSeconds(period)+' (Earth units). Approximate equinoctial flat-horizon daylight and night each '+formatDurationSeconds(period/2)+'. '+(c.coordinatesAreIllustrative?'Illustrative site coordinates. ':'Registered local source coordinates. ')+'Not a dated ephemeris, observed illumination or live weather.'+(id==='mercury'?' Mercury’s eccentric-orbit daylight anomalies are not simulated.':'')};
}
