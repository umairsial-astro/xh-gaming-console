import {carrierCrewRoom,carrierRestStatus} from './carrier-rest-v155.mjs';
// UI description of the existing actual walkable carrier layout and source stairs.
// No collision or movement changes.
import {astraZone,ASTRA_LAYOUT} from './astra-original-carrier-v116.mjs';
import {carrierStairY,carrierTargetLabel} from './carrier-state-v124-dock.mjs';
import {bridgePilotAt} from './vehicle-control-owner-v127.mjs';
const links={Hatch_1:['dock','crew'],Hatch_2:['crew','transit'],Hatch_3:['transit','control'],Garage_Hatch:['dock','garage']};
const names={dock:'Dock bay',crew:'Crew quarters',transit:'Transit corridor',control:'Control bridge',garage:'Hovercar garage'};
export function carrierWalkGuidance(m,target=null){const s=m.carrierVisit;if(!s||s.mode!=='carrier')return null;const zone=astraZone(s.x,s.z),stairs=s.stairs>.99&&carrierStairY(s.x,s.z)!==null,room=stairs?'Surveyor staircase':carrierCrewRoom(s.x,s.z)?.name||names[zone]||'Carrier passage';
 const rest=carrierRestStatus(m);if(target==='sleep-request')return{room,detail:'Berth 01 · E chooses a 30-minute rest; confirm before time advances.'};if(target==='sleep-confirm')return{room,detail:'E confirms 30 simulated minutes / up to 6 game health points. Move to cancel.'};if(target==='sleep-cancel'&&rest)return{room,detail:'Resting · '+Math.round(rest.progress*100)+'% · E or movement wakes.'};if(carrierCrewRoom(s.x,s.z)?.id==='dressing')return{room,detail:'Suit preparation station and lockers · return through the open door; clothing change not yet modeled.'};
 if(stairs)return{room,detail:target==='enter-surveyor'?'E enters Surveyor at the hatch · walk down to the dock deck below.':'On the deployed Surveyor stairs · walk down to dock deck or up toward the hatch.'};
 if(target==='open-surveyor')return{room,detail:'E deploys the actual Surveyor hatch and access stairs.'};if(target==='wait-hatch')return{room,detail:'Wait for the actual Surveyor hatch and stairs to finish deploying.'};if(target==='board-hovercar')return{room,detail:'E boards the civilian hovercar at its garage access point.'};
 if(ASTRA_LAYOUT.doors.some(d=>d.id===target)){const rooms=links[target]||[],dest=names[rooms.find(r=>r!==zone)]||'adjacent room',name=target==='Garage_Hatch'?'garage hatch':target==='Hatch_3'?'bridge / transit hatch':target==='Hatch_2'?'transit / crew hatch':'crew / dock hatch',wanted=!!s.doors[target],progress=s.doorProgress[target]||0;
  if(wanted&&progress>.93)return{room,actionLabel:'Close '+name,detail:'Open · walk through to '+dest+'. E closes the hatch when clear.'};
  if(wanted)return{room,actionLabel:'Close '+name,detail:'Opening '+name+' · wait before crossing to '+dest+'.'};
  return{room,actionLabel:'Open '+name,detail:'E opens '+name+' toward '+dest+'.'};
 }
 if(zone==='control'&&bridgePilotAt(m))return{room,detail:m.vehicleControl?.bridgeAuthorized?'Actual bridge pilot station active · E / Destinations for observation routes.':'E activates the actual bridge pilot station · M plan shows the garage route via Transit.'};
 return{room,detail:({dock:'Dock floor: garage hatch on the side wall; crew hatch leads back toward Bridge. Surveyor stairs beside craft.',crew:'Crew quarters: toward Dock for Garage or Transit for Bridge; M shows the route.',transit:'Transit corridor: Bridge at bow / Crew then Dock and Garage aft; M shows direction.',control:'Bridge: actual pilot seat to activate; garage is via Transit → Crew → Dock.',garage:'Hovercar garage · approach the marked vehicle access to board.'})[zone]||'Explore connected carrier rooms; E operates nearby hatches.'};}
