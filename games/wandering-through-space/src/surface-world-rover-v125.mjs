import * as T from '../vendor/three/three.module.min.js';
import {SurfaceWorld as Base} from './surface-world-space-pilot-repair-v125.mjs';
import {currentTarget,terrainHeight,SITES,shipSite} from './surface-physics-machinery-mars-v124.mjs';
import {canMove} from './surface-physics-core-mars-v118.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {poseUserAstronaut,poseAstraClip} from './antropik-motion-v113.mjs';
import {applyAstronautFPP} from './astronaut-fpp-v117.mjs';
import {wrapYaw,STANCES} from './stance-v096.mjs';
import {poseRoverDriver} from './rover-driver-v118.mjs';
import {roverCabinState,nearRoverRear,startRoverAccess,boardRoverCabin,leaveRoverSeat,takeRoverSeat,stepRoverCabin,ROVER_WALK,roverDriverStatus,roverGoalBearing} from './rover-cabin-state-v118.mjs';
const $=id=>document.getElementById(id),angle=wrapYaw,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const worldPoint=(root,p)=>new T.Vector3(...p).applyQuaternion(root.quaternion).add(root.position);
const dirFrom=(yaw,pitch)=>new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
// Seat eye and lens are unchanged. The central neutral gaze includes the
// physical source instrument and the forward view. Fade the 0.17-rad
// framing correction out during intentional up/down or side-window looks.
const roverDriverPitch=(pitch,yaw)=>{
 const fade=(x,span)=>{const t=clamp(Math.abs(x)/span,0,1);return 1-t*t*(3-2*t);};
 return pitch-.13-.17*fade(pitch,.45)*fade(yaw,.90);
};

export class SurfaceWorld extends Base{
 roverAssembly(){return this.rover?.userData?.roverCabin||null;}
 roverVisit(){return roverCabinState(this.m);}
 // Rover local frame includes terrain tilt; surface walking uses an upright
 // world root. Restore the original source skin and controller domain before
 // the inherited camera/gait is sampled (also when leaving via a saved state).
 resetRoverSurfacePose(){
  const actor=this.player,p=this.m.player;if(!actor)return;
  applyAstronautFPP({root:actor,camera:this.camera,enabled:false});
  this.bodyYaw=p.bodyYawRad=angle(Number.isFinite(p.bodyYawRad)?p.bodyYawRad:p.yawRad);
  actor.rotation.set(0,this.bodyYaw+Math.PI,0,'YXZ');actor.position.set(...p.positionM);
  this.camera.up.set(0,1,0);this.camera.updateMatrixWorld(true);
  const st=actor.userData.userRig?.astraMotion;if(st){
   const stance=['crouch','prone'].includes(p.stance)?p.stance:'stand',clip=stance==='crouch'?'crouch_idle':stance==='prone'?'prone_idle':'idle';
   Object.assign(st,{stance,transition:null,pendingAction:null,lastAction:null,actionWait:0,seat:0,airborne:false,landing:false,headYaw:0,headPitch:0,raise:0,side:0,reach:0,lastYaw:actor.rotation.y,lastY:p.positionM[1],phase:0,crouchMove:false});
   poseAstraClip(actor,clip,0);actor.userData.motionClip=clip;
  }
  this.travelSpeed=this.distanceFrame=this.motionDX=this.motionDZ=0;this._roverCabinSpeed=this._roverCabinDistance=0;this.gesture='none';this.gestureUntil=0;
  // The rover seat/compact cabin camera height must not leak into an exterior gaze.
  this.eyeM=STANCES[p.stance]?.eyeM??STANCES.stand.eyeM;this.centreM=STANCES[p.stance]?.centreM??STANCES.stand.centreM;
  delete actor.userData.roverContacts;this._roverCabinPoseMode=null;
 }
 use(){if(this.overlay||!this.m.player.healthPercent||isLocalSpace(this.m)||this.m.surface.interior||this.m.surface.flight?.piloting||this.m.surface.flight?.preparing)return super.use();
  const r=this.m.surface.rover,a=this.roverAssembly();if(!r||!a)return super.use();let v=this.roverVisit();
  if(v?.mode==='drive'){if(!leaveRoverSeat(this.m)){this.onNotice('Brake to a complete stop before leaving the driver seat.');return;}this.release();this.cameraFrame();this.updateHUD();this.onNotice('Driver seat cleared · crouch-walk to rear hatch.');return;}
  if(v?.mode==='walk'){
   if(v.z>=ROVER_WALK.seatReach){takeRoverSeat(this.m);this.release();this.cameraFrame();this.updateHUD();this.onNotice('Driver seated · rear access securing. W/S drive, A/D steer, Space brake.');return;}
   if(v.z>ROVER_WALK.crawlReach){this.onNotice('Move to the front driver station or rear hatch.');return;}
   if(!v.target){v.target=true;this.onNotice('Opening source rear doors and ladder.');this.updateHUD();return;}
   if(v.door<.99){this.onNotice('Wait for rear access to open.');return;}
   const rear=worldPoint(this.rover,[0,0,-3.90]);if(!canMove(this.m,rear.x,rear.z)){this.onNotice('Rear exit obstructed · take driver seat and reposition rover.');return;}
   r.driving=false;r.speedMps=0;this.m.player.positionM=[rear.x,terrainHeight(rear.x,rear.z),rear.z];this.m.player.yawRad=angle(r.yawRad+Math.PI);this.m.player.bodyYawRad=this.m.player.yawRad;this.m.player.pitchRad=0;this.m.player.stance='stand';this.m.surface.grounded=true;this.m.surface.velocityY=0;delete this.m.roverCabinVisit;this.resetRoverSurfacePose();this.release();this.cameraFrame();this.updateHUD();this.onNotice('Climbed out through the rear access.');return;
  }
  if(currentTarget(this.m)!=='rover')return super.use();
  if(!nearRoverRear(this.m,r)){this.onNotice('Walk behind the rover to its rear access doors.');this.updateHUD();return;}
  if(!v){startRoverAccess(this.m);this.onNotice('Opening rear source doors / deploying ladder.');this.updateHUD();return;}
  if(v.door<.99){this.onNotice('Wait for the ladder and doors.');return;}
  const opened=v.door;super.use();if(r.driving){let now=boardRoverCabin(this.m);now.door=opened;this.cameraFrame();this.updateHUD();this.onNotice('Climbed inside · crouch-walk forward to the driver station.');}
 }
 stepSimulation(input,dt){const v=this.roverVisit(),r=this.m.surface.rover;let result;
  if(v?.mode==='walk'){result=super.stepSimulation({},dt);this.m.player.stance='crouch';const d=stepRoverCabin(v,input,dt);this._roverCabinDistance=(this._roverCabinDistance||0)+d;this._roverCabinSpeed=d/Math.max(.0001,dt);return result;}
  if(v?.mode==='drive'){stepRoverCabin(v,{},dt);return super.stepSimulation(v.door>.015?{jump:true}:input,dt);}
  result=super.stepSimulation(input,dt);if(v?.mode==='access'){if(!nearRoverRear(this.m,r)){delete this.m.roverCabinVisit;}else stepRoverCabin(v,{},dt);}return result;
 }
 look(dx,dy){const v=this.roverVisit();if(v?.mode==='walk'){const k=.0025*(this.settings.sensitivity||1);v.yaw=angle(v.yaw-dx*k);v.pitch=clamp(v.pitch+dy*k*(this.settings.invertY?1:-1),-.66,.66);return;}return super.look(dx,dy);}
 setStance(wanted){if(this.roverVisit()?.mode==='walk'){this.onNotice('Crouch required inside the low rover cabin.');return;}return super.setStance(wanted);}
 cameraFrame(t=0,input=this.input()){
  const priorVisit=this.roverVisit();if(this._roverCabinPoseMode&&(!priorVisit||priorVisit.mode==='access'||!this.m.surface.rover?.driving)&&!isLocalSpace(this.m)&&!this.m.surface.interior&&!this.m.surface.flight?.piloting)this.resetRoverSurfacePose();
  super.cameraFrame(t,input);const r=this.m.surface?.rover,a=this.roverAssembly(),v=this.roverVisit(),cam=this.camera,p=this.player;if(!r||!a||!p||!cam||!this._marsRoverCabinArt)return;
  const {poseRoverAccess,updateRoverCabin,ROVER_CABIN}=this._marsRoverCabinArt;poseRoverAccess(a,v?.door||0);updateRoverCabin(a.cabin,r);this.stage.host.dataset.roverCabin='fitted original source + authored cabin';this.stage.host.dataset.roverGlassFaces=String(a.glassFaces);this.stage.host.dataset.roverAccess=String(v?.door||0);
  if(!v||v.mode==='access'||!r.driving||isLocalSpace(this.m)){this._roverCabinPoseMode=null;return;}
  this.rover.visible=true;this.dash.visible=false;this.hand.visible=false;this.flightDash.visible=false;const fpp=this.settings.camera==='first-person',priorPose=this._roverCabinPoseMode;this._roverCabinPoseMode=v.mode;
  if(v.mode==='drive'){
   const yaw=angle(this.m.player.yawRad-r.yawRad),pitch=fpp?roverDriverPitch(this.m.player.pitchRad,yaw):this.m.player.pitchRad-.13;
   const eye=worldPoint(this.rover,ROVER_CABIN.camera),direction=dirFrom(yaw,pitch).applyQuaternion(this.rover.quaternion);
   if(fpp){cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(eye.clone().add(direction));cam.fov=80;cam.updateProjectionMatrix();}
   if(!fpp)applyAstronautFPP({root:p,camera:cam,enabled:false});
   const actual=poseRoverDriver(p,this.rover,a,t*.001,yaw,pitch);p.visible=actual;
   if(fpp&&actual){applyAstronautFPP({root:p,camera:cam,enabled:true});this.stage.host.dataset.sourceHelmet='Antropik source / actual driver view';}
   this.stage.host.dataset.roverDriver=actual?'actual source seated / wrist contacts':'original cabin seat view';this.stage.host.dataset.roverGripError=String(actual?Math.max(...p.userData.roverContacts.map(x=>x.errorM)):0);
  }else if(v.mode==='walk'){
   const root=worldPoint(this.rover,[v.x,ROVER_WALK.floorY,v.z]),eye=worldPoint(this.rover,[v.x,ROVER_WALK.floorY+1.18,v.z]),dir=dirFrom(v.yaw,v.pitch).applyQuaternion(this.rover.quaternion);p.position.copy(root);p.quaternion.copy(this.rover.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),v.yaw));cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(eye.clone().add(dir));cam.fov=67;cam.updateProjectionMatrix();
   this.m.player.stance='crouch';const g={...this.gaitInput(input,true),stance:'crouch',grounded:true,speed:this._roverCabinSpeed||0,strideDistance:this._roverCabinDistance||0,headYaw:0,headPitch:v.pitch,gesture:'none',seatBlend:0,climbing:false,footGroundAt:()=>0};this._roverCabinDistance=0;
   if(p.userData.userRig){
    const st=p.userData.userRig.astraMotion;if(st&&priorPose!=='walk'){poseAstraClip(p,'crouch_idle',0);st.stance='crouch';st.transition=null;st.seat=0;st.airborne=false;st.landing=false;}
    poseUserAstronaut(p,g);if(applyAstronautFPP({root:p,camera:cam,enabled:true}))this.stage.host.dataset.sourceHelmet='Antropik source / crouched rover passage';}else p.visible=false;
   this.stage.host.dataset.roverDriver='crouched cabin path';this.stage.host.dataset.roverCabinPosition=v.x.toFixed(2)+','+v.z.toFixed(2);
  }
 }
 updateHUD(){super.updateHUD();const r=this.m.surface?.rover,a=this.rover?.userData.roverCabin,v=this.roverVisit();if(!r||!a||isLocalSpace(this.m)||this.m.surface.interior||this.m.surface.flight?.piloting)return;
  const inter=$('world-interact'),txt=$('interaction-text');if(currentTarget(this.m)==='rover'&&!r.driving){const rear=nearRoverRear(this.m,r);inter.hidden=false;txt.textContent=!rear?'Walk to rear doors':v?.mode==='access'?v.door>.99?'E · Climb aboard rear ladder':'Rear access opening…':'E · Open rover rear doors';}
  if(!r.driving||!v)return;
  if(v.mode==='drive'){
   const status=roverDriverStatus(v,r),s=this.m.surface;
   inter.hidden=false;txt.textContent=status.canExit?'E · Leave driver seat':'Brake before leaving seat';
   $('world-controls').textContent=v.door>.015?'Securing rear doors · wait to drive':'W/S drive · A/D steer · Space brake · E leave driver seat · Esc pause';
   if(this.m.player.healthPercent>0){
    const site=!s.kitRecovered?SITES.kit:!s.habDeployed?SITES.hab:shipSite(this.m);
    const target=!s.kitRecovered?'Supplies':!s.habDeployed?'HAB site':'Surveyor';
    const cue=roverGoalBearing(r,site);
    $('objective-distance').textContent=(cue?target+' '+cue.label+' · ':'')+status.label;
   }
   return;
  }
  inter.hidden=false;txt.textContent=v.z>=ROVER_WALK.seatReach?'E · Take driver seat':v.z<=ROVER_WALK.crawlReach?(v.target?(v.door>.99?'E · Climb out rear hatch':'Rear access opening…'):'E · Open rear hatch'):'Walk forward to driver / aft to exit';
  $('world-controls').textContent='WASD crouch-walk · mouse look · E driver / rear hatch · Esc pause';$('objective').textContent='Rover · compact crew passage';$('objective-distance').textContent='Low hull headroom · crouch required';$('posture-control').hidden=true;$('gesture-control').hidden=true;$('world-host').setAttribute('aria-label','Compact rover cabin: crouch-walk, E takes driver seat or cycles rear hatch');$('equipped-label').textContent='STOWED';$('equipped-card').setAttribute('aria-label','Rover cabin; equipment stowed');
 }
}

export {roverDriverPitch};
