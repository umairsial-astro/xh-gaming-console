import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {loadNathairSurveyTerrain as after} from '../src/mercury-nathair-survey-v170.mjs';
const nativeFetch=globalThis.fetch; globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{const data=execFileSync('python',['-c','import sys,io,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:Buffer.from(await blob.arrayBuffer()),maxBuffer:8e6});return {width:data.readUInt32LE(0),height:data.readUInt32LE(4),data:new Uint8Array(data.subarray(8)),close(){}};};
const requests=[];globalThis.fetch=async u=>{const url=new URL(typeof u==='string'?u:u.url||u.href);if(url.protocol==='blob:'||url.protocol==='data:')return nativeFetch(u);assert.equal(url.protocol,'file:');requests.push(url.pathname);return new Response(await readFile(url));};
const loadModel=async url=>(await new GLTFLoader().parseAsync(await(await fetch(url)).arrayBuffer(),'')).scene;
const releaseModel=root=>root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
const mesh=root=>{let m;root.traverse(o=>{if(o.isMesh)m=o;});return m;};
const W=480,H=330;
const records=[];
for(const [software,quality,lod,stride] of [[true,'high','low',2],[false,'low','low',2],[false,'balanced','high',1],[false,'high','high',1]]){
 requests.length=0;const a={root:await loadModel(new URL('../assets/planetary/mercury/nathair-facula/terrain-'+lod+'.glb',import.meta.url))}, b=await after({software,quality,loadModel,releaseModel});assert.equal(requests.length,3);
 const A=mesh(a.root), B=mesh(b.root), ga=A.geometry,gb=B.geometry;for(const k of ['position','normal'])assert.deepEqual(ga.attributes[k].array,gb.attributes[k].array);assert.deepEqual(ga.index.array,gb.index.array);assert.deepEqual(A.material.map.image.data,B.material.map.image.data);A.material.map.userData.sourceTopUV=true;A.material.map.userData.orbitalBilinear=true;
 const n=241, N=(n-1)/stride+1;let oldErr=0,newErr=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;for(const [attr,q] of [['getX',i],['getY',j]]){oldErr=Math.max(oldErr,Math.abs(ga.attributes.uv[attr](k)*n-.5-q*stride));newErr=Math.max(newErr,Math.abs(gb.attributes.uv[attr](k)*n-.5-q*stride));}}
 assert(oldErr>=.4999&&newErr<1e-5);
 let maxRay=0;const ray=new T.Raycaster();for(let i=0;i<320;i++){const x=Math.sin(i*1.73)*6900,z=Math.cos(i*2.87)*6900,y=b.field.heightAt(x,z);if(!Number.isFinite(y))continue;ray.set(new T.Vector3(x,10000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(b.root,true)[0];assert(hit);maxRay=Math.max(maxRay,Math.abs(y-hit.point.y));}assert(maxRay<1e-6);
 console.log({software,quality,lod,oldErr,newErr,maxRay,start:b.field.start,source:b.field.sourceLabel,triangles:gb.index.count/3});
 if(software||quality==='high'){
 const frame=(o,cam)=>{const s=new T.Scene();s.add(o.root);s.userData.sunDirection=new T.Vector3(-.35,.78,.45).normalize();s.userData.sky={day:1};s.updateMatrixWorld(true);const raster=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4);for(let i=3;i<data.length;i+=4)data[i]=255;raster.draw(s,cam,{data,width:W,height:H},W,H);return {data,depth:raster.buffer.depth.slice()};};
 for(const [label,x,z,h,pitch] of [['beacon',-150,2.3,1.68,.42],['east-rim',6000,2500,1.68,.45],['overview',0,3000,3200,.7]]){
 const cam=new T.PerspectiveCamera(69,W/H,.08,50000);cam.position.set(x,b.field.heightAt(x,z)+h,z);cam.lookAt(cam.position.clone().add(new T.Vector3(.15,-pitch,-1)));cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const f0=frame(a,cam),f1=frame(b,cam);assert.deepEqual(f0.depth,f1.depth);let pix=0,delta=0,max=0;for(let j=0;j<W*H;j++){let d=Math.abs(f0.data[j*4]-f1.data[j*4]);pix+=d>0;delta+=d;max=Math.max(max,d);}assert(pix>1000);console.log(label,{pixels:pix,delta:delta/(W*H),max});
 }
 }
 records.push({lod,b});releaseModel(a.root);
}
const low=records[0].b.field,high=records.at(-1).b.field,p=mesh(records.at(-1).b.root).geometry.attributes.position;const errs=[];for(let i=0;i<p.count;i++){const exact=p.getY(i),y=low.heightAt(p.getX(i),p.getZ(i));if(Number.isFinite(y))errs.push(Math.abs(exact-y));}errs.sort((a,b)=>a-b);console.log('native high vertices decimated visible floor error',errs.length,errs.at(-1),errs[Math.floor(errs.length*.95)],errs.reduce((s,x)=>s+x,0)/errs.length);
for(const r of records)releaseModel(r.b.root);
for(const problem of ['nan-uv','wrong-dimensions']){
 let released=0, original;
 await assert.rejects(after({software:true,quality:'low',loadModel:async url=>{
 const root=await loadModel(url),m=mesh(root);original=m.geometry.attributes.uv.array.slice();
 if(problem==='nan-uv')m.geometry.attributes.uv.setX(123,NaN);else m.material.map.image.width=240;
 return root;},releaseModel(root){released++;const m=mesh(root),uv=m.geometry.attributes.uv;assert.equal(uv.getX(0),original[0]);assert.equal(uv.getY(0),original[1]);releaseModel(root);}}),/Nathair registered/);
 assert.equal(released,1);
}
console.log('PASS actual four-tier native source UV registration, optical-only change, original mesh and collision/raster depth');
