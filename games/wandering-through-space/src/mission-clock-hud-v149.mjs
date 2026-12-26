import {formatElapsedMission,formatLocalTime,marsLocalSolar,sunlightCaption} from './planet-solar-time-v147.mjs';
import {marsSolarContext} from './mars-solar-context-v147.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {manualStatus} from './manual-space-state-v127.mjs';
export function missionClockMode(m){if(moonSortieActive(m))return 'moon';if(isPlanetExpedition(m))return 'expedition';if(m.carrierVisit||m.astraFlight?.active)return 'astra';const manual=manualStatus(m);if(manual?.aboveBoundary)return 'orbit';return 'mars';}
export function applyMissionClockHUD(m,doc=globalThis.document){const mode=missionClockMode(m),el=id=>doc?.getElementById(id),name=el('sol'),clock=el('sol-clock'),light=el('solar-light');if(!name||!clock)return mode;
 if(mode==='moon'||mode==='mars')return mode; // Existing actual local-solar clock from native surface/Sortie module.
 if(mode==='expedition'){name.textContent='EXPEDITION';clock.textContent=formatElapsedMission(m.planetExpedition.elapsedGameSeconds)+' ELAPSED';clock.setAttribute('title','Elapsed simulated expedition time (Earth units); observation is not the current local day or night.');}
 else {name.textContent=mode==='astra'?'ASTRA':'MISSION';clock.textContent=formatElapsedMission(m.elapsedSimulationSeconds)+' ELAPSED';clock.setAttribute('title','Elapsed simulated mission time (Earth units), Mars mission Sol '+m.solIndex+'; no onboard day/night cycle is inferred.');}
 if(light){light.hidden=true;light.textContent='';}
 // Survey panel remains an explicit geographical Mars reference, never a current onboard daylight cycle. Show only with an existing mapped Mars anchor.
 const day=el('survey-day');if(day){if(m.spaceTravel?.anchor&&Number.isFinite(m.spaceTravel.anchor.x+m.spaceTravel.anchor.z)&&mode!=='expedition'){const geo=marsSolarContext(m);if(Number.isFinite(geo.latitudeDeg+geo.longitudeDeg)){const sun=marsLocalSolar(m.elapsedSimulationSeconds,geo.latitudeDeg,geo.longitudeDeg);day.textContent='Mars reference · '+formatLocalTime(sun.hour)+' LMST';day.setAttribute('title','Reference Mars geographic clock only; not onboard lighting. '+sunlightCaption(sun,{precise:true}));}else day.textContent='No onboard solar cycle';}else {day.textContent='No onboard solar cycle';day.setAttribute('title','Spacecraft elapsed clock; scientific planet reference is in the expedition information.');}}
 return mode;
}
