import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {DepthBuffer as OldDepth,SoftwareRaster as Old} from '../src/software-raster-detail-v118.mjs';
import {DepthBuffer as NewDepth,SoftwareRaster as New} from '../src/software-raster-opt-v120.mjs';
import {RenderStage} from '../src/render-stage-opt-v120.mjs';
let seed=0x5643;const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const image=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
test('Raster scan spans, alpha and projective UVs preserve exact pixel/depth rendering',()=>{
 const w=192,h=126,a=image(w,h),b=image(w,h),x=new OldDepth(w,h,a.data),y=new NewDepth(w,h,b.data),rgba=new Uint8ClampedArray(16*12*4),rgba2=new Uint8ClampedArray(15*13*4);
 for(let i=0;i<rgba.length;i++)rgba[i]=random()*255;for(let i=0;i<rgba2.length;i++)rgba2[i]=random()*255;
 const t={data:rgba,width:16,height:12,repeatS:true,repeatT:true},t2={data:rgba2,width:15,height:13,repeatS:true,repeatT:false}; 
 for(let i=0;i<250;i++){const V=()=>{const q=.02+random()*2;return [random()*(w+80)-40,random()*(h+80)-40,q,(random()*10-5)*q,(random()*8-4)*q,random()*q,random()*q,random()*q,random()*q,(random()*6-3)*q,(random()*4-2)*q,random()*q];};const aa=V(),bb=V(),cc=V(),a=i%5===0?.55:1,tex=i%3===0?null:t,second=i%4===0?t2:null;const args=[aa,bb,cc,tex,[100,80,60],a,i%2===0,second,i%7!==0];x.triangle(...args);y.triangle(...args);}
 assert.deepEqual(a.data,b.data);assert.deepEqual(x.depth,y.depth);assert.deepEqual(x.receivers,y.receivers);assert.equal(x.fragments,y.fragments);
});
test('Lazy projection, shading, depth reject and static batches preserve actual pixels across camera, mesh and vertex movement',()=>{
 const w=230,h=160,s=new T.Scene();s.fog=new T.FogExp2(0x998775,.01);s.userData.sunDirection=new T.Vector3(-.4,.8,.5).normalize();s.userData.sky={day:1};const g=new T.SphereGeometry(4,64,48),mat=new T.MeshStandardMaterial({color:0xab8e62,side:T.DoubleSide,roughness:.35,metalness:.35}),mesh=new T.Mesh(g,mat);mesh.position.set(0,0,-8);s.add(mesh);const ground=new T.Mesh(new T.PlaneGeometry(70,70,48,48),new T.MeshStandardMaterial({color:0x8a7262}));ground.rotation.x=-Math.PI/2;ground.position.y=-4.4;ground.material.userData.receiverTerrain=true;s.add(ground);const c=new T.PerspectiveCamera(69,w/h,.08,190),old=new Old(),fresh=new New();
 for(let i=0;i<6;i++){c.position.set(i===2?6:i===3?-.4:1.1,i===4?-2:1.8,i===5?-5:4.1);c.lookAt(i===2?8:0,0,-8);if(i===3)mesh.rotation.y=.7;if(i===4){let p=g.attributes.position;p.setY(2,p.getY(2)+2);p.needsUpdate=true;g.computeBoundingSphere();}s.updateMatrixWorld(true);c.updateMatrixWorld(true);const a=image(w,h),b=image(w,h);old.draw(s,c,a,w,h);fresh.draw(s,c,b,w,h);assert.deepEqual(a.data,b.data,'frame '+i);}
});
test('Stage CPU background readback is cached; main output canvas is not read',()=>{
 let mainReads=0,skyReads=0,puts=0;const w=40,h=24;
 const skyCtx={clearRect(){},getImageData(){skyReads++;return image(w,h);}};
 const main={getImageData(){mainReads++;return image(w,h);},putImageData(){puts++;},createImageData(){return image(w,h);},clearRect(){}};
 const stage={ctx:main,canvas:{width:w,height:h},skyCanvas:{width:w,height:h},skyCtx,host:{dataset:{}},raster:{draw(){return{visible:0,scanned:0,fragments:0,shadowed:0};}}};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,w/h,.08,190);camera.updateMatrixWorld(true);
 RenderStage.prototype.cpuDraw.call(stage,scene,camera);RenderStage.prototype.cpuDraw.call(stage,scene,camera);
 assert.equal(mainReads,0);assert.equal(skyReads,1);assert.equal(puts,2);
});
