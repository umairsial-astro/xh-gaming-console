import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {frameCrewWalk} from '../src/crew-walk-view-v167.mjs';
import {SurfaceWorld as CoreWorld} from '../src/surface-world-core-mars-v121.mjs';
import {makeFppSurfaceWorld} from '../src/surface-fpp-grip-mixin-v119.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {astronautEyeLocal,releaseAstronautFPP} from '../src/astronaut-fpp-v117.mjs';
import {STANCES} from '../src/stance-v096.mjs';

function world(actor=new T.Group()){
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 return {m,player:actor,camera:new T.PerspectiveCamera(69,1.5,.045,700),
  settings:{...DEFAULT_SETTINGS,camera:'first-person'},stage:{host:{dataset:{}}},
  _carrierView:{shadow:new T.Group()},bodyYaw:0,frameDt:1/60,eyeM:1.61,centreM:1.02,
  gesture:'none',gestureUntil:0,distanceFrame:0,travelSpeed:0,
  hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),tpScanner:new T.Group(),
  input:()=>({forward:0,right:0,sprint:false}),
  poseView:CoreWorld.prototype.poseView,gaitInput:CoreWorld.prototype.gaitInput};
}
const close=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-8,message||`${a} != ${b}`);

test('connected crew walking keeps the native camera, source helmet, stance and floor contact',async()=>{
 const actor=await loadUserAstronaut({software:true}),w=world(actor),camera=w.camera,scene=new T.Scene();
 const pose={x:-10,y:12.15,z:0,yaw:0,pitch:0},queries=[];
 const frame={scene,pose,distanceM:0,speedMps:0,canWalk:()=>true,
  floorAt:(x,z)=>{queries.push([x,z]);return pose.y;}};
 const nativeVisit=structuredClone(w.m.carrierVisit),heights={};
 const settle=stance=>{
  w.m.player.stance=stance;const clip={stand:'idle',crouch:'crouch_idle',prone:'prone_idle'}[stance];
  let stable=0;
  for(let i=0;i<600&&stable<20;i++){
   frameCrewWalk(w,frame,i*1000/60,w.input());
   stable=actor.userData.motionClip===clip?stable+1:0;
  }
  assert.equal(stable,20,'native stance transition reaches '+clip);
 };
 try{
  for(const stance of ['stand','crouch','prone']){
   settle(stance);
   assert.equal(w.camera,camera);assert.equal(camera.parent,scene);assert.equal(actor.parent,scene);
   assert.equal(camera.fov,69);assert.equal(camera.near,.016);
   assert.equal(w.eyeM,STANCES[stance].eyeM);assert.equal(w.centreM,STANCES[stance].centreM);
   assert.ok(actor.visible&&actor.userData.astraFPP?.active);
   const actual=camera.getWorldPosition(new T.Vector3()),eye=actor.localToWorld(astronautEyeLocal(actor));
   assert.ok(actual.distanceTo(eye)<1e-8,'first-person eye follows the supplied source head');
   heights[stance]=actual.y-pose.y;
   assert.equal(w.stage.host.dataset.stance,stance);
   assert.equal(actor.userData.userRig.motionDiagnostics.groundReference,'current Astra crew floor');
   assert.ok(!w.hand.visible&&!w.tpScanner.visible);
  }
  assert.ok(heights.stand>heights.crouch+.25);assert.ok(heights.crouch>heights.prone+.35);
  assert.ok(queries.length>0,'source foot contact queries this compartment floor');
  assert.ok(queries.every(([x,z])=>Math.abs(x-pose.x)<1&&Math.abs(z-pose.z)<1));
  assert.deepEqual(w.m.carrierVisit,nativeVisit,'camera framing preserves native bridge resume state');
  const shell=actor.userData.userRig.parts.find(p=>p.mesh.name==='helmet_astronaut_0').mesh;
  const visor=actor.userData.userRig.parts.find(p=>p.mesh.name==='_').mesh;
  const innerShell=shell.material,innerVisor=visor.material;
  w.settings.camera='third-person';settle('stand');
  assert.equal(camera.near,.045);assert.ok(!actor.userData.astraFPP.active);
  assert.notEqual(shell.material,innerShell);assert.notEqual(visor.material,innerVisor);
  assert.equal(visor.material.transparent,false);assert.ok(actor.visible);
  assert.equal(w._carrierView.shadow.parent,scene);assert.ok(w._carrierView.shadow.visible);
  close(camera.position.z,3.1);close(camera.position.y,pose.y+2.03);
 }finally{releaseAstronautFPP(actor,camera);}
});

test('crew third-person camera uses the current room mesh and walkability at its floor height',()=>{
 const w=world(),scene=new T.Scene(),pose={x:-10,y:12.15,z:0,yaw:0,pitch:0};
 w.settings.camera='third-person';
 const wall=new T.Mesh(new T.BoxGeometry(8,3,.1),new T.MeshBasicMaterial());
 wall.position.set(pose.x,pose.y+1.5,2);scene.add(wall);
 const frame={scene,pose,canWalk:()=>true,floorAt:()=>pose.y};
 frameCrewWalk(w,frame);
 assert.ok(w.camera.position.z>1.25&&w.camera.position.z<1.95,'real wall shortens the chase camera');
 assert.ok(w.player.visible);assert.equal(w.stage.host.dataset.astraCameraOcclusion,'true');
 wall.position.z=.8;frameCrewWalk(w,frame);
 assert.ok(!w.player.visible,'close wall falls back to an unobstructed eye view');
 close(w.camera.position.z,0);close(w.camera.position.y,pose.y+STANCES.stand.eyeM);
 wall.visible=false;frameCrewWalk(w,frame);
 close(w.camera.position.z,3.1);assert.ok(w.player.visible);
 frame.canWalk=(x,z)=>{close(x,pose.x);return z<1.2;};frameCrewWalk(w,frame);
 close(w.camera.position.z,0);assert.ok(!w.player.visible,'room collision also limits the chase');
 pose.y=7.35;w.m.player.stance='prone';frameCrewWalk(w,frame);
 close(w.camera.position.y,pose.y+STANCES.prone.eyeM);
 wall.geometry.dispose();wall.material.dispose();
});

test('the extracted helmet path preserves native carrier FPP and releases it on camera switch',async()=>{
 const actor=await loadUserAstronaut({software:true}),w=world(actor),scene=new T.Scene();scene.add(actor,w.camera);
 class NativeView{
  cameraFrame(){this.player.position.set(0,0,0);this.camera.position.set(0,1.61,0);this.camera.lookAt(0,1.61,-1);this.player.visible=this.settings.camera!=='first-person';this._carrierDistance=0;}
  destroy(){}
 }
 const NativeHelmet=makeFppSurfaceWorld(NativeView);
 const native=Object.assign(new NativeHelmet(),w,{_carrierDistance:.024,_carrierSpeed:1.45});
 try{
  native.cameraFrame(0,{forward:1,right:0,sprint:false});
  assert.ok(actor.userData.astraFPP?.active);assert.equal(native.camera.near,.016);
  assert.equal(native.stage.host.dataset.sourceHelmet,'Antropik source shell + curved visor');
  assert.ok(!native.tpScanner.visible);
  native.settings.camera='third-person';native.cameraFrame(16,native.input());
  assert.ok(!actor.userData.astraFPP.active);assert.equal(native.camera.near,.045);
 }finally{native.destroy();}
});
