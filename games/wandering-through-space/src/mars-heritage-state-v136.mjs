import {activeGroundOffset,activeGroundFrame} from './mars-ground-frame-v134.mjs';
// Exact historical mission touchdown coordinates. Not live tracking, no claim
// that rovers are still at the landing points; chart projection is an in-game mapping.
export const HERITAGE_SITES=Object.freeze([
 Object.freeze({id:'bradbury-landing',name:'Curiosity · Bradbury Landing',short:'Curiosity touchdown',lat:-4.5895,lon:137.4417,date:'6 August 2012',eventUTC:'05:17:57.3 UTC (event at Mars)',receivedUTC:'05:31:45.4 UTC (Earth received)',locationSource:'https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf#page=302',timeSource:'https://www.jpl.nasa.gov/news/timeline-of-major-mission-events-during-curiositys-landing/',missionSource:'https://science.nasa.gov/mission/msl-curiosity/',modelSource:'https://science.nasa.gov/resource/curiosity-3d-model/',modelCredit:'NASA Visualization Technology Applications and Development (VTAD)',model:true,summary:'Mars Science Laboratory investigated past habitable environments in Gale Crater. This source-model educational display marks its historical landing point; it is not the present-day rover or a reconstruction of its exact touchdown pose.'}),
 Object.freeze({id:'jezero-landing',name:'Perseverance · Jezero Crater',short:'Perseverance touchdown',lat:18.44463,lon:77.45088,date:'18 February 2021',eventUTC:'20:43:49 UTC (spacecraft event)',receivedUTC:'20:55:11 UTC (Earth received)',locationSource:'https://ntrs.nasa.gov/citations/20210024480',timeSource:'https://ntrs.nasa.gov/citations/20220000775',missionSource:'https://science.nasa.gov/mission/mars-2020-perseverance/location-map/',model:false,summary:'Mars 2020 investigates ancient habitable environments and collects geological samples in Jezero Crater. This pin locates the historic touchdown, not the live rover; no rover model or high-resolution local survey is claimed here.'})
]);
export function projectHeritage(site){const [x,z]=activeGroundOffset(site.lat,site.lon)||[1e10,1e10];return {...site,x,z};}
export const heritageSites=()=>HERITAGE_SITES.map(projectHeritage);
export function nearestHeritage(p,radius=8){if(!Array.isArray(p)||!Number.isFinite(p[0]+p[2]))return null;return heritageSites().map(s=>({...s,distance:Math.hypot(p[0]-s.x,p[2]-s.z)})).filter(s=>s.distance<=radius).sort((a,b)=>a.distance-b.distance)[0]||null;}
const active=new WeakMap();
export const CURIOUS_HALF=Object.freeze([1.40,1.98]);
export function setExhibitActive(m,v){if(m&&typeof m==='object')active.set(m,!!v);}
export function exhibitActive(m){return active.get(m)===true;}
export function exhibitClear(m,site=projectHeritage(HERITAGE_SITES[0])){const f=m.surface?.flight,r=m.surface?.rover;
 // Historical display yields to the player's own vehicles, never modifies their state.
 if(f&&(!f.piloting||f.altitudeM<10)&&Math.hypot((f.x??-2)-site.x,(f.z??-12)-site.z)<10)return false;
 if(!activeGroundFrame()&&r&&Math.abs(r.x-site.x)<CURIOUS_HALF[0]+1.75&&Math.abs(r.z-site.z)<CURIOUS_HALF[1]+2.42)return false;
 const p=m.player?.positionM;if(p&&!r?.driving&&!f?.piloting&&Math.abs(p[0]-site.x)<CURIOUS_HALF[0]&&Math.abs(p[2]-site.z)<CURIOUS_HALF[1])return false;
 return true;
}
export function heritageBlocked(m,x,z,pad=.3,oldX=NaN,oldZ=NaN){if(!exhibitActive(m))return false;const s=projectHeritage(HERITAGE_SITES[0]);if(!exhibitClear(m,s))return false;const within=(a,b)=>Math.abs(a-s.x)<CURIOUS_HALF[0]+pad&&Math.abs(b-s.z)<CURIOUS_HALF[1]+pad;if(!within(x,z))return false;
 // A legacy save inside the newly introduced educational display must be allowed
 // to move out; no relocation or silent correction of saved positions.
 if(Number.isFinite(oldX+oldZ)&&within(oldX,oldZ))return Math.hypot(x-s.x,z-s.z)<Math.hypot(oldX-s.x,oldZ-s.z)-1e-6;
 return true;
}
