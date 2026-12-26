import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadLezalitRover,poseLezalitRover,ROVER_SOURCE} from '../src/lezalit-rover-v099.mjs';
import {makeTrackLayer,updateTrackLayer,TRACK_PIVOTS,contactAt} from '../src/rover-tracks-v099.mjs';
const toler=(a,b,e=1e-3)=>assert.ok(Math.abs(a-b)<e,`${a} versus ${b}`);
for(const software of [false,true]){
 const root=await loadLezalitRover({software});const data=root.userData.lezalit;
 assert.equal(data.wheelMeshes.length,4);assert.equal(root.children.length,6);
 assert.equal(data.triangles,software?16199:33054);
 assert.equal(new Set(data.wheelMeshes.map(w=>w.name)).size,4);
 let triangles=0;for(const m of root.children){const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,uv=m.geometry.attributes.uv,inds=m.geometry.index.array;assert.equal(p.count,n.count);assert.equal(p.count,uv.count);assert.ok(inds.every(i=>i<p.count));assert.ok(p.array.every(Number.isFinite));assert.ok(n.array.every(Number.isFinite));assert.ok(uv.array.every(Number.isFinite));triangles+=inds.length/3;}
 assert.equal(triangles,data.triangles);
 const state={x:0,z:0,yawRad:0,steerRad:0,wheelTravelM:0},flat=()=>0;
 poseLezalitRover(root,state,flat);root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root);const size=box.getSize(new T.Vector3());
 toler(size.x,ROVER_SOURCE.widthM,.015);toler(size.y,ROVER_SOURCE.heightM,.025);toler(size.z,ROVER_SOURCE.lengthM,.02);assert.ok(Math.abs(box.min.y)<.02);
 for(const w of data.wheelMeshes){assert.ok(Math.abs(w.userData.pivot[0])>1.35);assert.ok(Math.abs(w.userData.pivot[2])>1.72);assert.ok(w.userData.maxRadialM<=.42101,`${w.name} radial ${w.userData.maxRadialM}`);toler(w.userData.steeringRad,0);toler(w.userData.rollRad,0);}
 state.wheelTravelM=ROVER_SOURCE.wheelRadiusM*Math.PI*2;poseLezalitRover(root,state,flat);
 for(const w of data.wheelMeshes)toler(w.userData.rollRad,Math.PI*2);
 const rolls=data.wheelMeshes.map(w=>w.userData.rollRad);state.steerRad=.35;poseLezalitRover(root,state,flat);
 data.wheelMeshes.forEach((w,i)=>toler(w.userData.rollRad,rolls[i])); // steering must not advance roll
 const front=data.wheelMeshes.filter(w=>w.userData.axleZ>0),rear=data.wheelMeshes.filter(w=>w.userData.axleZ<0);
 assert.ok(front.every(w=>w.userData.steeringRad<0));assert.ok(rear.every(w=>w.userData.steeringRad===0));assert.ok(Math.abs(front.find(w=>w.userData.pivot[0]<0).userData.steeringRad)>Math.abs(front.find(w=>w.userData.pivot[0]>0).userData.steeringRad));
 state.wheelTravelM+=.5;poseLezalitRover(root,state,(x,z)=>x*.12+z*.05);
 assert.ok(data.wheelMeshes.every(w=>w.userData.rollRad>Math.PI*2));assert.ok(data.wheelMeshes.every(w=>Math.abs(w.userData.suspensionM)<=.10001));
 console.log(software?'CPU':'GPU','LOD mesh/pose checks',triangles,'faces, extent',size.toArray().map(x=>x.toFixed(3)), 'four wheels, steer/roll continuity and terrain tilt PASS');
}
assert.equal(TRACK_PIVOTS.length,4);const layer=makeTrackLayer(new T.Scene());const a={x:0,z:0,yawRad:0},b={x:0,z:-.45,yawRad:0},c={x:.1,z:-.85,yawRad:-.2};updateTrackLayer(layer,[a,b,c],0,0);assert.equal(layer.userData.segments,8);assert.equal(layer.geometry.index.count,48);assert.ok(layer.geometry.attributes.position.array.every(Number.isFinite));toler(Math.abs(contactAt(a,...TRACK_PIVOTS[0])[0]),1.358);console.log('four tire contact paths and 8 track segments PASS');
