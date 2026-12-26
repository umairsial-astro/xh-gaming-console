import {SurfaceWorld as Base} from './surface-world-astra-pilot-v127.mjs';
import {clearApproachCamera,seatedCabinCamera} from './astra-approach-camera-v130.mjs';
import {manualStatus} from './manual-space-state-v127.mjs';
import {updateAstraMarker} from './astra-range-marker-v120.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
export class SurfaceWorld extends Base{
 cameraFrame(t=0,input=this.input()){super.cameraFrame(t,input);const visit=this.m.carrierVisit,third=this.settings.camera==='third-person';let clear=false;
  if(third&&isLocalSpace(this.m)&&!isCarrierVisit(this.m)&&this.m.manualSpace&&!this.m.manualSpace.emergency){
   const hull=this.spaceView?.manualPreview?.shell;
   // Fast distance rejection before exact source ray. Actual Astra transform
   // has already been updated by the parent from dynamic carrier coordinates.
   if(hull&&hull.position.length()<.2&&this.camera.parent===this.spaceView.scene)clear=clearApproachCamera(hull,this.camera);
   if(clear&&!this.overlay)updateAstraMarker(this,manualStatus(this.m));
  }else if(third&&visit?.mode==='ship-cabin'&&visit.seated)clear=!!seatedCabinCamera(this._carrierView,this.camera,this.player);
  if(this.stage?.host)this.stage.host.dataset.astraCameraClearance=clear?'source mesh clearance':'normal camera';
 }
}
