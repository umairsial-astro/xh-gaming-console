import {ASTRA,astraStatus} from './astra-pilot-state-v127.mjs';
import {isCarrierVisit,carrierTarget} from './carrier-state-v124-dock.mjs';
import {bridgePilotAt} from './vehicle-control-owner-v127.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
const get=id=>document.getElementById(id);
const write=(e,s)=>{if(e&&e.textContent!==s)e.textContent=s;};
const attr=(e,k,v)=>{if(e&&e.getAttribute(k)!==v)e.setAttribute(k,v);};
// HUD only: button readiness follows the same native game's actual exit-speed
// guard. No changes to physics, controls, cargo, or route ownership.
const mode=world=>{if(world.planetSurface?.active)return '';const m=world.m,carrier=isCarrierVisit(m)&&!isPlanetExpedition(m)&&!moonSortieActive(m);return carrier?(world.activeAstra?.()?'pilot':m.carrierVisit.mode==='carrier'&&bridgePilotAt(m)&&!carrierTarget(m)?'bridge':''):'';};
export function resetAstraPilotHUD(world){if(!world._astraHudManaged||mode(world))return;world._astraHudManaged=false;for(const id of ['world-interact','expedition-open']){const el=get(id);if(el?.dataset.astraHud){el.disabled=false;el.removeAttribute('title');delete el.dataset.astraHud;}}const host=get('world-host');if(host?.dataset.astraHud){host.removeAttribute('aria-description');host.setAttribute('aria-label','Interactive game world; use current controls to move and look.');delete host.dataset.astraHud;}}
export function applyAstraPilotHUD(world){
 const m=world.m,inter=get('world-interact'),label=get('interaction-text'),dest=get('expedition-open'),host=get('world-host'),alt=get('flight-alt'),speed=get('flight-speed');
 const current=mode(world),pilot=current==='pilot',bridge=current==='bridge';
 if(!pilot&&!bridge)return;
 world._astraHudManaged=true;
 if(pilot){const q=astraStatus(m),moving=q.speedGameMps>ASTRA.exitSpeedGameMps,blocked=!!world.overlay||moving;
  if(inter){inter.disabled=blocked;inter.dataset.astraHud='true';}if(dest){dest.disabled=blocked;dest.dataset.astraHud='true';}
  const e=moving?(q.cruiseHold?'Turn cruise hold off and slow before leaving pilot station':'Slow Astra to leave pilot station'):'Exit Astra pilot station';write(label,moving?(q.cruiseHold?'Hold OFF · slow to exit':'Release thrust · slow to exit'):'E · Exit Astra pilot station');attr(inter,'aria-label',e);attr(inter,'title',moving?(q.cruiseHold?'Switch Cruise Hold off (V or button); then wait for speed at or below 43.2 km/h.':'Release cruise and boost until speed falls to 43.2 km/h or less.'):'Exit pilot controls at the current position.');
  const d=moving?(q.cruiseHold?'Hold OFF · park':'Park to choose destinations'):'Destinations · parked';write(dest,d);attr(dest,'aria-label',moving?'Slow Astra before choosing destinations':'Park Astra and choose a fictional expedition');attr(dest,'title',moving?(q.cruiseHold?'Switch Cruise Hold off (V or button) before choosing destinations.':'Release thrust to slow before choosing destinations.'):'Opens the expedition selection after parking.');
  attr(host,'aria-label','Astra manual pilot station; W/S climb and descend, A/D turn, Space cruise, Shift boost, E exit when slow enough.');attr(host,'aria-description','Independent fictional carrier control. Surveyor remains docked. Tap a native display or press B to inspect it. Drag to look normally.');
  write(get('world-controls'),'W/S up/down · A/D turn · Space cruise · Shift boost · V hold · C precision · speed selector · '+(world.settings.camera==='first-person'?'B / tap display inspect · ':'')+'E exit when slow');
  attr(alt,'title','Astra game position above the Mars return-reference surface, not measured navigation.');attr(speed,'title','Current Astra game velocity magnitude, converted from metres per game second.');
 }else{if(inter){inter.disabled=!!world.overlay||!world._carrierView?.deck;inter.dataset.astraHud='true';inter.removeAttribute('title');}if(dest){dest.disabled=!!world.overlay||!world._carrierView?.deck;dest.dataset.astraHud='true';dest.removeAttribute('title');}
  const authorized=m.vehicleControl?.bridgeAuthorized===true;write(label,authorized?'E · Expedition destinations':'E · Activate Astra pilot station');attr(inter,'aria-label',authorized?'Choose expedition destinations':'Activate Astra pilot station');write(dest,authorized?'Destinations':'Activate Astra pilot');attr(dest,'aria-label',authorized?'Choose a fictional carrier expedition':'Activate Astra pilot station');
  attr(host,'aria-label','Walkable Astra bridge; E activates the physical pilot station, WASD or joystick moves, drag to look.');attr(host,'aria-description','Surveyor docked; Astra is parked until pilot activation.');
 }
 if(host)host.dataset.astraHud='true';
}
