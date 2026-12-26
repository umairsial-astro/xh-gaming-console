import {bindAstraDisplayInspection} from './astra-display-inspect-v155.mjs';
import {applyAstraPilotHUD,resetAstraPilotHUD} from './astra-pilot-hud-v152.mjs';
import {SurfaceWorld as Base} from './surface-world-deck-audio-v145.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
import {cockpitFor,activatePilotInstrument} from './pilot-instruments-astra-v127.mjs';
const $=id=>document.getElementById(id),mobile=()=>document.documentElement?.dataset?.mobileLandscape==='true';
// Preserve all original command buttons and their existing listeners. Moving
// nodes (instead of cloning and redirecting click events) keeps a single action
// owner, a unique id, current disabled state and source-specific aria-label.
const MOVABLE=['expedition-open','expedition-survey','expedition-site','moon-sortie-start','expedition-retry','travel-mode-button','local-space-button','precision-mode-button'];
const allowed=o=>{if(!o)return false;for(let p=o;p;p=p.parentElement)if(p.hidden)return false;return true;};
export class SurfaceWorld extends Base{
 input(){const base=super.input();const active=this.m.carrierVisit?.mode==='hover-flight'&&!this.overlay&&!document.hidden&&!!this._carrierView?.hover;return {...base,hoverBoost:!!active&&this.keys.has('KeyB')};}
 cameraFrame(t=0,input=this.input()){const h=this.m.carrierVisit?.hover;if(h&&(this.m.carrierVisit.mode!=='hover-flight'||!this._carrierView?.hover||!this.keys.has('KeyB')||this.overlay||document.hidden))h.boost=false;return super.cameraFrame(t,input);}
 bind(){super.bind();bindAstraDisplayInspection(this);const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view)this.listen(view,'click',()=>{if(this.overlay||!mobile()||this.disposed||view.disabled)return;this.settings.camera=this.settings.camera==='first-person'?'third-person':'first-person';this.cameraFrame();this.updateHUD();this.onNotice(this.settings.camera==='first-person'?'First-person camera selected.':'Third-person camera selected.');});
  if(light)this.listen(light,'click',()=>{if(this.overlay||!mobile()||this.disposed||light.hidden)return;activatePilotInstrument(this,'light');this.updateHUD();});
 }
 updateHUD(){resetAstraPilotHUD(this);super.updateHUD();applyAstraPilotHUD(this);this.syncMobileCommands();}
 syncMobileCommands(){
  const rail=$('mobile-command-rail'),actions=$('mobile-command-actions');if(!rail||!actions)return;const enabled=mobile()&&!this.disposed&&!this.overlay;this._mobileOrigins??=new Map();
  for(const id of MOVABLE){const b=$(id);if(!b)continue;let record=this._mobileOrigins.get(id);if(!record||record.node!==b){record={node:b,parent:b.parentElement,next:b.nextSibling};this._mobileOrigins.set(id,record);}
   const {parent,next}=record,show=enabled&&!b.hidden&&allowed(parent);if(show&&b.parentElement!==actions)actions.appendChild(b);if(!show&&b.parentElement===actions){parent.insertBefore(b,next?.parentElement===parent?next:null);}
  }
  const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view){const first=this.settings.camera==='first-person',visit=this.m.carrierVisit,rover=this.m.roverCabinVisit,hover=visit?.mode?.startsWith('hover'),observing=isPlanetExpedition(this.m)&&!moonSortieActive(this.m),roverWalk=rover?.mode==='walk'&&this.m.surface.rover?.driving;view.disabled=!!(hover||observing||roverWalk);view.textContent=hover||observing?'EXTERIOR VIEW':roverWalk?'CABIN FPP':first?'VIEW · FPP':'VIEW · TPP';view.setAttribute('aria-label',hover?'Hovercar source exterior camera only':observing?'Expedition exterior observation view':roverWalk?'Compact rover passage uses first-person view':first?'Switch to third-person view':'Switch to first-person view');}
  if(light){const cabin=enabled&&cockpitFor(this);light.hidden=!cabin?.userData?.nativeAstraCockpit;const lit=this.m.surface.pilotPanel?.lights!==false;light.textContent=lit?'LIGHT · ON':'LIGHT · DIM';light.setAttribute('aria-label',lit?'Dim source cockpit lighting':'Restore source cockpit lighting');}
  rail.hidden=!enabled;
  const f=this.m.surface.flight,strafe=enabled&&!!f?.piloting&&!f.preparing&&!f.landing&&!isLocalSpace(this.m)&&!isCarrierVisit(this.m)&&!isPlanetExpedition(this.m)&&!moonSortieActive(this.m)&&this.m.surface.travel?.mode!=='travel';
  for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(!b)continue;if(!strafe&&!b.hidden){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===b){this.holdPointers.delete(pointer);try{b.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has(key))this.keys.delete(key);b.classList.remove('held');}b.hidden=!strafe;b.disabled=!strafe;}
  const controls=$('touch-controls');if(controls)controls.dataset.strafe=String(strafe);
  const boost=this.root.querySelector?.('[data-hold="KeyB"]'),hover=enabled&&this.m.carrierVisit?.mode==='hover-flight'&&!!this._carrierView?.hover;if(boost){if(!hover){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===boost){this.holdPointers.delete(pointer);try{boost.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has('KeyB'))this.keys.delete('KeyB');boost.classList.remove('held');}boost.hidden=!hover;boost.disabled=!hover;}if(controls)controls.dataset.hoverBoost=String(hover);
 }
 release(){this._astraDisplayFocus=null;if(this.m?.carrierVisit?.hover)this.m.carrierVisit.hover.boost=false;return super.release();}
 look(dx,dy){if(this._astraDisplayFocus&&(Math.abs(dx)+Math.abs(dy)>0))this._astraDisplayFocus=null;return super.look(dx,dy);}
 // Overlay changes suspend flight and hide the command bar immediately; the
 // original DOM positions are restored for desktop and pause-world teardown.
 toggle(wanted){this._astraDisplayFocus=null;const result=super.toggle(wanted);this.syncMobileCommands();return result;}
 destroy(){for(const {node,parent,next}of Array.from(this._mobileOrigins?.values()||[]).reverse()){if(node.parentElement===$('mobile-command-actions'))parent.insertBefore(node,next?.parentElement===parent?next:null);}this._mobileOrigins?.clear();const rail=$('mobile-command-rail');if(rail)rail.hidden=true;for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(b)b.hidden=true;}const boost=this.root.querySelector?.('[data-hold="KeyB"]');if(boost)boost.hidden=true;const controls=$('touch-controls');if(controls){delete controls.dataset.strafe;delete controls.dataset.hoverBoost;}return super.destroy();}
}
