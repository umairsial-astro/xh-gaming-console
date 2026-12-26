import {HANDOFF_CAMERA} from './manual-control-continuity-v128.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {SurfaceWorld as Base} from './surface-world-instruments-v126.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {MANUAL,isManualSpace,restoreManualSpace,stepManualSpace,toggleManualPrecision,manualStatus} from './manual-space-state-v124.mjs';
import {terrainHeight,ENV} from './surface-physics-machinery-mars-v124.mjs';
import {resetDrive} from './travel-mode-v110.mjs';
import {releaseManualPreview} from './manual-space-art-v124.mjs';
import {updateAstraMarker,hideAstraMarker} from './astra-range-marker-v120.mjs';
const $=id=>document.getElementById(id),opts={extentM:ENV.extentM,ceilingM:170,terrainHeight};
export const MANUAL_WALL_CLOCK=Object.freeze({renderCapSeconds:.25,maxVisibleCatchupSeconds:3,suspendGapSeconds:8});
export function extraManualSeconds(last,t){if(!Number.isFinite(last)||!Number.isFinite(t)||last<=0||t<=last)return 0;const elapsed=(t-last)/1000;if(elapsed>MANUAL_WALL_CLOCK.suspendGapSeconds)return 0;return Math.max(0,Math.min(elapsed,MANUAL_WALL_CLOCK.maxVisibleCatchupSeconds)-MANUAL_WALL_CLOCK.renderCapSeconds);}
export function manualOrbitCameraDistanceM(){return HANDOFF_CAMERA.distanceM;}
export class SurfaceWorld extends Base{
 manualFlight(){return isManualSpace(this.m)&&!this.m.manualSpace.emergency&&!isCarrierVisit(this.m)&&!isPlanetExpedition(this.m);}
 ensureManual(){if(!isLocalSpace(this.m))return null;if(this._manualRef!==this.m.spaceTravel){this._manualRef=this.m.spaceTravel;restoreManualSpace(this.m);}return this.m.manualSpace;}
 travelCommand(){if(this.manualFlight()){if(!this.overlay)this.onNotice('Travel active. Drive is for local terrain; return manually before switching. C toggles Cruise / Precision.');return;}return super.travelCommand();}
 precisionCommand(){if(!this.manualFlight()||this.overlay||!this.m.player.healthPercent)return false;const precise=toggleManualPrecision(this.m);this.onNotice(precise?'Precision selected (C) · 18 game m/s, Shift boost override.':'Cruise selected (C) · full manual thrust.');this.updateHUD();return true;}
 setStance(wanted){if(this.manualFlight())return wanted==='crouch'?this.precisionCommand():false;return super.setStance(wanted);}
 stepSimulation(input,dt){if(!this.manualFlight())return super.stepSimulation(input,dt);this.ensureManual();const e=stepManualSpace(this.m,input,dt,opts);if(e==='surface-returned'){releaseManualPreview(this.spaceView);this._manualRef=null;this.updateWaypoint();}else if(e==='orbit-entered')this.onNotice('Crossed the illustrative atmosphere boundary · manual controls retained. C toggles precision.');else if(e==='reserve-warning')this.onNotice('Low game reserves · manual control retained. R is explicit emergency return only.');return e;}
 frame(t){if(this.disposed)return;const active=this.manualFlight()&&!this.overlay&&!document.hidden,extra=active?extraManualSeconds(this.last,t):0;this._manualExtra=extra;let remaining=extra;if(extra>0){const input=this.input();while(remaining>1e-8&&this.manualFlight()){const chunk=Math.min(remaining,1/60),e=this.stepSimulation(input,chunk);remaining-=chunk;if(e==='surface-returned'){this.last=t;this.acc=0;break;}}}return super.frame(t);}
 cameraFrame(t=0,input=this.input()){super.cameraFrame(t,input);if(this.manualFlight()&&this.spaceView){const q=manualStatus(this.m);if(!this.overlay)updateAstraMarker(this,q);else hideAstraMarker(this);this.stage.host.dataset.manualZoomM=q.cameraDistanceM.toFixed(2);}}
 ensurePrecisionButton(){if(this._precisionButton)return this._precisionButton;const host=$('flight-telemetry');if(!host?.appendChild)return null;const button=document.createElement('button');button.id='precision-mode-button';button.type='button';button.hidden=true;button.style.cssText='grid-column:1/-1;min-height:40px;padding:4px 8px;color:#eef3f4;background:#1c242b;border:1px solid #8496a1;border-radius:5px;text-align:center;font:600 11px system-ui;white-space:normal;touch-action:manipulation';button.setAttribute('aria-label','Toggle Cruise or Precision flight (C)');host.appendChild(button);this.listen(button,'click',()=>this.precisionCommand());this._precisionButton=button;return button;}
 updateHUD(){super.updateHUD();const active=this.manualFlight(),c=this.ensurePrecisionButton();if(c)c.hidden=!active;if(!active)return;const q=manualStatus(this.m),t=$('travel-mode-button');if(t){t.hidden=false;t.disabled=true;t.textContent='Travel active · Drive on terrain (T)';t.setAttribute('aria-label','Drive or Travel, Drive requires local terrain');}if(c){c.hidden=false;c.disabled=false;c.textContent=(q.precision?'Precision → Cruise':'Cruise → Precision')+' · C';}const mode=$('flight-mode');if(mode)mode.textContent=(q.noFuel?'NO FUEL · COASTING':q.boost?'BOOST':q.precision?'PRECISION (C)':'TRAVEL / CRUISE (C)')+(q.lowReserve?' · LOW RESERVE':q.aboveBoundary?' · Manual free flight':' · manual climb');
 $('world-controls').textContent='W/S climb · Shift+W/S boost climb · Space cruise · Shift boost · C precision · T Drive/Travel · A/D turn · M chart';$('world-host').setAttribute('aria-label','Manual flight: W/S pitch and vertical, A/D turn, Space cruise, Shift boost, C precision, T Drive/Travel on terrain, M chart, R emergency return');this.stage.host.dataset.manualCatchupSeconds=String(this._manualExtra||0);}
 updateWaypoint(){super.updateWaypoint();if(this.manualFlight()){const el=$('waypoint-label');if(el)el.textContent=el.textContent.replace(/T precision/g,'C precision');}}
}
