export * from './surface-physics-v07.mjs';
import * as surface from './surface-physics-v07.mjs';
import {initCabins,entryTarget,enterCabin,cabinTarget,cabinAction,stepCabin} from './interior-state-v08.mjs';
import {conditionsAt} from './weather-v073.mjs';
export function ensureSurface(m){surface.ensureSurface(m);initCabins(m);return m;}
export function currentTarget(m){if(m.surface.interior)return cabinTarget(m);const entry=entryTarget(m);if(entry)return entry;const t=surface.currentTarget(m);return t==='refill'?null:t;}
export function interact(m){const t=currentTarget(m);if(m.surface.interior)return t?cabinAction(m,t,conditionsAt(m.elapsedSimulationSeconds)):'';if(t==='hab-enter'||t==='ship-enter'){enterCabin(m,t.split('-')[0]);return 'Airlock cycle complete · '+(t.startsWith('hab')?'habitat':'Surveyor');}return t?surface.interact(m):'';}
export function stepSurface(m,input,dt){if(m.surface.interior)stepCabin(m,input,dt);else surface.stepSurface(m,input,dt);}
