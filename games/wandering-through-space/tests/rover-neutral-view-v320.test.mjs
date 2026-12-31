import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadSEV} from '../src/lezalit-rover-v099.mjs';
import {installRoverCabin,ROVER_CABIN} from '../src/rover-cabin-art-v118.mjs';
import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {poseRoverDriver} from '../src/rover-driver-v118.mjs';
import {applyAstronautFPP,releaseAstronautFPP} from '../src/astronaut-fpp-v117.mjs';
import {roverDriverPitch} from '../src/surface-world-rover-v125.mjs';

test('neutral rover gaze is smoothly framed; deliberate look limits and direction preserved',()=>{
 assert(Math.abs(roverDriverPitch(0,0)+.30)<1e-15);
 for(const p of [-1.25,-.9,-.45,.45,.9,1.25])assert.equal(roverDriverPitch(p,0),p-.13);
 for(const y of [-Math.PI,-1,-.9,.9,1,Math.PI])assert.equal(roverDriverPitch(.14,y),.14-.13);
 // Inclination is monotonic for every fixed yaw; no reversed gaze or jump.
 for(const y of [0,.25,.60,.9]){let last=-Infinity;for(let i=-1250;i<=1250;i++){const actual=roverDriverPitch(i/1000,y);assert(actual>last);if(Number.isFinite(last))assert(actual-last<.002);last=actual;}}
});

function cameraFor(eye,pitch,aspect,root){
 const cam=new T.PerspectiveCamera(80,aspect,.045,700);
 const direction=new T.Vector3(0,Math.sin(pitch),Math.cos(pitch)).applyQuaternion(root.quaternion);
 cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(eye.clone().add(direction));cam.updateMatrixWorld(true);return cam;
}
function samples(display){const b=new T.Box3().setFromBufferAttribute(display.geometry.attributes.position),a=[];
 for(let i=0;i<20;i++)for(let j=0;j<7;j++){const q=new T.Vector3(b.min.x+(b.max.x-b.min.x)*(i+.5)/20,b.min.y+(b.max.y-b.min.y)*(j+.5)/7,b.min.z);a.push(display.localToWorld(q));}return a;
}
function metrics(root,actor,scene,assembly,display,pts,eye,pitch,aspect){
 const cam=cameraFor(eye,pitch,aspect,root),ray=new T.Raycaster();
 assert(poseRoverDriver(actor,root,assembly,0,0,pitch));
 assert(applyAstronautFPP({root:actor,camera:cam,enabled:true}));scene.updateMatrixWorld(true);
 const first=()=>ray.intersectObjects([root,actor],true).find(h=>h.distance>.045&&h.object.visible&&!h.object.material?.transparent);
 let safe=0,actual=0,safeVisible=0,opening=0,total=0;
 for(const v of pts){const q=v.clone().project(cam);const inside=q.x>=-.75&&q.x<=.80&&q.y>=-.78&&q.y<=.78;if(inside)safe++;ray.setFromCamera(new T.Vector2(q.x,q.y),cam);if(first()?.object===display){actual++;if(inside)safeVisible++;}}
 for(let ix=0;ix<10;ix++)for(let iy=0;iy<6;iy++){const x=-.45+.1*ix,y=-.05+.1*iy;total++;ray.setFromCamera(new T.Vector2(x,y),cam);if(!first())opening++;}
 const forward=eye.clone().add(new T.Vector3(0,0,25).applyQuaternion(root.quaternion)).project(cam);
 return {safe,actual,safeVisible,opening,total,forwardX:forward.x,forwardY:forward.y,wrist:Math.max(...actor.userData.roverContacts.map(q=>q.errorM))};
}
test('actual low/high source cockpit and driver preserve forward scene while instrument enters central safe frame',async()=>{
 for(const software of [true,false]){
  const root=await loadSEV({software}),assembly=installRoverCabin(root),actor=await loadUserAstronaut({software});
  const scene=new T.Scene();scene.add(root,actor);const display=assembly.cabin.children.find(q=>q.name==='display / display');
  assert(display&&display.geometry.attributes.position.count===4);const bytes=display.geometry.attributes.position.array.slice(),index=display.geometry.index.array.slice(),originalEye=ROVER_CABIN.camera.slice();
  for(const [width,height] of [[1363,936],[844,390],[667,375]]){
   scene.updateMatrixWorld(true);const eye=root.localToWorld(new T.Vector3(...ROVER_CABIN.camera)),pts=samples(display);
   const before=metrics(root,actor,scene,assembly,display,pts,eye,-.13,width/height),after=metrics(root,actor,scene,assembly,display,pts,eye,roverDriverPitch(0,0),width/height);
   console.log({software,width,height,before,after});
   assert(after.safe===140&&after.safeVisible>=before.safeVisible*2,'actual source display moves into neutral clear area');
   assert(after.actual>=before.actual&&after.opening>=before.opening-3,'source instrument and forward central opening are retained');
   assert(Math.abs(after.forwardX)<.01&&Math.abs(after.forwardY)<.70&&after.wrist<.05);
   assert.deepEqual(display.geometry.attributes.position.array,bytes);assert.deepEqual(display.geometry.index.array,index);assert.deepEqual(ROVER_CABIN.camera,originalEye);
  }
  // Original source at a modest tilted game terrain orientation; no eye
  // translation or geometry alteration and actual surface opening remains.
  root.rotateZ(.035);root.rotateX(-.025);scene.updateMatrixWorld(true);
  const eye=root.localToWorld(new T.Vector3(...ROVER_CABIN.camera)),pts=samples(display);
  const before=metrics(root,actor,scene,assembly,display,pts,eye,-.13,844/390),after=metrics(root,actor,scene,assembly,display,pts,eye,roverDriverPitch(0,0),844/390);
  console.log({software,tilted:true,before,after});
  assert(after.safeVisible>before.safeVisible&&after.actual>=before.actual-5);assert(Math.abs(after.forwardY)<.70&&after.wrist<.05);
  releaseAstronautFPP(actor,null);assert.deepEqual(display.geometry.attributes.position.array,bytes);assert.deepEqual(display.geometry.index.array,index);
 }
});
