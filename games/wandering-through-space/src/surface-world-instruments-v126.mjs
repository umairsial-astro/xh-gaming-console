import {SurfaceWorld as Base} from './surface-world-expedition-v126.mjs';
import {hideAstraMarker} from './astra-range-marker-v120.mjs';
import {cockpitFor,refreshPilotInstruments,pickPilotInstrument,activatePilotInstrument,releasePilotInstrument,stowOrbitalLandingFeet} from './pilot-instruments-astra-v127.mjs';
export class SurfaceWorld extends Base{
 constructor(...args){super(...args);const host=document.getElementById('world-host');this.listen(host,'pointerdown',e=>{if(this.overlay||e.button!==0)return;const id=pickPilotInstrument(this,e);if(!id)return;e.preventDefault();e.stopImmediatePropagation();activatePilotInstrument(this,id,e.pointerId);try{host.setPointerCapture(e.pointerId);}catch{}},{capture:true});for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.listen(document,ev,e=>releasePilotInstrument(this,e.pointerId),{capture:true});this.listen(document,'keydown',e=>{if(!e.repeat&&e.code==='KeyL'&&!this.overlay&&cockpitFor(this)){e.preventDefault();activatePilotInstrument(this,'light');}},{capture:true});}
 input(){const q=super.input(),keys=[...(this._instrumentHolds?.values()||[])];return {...q,jump:q.jump||keys.includes('Space'),sprint:q.sprint||keys.includes('ShiftLeft')};}
 cameraFrame(t=0,input=this.input()){super.cameraFrame(t,input);if(this.overlay)hideAstraMarker(this);const cabin=cockpitFor(this);if(cabin)refreshPilotInstruments(this,cabin);stowOrbitalLandingFeet(this);}
 toggle(wanted){const result=super.toggle(wanted);if(this.overlay){hideAstraMarker(this);this._instrumentHolds?.clear();}return result;}
 release(){this._instrumentHolds?.clear();return super.release();}
 updateHUD(){super.updateHUD();if(this.overlay)hideAstraMarker(this);if(cockpitFor(this))document.getElementById('world-host').setAttribute('aria-description','Look at the cockpit controls and click MODE/PRECISION/CRUISE/BOOST/CHART/LIGHT. Keyboard T, C in high/space, Space, Shift, M, L.');}
}
