import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {terrainHeight,ENV} from '../src/surface-physics-core-mars-v118.mjs';
import {galeCoordinates} from '../src/gale-measured-terrain-v118.mjs';
import {installHorizonRelief,nearBoundsFor,curvatureDrop,horizonCameraFar} from '../src/mars-horizon-relief-v137.mjs';
test('actual source seam exactly matches physical boundary and progressive outer ring shared edges',()=>{
 const scene=new T.Scene(),ground=new T.Group(),mat=new T.MeshStandardMaterial({vertexColors:true});scene.add(ground);
 let rev=0;const h=installHorizonRelief(ground,{heightAt:terrainHeight,coordinateAt:galeCoordinates,materialFor:()=>({material:mat,mapped:'atlas'}),extent:ENV.extentM,software:true,revision:()=>rev});
 h.update(0,0);assert.deepEqual(h.innerBounds,nearBoundsFor(0,0,0,true,ENV.extentM));const [l,t,r,b]=h.innerBounds,vertices=h.group.children[0].geometry.attributes.position,origin=h.group.children[0].position;let count=0,maxError=0;
 for(let i=0;i<vertices.count;i++){const x=vertices.getX(i)+origin.x,y=vertices.getY(i)+origin.y,z=vertices.getZ(i)+origin.z;if((Math.abs(x-l)<.0001||Math.abs(x-r)<.0001)&&z>=t-.0001&&z<=b+.0001||(Math.abs(z-t)<.0001||Math.abs(z-b)<.0001)&&x>=l-.0001&&x<=r+.0001){count++;maxError=Math.max(maxError,Math.abs(y-terrainHeight(x,z)));}}
 assert.equal(count,1280);assert.ok(maxError<.0005,maxError+' seam');assert.ok(h.group.userData.triangles<10000);
 const prev=h.group.children[0];assert.equal(h.update(13,12),false);assert.equal(h.group.children[0],prev);rev++;assert.equal(h.update(13,12),true);assert.notEqual(h.group.children[0],prev);h.dispose();assert.equal(h.group.parent,null);
});
test('curvature only beyond near collision region and far projection has physically meaningful relief',()=>{
 const b=nearBoundsFor(0,0,0,true,ENV.extentM),cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;
 assert.equal(curvatureDrop(b[0],0,cx,cz,b),0);assert.ok(curvatureDrop(cx+10000,cz,cx,cz,b)>14&&curvatureDrop(cx+10000,cz,cx,cz,b)<15);
 assert.ok(terrainHeight(12000/Math.sqrt(2),12000/Math.sqrt(2))>1000);assert.ok(horizonCameraFar({visibilityM:7000})>30000);assert.ok(horizonCameraFar({visibilityM:400})<5000);
});
