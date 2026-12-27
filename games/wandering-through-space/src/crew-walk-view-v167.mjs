import * as T from '../vendor/three/three.module.min.js';
import {STANCES,normalizeStance,wrapYaw} from './stance-v096.mjs';
import {poseUserAstronaut} from './antropik-motion-v113.mjs';
import {poseCrew} from './crew-art-v051.mjs';
import {shortenCarrierCamera} from './carrier-art-dock-clearance-v141.mjs';
import {frameSourceHelmet} from './surface-fpp-grip-mixin-v119.mjs';

// Connected rooms use the native camera and actor in ship metres. Only the
// current room supplies collision and floor queries; a saved bridge position
// must not constrain a camera or plant feet on another deck.
export function frameCrewWalk(w,{scene,pose,distanceM=0,speedMps=0,canWalk,floorAt,collisionRoots=[scene]},t=0,input=w.input()){
 const c=w.camera,actor=w.player,p=w.m?.player;
 if(!scene||!pose||!c||!actor||!p)return false;
 scene.add(c,actor);scene.userData.interiorActive=true;
 const {x,y,z,yaw,pitch}=pose,stance=STANCES[normalizeStance(p.stance)],fpp=w.settings.camera==='first-person';
 c.up.set(0,1,0);c.near=.045;c.far=700;c.fov=69;c.updateProjectionMatrix();
 for(const o of [w.hand,w.dash,w.flightDash,w.tpScanner])if(o)o.visible=false;
 actor.position.set(x,y,z);p.yawRad=yaw;p.pitchRad=pitch;
 // Same native carrier body-follow rule, using this room's view yaw.
 if(!Number.isFinite(w.bodyYaw))w.bodyYaw=yaw;
 const turn=wrapYaw(yaw-w.bodyYaw);
 w.bodyYaw+=Math.abs(turn)>.8?turn:turn*Math.min(1,(w.frameDt||.033)*9);
 actor.rotation.y=w.bodyYaw+Math.PI;
 w.eyeM=stance.eyeM;w.centreM=stance.centreM;w.poseView();
 const direction=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 let reach=fpp?0:3.1,clipped=null;
 if(!fpp&&canWalk){
  for(let d=.2;d<=3.1;d+=.2){
   if(!canWalk(x-direction.x*d,z-direction.z*d)){reach=Math.max(0,d-.25);break;}
  }
 }
 if(!fpp&&reach>=1.25){
  const anchor=new T.Vector3(x,y+stance.centreM,z);
  const wanted=new T.Vector3(x-direction.x*reach,y+Math.min(2.03,stance.centreM+1.32),z-direction.z*reach);
  clipped=shortenCarrierCamera(collisionRoots,anchor,wanted,.31,[actor,c]);
  reach=Math.min(reach,Math.hypot(clipped.x-x,clipped.z-z));
 }
 actor.visible=reach>=1.25;
 if(actor.visible){c.position.copy(clipped);c.lookAt(x,y+stance.centreM,z);}
 else{c.position.set(x,y+stance.eyeM,z);c.lookAt(c.position.clone().add(direction));}
 w._astraCameraClipped=!fpp&&reach<3.05;w._astraCameraPosition=clipped;
 const footGroundAt=(localX,localZ)=>{
  if(!floorAt)return 0;
  const foot=new T.Vector3(localX,0,localZ).applyQuaternion(actor.quaternion).add(actor.position);
  return floorAt(foot.x,foot.z)-y;
 };
 const gait={...w.gaitInput(input,true),grounded:true,climbing:false,seatBlend:0,speed:speedMps,strideDistance:distanceM,
  headYaw:wrapYaw(yaw-w.bodyYaw),headPitch:pitch,worldFootY:y,footGroundAt,groundReference:'current Astra crew floor'};
 if(actor.visible){
  if(actor.userData.userRig)poseUserAstronaut(actor,gait);else poseCrew(actor,gait);
 }
 frameSourceHelmet(w,t,input,distanceM,gait);
 const shadow=w._carrierView?.shadow;
 if(shadow){scene.add(shadow);shadow.position.set(x,y+.009,z);shadow.rotation.set(-Math.PI/2,0,-yaw);shadow.visible=!fpp&&actor.visible;}
 const host=w.stage?.host;
 if(host){host.dataset.cameraMode=w.settings.camera;host.dataset.astraCameraOcclusion=String(w._astraCameraClipped);host.dataset.astraSeated='false';host.dataset.interior='astra-crew';}
 return true;
}
