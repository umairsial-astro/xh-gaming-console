import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {makeGroundFrame,activateGroundFrame,groundCoordinates,activeGroundCoordinates,groundOffset} from '../src/mars-ground-frame-v134.mjs';
import {beginGeodesic} from '../src/mars-geodesic-flight-v133.mjs';
import {galeLocalOffset} from '../src/gale-measured-terrain-v118.mjs';
import {chartHistoricalRecords,MARS_HISTORICAL_SITES} from '../src/mars-map-observables-v138.mjs';
import {HERITAGE_SITES,projectHeritage,exhibitActive} from '../src/mars-heritage-state-v136.mjs';
import {updateHeritage,releaseHeritage} from '../src/mars-heritage-art-v136.mjs';
import {terrainHeight,rawTerrain,ensureSurface} from '../src/surface-physics-core-mars-v118.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {createCTXStreamer,ctxTileAt,ctxMosaicUV,ctxMosaicBounds} from '../src/mars-ctx-stream-v129.mjs';
import {regionTile,selectMappedTerrainSource} from '../src/surface-art-mars-rigid-v122.mjs';
const frameAt=(lat,lon)=>makeGroundFrame(beginGeodesic(...galeLocalOffset(lat,lon)));
const deltaLon=(a,b)=>Math.abs(((a-b+180)%360+360)%360-180);
const closeGeo=(g,site)=>{assert(Math.abs(g.latitudeDeg-site.lat)<1e-7);assert(deltaLon(g.longitudeDeg,site.lon)<1e-7);};
const flush=()=>new Promise(r=>setImmediate(r));async function idle(s){for(let i=0;i<100&&s.pending;i++)await flush();assert(!s.pending,'stream still pending');}
test('all nine canonical historical labels round-trip through home, distant, dateline and near-polar tangent frames; rounded markers remain approximate',()=>{
 for(const frame of [null,frameAt(-4.5,138),frameAt(48,134),frameAt(0,179.9),frameAt(70,-120)]){
  activateGroundFrame(frame);const records=chartHistoricalRecords();assert.equal(records.length,9);assert.equal(records.filter(s=>s.approximate).length,4);assert.equal(chartHistoricalRecords({includeRounded:false}).length,5);for(const s of records){closeGeo(groundCoordinates(frame,s.x,s.z),s);assert.equal(s.lat,MARS_HISTORICAL_SITES.find(v=>v.id===s.id).lat);}
 }activateGroundFrame(null);
});
test('canonical optical geographic coverage and exact source terrain vertices, across active origin and LOD',()=>{
 const site={lat:-4.5,lon:140};const frames=[null,frameAt(-4.5,140.001),frameAt(-4.4,139.9)];let height=null;
 for(const frame of frames){activateGroundFrame(frame);const [x,z]=groundOffset(frame,site.lat,site.lon);closeGeo(activeGroundCoordinates(x,z),site);const h=rawTerrain(x,z);if(height===null)height=h;else assert(Math.abs(height-h)<1e-5);
 const ix=Math.floor(x/38),iz=Math.floor(z/38);assert.equal(selectMappedTerrainSource([ix*38,iz*38,(ix+1)*38,(iz+1)*38]),'atlas');
 for(const lod of [4,8,16]){const g=regionTile(ix,iz,lod,{mapped:'atlas',chunkLocal:true});const p=g.attributes.position;assert(Number.isFinite(p.getY(0)));assert(Math.abs(p.getY(0)-terrainHeight(ix*38,iz*38))<.001);g.dispose();}}
 activateGroundFrame(frameAt(0,179.95));assert.equal(selectMappedTerrainSource([-38,-38,38,38]),'global');activateGroundFrame(null);
});
test('CTX async outdated source is discarded; latest stationary location pumps after throttle; seam coordinates and failure retry',async()=>{
 let now=0,resolve,hold=new Promise(r=>resolve=r),block=true,fail=false;const ready=[],requests=[],status=[];
 const s=createCTXStreamer({now:()=>now,fetchImpl:async url=>{requests.push(url);if(block)await hold;if(fail)throw Error('network');return {ok:true,blob:async()=>url};},decode:async key=>({width:512,height:512,key,close(){}}),makeMosaic:async(images,center)=>({center,dispose(){}}),onReady:x=>ready.push(x.key),onStatus:x=>status.push(x)});
 s.update(10,179.99);assert(s.pending);s.update(-25,-100);block=false;resolve();await idle(s);assert.deepEqual(ready,[]);assert.equal(s.current,null);now=9000;s.update(-25,-100);await idle(s);const c=ctxTileAt(-25,-100);assert.equal(s.current.key,c.row+':'+c.column);assert.deepEqual(ready,[s.current.key]);const b=ctxMosaicBounds(ctxTileAt(0,179.99));assert(ctxMosaicUV(b,0,-179.99));assert.equal(ctxMosaicUV(b,0,-90),null);assert.equal(ctxMosaicUV(b,NaN,0),null);
 fail=true;now=18000;s.update(35,20);await idle(s);assert.match(status.at(-1),/unavailable/);fail=false;now=49001;s.update(35,20);await idle(s);assert.equal(s.current.key,ctxTileAt(35,20).row+':'+ctxTileAt(35,20).column);assert(s.stats().cache<=18);s.dispose();
});
test('actual NASA source exhibit pending load cannot attach at stale origin; next loaded model matches source coordinate and source-scale ground',async()=>{
 activateGroundFrame(null);const m=ensureSurface(makeMission()),world={m,scene:new T.Scene(),stage:{host:{dataset:{}}},disposed:false};let gateResolve,gate=new Promise(r=>gateResolve=r),block=true;
 globalThis.fetch=async (u,o)=>{if(block&&String(u).includes('Curiosity-VTAD'))await gate;return fetchLocal(u,o);};
 let site=projectHeritage(HERITAGE_SITES[0]);m.player.positionM=[site.x+10,terrainHeight(site.x+10,site.z),site.z];updateHeritage(world,terrainHeight);const stale=world._heritageModel,oldPending=stale.pending;assert(oldPending);
 activateGroundFrame(frameAt(-4.58,137.45));site=projectHeritage(HERITAGE_SITES[0]);m.player.positionM=[site.x+10,terrainHeight(site.x+10,site.z),site.z];block=false;updateHeritage(world,terrainHeight);const fresh=world._heritageModel;assert(fresh!==stale);gateResolve();await Promise.all([oldPending,fresh.pending]);assert(stale.disposed);assert.equal(stale.root,null);assert.equal(world.scene.children.length,1);assert.equal(fresh.root.userData.heritage.triangles,51305);closeGeo(activeGroundCoordinates(fresh.root.position.x,fresh.root.position.z),{lat:site.lat,lon:site.lon});assert.equal(fresh.root.position.y,terrainHeight(site.x,site.z));assert(exhibitActive(m));releaseHeritage(world);activateGroundFrame(null);globalThis.fetch=fetchLocal;
});
