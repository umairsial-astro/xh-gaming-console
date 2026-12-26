import test from 'node:test';import assert from 'node:assert/strict';
import {clipDepth,projectVertex,DepthBuffer,SoftwareRaster} from '../src/software-raster-material-v117.mjs';
import * as T from '../vendor/three/three.module.min.js';
const vertex=(x,y,q,r=1,g=1,b=1,u=0,v=0)=>[x,y,q,u*q,v*q,r*q,g*q,b*q,0];
function pixel(buf,x,y){return [...buf.pixels.slice((y*buf.W+x)*4,(y*buf.W+x)*4+4)];}
test('depth buffer resolves intersecting objects independent of depth submission order',()=>{
 const data=new Uint8ClampedArray(16*16*4),b=new DepthBuffer(16,16,data);
 const tri=(q,r,g,bl)=>[vertex(2,2,q,r,g,bl),vertex(14,2,q,r,g,bl),vertex(2,14,q,r,g,bl)];
 b.triangle(...tri(1,1,0,0));b.triangle(...tri(.5,0,1,0));assert.deepEqual(pixel(b,4,4),[255,0,0,255]);
 b.triangle(...tri(2,0,0,1));assert.deepEqual(pixel(b,4,4),[0,0,255,255]);
});
test('adjacent UV-interpolated triangles leave no diagonal holes',()=>{
 const b=new DepthBuffer(16,16,new Uint8ClampedArray(16*16*4));const tex={width:2,height:2,data:new Uint8Array([50,100,150,255,50,100,150,255,50,100,150,255,50,100,150,255]),repeatS:false,repeatT:false};
 const a=vertex(2,2,1,1,1,1,0,1),c=vertex(14,2,1,1,1,1,1,1),d=vertex(14,14,1,1,1,1,1,0),e=vertex(2,14,1,1,1,1,0,0);
 b.triangle(a,c,d,tex);b.triangle(a,d,e,tex);
 for(let y=2;y<14;y++)for(let x=2;x<14;x++)assert.deepEqual(pixel(b,x,y),[50,100,150,255]);
});
test('near clipping interpolates texture and colour and projective attributes',()=>{
 const a=[0,0,.01,0,0,1,.5,0,0],b=[1,0,1,1,0,1,.5,0,0],c=[0,1,1,0,1,1,.5,0,0];
 const clipped=clipDepth([a,b,c],.1,true);assert.equal(clipped.length,4);assert.ok(clipped.every(v=>v[2]>=.1));const p=projectVertex(b,1,1,100,100);assert.equal(p[0],51);assert.equal(p[2],1);
});
test('software renderer draws a front-facing Three sphere into a real typed framebuffer',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,50);camera.position.set(0,0,4);camera.lookAt(0,0,0);scene.add(new T.Mesh(new T.SphereGeometry(1,16,10),new T.MeshStandardMaterial({color:0xe1a050})));scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const image={data:new Uint8ClampedArray(128*128*4)},r=new SoftwareRaster(),stats=r.draw(scene,camera,image,128,128);
 assert.ok(stats.visible>30);assert.ok(stats.fragments>400);assert.equal(pixel(r.buffer,0,0)[3],0);assert.equal(pixel(r.buffer,64,64)[3],255);assert.ok(pixel(r.buffer,64,64)[0]>pixel(r.buffer,64,64)[2]);
});
test('smoke texture correctly composites fractional alpha without blocking later transparent samples',()=>{
 const b=new DepthBuffer(16,16,new Uint8ClampedArray(16*16*4)); 
 const tri=(q,r,g,bl)=>[vertex(2,2,q,r,g,bl),vertex(14,2,q,r,g,bl),vertex(2,14,q,r,g,bl)];
 b.triangle(...tri(1,0,0,1));
 const tex={width:1,height:1,data:new Uint8Array([255,255,255,128]),repeatS:false,repeatT:false};
 b.triangle(...tri(2,1,0,0),tex,[0,0,0],1);
 assert.deepEqual(pixel(b,4,4),[128,0,127,255]);assert.equal(b.depth[4*16+4],1);
 b.triangle(...tri(1.5,0,1,0));assert.deepEqual(pixel(b,4,4),[0,255,0,255]);
});
