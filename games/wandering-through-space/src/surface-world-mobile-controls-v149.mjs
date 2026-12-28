import {applyAstraExteriorReadout,clearAstraExteriorReadout} from './astra-exterior-readout-v194.mjs';
import {stationTrackingSummary} from './astra-target-view-v190.mjs';
import {syncAstraMotionBlur,resetAstraMotionBlur} from './astra-motion-blur-v190.mjs';
import {stationMapContext,applyStationMapUI,clearStationMapUI,drawStationMap} from './astra-context-map-v189.mjs';
import {isRegionalObservation} from './venus-ovda-observation-v173.mjs';
import {planetSurfaceMapContext,applyPlanetSurfaceMapUI} from './planet-surface-map-ui-v169.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep,frameStationWorld,releaseStationWorld} from './station-world-v168.mjs';
import {stepPlanetSurface,framePlanetSurface,lookPlanetSurface,usePlanetSurface,closePlanetSurface,surfaceInstrument,surfaceMap} from './planet-surface-v168.mjs';
import {bindPassage} from './bridge-passage-v166.mjs';
import {bindTerminal,tickStationCourse,atNavDesk} from './astra-terminal-v160.mjs';
import {bindDecks} from './decks-v160.mjs';
import {selectAstraManualPace,astraManualPace,setAstraCruiseHold} from './astra-pilot-state-v127.mjs';
import {gameAtmosphereWarning} from './astra-game-warning-v157.mjs';
import {bindAstraDisplayInspection} from './astra-display-inspect-v155.mjs';
import {applyAstraPilotHUD,resetAstraPilotHUD} from './astra-pilot-hud-v152.mjs';
import {SurfaceWorld as Base} from './surface-world-deck-audio-v145.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit,stepCarrierVisit} from './carrier-state-v124-dock.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
import {cockpitFor,activatePilotInstrument} from './pilot-instruments-astra-v127.mjs';
const $=id=>document.getElementById(id),mobile=()=>document.documentElement?.dataset?.mobileLandscape==='true';
// Preserve all original command buttons and their existing listeners. Moving
// nodes (instead of cloning and redirecting click events) keeps a single action
// owner, a unique id, current disabled state and source-specific aria-label.
const MOVABLE=['astra-speed-control','astra-cruise-hold','expedition-open','expedition-survey','expedition-site','moon-sortie-start','expedition-retry','travel-mode-button','local-space-button','precision-mode-button'];
const allowed=o=>{if(!o)return false;for(let p=o;p;p=p.parentElement)if(p.hidden)return false;return true;};
// Presentation only: the same seated Astra source root and station route
// continue updating. Do not release controls, advance the clock, open an
// overlay, acquire a vehicle, or reset the route in this action.
export const astraViewAvailable=w=>!w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&!!w.activeAstra?.()&&!!w._carrierView?.deck&&!w.crewDeck?.active&&!w.planetSurface?.active;
export function toggleAstraView(w){if(!astraViewAvailable(w))return false;if(w.settings.camera==='first-person'&&w.requireDeferredHoverSource&&!w.requireDeferredHoverSource('exterior view'))return false;resetAstraMotionBlur(w);w.settings.camera=w.settings.camera==='first-person'?'third-person':'first-person';w.cameraFrame();w.updateHUD();w.onNotice(w.settings.camera==='first-person'?'Astra cockpit view':'Astra exterior view · '+stationTrackingSummary(w));return true;}

// Shared presentation-only camera action. Fixed geometry/observation contexts
// keep their existing authored view; do not acquire ownership or persist settings.
export function localCameraBlock(w){const m=w.m,visit=m?.carrierVisit,moon=moonSortieActive(m),rover=m?.roverCabinVisit;if(w.planetSurface?.active)return isRegionalObservation(w.planetSurface)?'Regional observation exterior only':'Local survey first-person only';if(moon)return !w._moonView?.ready?'Loading original Moon scene':'';if(isPlanetExpedition(m))return 'Expedition exterior observation only';if(rover?.mode==='walk'&&m.surface?.rover?.driving)return 'Compact rover passage first-person only';if(visit?.mode?.startsWith('hover'))return 'Hovercar exterior camera only';if(visit&&(!['carrier','ship-cabin'].includes(visit.mode)||!w._carrierView?.deck))return 'Carrier transition / source loading';return '';}
export const gameViewAvailable=w=>!w._inputLoading&&!w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&(astraViewAvailable(w)||(!w.activeAstra?.()&&!localCameraBlock(w)));
export function toggleGameView(w){if(!gameViewAvailable(w))return false;if(astraViewAvailable(w))return toggleAstraView(w);if(w.settings.camera==='first-person'){const roomsReady=!w.requireDeferredCrewRoomsSource||w.requireDeferredCrewRoomsSource('camera view'),hoverReady=!w.requireDeferredHoverSource||w.requireDeferredHoverSource('camera view');if(!roomsReady||!hoverReady)return false;}w.settings.camera=w.settings.camera==='first-person'?'third-person':'first-person';w.cameraFrame();w.updateHUD();w.onNotice(w.settings.camera==='first-person'?'First-person camera selected.':'Third-person camera selected.');return true;}

export class SurfaceWorld extends Base{
 activeAstra(){return !this.planetSurface?.active&&super.activeAstra();}
 activateBridge(){return this.planetSurface?.active?false:super.activateBridge();}
 precisionCommand(){return this.planetSurface?.active?false:super.precisionCommand();}
 travelCommand(){if(!this.planetSurface?.active)return super.travelCommand();}
 spaceCommand(){return this.planetSurface?.active?usePlanetSurface(this):super.spaceCommand();}
 setStance(wanted){if(!this.planetSurface?.active)return super.setStance(wanted);}
 openExpeditionDialog(){if(!this.planetSurface?.active)return super.openExpeditionDialog();}
 frame(t){tickStationCourse(this,t);this.audio?.setForegroundSurvey?.(this.planetSurface?.active?this.planetSurface:null);const prior=this.stage?.lastDrawAt;const result=super.frame(t);syncAstraMotionBlur(this,prior);return result;}
 stepSimulation(input,dt){
  if(this.planetSurface?.active)return stepPlanetSurface(this,input,dt);
  stationFlight(this.m);
  if(this.crewDeck?.active){
   // Crew compartments share the native fixed simulation tick and controls.
   // Keep the bridge anchor still while its doors and mission clock advance.
   const event=stepCarrierVisit(this.m,{...input,forward:0,right:0},dt);
   const motion=this.crewDeck.step(input,dt);
   if(this._deckAudioFrame)this._deckAudioFrame.distanceM+=motion?.distanceM||0;
   return event;
  }
  const before=stationStepSnapshot(this);const result=super.stepSimulation(input,dt);finishStationStep(this,before,dt,input);this.stepPassage?.(dt,input);return result;
 }
 activeScene(){return this.planetSurface?.active?this.planetSurface.scene:this.crewDeck?.active?this.crewDeck.scene:super.activeScene();}
 specialAtlasContext(){return planetSurfaceMapContext(this)||stationMapContext(this)||super.specialAtlasContext?.()||null;}
 updateWaypoint(){const model=stationMapContext(this);if(!model)clearStationMapUI();if(applyPlanetSurfaceMapUI(this,{local:true})){this.atlasBridge?.refreshContext?.();return;}const result=super.updateWaypoint();if(model){applyStationMapUI(this,model);this.atlasBridge?.refreshContext?.();}return result;}
 map(canvas,large){const model=large&&!this.atlasBridge?.active?stationMapContext(this):null;if(large&&!model&&!this.atlasBridge?.active)clearStationMapUI();if(this.planetSurface?.active){if(large)applyPlanetSurfaceMapUI(this,{local:true});return surfaceMap(this,canvas);}if(this.crewDeck?.active)return this.crewDeck.map(canvas,large);if(model){applyStationMapUI(this,model);return drawStationMap(canvas,model);}return super.map(canvas,large);}
 input(){const base=super.input();const active=this.m.carrierVisit?.mode==='hover-flight'&&!this.overlay&&!document.hidden&&!!this._carrierView?.hover;return {...base,hoverBoost:!!active&&this.keys.has('KeyB')};}
 cameraFrame(t=0,input=this.input()){
  this.audio?.setForegroundSurvey?.(this.planetSurface?.active?this.planetSurface:null);
  if(this.planetSurface?.active){framePlanetSurface(this);surfaceInstrument(this);return;}
  if(this.m.astraFlight?.cruiseHold&&(!this.activeAstra?.()||!this._carrierView?.deck||this.overlay||document.hidden))setAstraCruiseHold(this.m,false);
  const h=this.m.carrierVisit?.hover;if(h&&(this.m.carrierVisit.mode!=='hover-flight'||!this._carrierView?.hover||!this.keys.has('KeyB')||this.overlay||document.hidden))h.boost=false;
  if(this.crewDeck?.active){
   this.initCarrier();
   if(!this._carrierView&&!this._carrierLoad&&!this._carrierError)this.loadCarrier().then(v=>{if(v&&!this.disposed){this.cameraFrame();this.updateHUD();}});
   this.crewDeck.frame(t,input);this.writeOwnerHUD();
   frameStationWorld(this); // inactive physical sky only: suspend source textures after the existing grace
   if(this.root?.dataset)this.root.dataset.bridgeDisplay='';
   return;
  }
  const result=super.cameraFrame(t,input);frameStationWorld(this);if(this.root?.dataset)this.root.dataset.bridgeDisplay=this._astraDisplayFocus||'';return result;
 }
 bind(){super.bind();this.listen(document,'visibilitychange',()=>{this._astraCourseClock=null;});bindTerminal(this);bindDecks(this);bindPassage(this);bindAstraDisplayInspection(this);const speed=$('astra-speed-select'),cruise=$('astra-cruise-hold');if(speed)this.listen(speed,'change',()=>{if(this.overlay||!this.activeAstra?.()||!this._carrierView?.deck)return;selectAstraManualPace(this.m,speed.value);this.updateHUD();});const toggle=()=>{if(this.overlay||!this.activeAstra?.()||!this._carrierView?.deck)return;setAstraCruiseHold(this.m,!this.m.astraFlight.cruiseHold);this.updateHUD();};if(cruise)this.listen(cruise,'click',toggle);this.listen(document,'keydown',e=>{if(e.code!=='KeyV'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.('input,select,textarea,button')||this.overlay||!this.activeAstra?.())return;e.preventDefault();e.stopImmediatePropagation?.();toggle();},{capture:true});const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view)this.listen(view,'click',()=>{if(!view.disabled)toggleGameView(this);});
  this.listen(document,'keydown',e=>{if(e.code!=='KeyX'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||e.target?.matches?.('input,select,textarea')||!gameViewAvailable(this))return;e.preventDefault();e.stopImmediatePropagation?.();toggleGameView(this);},{capture:true});
  if(light)this.listen(light,'click',()=>{if(this.overlay||!mobile()||this.disposed||light.hidden)return;activatePilotInstrument(this,'light');this.updateHUD();});
 }
 use(){
  if(this.planetSurface?.active)return usePlanetSurface(this);
  if(this.crewDeck?.active)return this.crewDeck.use();
  if(!this.overlay&&atNavDesk(this))return this.openFlightDesk();
  return super.use();
 }
 // Ownership labels are refreshed by cameraFrame between periodic HUD
 // updates. The reachable desk must remain the final interaction owner there.
 writeOwnerHUD(){super.writeOwnerHUD();if(this.planetSurface?.active)surfaceInstrument(this);else if(this.crewDeck?.active)this.crewDeck.hud();else this.syncNavDeskPrompt();if(this.crewDeck?.active)this.syncViewHint();}
 syncViewHint(){const c=$('world-controls');if(c){const text=c.textContent.replace(/ · X view/g,'').replace(' · FPP / TPP in Options',''),next=text+(gameViewAvailable(this)?' · X view':'');if(c.textContent!==next)c.textContent=next;}}
 syncNavDeskPrompt(){
  if(this.disposed||this.overlay||this.crewDeck?.active||!atNavDesk(this)||isPlanetExpedition(this.m)||moonSortieActive(this.m))return;
  const action=$('world-interact'),label=$('interaction-text');
  if(action){action.hidden=false;action.disabled=false;action.setAttribute('aria-label','Use navigation desk');}
  if(label)label.textContent='E · Use navigation desk';
 }
 // Presentation follows the physical scene, not whether its map is open.
 // Clearing bridgeView during an overlay exposed the inherited flight panel
 // (including Surveyor return) behind the crew map. Hide the non-owner
 // controls semantically too, including a button moved to the mobile rail.
 syncBridgePresentation(){
  const v=this.m.carrierVisit;
  const aboard=!this.planetSurface?.active&&isCarrierVisit(this.m)&&v.mode==='carrier'&&!isPlanetExpedition(this.m)&&!moonSortieActive(this.m);
  const view=aboard?(this.activeAstra?.()?'pilot':'walk'):'';
  if(this.root?.dataset)this.root.dataset.bridgeView=view;
  if(view==='walk')for(const id of ['flight-telemetry','local-space-button','expedition-open']){const el=$(id);if(el)el.hidden=true;}
  return aboard;
 }
 updateHUD(){clearAstraExteriorReadout(this);resetAstraPilotHUD(this);super.updateHUD();applyAstraPilotHUD(this);this.syncAstraGameControls();
  const aboard=this.syncBridgePresentation();
  applyAstraExteriorReadout(this,aboard,$);
  this.syncMobileCommands();
  if(this.planetSurface?.active)surfaceInstrument(this);else if(this.crewDeck?.active)this.crewDeck.hud();else this.syncNavDeskPrompt();this.syncViewHint();
 }
 syncAstraGameControls(){const pilot=!!this.activeAstra?.()&&!!this._carrierView?.deck,active=pilot&&!this.overlay,select=$('astra-speed-select'),label=$('astra-speed-control'),hold=$('astra-cruise-hold'),weather=$('weather-reading'),mode=$('flight-mode'),q=this.m.astraFlight;if(label)label.hidden=!active;if(select){const pace=astraManualPace(this.m);if(active&&select.value!==pace)select.value=pace;select.disabled=!active||!!this.m.astraNavigation?.route;}if(hold){hold.hidden=!active;hold.disabled=!active||!(q?.energyPercent>0);hold.textContent=q?.cruiseHold?'CRUISE HOLD · ON · V':'CRUISE HOLD · OFF · V';hold.setAttribute('title','V toggles forward game cruise hold. Any manual movement input cancels.');hold.setAttribute('aria-pressed',String(!!q?.cruiseHold));hold.setAttribute('aria-label',q?.cruiseHold?'Release Astra game cruise hold':'Maintain Astra forward game cruise; manual input cancels');}if(active&&q?.cruiseHold&&mode)mode.textContent='ASTRA · CRUISE HOLD';const actualWarning=pilot&&gameAtmosphereWarning(this.m),warning=active&&actualWarning,live=$('astra-warning-live');if(live){const state=actualWarning?'edge':pilot&&this._astraWarningAnnounced==='edge'?'cleared':pilot?this._astraWarningAnnounced||'':'';if(state!==this._astraWarningAnnounced){this._astraWarningAnnounced=state;live.textContent=state==='edge'?actualWarning.message:state==='cleared'?'Astra game atmosphere edge warning cleared.':'';}}if(weather){if(warning){weather.textContent=warning.label+' · fictional scene guard';weather.setAttribute('title',warning.message);weather.dataset.astraGameWarning='true';}else if(weather.dataset.astraGameWarning){delete weather.dataset.astraGameWarning;weather.removeAttribute('title');}}}

 syncMobileCommands(){
  const rail=$('mobile-command-rail'),actions=$('mobile-command-actions');if(!rail||!actions)return;const enabled=mobile()&&!this.disposed&&!this.overlay;this._mobileOrigins??=new Map();
  for(const id of MOVABLE){const b=$(id);if(!b)continue;let record=this._mobileOrigins.get(id);if(!record||record.node!==b){record={node:b,parent:b.parentElement,next:b.nextSibling};this._mobileOrigins.set(id,record);}
   const {parent,next}=record,show=enabled&&!b.hidden&&allowed(parent);if(show&&b.parentElement!==actions)actions.appendChild(b);if(!show&&b.parentElement===actions){parent.insertBefore(b,next?.parentElement===parent?next:null);}
  }
  if(enabled){const desired=MOVABLE.map($).filter(b=>b?.parentElement===actions);for(let i=0;i<desired.length;i++){const at=actions.children[i]||null;if(at!==desired[i])actions.insertBefore(desired[i],at);}}
  const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view){const first=this.settings.camera==='first-person',reason=localCameraBlock(this);view.disabled=!!reason;view.textContent=reason?'VIEW LOCKED':first?'VIEW · FPP':'VIEW · TPP';view.setAttribute('aria-label',reason||(first?'Switch to third-person view':'Switch to first-person view'));}
  // One existing view control is shared between phone and desktop, without a
  // second listener or id. Return it to the native rail when leaving the seat.
  if(view){const astra=astraViewAvailable(this),tele=$('flight-telemetry');
   if(astra&&!mobile()&&tele){if(view.parentElement!==tele)tele.insertBefore(view,$('astra-cruise-hold')?.parentElement===tele?$('astra-cruise-hold'):null);}
   else if(view.parentElement!==rail)rail.insertBefore(view,light?.parentElement===rail?light:null);
   if(astra){const first=this.settings.camera==='first-person';view.disabled=false;view.textContent=(first?'OUTER VIEW':'COCKPIT VIEW')+(mobile()?'':' · X');view.setAttribute('aria-label',first?'Switch to Astra exterior view without interrupting flight':'Switch to Astra cockpit view without interrupting flight');view.setAttribute('aria-keyshortcuts','X');const c=$('world-controls');if(c&&!c.textContent.includes('X view'))c.textContent+=' · X view';}
   else if(gameViewAvailable(this)){view.setAttribute('aria-keyshortcuts','X');}else view.removeAttribute('aria-keyshortcuts');
  }
  if(light){const cabin=enabled&&!isRegionalObservation(this.planetSurface)&&cockpitFor(this);light.hidden=!cabin?.userData?.nativeAstraCockpit;const lit=this.m.surface.pilotPanel?.lights!==false;light.textContent=lit?'LIGHT · ON':'LIGHT · DIM';light.setAttribute('aria-label',lit?'Dim source cockpit lighting':'Restore source cockpit lighting');}
  rail.hidden=!enabled;
  const f=this.m.surface.flight,strafe=enabled&&!!f?.piloting&&!f.preparing&&!f.landing&&!isLocalSpace(this.m)&&!isCarrierVisit(this.m)&&!isPlanetExpedition(this.m)&&!moonSortieActive(this.m)&&this.m.surface.travel?.mode!=='travel';
  for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(!b)continue;if(!strafe&&!b.hidden){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===b){this.holdPointers.delete(pointer);try{b.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has(key))this.keys.delete(key);b.classList.remove('held');}b.hidden=!strafe;b.disabled=!strafe;}
  const controls=$('touch-controls');if(controls)controls.dataset.strafe=String(strafe);
  const boost=this.root.querySelector?.('[data-hold="KeyB"]'),hover=enabled&&this.m.carrierVisit?.mode==='hover-flight'&&!!this._carrierView?.hover;if(boost){if(!hover){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===boost){this.holdPointers.delete(pointer);try{boost.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has('KeyB'))this.keys.delete('KeyB');boost.classList.remove('held');}boost.hidden=!hover;boost.disabled=!hover;}if(controls)controls.dataset.hoverBoost=String(hover);
 }
 release(){this._astraDisplayFocus=null;setAstraCruiseHold(this.m,false);if(this.m?.carrierVisit?.hover)this.m.carrierVisit.hover.boost=false;return super.release();}
 look(dx,dy){if(this.planetSurface?.active)return lookPlanetSurface(this,dx,dy);if(this._astraDisplayFocus&&(Math.abs(dx)+Math.abs(dy)>0))this._astraDisplayFocus=null;if(this.crewDeck?.active)return this.crewDeck.look(dx,dy);return super.look(dx,dy);}
 // Overlay changes suspend flight and hide the command bar immediately; the
 // original DOM positions are restored for desktop and pause-world teardown.
 toggle(wanted){clearAstraExteriorReadout(this);resetAstraMotionBlur(this);this._astraDisplayFocus=null;const before=this.overlay,result=super.toggle(wanted);if((before&&before!=='navigation')||(this.overlay&&this.overlay!=='navigation')){this._astraCourseClock=null;this.last=0;this.acc=0;}this.syncBridgePresentation();this.syncMobileCommands();return result;}
 destroy(){clearAstraExteriorReadout(this);resetAstraMotionBlur(this,{dispose:true});this._surfaceLoadToken=null;closePlanetSurface(this,true);releaseStationWorld(this);this.crewDeck?.close(null,true);if(this.root?.dataset){delete this.root.dataset.bridgeView;delete this.root.dataset.bridgeDisplay;}for(const {node,parent,next}of Array.from(this._mobileOrigins?.values()||[]).reverse()){if(node.parentElement===$('mobile-command-actions'))parent.insertBefore(node,next?.parentElement===parent?next:null);}this._mobileOrigins?.clear();const rail=$('mobile-command-rail'),view=$('mobile-view-control'),light=$('mobile-cabin-light');if(rail){if(view&&view.parentElement!==rail)rail.insertBefore(view,light?.parentElement===rail?light:null);view?.removeAttribute('aria-keyshortcuts');rail.hidden=true;}for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(b)b.hidden=true;}const boost=this.root.querySelector?.('[data-hold="KeyB"]');if(boost)boost.hidden=true;const controls=$('touch-controls');if(controls){delete controls.dataset.strafe;delete controls.dataset.hoverBoost;}return super.destroy();}
}
