import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';

test('interior-only cold CPU projection storage expires; resident native geometry and exact reentry pixels survive',()=>{
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(55,1.6,.08,100),raster=new SoftwareRaster(),W=96,H=60;
 scene.userData.interiorActive=true;
 const old=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:0x526a71,metalness:.5,roughness:.35}));old.position.set(0,1,-5);scene.add(old);
 const active=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xa27c5a}));active.position.set(0,1,5);scene.add(active);
 camera.position.set(0,1,0);
 function draw(){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const image={data:new Uint8ClampedArray(W*H*4)};image.data.fill(70);const stats=raster.draw(scene,camera,image,W,H);return {stats,data:image.data};}
 camera.lookAt(0,1,-5);const a=draw(),prior=raster.vertexBuffers.get(old);assert(prior);assert(a.stats.visible>0);
 camera.lookAt(0,1,5);for(let i=0;i<121;i++)draw();
 assert.equal(raster.vertexBuffers.get(old),undefined);assert(raster.vertexBuffers.get(active));assert.equal(old.parent,scene);assert.equal(old.visible,true);
 camera.lookAt(0,1,-5);const b=draw(),rebuilt=raster.vertexBuffers.get(old);assert(rebuilt&&rebuilt!==prior);assert.deepEqual(a.data,b.data);assert.deepEqual(a.stats,b.stats);
 // Non-interior source scenes retain existing cache lifetime.
 scene.userData.interiorActive=false;camera.lookAt(0,1,5);for(let i=0;i<121;i++)draw();assert.equal(raster.vertexBuffers.get(old),rebuilt);
});
