import {test} from 'node:test';import assert from 'node:assert/strict';
import {loadUserAstronaut,poseUserAstronaut,standWalkStrideM} from '../src/antropik-motion-v113.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface,terrainHeight} from '../src/surface-physics-machinery-mars-v124.mjs';
import {stepSurface} from '../src/surface-physics-core-mars-v118.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stepCarrierVisit,canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {enrichAstraMotionInput} from '../src/astra-motion-input-v113.mjs';
const dt=1/60;
function measure(root,speed,groundAt,steps=360){
 const r=root.userData.userRig;let prev=null,count=0,sum=0,max=0,frames=0,footMax=0,ankLo=0,ankHi=0,maxLegError=0;
 for(let i=0;i<steps;i++){
  root.position.z+=speed*dt;
  poseUserAstronaut(root,{dt,speed,strideDistance:speed*dt,footGroundAt:groundAt});
  const d=r.motionDiagnostics,ank=[8,13].map(j=>new T.Vector3().setFromMatrixPosition(r.correction.clone().multiply(r.global[j])).add(root.position));
  maxLegError=Math.max(maxLegError,d.legLengthErrorM);
  if(i>=60)for(let j=0;j<2;j++){const z=ank[j].z-root.position.z;ankLo=Math.min(ankLo,z);ankHi=Math.max(ankHi,z);if(d.support[j]){
   if(!prev?.support[j])count++;
   else {const slip=Math.hypot(ank[j].x-prev.ank[j].x,ank[j].z-prev.ank[j].z);sum+=slip;max=Math.max(max,slip);frames++;}
   footMax=Math.max(footMax,Math.abs(d.sole[j].y-groundAt(d.sole[j].x,d.sole[j].z)));
  }}
  prev={support:d.support.slice(),ank};
 }
 return {stepsPerMin:count/((steps-60)/60)*60,meanSlipM:sum/frames,maxSlipM:max,footMax,ankleExcursion:ankHi-ankLo,maxLegError};
}
test('actual 71-joint source walk is longer/slower without stretching limbs',async()=>{
 for(const speed of [1.45,1.55]){const root=await loadUserAstronaut({software:true}),r=root.userData.userRig;assert.equal(r.meta.jointNames.length,71);
  const s=measure(root,speed,()=>0);console.log('actual rig',speed,s);
  assert(s.stepsPerMin>=120&&s.stepsPerMin<=145);assert(s.ankleExcursion>.79);assert(s.meanSlipM<.001);assert(s.maxSlipM<.007);assert(s.footMax<.012);assert(s.maxLegError<.00003);assert.equal(r.motionDiagnostics.strideM,standWalkStrideM(speed));assert(r.bounds.maxY>1.65);
  const phase=r.gait.phase;poseUserAstronaut(root,{dt,speed,strideDistance:0,footGroundAt:()=>0});assert.equal(r.gait.phase,phase,'zero actual movement cannot advance a step');
 }
});
test('actual Astra carrier controller slows normal traversal to 1.45 m/s, retains stance ratio, collision and owner',()=>{
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const s=m.carrierVisit;
 Object.assign(s,{x:-12,z:0,yaw:-Math.PI/2});assert(canWalkCarrier(s,s.x,s.z));
 for(const [stance,ratio] of [['stand',1],['crouch',.56],['prone',.27]]){
  Object.assign(s,{x:-12,z:0,yaw:-Math.PI/2});m.player.stance=stance;
  for(let i=0;i<60;i++)stepCarrierVisit(m,{forward:1},dt);
  assert.ok(Math.abs(s.x+12-1.45*ratio)<1e-8);assert(canWalkCarrier(s,s.x,s.z));
 }
 const owner=structuredClone(m.vehicleControl),anchor=structuredClone(m.spaceTravel.anchor);
 for(let i=0;i<200;i++)stepCarrierVisit(m,{forward:1},dt);
 assert(canWalkCarrier(s,s.x,s.z));assert.deepEqual(m.vehicleControl,owner);assert.deepEqual(m.spaceTravel.anchor,anchor);
});
test('actual Mars controller retains 1.55 m/s and run; visual phase follows real measured displacement on source terrain',async()=>{
 const m=makeMission();ensureSurface(m);m.player.positionM=[100,terrainHeight(100,100),100];m.player.yawRad=0;
 const root=await loadUserAstronaut({software:true});root.rotation.y=Math.PI;root.position.set(...m.player.positionM);
 let dist=0,maxGap=0,count=0,last=null;
 for(let i=0;i<180;i++){
  const p=m.player.positionM.slice();stepSurface(m,{forward:1},dt);const d=Math.hypot(m.player.positionM[0]-p[0],m.player.positionM[2]-p[2]);dist+=d;
  root.position.set(...m.player.positionM);const g=enrichAstraMotionInput({m,player:root},{dt,speed:d/dt,strideDistance:d,grounded:m.surface.grounded});
  poseUserAstronaut(root,g);const diag=root.userData.userRig.motionDiagnostics;
  if(i>=30&&diag.clip==='walk'){for(let j=0;j<2;j++)if(diag.support[j]){if(!last?.[j])count++;const v=diag.sole[j];maxGap=Math.max(maxGap,Math.abs(v.y-g.footGroundAt(v.x,v.z)));}}last=diag.support.slice();
 }
 assert.ok(Math.abs(dist-4.65)<.02);assert(count>=4&&count<=7);console.log("Mars measured preassert",dist,count,maxGap);assert(maxGap<.075);
 const p=m.player.positionM.slice();for(let i=0;i<60;i++)stepSurface(m,{forward:1,sprint:true},dt);assert.ok(Math.abs(Math.hypot(m.player.positionM[0]-p[0],m.player.positionM[2]-p[2])-3.6)<.02);
 poseUserAstronaut(root,{dt,speed:3.6,strideDistance:.06,sprint:true});assert.equal(root.userData.motionClip,'run');
 console.log('real Mars distance',dist,'step starts after settle',count,'max sole gap',maxGap);
});
