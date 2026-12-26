import {SurfaceWorld as PilotBase} from './surface-world-pilot-v119.mjs';
import {makeFppSurfaceWorld} from './surface-fpp-grip-mixin-v119.mjs';
import {isManualSpace} from './manual-space-state-v119.mjs';
import {isCarrierVisit} from './carrier-state-v117-dock.mjs';
import {createSpaceCockpit,frameSpaceCockpit,detachSpaceCockpit} from './space-cockpit-v119.mjs';
class SpacePilotWorld extends PilotBase{
 cameraFrame(t=0,input=this.input()){
  const manual=()=>isManualSpace(this.m)&&!this.m.manualSpace.emergency&&!isCarrierVisit(this.m),want=()=>manual()&&this.settings.camera==='first-person';
  if(this._spaceCockpit){const rec=this._spaceCockpit;if(!manual()||rec.view!==this.spaceView){detachSpaceCockpit(rec,this,{dispose:true});this._spaceCockpit=null;}else if(!want()){detachSpaceCockpit(rec,this);}else if(rec.active){ // preserve the already active source helmet through PilotBase's virtual frame; final eye pose follows the new source grip.
    this._astraPilotFppActive=false;
  }}
  super.cameraFrame(t,input);
  if(!want()||!this.spaceView)return;
  if(!this._spaceCockpit)this._spaceCockpit=createSpaceCockpit(this.spaceView,this.software);
  frameSpaceCockpit(this._spaceCockpit,this,input,t);
 }
 destroy(){if(this._spaceCockpit){detachSpaceCockpit(this._spaceCockpit,this,{dispose:true});this._spaceCockpit=null;}return super.destroy();}
}
export const SurfaceWorld=makeFppSurfaceWorld(SpacePilotWorld);
