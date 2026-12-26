export * from './surface-physics-v094-core.mjs';
import * as surface from './surface-physics-v094-core.mjs';
import {initCabins,entryTarget,enterCabin,cabinTarget,cabinAction,stepCabin} from './interior-state-v094.mjs';
import {conditionsAt} from './weather-v073.mjs';
import {initFlight,beginFlight,flightAction,stepFlight} from './flight-v094.mjs';
export function ensureSurface(m){if(m.surface)initFlight(m);surface.ensureSurface(m);initCabins(m);const f=initFlight(m);if(f.piloting){m.player.positionM=[f.x,surface.terrainHeight(f.x,f.z)+f.altitudeM,f.z];m.surface.interior=null;}return m;}
export function currentTarget(m){if(m.surface.flight?.piloting)return 'flight-land';if(m.surface.interior)return cabinTarget(m);const entry=entryTarget(m);if(entry)return entry;const t=surface.currentTarget(m);return t==='refill'?null:t;}
export function interact(m){if(m.surface.flight?.piloting)return flightAction(m);const t=currentTarget(m);if(t==='pilot')return beginFlight(m)?'Pilot station · Space ascend · Shift descend':'No flight energy available';if(m.surface.interior)return t?cabinAction(m,t,conditionsAt(m.elapsedSimulationSeconds)):'';if(t==='hab-enter'||t==='ship-enter'){enterCabin(m,t.split('-')[0]);return 'Airlock cycle complete · '+(t.startsWith('hab')?'habitat':'Surveyor');}return t?surface.interact(m):'';}
export function stepSurface(m,input,dt){if(m.surface.flight?.piloting)stepFlight(m,input,dt);else if(m.surface.interior)stepCabin(m,input,dt);else surface.stepSurface(m,input,dt);}
