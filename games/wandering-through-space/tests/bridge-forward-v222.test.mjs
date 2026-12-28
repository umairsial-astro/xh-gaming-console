import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {loadAstraOriginalCarrier,canWalkAstra,ASTRA_LAYOUT,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {bridgePilotMount,FORWARD_PILOT_BOX} from '../src/astra-bridge-forward-v222.mjs';
import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {poseAstraBridgeActor,bridgePilotEye} from '../src/astra-bridge-pilot-pose-v149.mjs';
import {poseAstraBridgeControls,astraBridgeAnimatedGripFrames} from '../src/astra-bridge-controls-v153.mjs';
const pivot=new T.Vector3(12.7,0,-1.73),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2),ROT=p=>p.clone().sub(pivot).applyQuaternion(q).add(pivot);
for(const software of [true,false]){
 const deck=await loadAstraOriginalCarrier({software,sections:['control']}),control=deck.userData.astra.loaded.get('control'),mount=bridgePilotMount(control);assert(mount);assert.equal(mount.children.length,software?25:27);assert.equal(ASTRA_LAYOUT.boxes.find(b=>b.id==='Pilot'),FORWARD_PILOT_BOX);assert(canWalkAstra(deck,11.2,-1.73));assert(!canWalkAstra(deck,12.7,-.57));
 const orig=mount.clone(true);orig.position.set(0,0,0);orig.quaternion.identity();const oldMount=new T.Group(),scene=new T.Group();scene.add(orig,oldMount);const a=await loadUserAstronaut({software:true}),b=await loadUserAstronaut({software:true});
 const bound=new T.Box3().setFromObject(mount);assert(bound.min.x>7.4&&bound.max.x<16&&bound.min.z>-3&&bound.max.z<3&&bound.max.y<3);
 for(const input of [{},{forward:1,right:1,sprint:true},{forward:-1,right:-1},{jump:true}]){
  for(let i=0;i<36;i++){poseAstraBridgeControls(orig,input,1/60);poseAstraBridgeControls(mount,input,1/60);}
  assert(poseAstraBridgeActor(a,oldMount,orig,.31,0,-.1));assert(poseAstraBridgeActor(b,mount,mount,.31,0,-.1));
  assert.deepEqual(b.userData.bridgePilotContacts,a.userData.bridgePilotContacts);assert.deepEqual(b.userData.bridgePilotFootContacts,a.userData.bridgePilotFootContacts);assert(bridgePilotEye(b,mount).distanceTo(ROT(bridgePilotEye(a,oldMount)))<1e-9);
  const old=astraBridgeAnimatedGripFrames(orig),now=astraBridgeAnimatedGripFrames(mount);for(let i=0;i<2;i++){assert(now[i].center.distanceTo(old[i].center)<1e-12);assert(mount.localToWorld(now[i].center.clone()).distanceTo(ROT(old[i].center))<1e-9);}
  assert(b.userData.bridgePilotContacts.every(c=>c.errorM<.024&&c.lengthErrorM<1e-6));
 }
 const eye=bridgePilotEye(b,mount);for(const pitch of [0,-.1]){const dir=new T.Vector3(0,Math.sin(pitch),Math.cos(pitch)).transformDirection(mount.matrixWorld),hits=new T.Raycaster(eye,dir,0,25).intersectObjects(control.children.filter(o=>o!==mount),true);assert.equal(hits[0].object.material.name,'Viewport');assert(hits[0].object.material.transparent);assert(Math.abs(hits[0].point.x-15.91)<.001);}
 console.log(software?'LOW':'HIGH','same source hand/foot/grip/eye geometry, exact bow sightline, actual walker gate/proxy PASS');disposeAstraCarrierDeck(deck);
}
import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {canWalkCarrier,restoreCarrierVisit} from '../src/carrier-state-v124-dock.mjs';import {bridgePilotAt} from '../src/vehicle-control-owner-v127.mjs';
const base=makeMission();base.pendingAstraStart=true;initializeAstraStart(base);assert(canWalkCarrier(base.carrierVisit,11.2,-1.73));assert(bridgePilotAt(base));const overlap=[[12.7,-.57],[12.2,-.58],[13.2,-.58]],valid=[[11.2,-1.73],[12.7,-.35],[10.8,0],[14.5,.2]];for(const [x,z] of [...overlap,...valid]){const m=structuredClone(base),c=m.carrierVisit;Object.assign(c,{x,z,yaw:.81,pitch:-.2});const owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel.anchor),nav=JSON.stringify(m.astraNavigation),before=canWalkCarrier(c,x,z),restored=restoreCarrierVisit(m),d=Math.hypot(restored.x-x,restored.z-z);assert(canWalkCarrier(restored,restored.x,restored.z));assert(d<=.45);if(before)assert.equal(d,0);else assert(d>0);assert(Math.abs(restored.yaw-.81)<1e-12);assert.equal(restored.pitch,-.2);assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel.anchor),anchor);assert.equal(JSON.stringify(m.astraNavigation),nav);}
console.log('PASS old valid pilot footprint recovery only, nearest legal source point; other four poses exact');
