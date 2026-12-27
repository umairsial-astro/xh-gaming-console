import {SurfaceWorld as PilotBase} from './surface-world-pilot-repair-v125.mjs';
import {makeFppSurfaceWorld} from './surface-fpp-grip-mixin-v119.mjs';
import {projectAstraMarker,updateAstraMarker,hideAstraMarker} from './astra-range-marker-v120.mjs';
import {isManualSpace,manualStatus} from './manual-space-state-v124.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {createSpaceCockpit,frameSpaceCockpit,detachSpaceCockpit} from './space-cockpit-native-v127.mjs';
class SpacePilotWorld extends PilotBase{
 // During manual flight the orbital view owns the source cabin. Inherited
 // syncObjects may be called by initialization or an unrelated inventory
 // completion; never dispose or recreate a dormant ground cabin in this mode.
 syncCabin(){if(isManualSpace(this.m)&&!this.m.manualSpace.emergency&&!isCarrierVisit(this.m))return;return super.syncCabin();}
 cameraFrame(t=0,input=this.input()){
  const manual=()=>isManualSpace(this.m)&&!this.m.manualSpace.emergency&&!isCarrierVisit(this.m),want=()=>manual()&&this.settings.camera==='first-person';
  if(this._spaceCockpit){const rec=this._spaceCockpit;if(!manual()||rec.view!==this.spaceView){detachSpaceCockpit(rec,this,{dispose:true,restore:true});this._spaceCockpit=null;}else if(!want()){detachSpaceCockpit(rec,this);}else if(rec.active){ // preserve the already active source helmet through PilotBase's virtual frame; final eye pose follows the new source grip.
    this._astraPilotFppActive=false;
  }}
  super.cameraFrame(t,input);
  if(!manual()||!this.spaceView){hideAstraMarker(this);return;}
  if(want()){
   if(!this._spaceCockpit){
    const source=this.cabinScene;
    const rec=createSpaceCockpit(this.spaceView,this.software,this.settings.quality,source);
    if(rec.borrowed&&this.cabinScene===rec.cabin)this.cabinScene=null;
    this._spaceCockpit=rec;
   }
   frameSpaceCockpit(this._spaceCockpit,this,input,t);
  }
  if(this.overlay)hideAstraMarker(this);else updateAstraMarker(this,manualStatus(this.m));
 }
 destroy(){hideAstraMarker(this);this._astraRangeMarker?.remove?.();if(this._spaceCockpit){detachSpaceCockpit(this._spaceCockpit,this,{dispose:true});this._spaceCockpit=null;}return super.destroy();}
}
export const SurfaceWorld=makeFppSurfaceWorld(SpacePilotWorld);
