import {SurfaceWorld as Base} from './surface-world-expedition-v126.mjs';
import {ensureNativeCockpit} from './astra-cockpit-pilot-v127.mjs';
import {hideAstraMarker} from './astra-range-marker-v120.mjs';
import {cockpitFor,refreshPilotInstruments,pickPilotInstrument,activatePilotInstrument,releasePilotInstrument,stowOrbitalLandingFeet} from './pilot-instruments-astra-v127.mjs';
export class SurfaceWorld extends Base{
 constructor(...args){super(...args);const host=document.getElementById('world-host');this.listen(host,'pointerdown',e=>{if(this.overlay||e.button!==0)return;const id=pickPilotInstrument(this,e);if(!id)return;e.preventDefault();e.stopImmediatePropagation();activatePilotInstrument(this,id,e.pointerId);try{host.setPointerCapture(e.pointerId);}catch{}},{capture:true});for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.listen(document,ev,e=>releasePilotInstrument(this,e.pointerId),{capture:true});this.listen(document,'keydown',e=>{if(!e.repeat&&e.code==='KeyL'&&!this.overlay&&cockpitFor(this)){e.preventDefault();activatePilotInstrument(this,'light');}},{capture:true});}
 input(){const q=super.input(),keys=[...(this._instrumentHolds?.values()||[])];return {...q,jump:q.jump||keys.includes('Space'),sprint:q.sprint||keys.includes('ShiftLeft')};}
 cameraFrame(t=0,input=this.input()){super.cameraFrame(t,input);if(this.overlay)hideAstraMarker(this);const cabin=cockpitFor(this);if(cabin)refreshPilotInstruments(this,cabin);this.showNativeCockpitStatus(cabin||(this._spaceCockpit?.active&&this._spaceCockpit.cabin)||null);stowOrbitalLandingFeet(this);}

 showNativeCockpitStatus(cabin){
  if(typeof Image==='undefined')return;
  if(!cabin||cabin.userData.nativeAstraCockpit||this.overlay){this._nativeCockpitStatus?.remove();this._nativeCockpitStatus=null;return;}
  let node=this._nativeCockpitStatus;if(!node){node=document.createElement('div');node.setAttribute('role','status');node.style.cssText='position:absolute;left:50%;bottom:22%;transform:translateX(-50%);z-index:14;max-width:80%;padding:10px 16px;background:#10191ded;border:1px solid #718b8e;color:white;border-radius:6px;text-align:center;pointer-events:auto;font:500 13px system-ui';this.stage.host.append(node);this._nativeCockpitStatus=node;}
  const failed=!!cabin.userData.nativeCockpitError;if(node.dataset.failed===String(failed))return;node.dataset.failed=String(failed);node.replaceChildren();
  const msg=document.createElement('span');msg.textContent=failed?'Current cockpit unavailable. Retry source or continue with keyboard controls.':'Loading actual Astra cockpit and source controls…';node.append(msg);
  if(failed){const retry=document.createElement('button');retry.type='button';retry.className='action';retry.textContent='Retry cockpit';retry.style.marginLeft='8px';retry.addEventListener('pointerdown',e=>e.stopPropagation());retry.addEventListener('click',()=>{delete cabin.userData.nativeCockpitError;ensureNativeCockpit(cabin,cabin.userData.nativeCockpitOptions||{software:this.software,quality:this.settings.quality});node.dataset.failed='retry';});node.append(retry);}
 }
 destroy(){this._nativeCockpitStatus?.remove();this._nativeCockpitStatus=null;return super.destroy();}
 toggle(wanted){const result=super.toggle(wanted);if(this.overlay){hideAstraMarker(this);this._instrumentHolds?.clear();}return result;}
 release(){this._instrumentHolds?.clear();return super.release();}
 updateHUD(){super.updateHUD();if(this.overlay)hideAstraMarker(this);if(cockpitFor(this))document.getElementById('world-host').setAttribute('aria-description','Look at the cockpit controls and click MODE/PRECISION/CRUISE/BOOST/CHART/LIGHT. Keyboard T, C in high/space, Space, Shift, M, L.');}
}
