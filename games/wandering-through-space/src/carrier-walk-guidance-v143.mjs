// UI description of the existing actual walkable carrier layout and source stairs.
// No collision or movement changes.
import {astraZone,ASTRA_LAYOUT} from './astra-original-carrier-v116.mjs';
import {carrierStairY,carrierTargetLabel} from './carrier-state-v124-dock.mjs';
import {bridgePilotAt} from './vehicle-control-owner-v127.mjs';
const names={dock:'Dock bay',crew:'Crew quarters',transit:'Transit corridor',control:'Control bridge',garage:'Hovercar garage'};
export function carrierWalkGuidance(m,target=null){const s=m.carrierVisit;if(!s||s.mode!=='carrier')return null;const zone=astraZone(s.x,s.z),stairs=s.stairs>.99&&carrierStairY(s.x,s.z)!==null,room=stairs?'Surveyor staircase':names[zone]||'Carrier passage';
 if(stairs)return{room,detail:target==='enter-surveyor'?'E enters Surveyor at the hatch · walk down to the dock deck below.':'On the deployed Surveyor stairs · walk down to dock deck or up toward the hatch.'};
 if(target==='open-surveyor')return{room,detail:'E deploys the actual Surveyor hatch and access stairs.'};if(target==='wait-hatch')return{room,detail:'Wait for the actual Surveyor hatch and stairs to finish deploying.'};if(target==='board-hovercar')return{room,detail:'E boards the civilian hovercar at its garage access point.'};
 if(ASTRA_LAYOUT.doors.some(d=>d.id===target))return{room,detail:'E · '+carrierTargetLabel(m,target)+' · walk through the open passage to the adjacent room.'};
 if(zone==='control'&&bridgePilotAt(m))return{room,detail:m.vehicleControl?.bridgeAuthorized?'Actual bridge pilot station active · E / Destinations for observation routes.':'At the actual bridge pilot station · E activates controls.'};
 return{room,detail:({dock:'Dock floor · walk toward the connected crew bulkhead; stairs are beside Surveyor.',crew:'Crew quarters · follow the connected passage toward transit and the control bridge.',transit:'Transit corridor · continue to the control bridge or return toward crew quarters.',control:'Control bridge · approach the actual pilot console to activate controls.',garage:'Hovercar garage · approach the marked vehicle access to board.'})[zone]||'Explore connected carrier rooms; E operates nearby hatches.'};}
