import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {loadJazooneShip} from '../src/jazoone-surveyor-v124.mjs';
import {makeCarrierView,frameCarrierView,releaseCarrierView} from '../src/carrier-art-dock-clearance-v141.mjs';
globalThis.fetch=fetchLocal;
test('actual source carrier requested TPP is truthfully marked constrained only at physical eye fallback',async()=>{
 const source=await loadJazooneShip(true);source.userData.materialsReady=Promise.resolve(true);
 const view=await makeCarrierView({source,software:true,quality:'balanced'});
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);
 const s=m.carrierVisit,camera=new T.PerspectiveCamera(69,480/330,.045,700);
 const w={m,camera,settings:{...DEFAULT_SETTINGS,camera:'first-person',quality:'balanced'},software:true,frameDt:1/60,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),stage:{host:{dataset:{}}},poseBodyYaw(){},poseView(){},gaitInput(){return{};},poseCarrierCrew(){},disposed:false};
 s.x=-9;s.z=0;s.pitch=0;
 try{for(const door of [0,1,0]){
  s.doors.Hatch_2=!!door;s.doorProgress.Hatch_2=door;assert(canWalkCarrier(s,s.x,s.z));
  for(const deg of [-90,0,45]){
   s.yaw=deg*Math.PI/180;
   w.settings.camera='first-person';frameCarrierView(view,w,0,{});
   const eye=camera.position.clone(),q=camera.quaternion.clone(),owner=m.vehicleControl.owner;
   assert.equal(w.stage.host.dataset.cameraMode,'first-person');assert.equal(w.stage.host.dataset.astraCameraOcclusion,'false');assert(!w.player.visible);
   w.settings.camera='third-person';frameCarrierView(view,w,0,{});
   assert.equal(w.stage.host.dataset.cameraMode,'third-person');assert.equal(m.vehicleControl.owner,owner);
   if(deg===-90){assert(w.player.visible);assert(camera.position.distanceTo(eye)>3);assert.equal(w.stage.host.dataset.astraCameraOcclusion,'false');}
   else{assert(!w.player.visible);assert(camera.position.distanceTo(eye)<1e-10);assert(camera.quaternion.angleTo(q)<1e-6);assert.equal(w.stage.host.dataset.astraCameraOcclusion,'true');}
   assert.deepEqual([s.x,s.z],[-9,0]);
  }
 }}finally{releaseCarrierView(view,camera,w.player);w.disposed=true;}
});
