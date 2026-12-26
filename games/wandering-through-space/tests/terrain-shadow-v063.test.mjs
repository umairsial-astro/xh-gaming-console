import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {DepthBuffer,SoftwareRaster,contactFactor} from '../src/software-raster-v063.mjs';
import {ridgeHeight,createTerrainTile} from '../src/surface-art-v063.mjs';
import {ENV,terrainHeight} from '../src/surface-physics.mjs';
const v=(x,y,q)=>[x,y,q,0,0,q,q,q,0];
test('receiver mask follows nearest opaque surface and clears on reset',()=>{const b=new DepthBuffer(16,16,new Uint8ClampedArray(16*16*4));b.triangle(v(2,2,1),v(14,2,1),v(2,14,1),null,[0,0,0],1,true);assert.equal(b.receivers[4*16+4],1);b.triangle(v(2,2,2),v(14,2,2),v(2,14,2),null,[0,0,0],1,false);assert.equal(b.receivers[4*16+4],0);b.reset(b.pixels);assert.equal(b.receivers.reduce((a,c)=>a+c,0),0);});
test('soft contact and sunlight-facing shadow diminish away from objects, night leaves unchanged',()=>{const o={x:0,z:0,rx:.6,rz:.6,height:.8,opacity:.95},sun={x:.4,y:.8,z:.4};assert.ok(contactFactor(o,0,0,sun)<.65);assert.ok(contactFactor(o,-.4,-.4,sun)<.7);assert.equal(contactFactor(o,8,8,sun),1);assert.equal(contactFactor(o,0,0,sun,0),1);});
test('post-depth shadow darkens terrain pixels but never the nearer spacecraft/actor',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,100);camera.position.set(0,5,9);camera.lookAt(0,0,0);const groundMat=new T.MeshStandardMaterial({color:0xcccccc});groundMat.userData.receiverTerrain=true;
 const ground=new T.Mesh(new T.PlaneGeometry(30,30,10,10),groundMat);ground.rotation.x=-Math.PI/2;scene.add(ground);const actor=new T.Mesh(new T.BoxGeometry(.7,1.3,.7),new T.MeshBasicMaterial({color:0xff2515}));actor.position.set(0,.65,0);scene.add(actor);
 scene.userData.sunDirection=new T.Vector3(.5,1,.5).normalize();scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const W=160,H=160,r=new SoftwareRaster(),a={data:new Uint8ClampedArray(W*H*4)},b={data:new Uint8ClampedArray(W*H*4)};r.draw(scene,camera,a,W,H);scene.userData.groundOccluders=[{x:0,z:0,rx:1.2,rz:1.2,height:1,opacity:.9}];const stats=r.draw(scene,camera,b,W,H);assert.ok(stats.shadowed>30);let changed=0,actors=0;for(let i=0;i<W*H;i++){if(a.data[i*4]!==b.data[i*4]){assert.equal(r.buffer.receivers[i],1);changed++;}if(a.data[i*4]>200&&a.data[i*4+1]<80){assert.equal(a.data[i*4],b.data[i*4]);actors++;}}assert.ok(changed>20&&actors>10);
});
test('layered ring remains finite, continuous at boundary and visible behind playable ground',()=>{
 for(let a=0;a<2*Math.PI;a+=.13){assert.equal(ridgeHeight(a,76),0);assert.equal(ridgeHeight(a,153),0);for(let r=80;r<153;r+=3)assert.ok(Number.isFinite(ridgeHeight(a,r))&&ridgeHeight(a,r)>=0);}assert.ok(ridgeHeight(1.2,112)>5);assert.ok(Math.abs(ridgeHeight(0,110)-ridgeHeight(Math.PI*2,110))<1e-9);
 const g=createTerrainTile(4,4,8);for(let i=0;i<g.attributes.position.count;i++){const p=g.attributes.position;assert.ok(Math.abs(p.getY(i)-terrainHeight(p.getX(i),p.getZ(i)))<1e-5);}
});
