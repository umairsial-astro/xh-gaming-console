import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {frameLocalGroundHandoff,groundHandoffOpacity,releaseLocalGroundHandoff} from '../src/mars-local-handoff-v124.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {isLocalSpace} from '../src/local-space-state-v105.mjs';
function signature(land){
 const hash=createHash('sha256');let triangles=0;
 for(const [key,t]of [...land.tiles].sort(([a],[b])=>a.localeCompare(b))){
  hash.update(key+JSON.stringify([t.root.position.toArray(),t.res,t.size,t.mapped]));
  const g=t.root.geometry;for(const [k,a]of Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b))){hash.update(k);hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}
  hash.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));triangles+=g.index.count/3;
 }
 return {count:land.tiles.size,triangles,hash:hash.digest('hex'),children:land.ground.children.length};
}
test('fresh actual Astra initialized mission uses explicit carrier-only dormant ground; original story stays eager',()=>{
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);
 assert.equal(m.startMode,'astra-bridge');assert(isLocalSpace(m));assert(m.carrierVisit);const saved=JSON.parse(JSON.stringify(m));assert(isLocalSpace(saved));assert(saved.carrierVisit);const savedBefore=JSON.stringify(saved);
 assert.equal(isLocalSpace(makeMission()),false);
 const core=readFileSync(new URL('../src/surface-world-core-mars-v125.mjs',import.meta.url),'utf8');assert.match(core,/deferUntilGround:isLocalSpace\(this\.m\)&&!!this\.m\.carrierVisit/);
 assert.match(core,/required.push\(ship.userData.materialsReady/);assert.match(core,/if\(browser&&!this._deferredMarsRover\)required.push\(this.loadCurrentMarsRover\(\)\)/);
 const scene=new T.Scene(),land=buildLandscape(scene,'medium',true,{deferUntilGround:true});assert.equal(land.ground.parent,scene);assert.equal(land.tiles.size,0);assert.equal(land.ground.children.length,0);assert.equal(scene.children.length,1);assert.equal(scene.userData.terrainViewUpdate,undefined);
 const camera=new T.PerspectiveCamera();assert.equal(land.updateView(camera),false);assert.equal(land.tiles.size,0);land.dispose();land.updateLOD(0,0);assert.equal(land.tiles.size,0);assert.equal(JSON.stringify(saved),savedBefore);
});
test('deferred actual Mars ground materializes exact terrain geometry on real manual approach before local handoff opacity begins',()=>{
 const eagerScene=new T.Scene();
 const start=performance.now(),eager=buildLandscape(eagerScene,'medium',true),end=performance.now();
 // For the actual candidate branch, no ground load until the same 1000m trigger used by manual source camera.
 // Construct candidate separately to compare against eager original.
 const scene=new T.Scene(),t0=performance.now(),candidate=buildLandscape(scene,'medium',true,{deferUntilGround:true}),t1=performance.now();
 assert.equal(candidate.ground.children.length,0);assert.equal(candidate.ground.parent,scene);assert.equal(groundHandoffOpacity(999),0);
 // Existing source manual continuity calls updateLOD below 1000 first, before any possible local ground visibility.
 const manual=readFileSync(new URL('../src/surface-world-manual-continuity-v124.mjs',import.meta.url),'utf8');assert.match(manual,/groundClearanceM<1000\)this\.landscape\.updateLOD/);
 const identity=candidate.ground;
 for(const [x,z,a]of [[0,0,999],[0,0,650],[20,30,169],[20,30,0]]){
  eager.updateLOD(x,z,a);candidate.updateLOD(x,z,a);
  assert.equal(candidate.ground,identity);assert.deepEqual(signature(candidate),signature(eager));assert.equal(candidate.horizon.group.children.length,eager.horizon.group.children.length);
  if(a===650){const v={scene:new T.Scene()},r={};frameLocalGroundHandoff(v,r,candidate.ground,new T.Vector3(),a);assert(r.handoff?.root.children.length>0);releaseLocalGroundHandoff(r);}
 }
 console.log('eager startup ms',Math.round(end-start),'lazy startup ms',Math.round((t1-t0)*1000)/1000,'final',JSON.stringify(signature(candidate)));
 eager.dispose();candidate.dispose();assert.equal(scene.userData.terrainViewUpdate,undefined);
});

test('orbital ground sends no texture requests and allocates no terrain bytes; source requests begin only at legitimate ground demand',async()=>{
 const paths=[],old=T.TextureLoader.prototype.load,oldImage=globalThis.Image;
 globalThis.Image=class{};T.TextureLoader.prototype.load=function(url,onload,onprogress,onerror){paths.push(String(url));queueMicrotask(()=>onerror?.(Error('fixture transport intentionally isolated')));return new T.Texture();};
 try{
  const scene=new T.Scene(),lazy=buildLandscape(scene,'medium',true,{deferUntilGround:true});await new Promise(r=>setImmediate(r));
  assert.deepEqual(paths,[]);assert.equal(lazy.tiles.size,0);assert.equal(lazy.ground.children.length,0);
  const oldTime=performance.now();lazy.updateLOD(0,0,999);const elapsed=performance.now()-oldTime;await new Promise(r=>setImmediate(r));
  assert(paths.some(x=>x.includes('gale-ctx-regional.webp')),paths.join('\n'));
  const geometryBytes=[...lazy.tiles.values()].reduce((b,t)=>b+Object.values(t.root.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0)+t.root.geometry.index.array.byteLength,0);
  assert(geometryBytes>0);console.log('first ground source requests',paths.length,new Set(paths.map(x=>x.split('/').at(-1))), 'regional geometry bytes',geometryBytes,'materialize ms',Math.round(elapsed));
  lazy.dispose();
 }finally{T.TextureLoader.prototype.load=old;globalThis.Image=oldImage;}
});
