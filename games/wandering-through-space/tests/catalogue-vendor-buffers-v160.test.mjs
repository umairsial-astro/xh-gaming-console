import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const R='/workspace/scratch/0ffe85d2dead/wts-priority-0522',S='/workspace/shared/wts-carrier-lifecycle-0522',vendor=await readFile(R+'/vendor/three/three.module.min.js','utf8');
const at=vendor.indexOf('function Ln(e){const t=new WeakMap;'),end=vendor.indexOf('const Pn=',at),geo=vendor.indexOf('function sr(e,t,n,r){'),geoEnd=vendor.indexOf('function lr(',geo);assert(at>0&&geo>0);
const createAttributes=new Function(vendor.slice(at,end)+'return Ln')(),createGeometries=new Function(vendor.slice(geo,geoEnd)+'return sr')();
const bytes=await readFile(R+'/assets/sky-catalog/hyg-v41-bright-5p5.json');
for(const [tag,root]of [['baseline',R],['fixed',S]]){
 const T=await import(root+'/vendor/three/three.module.min.js'),mod=await import(root+'/src/catalogue-night-sky-v148.mjs');let made=0,deleted=0,uploads=0,updates=0;const living=new Set(),gl={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,FLOAT:5126,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,createBuffer(){const b={id:++made};living.add(b);return b;},deleteBuffer(b){deleted++;living.delete(b);},bindBuffer(){},bufferData(){uploads++;},bufferSubData(){updates++;}};
 const attributes=createAttributes(gl),info={memory:{geometries:0}},geometryLifecycle=createGeometries(gl,attributes,info,{releaseStatesOfGeometry(){}});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,4/3,.05,700);scene.add(new T.Group());camera.updateMatrixWorld(true);const options={visibility:1,upperOnly:false,mobile:false,magnitudeLimit:3.8,orientation:new T.Quaternion(),fetchImpl:async()=>new Response(bytes)};
 const rec=mod.updateCatalogueSky(scene,camera,options);await rec.pending;const g=rec.asset.mesh.geometry;
 const render=()=>{geometryLifecycle.get(null,g);geometryLifecycle.update(g);attributes.update(g.index,gl.ELEMENT_ARRAY_BUFFER);};render();const initial={made,deleted,uploads,updates};
 const baselineIndex=g.index,first=Array.from(g.index.array.subarray(0,g.index.count));let replacements=0,last=g.index;
 for(let i=1;i<=360;i++){mod.updateCatalogueSky(scene,camera,{...options,orientation:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i*.003)});assert.deepEqual(Array.from(g.index.array.subarray(0,g.index.count)),first);if(g.index!==last){replacements++;last=g.index;}render();}
 const full={made,deleted,uploads,updates,replacements};let horizonReplacements=0;
 for(let i=0;i<=90;i++){const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),i*.025);mod.updateCatalogueSky(scene,camera,{...options,upperOnly:true,magnitudeLimit:4.3,orientation:q});const expected=[];for(let j=0;j<rec.asset.directions.length;j++)if(rec.asset.directions[j].clone().applyQuaternion(q).y>=.002)expected.push(j*3,j*3+1,j*3+2);assert.deepEqual(Array.from(g.index.array.subarray(0,g.index.count)),expected);if(g.index!==last){horizonReplacements++;last=g.index;}render();}
 const horizon={made,deleted,uploads,updates,horizonReplacements};mod.releaseCatalogueSky(scene);const afterDispose={made,deleted,uploads,updates,living:living.size,geometryCount:info.memory.geometries};
 console.log(tag,JSON.stringify({initial,full,horizon,afterDispose}));assert.equal(info.memory.geometries,0);if(tag==='fixed'){assert.equal(replacements,0);assert.equal(horizonReplacements,0);assert.equal(full.made,initial.made);assert.equal(horizon.made,initial.made);assert.equal(living.size,0);assert.equal(g.index,baselineIndex);}
}
console.log('PASS exact original vendor WebGLAttributes + WebGLGeometries source, mocked GL calls; actual original sky membership preserved');
