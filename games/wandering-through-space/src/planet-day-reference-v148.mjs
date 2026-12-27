// Numerical educational reference from NASA/NSSDC Planetary Fact Sheet metric,
// updated 13 Nov 2026: https://nssdc.gsfc.nasa.gov/planetary/factsheet/
// Definitions: https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html
// Source observation date and in-game reference light cycle are distinct.
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
export const ROTATION_SOURCE='https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
export const ROTATION_NOTES='https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html';
const ref=(siderealHours,tiltDeg,mode,note)=>Object.freeze({siderealHours,tiltDeg,mode,note});
export const DAY_REFERENCE=Object.freeze({
 mercury:ref(1407.6,.034,'reference','Slow 3:2 spin-orbit resonance; one mean solar day is about two Mercury years. The registered Nathair Facula local survey uses an illustrative regolith solar cycle; no live weather or seamless whole-Mercury landing.'),
 venus:ref(-5832.5,177.4,'fixed','Retrograde rotation: rotation relative to stars runs opposite Earth. Mean solar day and rotation period differ. Fixed Magellan radar reference is not a day/night image.'),
 earth:ref(23.9,23.4,'mapped','A mean solar day is 24 Earth hours; sidereal rotation is slightly shorter. The dated Blue Marble source map can be lit illustratively, not a live Earth view or current local sunrise.'),
 jupiter:ref(9.9,3.1,'mapped','Conventional planetary reference period; atmosphere rotates differentially and has no accessible solid surface. Dated OPAL map is static; illustrative moving day/night lighting is not cloud motion.'),
 saturn:ref(10.7,26.7,'fixed','Conventional reference rotation period; cloud bands rotate differentially. Fixed Hubble disk/rings preserve observed lighting, not a running local day.'),
 uranus:ref(-17.2,97.8,'fixed','Retrograde, nearly sideways axis; seasonal daylight can be extreme. The fixed Hubble image is a dated observation, not a live polar day.'),
 neptune:ref(16.1,28.3,'fixed','Conventional reference rotation; different atmospheric features move differently. Fixed Hubble disk retains original observed lighting.')
});
const earthUnits=seconds=>{const hours=seconds/3600;return hours>=48?'~'+(hours/24).toFixed(1)+' Earth days':'~'+hours.toFixed(1)+' Earth hours';};
export function planetDayReference(id){const r=Object.hasOwn(DAY_REFERENCE,id)?DAY_REFERENCE[id]:null;if(!r)return null;const solar=SOLAR_DAY_SECONDS[id];return {...r,solarDaySeconds:solar,rotationSeconds:Math.abs(r.siderealHours)*3600,direction:r.siderealHours<0?'retrograde':'prograde',solarText:earthUnits(solar),rotationText:earthUnits(Math.abs(r.siderealHours)*3600),source:ROTATION_SOURCE};}
export function planetLightPhase(id,elapsedGameSeconds){if(DAY_REFERENCE[id]?.mode!=='mapped'||!Number.isFinite(elapsedGameSeconds)||elapsedGameSeconds<0)return null;const daySeconds=SOLAR_DAY_SECONDS[id];
 const phase=((elapsedGameSeconds%daySeconds)+daySeconds)%daySeconds/daySeconds,angle=Math.PI*2*phase,initial=.8; // chosen visual reference direction, no real ephemeris
 // Equinoctial schematic solar direction relative to fixed map (same axial
 // reference every cycle). No weather, source texture rotation, or season.
 return {phase,direction:[-Math.sin(initial+angle),0,Math.cos(initial+angle)],daySeconds:daySeconds};
}
