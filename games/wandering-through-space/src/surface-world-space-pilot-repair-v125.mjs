import {SurfaceWorld as PilotBase} from './surface-world-pilot-repair-v125.mjs';
import {makeFppSurfaceWorld} from './surface-fpp-grip-mixin-v119.mjs';
import {projectAstraMarker,updateAstraMarker,hideAstraMarker} from './astra-range-marker-v120.mjs';
import {isManualSpace,manualStatus} from './manual-space-state-v124.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {makeInterior} from './interior-art-v124.mjs';
import {installPilotControls} from './pilot-controls-astra-v127.mjs';
import {ensureNativeCockpit} from './astra-cockpit-pilot-v127.mjs';
import {createSpaceCockpit,frameSpaceCockpit,detachSpaceCockpit,fitPilotCanopySightline} from './space-cockpit-native-v127.mjs';
class SpacePilotWorld extends PilotBase{
 // During manual flight the orbital view owns the source cabin. Inherited
 // syncObjects may be called by initialization or an unrelated inventory
 // completion; never dispose or recreate a dormant ground cabin in this mode.
 syncCabin(){
  if(isCarrierVisit(this.m)&&this._deferredMarsRover&&!this.m.astraGroundChapter&&!this.m.crewLocation){this._deferredGroundCockpit=true;return;}
  if(isManualSpace(this.m)&&!this.m.manualSpace.emergency&&!isCarrierVisit(this.m))return;return super.syncCabin();
 }
 // Fresh closed bridge keeps the dormant ground Surveyor cabin absent.
 // On actual local dispatch demand, build the same source cabin without
 // reparenting current carrier camera/player or changing vehicle state.
 deferredGroundCockpitReady(){return !this._deferredGroundCockpit||!!this.cabinScene?.userData.nativeAstraCockpit;}
 async loadDeferredGroundCockpit(){
  if(!this._deferredGroundCockpit||this.deferredGroundCockpitReady())return true;
  if(this.disposed)return false;
  let cabin=this.cabinScene;
  if(!cabin){cabin=this.cabinScene=makeInterior('ship',this.software);this.scene.add(cabin);cabin.userData.nativeCockpitOptions={software:this.software,quality:this.settings.quality};installPilotControls(cabin);fitPilotCanopySightline(cabin);}
  if(cabin.userData.nativeCockpitError&&!cabin.userData.nativeCockpitPending)delete cabin.userData.nativeCockpitError;
  const source=await ensureNativeCockpit(cabin,cabin.userData.nativeCockpitOptions||{software:this.software,quality:this.settings.quality});
  return !this.disposed&&this.cabinScene===cabin&&!!source&&!!cabin.userData.nativeAstraCockpit;
 }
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
