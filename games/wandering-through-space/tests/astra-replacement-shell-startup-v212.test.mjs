import '../qa/node-gltf-shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes,ensureAstraSection} from '../src/astra-original-carrier-v116.mjs';
import {installStationDesign} from '../src/station-design-v168.mjs';
import {setAstraOuterDoors,OUTER_BAY_NAME} from '../src/astra-outer-door-art-v158.mjs';
import sourceURI from '../assets/carrier/astra-original-surface-v105.mjs';
const oldFetch=globalThis.fetch;globalThis.fetch=async u=>{const url=new URL(u);assert.equal(url.protocol,'file:');return new Response(await fs.readFile(url));};
const imports=[];const hook=registerHooks({resolve(specifier,context,nextResolve){imports.push(specifier);return nextResolve(specifier,context);}});
function hash(x){return createHash('sha256').update(Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex')}
function mat(m){return [m.name,m.color?.toArray(),m.emissive?.toArray(),m.roughness,m.metalness,m.emissiveIntensity,m.side,m.opacity,m.transparent,m.depthWrite,m.userData,m.map?.image?.src||null]}
function sig(root){const rows=[];root.traverse(o=>{if(o.isMesh){const g=o.geometry;rows.push([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.castShadow,o.receiveShadow,Object.entries(g.attributes).map(([name,v])=>[name,v.count,hash(v.array)]),g.index&&hash(g.index.array),Array.isArray(o.material)?o.material.map(mat):mat(o.material)]);}});return rows}
const oldGeometry=specifier=>/astra-(?:original-(?:low|high)-shell-v105|armor-(?:low|high)-v157)\.mjs/.test(specifier);
test('replacement-only native source full deck parity in both quality LODs; discarded imports absent',async()=>{
 for(const software of [true,false]){
  imports.length=0;
  const c=await loadAstraCarrierDeck({software,replacementShell:true});
  assert(!imports.some(oldGeometry),JSON.stringify(imports.filter(oldGeometry)));
  imports.length=0;
  const b=await loadAstraCarrierDeck({software,replacementShell:false});
  assert.equal(imports.filter(oldGeometry).length,2);
  await installStationDesign(b);
  try{
   assert.equal(c.userData.astra.triangles,b.userData.astra.triangles);
   assert.deepEqual(astraCollisionBoxes(c),astraCollisionBoxes(b));
   for(const id of b.userData.astra.loaded.keys())assert.deepEqual(sig(b.userData.astra.loaded.get(id)),sig(c.userData.astra.loaded.get(id)),id);
   assert(!c.userData.astra.originalMaterialCache.has('AstraNavLampGreen'));
   assert(!c.userData.astra.originalMaterialCache.has('Astra retrofit titanium'));
   const rays=new T.Raycaster();let rayCount=0;
   for(const p of [0,.1,.5,.9,1]){
    const st={outerDoorProgress:{dock:p,garage:p}};setAstraOuterDoors(b,st);setAstraOuterDoors(c,st);b.updateMatrixWorld(true);c.updateMatrixWorld(true);
    const x=b.getObjectByName(OUTER_BAY_NAME),y=c.getObjectByName(OUTER_BAY_NAME);
    assert.deepEqual(x.children.map(o=>o.position.toArray()),y.children.map(o=>o.position.toArray()));
    for(const z of [-5.65,-4,-2,0,2,4,5.65,6.35,7.5,8.6,10,10.9])for(const v of [.05,.5,1.01,1.74,2.5,2.98,3.48,4.6,5.23,6.85]){
     rays.set(new T.Vector3(-42,v,z),new T.Vector3(1,0,0));rays.near=.002;rays.far=9;const d=q=>rays.intersectObject(q,true).map(k=>k.distance);assert.deepEqual(d(x),d(y));rayCount++;
    }
   }
   assert.equal(rayCount,600);console.log(software?'low':'high','exact full replacement triangles',c.userData.astra.triangles,'actual shutter rays',rayCount);
  }finally{disposeAstraCarrierDeck(b);disposeAstraCarrierDeck(c);}
 }
});
test('replacement asset request failure is explicit, original discarded geometry not loaded, retry uses actual replacement',async()=>{
 const fileFetch=globalThis.fetch;let attempted=0,disposed=0;
 const dispose=T.BufferGeometry.prototype.dispose;T.BufferGeometry.prototype.dispose=function(){disposed++;return dispose.call(this);};
 globalThis.fetch=async u=>{if(String(u).includes('station-shell-low.glb')&&attempted++===0)return new Response('',{status:503});return fileFetch(u);};
 imports.length=0;
 try{
  await assert.rejects(loadAstraCarrierDeck({software:true,replacementShell:true}),/Model unavailable: 503/);
  assert(disposed>0);assert(!imports.some(oldGeometry));
  const deck=await loadAstraCarrierDeck({software:true,replacementShell:true});
  assert(deck.userData.stationV168?.hull);
  // Owner-approved original B and C component partitions, and new cosmetic wings,
  // change the source render count, not the startup/retry or collision contract.
  const source=deck.getObjectByName('XH_Supplied_Hull_White_Metal'),art=deck.getObjectByName('Astra decorative matched wing shells');assert(source&&art);
  const sourceParts=['Mesh','Mesh_1'].map(n=>source.getObjectByName(n).geometry);
  assert.equal(sourceParts.reduce((n,g)=>n+g.userData.stationDishHideV219.count,0),56);
  assert.equal(sourceParts.reduce((n,g)=>n+g.userData.stationSideHideV220.count,0),1255);
  let artTriangles=0;art.traverse(o=>{if(o.isMesh)artTriangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
  assert.equal(artTriangles,4488);assert.equal(source.visible,false,'whole original saucer visual must remain hidden');
  const enclosure=deck.getObjectByName('Astra continuous crew enclosure visual');assert(enclosure);
  let enclosureTriangles=0;enclosure.traverse(o=>{if(o.isMesh)enclosureTriangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
  assert.equal(enclosureTriangles,920);for(const name of ['XH_Crew_Pressure_Module','XH_Raised_Crew_Hall'])assert.equal(deck.getObjectByName(name).visible,false);
  // New visible fairing 920 tris; existing decorative rail/light and seam ribbons
  // are re-tessellated rather than duplicating the room or original hull.
  const ribbons=[];deck.traverse(o=>{if(o.isMesh&&/^XH_(?:Crew_(?:Silver_Outer_Rail|White_Outer_Light)|Pressure_Roof_Seam)/.test(o.name))ribbons.push([o.name,o.geometry.index.count/3]);});
  assert.equal(ribbons.filter(([n])=>n.includes('Outer')).length,4);assert(ribbons.filter(([n])=>n.includes('Outer')).every(([,t])=>t===144));
  assert.equal(ribbons.filter(([n])=>n.includes('Roof_Seam')).length,6);assert(ribbons.filter(([n])=>n.includes('Roof_Seam')).every(([,t])=>t===64));
  const tri=root=>{let n=0;root.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});return n;};
  const retained=deck.getObjectByName('Astra exact retained source forebody'),compact=deck.getObjectByName('Astra compact central lower visual enclosure');assert(retained&&compact);assert.equal(tri(retained),320);assert.equal(tri(compact),542+170);
  const rear=deck.getObjectByName('Astra continuous aft bay surround'),lights=deck.getObjectByName('Astra source-mounted decorative light tubes and marker rings');assert(rear&&lights);assert.equal(tri(rear),170);assert.equal(tri(lights),1424);assert.equal(deck.userData.astra.triangles,121731-56-1255+4488+920+(4*144-2*108-2*12)+(6*64-6*12)+320+542+170+1424+4*(164-108));assert(!imports.some(oldGeometry));
  disposeAstraCarrierDeck(deck);
 }finally{globalThis.fetch=fileFetch;T.BufferGeometry.prototype.dispose=dispose;}
});
test('six actual source shutter finishes preserve shared delayed source texture ownership and disposal',async()=>{
 const names=['AstraArmor','AstraCaution','AstraGraphite','AstraShadow','AstraTitanium','AstraWhiteLamp'],textured=new Set(['AstraArmor','AstraGraphite','AstraShadow','AstraTitanium']);
 assert(sourceURI.startsWith('data:image/'));assert.equal(sourceURI.length,21111);
 for(const software of [true,false]){
  const recs=[];
  for(const replacementShell of [false,true]){
   const deck=await loadAstraCarrierDeck({software,sections:[],replacementShell:false});
   const s=deck.userData.astra;s.replacementShell=replacementShell;
   const texture=new T.Texture({src:sourceURI});let release,disposed=0;
   texture.addEventListener('dispose',()=>disposed++);s.originalMap=new Promise(r=>release=r);
   await ensureAstraSection(deck,'shell');
   const mats=names.map(n=>s.originalMaterialCache.get(n));assert(mats.every(m=>m?.map==null));
   release(texture);await s.originalMap;await Promise.resolve();
   for(const m of mats)assert.equal(m.map,textured.has(m.name)?texture:null);
   const disposeCounts=new Map();for(const m of mats)m.addEventListener('dispose',()=>disposeCounts.set(m.name,(disposeCounts.get(m.name)||0)+1));
   recs.push({deck,mats:JSON.stringify(mats.map(mat)),finish(){disposeAstraCarrierDeck(deck);return Promise.resolve().then(()=>{assert.equal(disposed,1);for(const n of names)assert.equal(disposeCounts.get(n),1);});}});
  }
  assert.equal(recs[0].mats,recs[1].mats);
  await recs[0].finish();await recs[1].finish();
 }
 hook.deregister();globalThis.fetch=oldFetch;
});
