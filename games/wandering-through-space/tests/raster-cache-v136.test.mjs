import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {SoftwareRaster as Baseline} from '../src/software-raster-surface-v134.mjs';import {SoftwareRaster as Candidate} from '../src/software-raster-perf-v136.mjs';
test('exact output through unchanged, moved, animated, clipped, reordered, lighting and material changes',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1.4,.08,100),A=new Baseline(),B=new Candidate(),W=180,H=128;scene.userData.sunDirection=new T.Vector3(-.5,.7,.5).normalize();scene.userData.sky={day:1};scene.fog=new T.FogExp2(0x9d7766,.01);
 const g=new T.PlaneGeometry(30,30,30,30);g.rotateX(-Math.PI/2);const texture=new T.DataTexture(new Uint8Array([210,155,100,255,180,123,80,255,140,99,65,255,235,180,133,255]),2,2);texture.needsUpdate=true;texture.wrapS=texture.wrapT=T.RepeatWrapping;const ground=new T.Mesh(g,new T.MeshStandardMaterial({map:texture,roughness:.99}));ground.material.userData.receiverTerrain=true;scene.add(ground);
 const sphere=new T.Mesh(new T.SphereGeometry(.7,45,32),new T.MeshStandardMaterial({color:0x7799ab,roughness:.4,metalness:.4}));sphere.position.set(0,1,0);scene.add(sphere);const behind=new T.Mesh(new T.BoxGeometry(.5,.5,.5),new T.MeshStandardMaterial({color:0x9d2010}));behind.position.set(0,1,-1);scene.add(behind);
 camera.position.set(0,2.0,3.8);camera.lookAt(0,.8,0);
 function exact(){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const a={data:new Uint8ClampedArray(W*H*4)},b={data:new Uint8ClampedArray(W*H*4)};a.data.fill(80);b.data.fill(80);const x=A.draw(scene,camera,a,W,H),y=B.draw(scene,camera,b,W,H);assert.deepEqual(a.data,b.data);assert.equal(x.visible,y.visible);assert.equal(x.fragments,y.fragments);assert.equal(x.shadowed,y.shadowed);}
 exact();exact();camera.position.x=.1;camera.lookAt(0,.8,0);exact();exact();sphere.position.z=.3;exact();exact();
 const pp=sphere.geometry.attributes.position;pp.setX(10,pp.getX(10)+.1);pp.needsUpdate=true;sphere.geometry.computeBoundingSphere();exact();exact();
 sphere.material.color.setHex(0x306ba0);scene.userData.sky.day=.8;scene.userData.sunDirection.set(-.4,.8,.1).normalize();exact();exact();
 texture.image.data[0]=100;texture.needsUpdate=true;exact();camera.near=.5;camera.updateProjectionMatrix();exact();
 behind.position.z=.8;exact();sphere.material.side=T.DoubleSide;exact();exact();
 const ind=sphere.geometry.index;let t=ind.getX(1);ind.setX(1,ind.getX(2));ind.setX(2,t);ind.needsUpdate=true;exact();exact();
});
