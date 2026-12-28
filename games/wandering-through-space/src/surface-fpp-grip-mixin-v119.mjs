import * as T from '../vendor/three/three.module.min.js';
import {poseUserAstronaut} from './antropik-motion-v113.mjs';
import {gripSourceScanner} from './astronaut-scanner-grip-v119.mjs';
import {applyAstronautFPP,releaseAstronautFPP} from './astronaut-fpp-v117.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {alignCarrierTransitSourceEye} from './carrier-transit-eye-v178.mjs';
const angle=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
// Connected walking controllers can supply their resolved gait while the
// source rig, helmet, visor and scanner use the same native view path.
export function frameSourceHelmet(w,t=0,input=w.input(),carrierDistance=0,walkGait=null){
 const m=w.m,s=m?.surface,root=w.player,cam=w.camera,visit=m?.carrierVisit,fpp=w.settings?.camera==='first-person';
 if(!s||!root||!cam)return false;
 // Seated cockpit integration owns pose and grip and invokes the same shared helper independently.
 if(!walkGait&&w._astraPilotFppActive===true&&fpp){if(w.nativeScanner)w.nativeScanner.visible=false;if(w.tpScanner)w.tpScanner.visible=false;return false;}
 const carrierWalk=!!w._carrierView&&visit&&['carrier','ship-cabin'].includes(visit.mode);
 const surfaceWalk=!walkGait&&!visit&&!isLocalSpace(m)&&!s.rover?.driving&&!s.flight?.piloting&&!s.flight?.preparing;
 if(!fpp||!root.userData.userRig||!walkGait&&!carrierWalk&&!surfaceWalk){
  if(w.nativeScanner)w.nativeScanner.visible=true;
  applyAstronautFPP({root,camera:cam,enabled:false});if(root.userData.astraFPP)root.userData.astraFPP.active=false;
  if(w.stage?.host)w.stage.host.dataset.sourceHelmet=fpp&&!root.userData.userRig?'awaiting source rig':'off';return false;
 }
 let gait=walkGait||w.gaitInput(input,carrierWalk||!!s.interior||s.grounded);
 if(!walkGait&&carrierWalk){const ground=w.groundCrewPose?.();gait={...gait,grounded:true,climbing:ground?ground.kind==='ramp'&&carrierDistance>1e-6&&Math.abs(w._groundCrewDeltaX||0)>1e-6:visit.mode==='carrier'&&root.position.y>.15,speed:w._carrierSpeed||0,strideDistance:carrierDistance,headYaw:angle(visit.yaw-w.bodyYaw),headPitch:visit.pitch};}
 // Current equipped scanner is the source physical model, attached to the actual original wrist.
 // Standing still can naturally lift the source arm; stride animations remain controller driven.
 if(surfaceWalk&&!s.interior&&w.tpScanner&&gait.speed<.08&&m.player.stance==='stand'&&gait.gesture==='none'&&!root.userData.userRig.astraMotion?.pendingAction)gait.gesture='reach';
 poseUserAstronaut(root,gait);
 if(!applyAstronautFPP({root,camera:cam,enabled:true,allowBodyAperture:surfaceWalk&&!!s.interior}))return false;
 if(carrierWalk&&visit.mode==='carrier')alignCarrierTransitSourceEye(root,cam,visit);
 if(w.hand)w.hand.visible=false;
 if(w.nativeScanner)w.nativeScanner.visible=false;
 if(w.tpScanner){
  w.tpScanner.visible=!!(surfaceWalk&&!s.interior&&m.player.stance!=='prone'&&!['pickup','tool_use','sample_collection'].includes(root.userData.motionClip));
  if(w.tpScanner.visible&&!gripSourceScanner(w.tpScanner,root))w.tpScanner.visible=false;
 }
 if(w.stage?.host){w.stage.host.dataset.cameraMode='first-person';w.stage.host.dataset.sourceHelmet='Antropik source shell + curved visor';w.stage.host.dataset.sourceBody='actual Antropik rig / '+(root.userData.motionClip||'pose');}
 return true;
}
// Wrap the *existing final world class*, after carrier/manual space/machinery are composed.
// Never alter pilot seated pose, flight control, camera quaternion, map, save or body physics.
export const makeFppSurfaceWorld=Base=>class SourceHelmetWorld extends Base{
 cameraFrame(t=0,input=this.input()){
  const carrierDistance=this._carrierDistance||0;
  super.cameraFrame(t,input);
  frameSourceHelmet(this,t,input,carrierDistance);
 }
 destroy(){releaseAstronautFPP(this.player,this.camera);return super.destroy();}
};
