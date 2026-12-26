import {normalizeMoonSortie} from './moon-sortie-state-v139.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit,canWalkCarrier} from './carrier-state-v124-dock.mjs';
import {MANUAL,isManualSpace,canManualDock} from './manual-space-state-v127.mjs';
import {astraApproach,isAstraPilot,restoreAstraFlight} from './astra-pilot-state-v127.mjs';
import {ASTRA_LAYOUT} from './astra-original-carrier-v116.mjs';
import {expeditionAtBridge} from './planet-expedition-state-v125.mjs';
// Explicit in-game control ownership only. Source rendering and navigation reference do not grant control.
const key=m=>{const a=m?.spaceTravel?.anchor;return a&&[a.x,a.z,a.altitudeM,a.heading].every(Number.isFinite)?[m.id,...[a.x,a.z,a.altitudeM,a.heading].map(n=>n.toFixed(5))].join('|'):null;};
const pilot=ASTRA_LAYOUT.boxes.find(b=>b.id==='Pilot');
export function bridgePilotAt(m){const c=m?.carrierVisit;if(!pilot||!expeditionAtBridge(m)||!c||!canWalkCarrier(c,c.x,c.z))return false;const dx=Math.max(0,Math.abs(c.x-pilot.center[0])-pilot.size[0]*.5),dz=Math.max(0,Math.abs(c.z-pilot.center[2])-pilot.size[2]*.5);return Math.hypot(dx,dz)<=.9;}
function coherentVisit(m){const q=m?.manualSpace?.positionM,c=m?.carrierVisit;return !!(key(m)&&isManualSpace(m)&&!m.manualSpace.emergency&&isCarrierVisit(m)&&Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)&&Math.hypot(...q.map((v,i)=>v-astraApproach(m)[i]))<=MANUAL.nearDockM+.02&&c);}
function blank(){return{version:1,docked:false,anchorKey:null,bridgeAuthorized:false,owner:'crew'};}
export function syncVehicleOwner(m,{allowLegacy=false,restore=false}={}){if(!m)return null;const prior=m.vehicleControl,record=prior?.version===1?prior:blank();m.vehicleControl=record;
 const coherent=coherentVisit(m),authorized=coherent&&record.docked===true&&record.anchorKey===key(m);if(!authorized){if(coherent&&allowLegacy&&prior?.version!==1){record.docked=true;record.anchorKey=key(m);record.bridgeAuthorized=false;}else{delete m.carrierVisit;delete m.planetExpedition;record.docked=false;record.anchorKey=null;record.bridgeAuthorized=false;}}
 // A loaded preview is never automatically reopened; keep the actual bridge location, then require explicit user selection again.
 if(restore){const genuineSortie=authorized&&record.bridgeAuthorized&&bridgePilotAt(m)&&m.planetExpedition?.bodyId==='moon'&&m.planetExpedition.phase==='observing'&&normalizeMoonSortie(m.planetExpedition.moonSortie);if(!genuineSortie){delete m.planetExpedition;record.bridgeAuthorized=false;}restoreAstraFlight(m,{park:true});}
 if(record.bridgeAuthorized&&!bridgePilotAt(m)){record.bridgeAuthorized=false;delete m.planetExpedition;}
 if(!record.bridgeAuthorized&&m.planetExpedition)delete m.planetExpedition;if(!record.bridgeAuthorized&&isAstraPilot(m)){m.astraFlight.active=false;m.astraFlight.velocityGameMps=[0,0,0];}
 const c=m.carrierVisit,f=m.surface?.flight;
 if(record.docked&&isCarrierVisit(m)){if(c.mode==='carrier')record.owner=record.bridgeAuthorized?(isAstraPilot(m)?'astra-pilot':'astra-bridge'):'astra-walk';else if(c.mode.startsWith('hover'))record.owner='hovercar';else if(c.mode==='ship-cabin')record.owner=c.seated?'surveyor-docked':'surveyor-cabin';else record.owner='surveyor-docking';}
 else if(isLocalSpace(m)||f?.piloting||f?.preparing)record.owner='surveyor';else if(m.surface?.rover?.driving)record.owner='rover';else record.owner='crew';return record;
}
export function authorizeVehicleDock(m){if(!coherentVisit(m))return false;const record=m.vehicleControl?.version===1?m.vehicleControl:blank();record.docked=true;record.anchorKey=key(m);record.bridgeAuthorized=false;m.vehicleControl=record;syncVehicleOwner(m);return true;}
export function canRequestVehicleDock(m){const r=syncVehicleOwner(m);return r?.owner==='surveyor'&&!r.docked&&canManualDock(m);}
export function authorizeBridgePilot(m){const r=syncVehicleOwner(m);if(!r?.docked||r.owner!=='astra-walk'||!bridgePilotAt(m))return false;r.bridgeAuthorized=true;r.owner='astra-bridge';return true;}
export function ownerCaption(m){const r=syncVehicleOwner(m);switch(r?.owner){case 'surveyor':return 'SURVEYOR · MANUAL CONTROL';case 'surveyor-docking':return 'SURVEYOR · REQUESTED DOCKING';case 'surveyor-docked':return 'SURVEYOR · PARKED AT ASTRA';case 'surveyor-cabin':return 'CREW · SURVEYOR CABIN';case 'astra-walk':return 'CREW · ASTRA WALKING';case 'astra-pilot':return 'ASTRA · MANUAL PILOT';case 'astra-bridge':return m.planetExpedition?'ASTRA · EXPLICIT OBSERVATION':'ASTRA · PILOT STATION / DESTINATIONS';case 'hovercar':return 'HOVERCAR · LOCAL CONTROL';case 'rover':return 'ROVER · MANUAL CONTROL';default:return 'CREW · WALKING';}}
