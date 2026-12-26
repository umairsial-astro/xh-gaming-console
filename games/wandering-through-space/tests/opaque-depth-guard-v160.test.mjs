import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {DepthBuffer,SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
// Portable no-rejection control; independently compared against the exact prior revision in a separate 65-frame route benchmark.
class OriginalDepth extends DepthBuffer { constructor(...args){super(...args);this.depthTilesEnabled=false;} }
class OriginalRaster extends SoftwareRaster { draw(...args){const original=DepthBuffer.prototype.coveredByOpaqueDepth;DepthBuffer.prototype.coveredByOpaqueDepth=()=>false;try{return super.draw(...args);}finally{DepthBuffer.prototype.coveredByOpaqueDepth=original;}} }
const W=37,H=29,A=new OriginalDepth(W,H,new Uint8ClampedArray(W*H*4)),B=new DepthBuffer(W,H,new Uint8ClampedArray(W*H*4));
const vert=(x,y,q,r=1,g=.5,b=.25)=>[x,y,q,0,0,r*q,g*q,b*q,0];
function apply(tri,alpha=1,depth=true,tex=null){const args=[...tri,tex,[0,0,0],alpha,false,null,depth];assert.equal(A.triangle(...args),B.triangle(...args));assert.deepEqual(A.pixels,B.pixels);assert.deepEqual(A.depth,B.depth);}
const rect=(l,t,r,b,q,alpha=1,depth=true)=>{apply([vert(l,t,q),vert(r,t,q),vert(l,b,q)],alpha,depth);apply([vert(r,t,q),vert(r,b,q),vert(l,b,q)],alpha,depth);};
function prove(l,r,t,b,q){const hit=B.coveredByOpaqueDepth(l,r,t,b,q);if(hit)for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)assert(B.depth[y*W+x]>=q,'false tile occlusion '+[l,r,t,b,q,x,y]);return hit;}
rect(0,0,W,H,.10,1,false);assert(!prove(8,15,8,15,.01),'opaque-looking sky with depthWrite=false must not occlude');
rect(0,0,W,H,.12,.50,true);assert(!prove(8,15,8,15,.01),'alpha translucent with depth write must not occupy depth');
rect(0,0,W,H,.20,1,true);assert(prove(8,15,8,15,.199));assert(!prove(8,15,8,15,.2000001),'depth-tie/rounding guard');assert(prove(32,36,24,28,.199),'partial screen-edge tile');
apply([vert(9,9,.30),vert(9.3,9,.30),vert(9,9.3,.30)]);apply([vert(10,10,.30),vert(11,11,.30),vert(12,12,.30)]);apply([vert(-.000001,8,.200001),vert(37.000001,8,.2),vert(10,8.000001,.2)]);
// Actual depth and exact color remain unchanged even with alpha source texture.
const tex={width:2,height:2,data:Uint8ClampedArray.from([255,255,255,0,255,255,255,255,255,255,255,120,255,255,255,255]),opaque:false,repeatS:false,repeatT:false};
apply([vert(-1,-1,.24),vert(W+1,1,.26),vert(5,H+1,.25)],1,true,tex);
let rs=7432,rr=()=>((rs=(1664525*rs+1013904223)>>>0)/2**32),checks=0;
for(let i=0;i<500;i++){const q=.05+rr()*.4;apply(Array.from({length:3},()=>vert(rr()*(W+4)-2,rr()*(H+4)-2,q+(rr()-.5)*.01,rr(),rr(),rr())),i%4===0?.4:1,i%5!==0,i%7===0?tex:null);let l=Math.floor(rr()*W),r=l+Math.floor(rr()*(W-l)),t=Math.floor(rr()*H),b=t+Math.floor(rr()*(H-t));prove(l,r,t,b,.02+rr()*.46);checks++;}
A.reset(new Uint8ClampedArray(W*H*4));B.reset(new Uint8ClampedArray(W*H*4));assert(!prove(0,W-1,0,H-1,.01),'frame reset cannot retain previous depth');
console.log('PASS direct depth tiles: exact 500 mixed draw operations, partial tile, depth tie, alpha/depthWrite=false sky, tiny/degenerate/edge, reset');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1.4,.05,200),w=196,h=140;scene.userData.sky={day:1};scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.4,.83,.36).normalize();scene.fog=new T.FogExp2(0x203040,.01);
const geom=(positions)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));const uv=new Float32Array(positions.length/3*2);for(let i=0;i<uv.length;i++)uv[i]=rr();g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;};
const quad=(z,w,h)=>geom([-w,-h,z,w,-h,z,-w,h,z,w,-h,z,w,h,z,-w,h,z]);
const bg=new T.Mesh(quad(-40,70,70),new T.MeshBasicMaterial({color:0x00172e,depthWrite:false,side:T.DoubleSide}));bg.renderOrder=-10;scene.add(bg);
const opaque=new T.Mesh(quad(-2,1.3,1.2),new T.MeshStandardMaterial({color:0x7791a8,metalness:.6,roughness:.42,side:T.DoubleSide}));scene.add(opaque);
const ghost=new T.Mesh(quad(-1.7,.6,.8),new T.MeshStandardMaterial({color:0x88cce3,transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide}));scene.add(ghost);
const texture=new T.DataTexture(new Uint8Array([220,50,20,0,20,180,90,255,220,220,50,110,30,50,230,255]),2,2,T.RGBAFormat);texture.needsUpdate=true;const alphaQuad=new T.Mesh(quad(-1.80,.95,1.1),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:1,depthWrite:true,side:T.DoubleSide}));scene.add(alphaQuad);
for(let group=0;group<8;group++){let p=[];for(let i=0;i<260;i++){const z=-3-rr()*7,x=(rr()-.5)*4,y=(rr()-.5)*3;const r=rr()*.45+.001;p.push(x-r,y-r,z,x+r,y-r,z+(rr()-.5)*.02,x,y+r,z+(rr()-.5)*.02);}const mat=new T.MeshStandardMaterial({color:new T.Color(rr(),rr(),rr()),transparent:group%3===0,opacity:group%3===0?.63:1,depthWrite:group%4!==0,side:T.DoubleSide,metalness:.45,roughness:.5});scene.add(new T.Mesh(geom(p),mat));}
scene.add(new T.Mesh(geom([-.25,-.25,-.01,.4,-.20,-.15,0,.3,-.15,0,0,-.25,0,0,-.25,0,0,-.25]),new T.MeshBasicMaterial({color:0xffbb77,side:T.DoubleSide})));
const o=new OriginalRaster(),n=new SoftwareRaster();let rejects=0;
for(let i=0;i<15;i++){camera.position.set(Math.sin(i*.21)*.2,Math.cos(i*.21)*.13,0);camera.lookAt(Math.sin(i*.3)*.2,0,-5);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const a={data:new Uint8ClampedArray(w*h*4)},b={data:new Uint8ClampedArray(w*h*4)};const sa=o.draw(scene,camera,a,w,h),sb=n.draw(scene,camera,b,w,h);assert.deepEqual(a.data,b.data,'pixel mismatch adversarial camera '+i);assert.deepEqual(sa,sb,'render stats mismatch camera '+i);rejects+=n.buffer.depthTileRejects;}
assert(rejects>0);console.log('PASS 15 actual top CPU adversarial frames, transparent alpha, sky depthWrite=false, fog, tie, degenerate, tiny and near clipping, exact pixels/stats; safe rejected',rejects,'triangles');

scene.userData.interiorActive=false;for(let i=0;i<5;i++){camera.position.set(i*.04,0,0);camera.lookAt(0,0,-5);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const a={data:new Uint8ClampedArray(w*h*4)},b={data:new Uint8ClampedArray(w*h*4)};assert.deepEqual(o.draw(scene,camera,a,w,h),n.draw(scene,camera,b,w,h));assert.deepEqual(a.data,b.data);assert.equal(n.buffer.depthTileRejects,0);assert(!n.buffer.depthTilesEnabled);}console.log('PASS external scene keeps original path: 5 exact images, zero tile checks/rejections');
