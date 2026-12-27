import assert from 'node:assert/strict';
import * as T from '../../vendor/three/three.module.min.js';
import {spaceBodySample,spaceDiskBounds,eclipticCatalogueOrientation,createSpaceView} from '../../src/space-view-v168.mjs';
import {positionKm} from '../../src/cosmos-data-v160.mjs';

const epoch=Date.UTC(2026,11,27),radius=3389.5;
const fixed=id=>id==='sol'?[0,0,0]:[1e8,0,0];
const full=spaceBodySample('mars',[1e8-radius*4,0,0],epoch,fixed);
const dark=spaceBodySample('mars',[1e8+radius*4,0,0],epoch,fixed);
assert.equal(full.illuminatedFraction,1);
assert.equal(dark.illuminatedFraction,0);
assert.equal(full.angularRadiusRad,Math.asin(.25));
assert.equal(spaceBodySample('mars',[1e8,0,0],epoch,fixed).inside,true);
const e=23.43928*Math.PI/180;
const pole=new T.Vector3(0,-Math.sin(e),Math.cos(e)).applyQuaternion(eclipticCatalogueOrientation());
assert.ok(pole.distanceTo(new T.Vector3(0,1,0))<1e-12);
const camera=new T.PerspectiveCamera(69,16/9,.045,700);
assert.equal(spaceDiskBounds(new T.Vector3(0,0,1),.1,camera.projectionMatrix),null);
const mars=positionKm('mars',epoch),observer=mars.map((x,i)=>x+(i===2?radius*4:0));
for(const software of [false,true]){
 const scene=new T.Scene(),controller=createSpaceView({scene,camera,software,loadDefaults:false});
 const matrix=camera.matrixWorld.clone();
 const samples=controller.update({observerKm:observer,unixMs:epoch,starVisibility:0});
 assert.equal(samples.length,11);
 assert.deepEqual(camera.matrixWorld.elements,matrix.elements);
 assert.ok(samples.every(s=>Number.isFinite(s.rangeKm+s.angularRadiusRad)));
 if(software)assert.equal(controller.group.children.filter(o=>o.type==='Group').length,11);
 controller.dispose();assert.equal(scene.children.length,0);controller.dispose();
}
console.log('PASS: physical phase, angular radius, inside-body handling, star frame, viewport bounds, 11 bodies, camera invariance, software fallback, disposal');
