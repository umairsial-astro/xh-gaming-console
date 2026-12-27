import {captureExternalDockCamera} from './astra-dock-camera-v127.mjs';
import {SurfaceWorld as Base} from './surface-world-hab-repair-v126.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit,beginCarrierDock,carrierTarget} from './carrier-state-v124-dock.mjs';
import {releaseCarrierView} from './carrier-art-dock-clearance-v141.mjs';
import {canManualDock} from './manual-space-state-v127.mjs';
import {isPlanetExpedition,expeditionAtBridge} from './planet-expedition-state-v125.mjs';
import {syncVehicleOwner,authorizeVehicleDock,canRequestVehicleDock,bridgePilotAt,authorizeBridgePilot,ownerCaption} from './vehicle-control-owner-v127.mjs';
const $=id=>document.getElementById(id);
const noWalk={forward:0,right:0,strafe:0,jump:false,sprint:false};
export class SurfaceWorld extends Base{
 ensureOwner(){if(!this._vehicleOwnerInitialized){this._vehicleOwnerInitialized=true;return syncVehicleOwner(this.m,{allowLegacy:true,restore:!this._resumeInMemory});}return syncVehicleOwner(this.m);}
 initCarrier(){this.ensureOwner();return super.initCarrier();}
 manualFlight(){this.ensureOwner();return super.manualFlight();}
 async startCarrier(){this.ensureOwner();this.ensureManual();if(this.overlay||!canRequestVehicleDock(this.m)){this.onNotice('Surveyor remains in manual control. Reach the actual dock approach and release thrust before E docking.');return;}if(this._ownerDockRequest||this._carrierLoad)return;
  const request={space:this.m.spaceTravel};this._ownerDockRequest=request;this.onNotice('Docking requested · loading Astra interior. Surveyor flight remains manual.');const view=await this.loadCarrier();if(this.disposed)return;
  const valid=this._ownerDockRequest===request&&request.space===this.m.spaceTravel&&canRequestVehicleDock(this.m);this._ownerDockRequest=null;
  if(!view){this.onNotice('Astra interior unavailable. Surveyor remains under manual control; E to retry when near.');this.updateHUD();return;}
  if(!valid){if(!isCarrierVisit(this.m)){releaseCarrierView(view,null,null);if(this._carrierView===view)this._carrierView=null;}this.onNotice('Dock request cancelled; Surveyor controls remain active. Approach and press E again.');this.updateHUD();return;}
  const priorCamera=captureExternalDockCamera(this),r=beginCarrierDock(this.m,{sourceContinuity:true});if(!r.ok||!authorizeVehicleDock(this.m)){delete this.m.carrierVisit;this.ensureOwner();releaseCarrierView(view,null,null);if(this._carrierView===view)this._carrierView=null;this.onNotice(r.message||'Dock request not accepted.');this.updateHUD();return;}if(this.m.carrierVisit?.dockPrelude&&priorCamera)view.dockEntryCamera=priorCamera;this.onNotice(r.message);this.release();this.cameraFrame();this.updateHUD();
 }
 activateBridge(){if(this.overlay||!authorizeBridgePilot(this.m)){this.onNotice('Walk through Astra and stand at the actual bridge pilot console to activate controls.');return false;}this.release();this.onNotice('Astra pilot station activated. Press E / Destinations to choose an optional observation; independent carrier propulsion is not implemented.');this.updateHUD();return true;}
 openExpeditionDialog(){const owner=this.ensureOwner();if(!isPlanetExpedition(this.m)){if(!bridgePilotAt(this.m)){this.onNotice('Walk to the actual bridge pilot console before choosing destinations.');return;}if(!owner.bridgeAuthorized){this.activateBridge();return;}}return super.openExpeditionDialog();}
 startPlanetExpedition(id){const owner=this.ensureOwner();if(!owner?.bridgeAuthorized||!bridgePilotAt(this.m)){this.onNotice('Activate Astra bridge controls explicitly before choosing a destination.');return false;}return super.startPlanetExpedition(id);}
 use(){const owner=this.ensureOwner();if(owner?.owner==='astra-walk'&&bridgePilotAt(this.m)&&!carrierTarget(this.m)&&!this.overlay){this.activateBridge();return;}return super.use();}
 spaceCommand(){const owner=this.ensureOwner();if(owner?.owner==='surveyor-docked'){this.onNotice('Surveyor parked. Press E to leave the actual pilot seat.');return;}return super.spaceCommand();}
 stepSimulation(input,dt){const owner=this.ensureOwner();const e=super.stepSimulation(owner?.owner==='surveyor-docked'?{...input,...noWalk}:input,dt);this.ensureOwner();return e;}
 activeScene(){this.ensureOwner();return super.activeScene();}
 cameraFrame(t=0,input=this.input()){this.ensureOwner();super.cameraFrame(t,input);this.writeOwnerHUD();}
 updateHUD(){this.ensureOwner();super.updateHUD();this.writeOwnerHUD();}
 writeOwnerHUD(){if(!this.stage?.host)return;const owner=this.ensureOwner(),text=ownerCaption(this.m);this.stage.host.dataset.vehicleControlOwner=owner.owner;this.stage.host.dataset.vehicleControlLabel=text;const tag=$('flight-tag')||$('flight-telemetry')?.querySelector?.('.rover-tag');if(tag){tag.textContent=text;tag.setAttribute?.('aria-label','Current controls: '+text);}const open=$('expedition-open');if(open&&!isPlanetExpedition(this.m)){open.hidden=!(owner?.docked&&bridgePilotAt(this.m));open.textContent=owner.bridgeAuthorized?'Destinations':'Activate Astra bridge';}if(owner.owner==='astra-walk'&&expeditionAtBridge(this.m)&&!carrierTarget(this.m)){const inter=$('world-interact'),txt=$('interaction-text');if(inter)inter.hidden=!bridgePilotAt(this.m);if(txt)txt.textContent=bridgePilotAt(this.m)?'E · Activate bridge controls':'';}if(owner.owner==='surveyor-docked'){const txt=$('interaction-text');if(txt)txt.textContent='E · Leave Surveyor pilot seat';}if(owner.owner==='surveyor'&&isLocalSpace(this.m)&&!this.m.manualSpace?.emergency){const d=$('objective-distance');if(d&&!String(d.textContent||'').includes('SURVEYOR CONTROL'))d.textContent+=' · SURVEYOR CONTROL';}}
}
