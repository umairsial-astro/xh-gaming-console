import * as T from '../vendor/three/three.module.min.js';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const root=process.env.TERRAIN_REFERENCE_ROOT;
const source=file=>root?import(new URL('file://'+root+'/src/'+file)):import('../src/'+file);
const {buildLandscape}=await source('surface-art-mars-hysteresis-v150.mjs');
const {activateGroundFrame,makeGroundFrame,groundFrameRevision}=await source('mars-ground-frame-v134.mjs');
const {radialFromGeo}=await source('mars-geodesic-flight-v133.mjs');
const {createMola16Store}=await source('mars-mola16-v144.mjs');
const {terrainHeight,ENV}=await source('surface-physics-core-mars-v118.mjs');
const remote=process.argv.includes('--remote'),high=process.argv.includes('--high'),mola=process.argv.includes('--mola16');
function frame(lat,lon){const radial=radialFromGeo(lat,lon),east=new T.Vector3().crossVectors(new T.Vector3(0,1,0),radial).normalize();return makeGroundFrame({version:1,radial:radial.toArray(),east:east.toArray()});}
if(remote)activateGroundFrame(frame(25,40));
let store;if(mola){store=createMola16Store({fetchImpl:async url=>new Response(await readFile(new URL(url)))});const q=await store.prepareAround(25,40,1);if(!q.ok)throw Error(q.reason);if(!store.commit(q,{terrainInactive:true}).ok)throw Error('source commit failed');}
const rows=[];const scene=new T.Scene();let t=performance.now(),land=buildLandscape(scene,high?'high':'balanced',!high);rows.push({name:'initial',ms:performance.now()-t});
function digest(){const b=createHash('sha256');for(const [id,{root,mapped,res,size}] of land.tiles){b.update(JSON.stringify([id,mapped,res,size,root.position.toArray()]));for(const [name,a] of Object.entries(root.geometry.attributes)){b.update(name);b.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}b.update(Buffer.from(root.geometry.index.array.buffer));}for(const o of land.horizon.group.children){b.update(JSON.stringify([o.position.toArray(),o.userData.sourceMapped,o.visible,o.material.opacity,o.material.transparent]));for(const [name,a] of Object.entries(o.geometry.attributes)){b.update(name);b.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}b.update(Buffer.from(o.geometry.index.array.buffer));}for(const [x,z] of [[0,0],[39,-38],[-.3,.3],[153,1],[11500,250],[2000000,3000000]])b.update(String(terrainHeight(x,z)));return b.digest('hex');}
function rays(x,z){
 scene.updateMatrixWorld(true);
 for(const [dx,dz] of [[.1,.2],[-4.7,3.1],[10.5,-9.2],[-7.2,-11.2]]){
  const X=x+dx,Z=z+dz,mesh=land.tiles.get('f:'+Math.floor(X/38)+':'+Math.floor(Z/38))?.root;
  if(!mesh)throw Error('missing physical near tile');
  const h=terrainHeight(X,Z),ray=new T.Raycaster(new T.Vector3(X,h+100,Z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(mesh)[0];assert(hit);assert(Math.abs(hit.point.y-h)<.003); // Float32 source position tolerance at Mars heights
 }
}
const run=(name,fn)=>{let old=land.horizon.group.children[0],prior=new Set([...land.tiles.values()].map(t=>t.root.geometry));let t=performance.now();fn();let ms=performance.now()-t;rows.push({name,ms,created:[...land.tiles.values()].filter(t=>!prior.has(t.root.geometry)).length,horizon:old!==land.horizon.group.children[0],tiles:land.tiles.size,hash:digest()});};
run('idle',()=>land.updateLOD(0,0,0));run('38m',()=>land.updateLOD(39,0,0));run('152m',()=>land.updateLOD(153,0,0));run('high',()=>land.updateLOD(153,0,120));run('high38m',()=>land.updateLOD(191,0,120));run('high152m',()=>land.updateLOD(305,0,120));run('back',()=>land.updateLOD(153,0,0));
const camera=new T.PerspectiveCamera(69,1.45,.08,35000);camera.position.set(153,30,0);camera.lookAt(153,0,100);camera.updateMatrixWorld(true);run('view',()=>land.updateView(camera));camera.lookAt(153,0,-100);camera.updateMatrixWorld(true);run('turn',()=>land.updateView(camera));
rays(153,0);
if(store){const rev=groundFrameRevision();run('MOLA16 retirement revision',()=>{store.dispose({terrainInactive:true});land.updateLOD(153,0,0);});if(groundFrameRevision()===rev)throw Error('missing source revision');}
run('source chart revision',()=>{activateGroundFrame(remote?frame(-66,179.9):frame(25,40));land.updateLOD(153,0,0);});rays(153,0);
console.log(JSON.stringify({remote,high,mola,rows},null,2));land.dispose();activateGroundFrame(null);
