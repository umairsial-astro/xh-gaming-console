import * as T from '../vendor/three/three.module.min.js';
import {poseUserAstronaut} from './antropik-motion-v113.mjs';
import {gripSourceScanner} from './astronaut-scanner-grip-v119.mjs';
import {applyAstronautFPP,releaseAstronautFPP} from './astronaut-fpp-v117.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
const angle=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
// Wrap the *existing final world class*, after carrier/manual space/machinery are composed.
// Never alter pilot seated pose, flight control, camera quaternion, map, save or body physics.
export const makeFppSurfaceWorld=Base=>class SourceHelmetWorld extends Base{
 cameraFrame(t=0,input=this.input()){
  const carrierDistance=this._carrierDistance||0;
  super.cameraFrame(t,input);
  const m=this.m,s=m?.surface,root=this.player,cam=this.camera,visit=m?.carrierVisit,fpp=this.settings?.camera==='first-person';
  if(!s||!root||!cam)return;
  // Seated cockpit integration owns pose and grip and invokes the same shared helper independently.
  if(this._astraPilotFppActive===true&&fpp){if(this.nativeScanner)this.nativeScanner.visible=false;if(this.tpScanner)this.tpScanner.visible=false;return;}
  const carrierWalk=!!this._carrierView&&visit&&['carrier','ship-cabin'].includes(visit.mode);
  const surfaceWalk=!visit&&!isLocalSpace(m)&&!s.rover?.driving&&!s.flight?.piloting&&!s.flight?.preparing;
  if(!fpp||!root.userData.userRig||!carrierWalk&&!surfaceWalk){
   if(this.nativeScanner)this.nativeScanner.visible=true;
   applyAstronautFPP({root,camera:cam,enabled:false});if(root.userData.astraFPP)root.userData.astraFPP.active=false;
   if(this.stage?.host)this.stage.host.dataset.sourceHelmet=fpp&&!root.userData.userRig?'awaiting source rig':'off';return;
  }
  let gait=this.gaitInput(input,carrierWalk||!!s.interior||s.grounded);
  if(carrierWalk){gait={...gait,grounded:true,climbing:visit.mode==='carrier'&&root.position.y>.15,speed:this._carrierSpeed||0,strideDistance:carrierDistance,headYaw:angle(visit.yaw-this.bodyYaw),headPitch:visit.pitch};}
  // Current equipped scanner is the source physical model, attached to the actual original wrist.
  // Standing still can naturally lift the source arm; stride animations remain controller driven.
  if(surfaceWalk&&!s.interior&&this.tpScanner&&gait.speed<.08&&m.player.stance==='stand'&&gait.gesture==='none'&&!root.userData.userRig.astraMotion?.pendingAction)gait.gesture='reach';
  poseUserAstronaut(root,gait);
  if(!applyAstronautFPP({root,camera:cam,enabled:true}))return;
  if(this.hand)this.hand.visible=false;
  if(this.nativeScanner)this.nativeScanner.visible=false;
  if(this.tpScanner){
   this.tpScanner.visible=!!(surfaceWalk&&!s.interior&&m.player.stance!=='prone'&&!['pickup','tool_use','sample_collection'].includes(root.userData.motionClip));
   if(this.tpScanner.visible&&!gripSourceScanner(this.tpScanner,root))this.tpScanner.visible=false;
  }
  if(this.stage?.host){this.stage.host.dataset.cameraMode='first-person';this.stage.host.dataset.sourceHelmet='Antropik source shell + curved visor';this.stage.host.dataset.sourceBody='actual Antropik rig / '+(root.userData.motionClip||'pose');}
 }
 destroy(){releaseAstronautFPP(this.player,this.camera);return super.destroy();}
};
