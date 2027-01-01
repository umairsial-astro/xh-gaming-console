import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const F=fileURLToPath(new URL('..',import.meta.url));
const T=await import(F+'/vendor/three/three.module.min.js');
// Reproduce the former count-blind cache independently of the checkout location.
const file=new URL('../src/software-raster-source-occlusion-v149.mjs',import.meta.url);
const raw=await readFile(file,'utf8'),guard='&&record.candidateIndexCount===count';assert(raw.includes(guard),'exact active phase/center candidate count guard');
const regression=raw.replace(guard,'')
 .replace(/from '([.][^']+)'/g,(_,path)=>"from '"+new URL(path,file).href+"'");
const {SoftwareRaster:Old}=await import('data:text/javascript;base64,'+Buffer.from(regression).toString('base64'));
const {SoftwareRaster:New}=await import(F+'/src/software-raster-source-occlusion-v149.mjs');
const {updateCatalogueSky}=await import(F+'/src/catalogue-night-sky-v148.mjs');
const W=320,H=240,cam=new T.PerspectiveCamera(60,W/H,.05,700);cam.updateMatrixWorld(true);
function frame(r,scene){scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const data=new Uint8ClampedArray(W*H*4);for(let i=3;i<data.length;i+=4)data[i]=255;const info=r.draw(scene,cam,{data},W,H);return{data,info};}
const equal=(a,b)=>Buffer.from(a.data).equals(Buffer.from(b.data));
function check(scene,mesh,shrink,tag){
 const g=mesh.geometry,index=g.index,original=index.count,version=index.version;assert(original>shrink&&shrink%3===0);
 const old=new Old(),fixed=new New();frame(old,scene);frame(old,scene);frame(old,scene);frame(fixed,scene);frame(fixed,scene);frame(fixed,scene);
 index.count=shrink;g.setDrawRange(0,shrink);assert.equal(index.version,version);const oldShrink=frame(old,scene),actual=frame(fixed,scene),ideal=frame(new New(),scene);
 assert(equal(actual,ideal),'fixed shrink differs from fresh exact pixels '+tag);assert.equal(actual.info.scanned,ideal.info.scanned);
 const oldMismatch=!equal(oldShrink,ideal)||oldShrink.info.scanned!==ideal.info.scanned;
 assert(oldMismatch,'expected concrete stale old candidate cache on shrink '+tag);assert.equal(fixed.vertexBuffers.get(mesh).candidateIndexCount,shrink);
 index.count=original;g.setDrawRange(0,original);assert.equal(index.version,version);const expanded=frame(fixed,scene),expected=frame(new New(),scene);assert(equal(expanded,expected),'expand differs from fresh exact pixels '+tag);assert.equal(expanded.info.scanned,expected.info.scanned);assert.equal(fixed.vertexBuffers.get(mesh).candidateIndexCount,original);
 console.log(tag,'original',original,'shrink',shrink,'old stale scanned',oldShrink.info.scanned,'correct',actual.info.scanned,'expanded',expanded.info.scanned,'exact pixels match');
}
const scene=new T.Scene(),p=[],colors=[];for(let i=0;i<1600;i++){const x=-7.4+(i%40)*.37,y=-5.4+Math.floor(i/40)*.27;for(const [dx,dy]of [[-.10,-.09],[.10,-.09],[0,.10]]){p.push(x+dx,y+dy,-10);colors.push(i<240?1:0,i>=240?1:0,0);}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(new T.BufferAttribute(Uint16Array.from({length:p.length/3},(_,i)=>i),1));g.computeBoundingSphere();const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(mesh);check(scene,mesh,240*3,'stable 1600-triangle source cache');
const actual=new T.Scene();actual.add(new T.Group());const bytes=await readFile(F+'/assets/sky-catalog/hyg-v41-bright-5p5.json');const rec=updateCatalogueSky(actual,cam,{visibility:1,upperOnly:false,mobile:false,orientation:new T.Quaternion(),fetchImpl:async()=>new Response(bytes)});await rec.pending;check(actual,rec.asset.mesh,360*3,'actual HYG full sphere stable transform');
console.log('PASS exact source-occlusion cache logical index-count shrink/expand (unchanged BufferAttribute/version/camera), actual HYG pixels match fresh renderer');
