import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {GEOLOGY_SITES,geologyBlocked,GEOLOGY_CATALOG} from '../src/astra-geology-layout-v117.mjs';
import {decodeGeology,installAstraGeology} from '../src/astra-geology-art-v117.mjs';
import {terrainHeight,SITES,ENV,ROVER,canMove,ensureSurface} from '../src/surface-physics-core-geology-v117.mjs';
import {habExternalBlocked} from '../src/astra-habitat-v110.mjs';
import {clearLanding} from '../src/flight-machinery-v117.mjs';
import {makeMission} from '../src/state-v096.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('source-derived indexed geometry keeps metre scale, UVs and normals',async()=>{
 for(const [id,cat] of Object.entries(GEOLOGY_CATALOG))for(const lod of ['high','low']){
  const d=(await import('../assets/geology/'+id+'-'+lod+'.mjs')).default,g=decodeGeology(d),s=g.boundingBox.getSize(new T.Vector3()).toArray(),orig=cat.lods.high.size;
  assert(g.attributes.uv.count===g.attributes.position.count&&g.attributes.normal.count===g.attributes.position.count);
  assert.equal(g.index.count,d.triangles*3);assert(d.triangles<=(lod==='high'?4200:420));
  assert(Math.max(...s.map((v,i)=>Math.abs(v-orig[i])))<(lod==='high'?.04:.21),id+' '+lod+' scale');
 }
});
test('regional authored outcrops keep base facilities, traverse region and landing clearance',()=>{
 assert.equal(ENV.extentM*2,1216);const m=ensureSurface(makeMission());
 for(const s of Object.values(SITES))assert(!geologyBlocked(s.x,s.z,s.r));
 for(const q of GEOLOGY_SITES){assert(!habExternalBlocked(SITES.hab,q.x,q.z,Math.max(q.rx,q.rz)+ROVER.radiusM));assert.equal(geologyBlocked(q.x,q.z),q.solid);
  if(q.solid){assert(!canMove(m,q.x,q.z));assert(!clearLanding(m,q.x,q.z));}
 }
 assert(!geologyBlocked(0,0,.3));
 // Existing saved state in a new obstacle can leave without becoming trapped.
 const q=GEOLOGY_SITES.find(x=>x.id==='caprock_wall');assert(!geologyBlocked(q.x+.1,q.z,.3,q.x,q.z));
});
test('runtime loads only nearby sites, follows actual ground and unloads remote assets',async()=>{
 const s=new T.Scene(),inst=installAstraGeology(s,terrainHeight,'high',true);await sleep(120);
 assert(inst.root.children.length>0);assert(inst.root.children.length<=18);assert(s.userData.astraGeology.triangles<=18*420);
 for(const mesh of inst.root.children.filter(m=>m.name.includes('caprock_wall'))){
  mesh.updateMatrixWorld(true);const p=mesh.geometry.attributes.position;
  let near=0;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld),clear=v.y-terrainHeight(v.x,v.z);if(Math.abs(clear)<.075)near++;}
  assert(near>2,'base must be physically supported');
 }
 const before=inst.root.children.map(m=>m.position.x);inst.update(348,78);await sleep(120);
 assert(inst.root.children.length>0);assert(inst.root.children.length<before.length);assert(inst.root.children.every(m=>m.position.x>230));
});
