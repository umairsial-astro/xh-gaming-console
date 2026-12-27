import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView,SPACE_BODY_IDS} from '../src/space-view-v168.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {DATED_URANIAN_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule} from '../src/planetary-assets-v168.mjs';
const epoch=Date.parse('2026-12-27T12:00:00Z'),owner={celestialReference:{mode:DATED_URANIAN_SNAPSHOT,epochMs:epoch}},lookup=(id,ms)=>gameBodyCenter(owner,id,ms),center=lookup('mars',epoch),sun=lookup('sol',epoch),toSun=new T.Vector3(...sun).sub(new T.Vector3(...center)).normalize(),observer=center.map((x,i)=>x+toSun.getComponent(i)*9000),towards=toSun.clone().negate();
const tick=()=>new Promise(r=>setImmediate(r));
function loader({failOnce=[]}={}){
 const pending=[],requested=[],disposed=[],textures=[];
 return {pending,requested,disposed,textures,load(url,ok,_,fail){const path=String(url).split('/assets/').at(-1);requested.push(path);const t=new T.Texture({width:path.includes('rings-cassini')?4096:2048,height:path.includes('rings-cassini')?4:1024});t.userData.sourceURL=url;t.addEventListener('dispose',()=>disposed.push(t));textures.push(t);pending.push(()=>{if(failOnce.includes(path)){failOnce.splice(failOnce.indexOf(path),1);fail(new Error('offline fixture'));}else ok(t);});return t;},async settle(){while(pending.length)pending.shift()();await tick();}};
}
const profiles={};for(const id of PLANET_ASSET_IDS){const {profile:p}=await loadPlanetModule(id);profiles[id]={map:p.globeTextureUrl,cloudMap:id==='venus'?undefined:p.cloudTextureUrl,ringMap:p.ringTextureUrl,profile:p,cloudOpacity:.65,cloudWindMps:id==='earth'?12:id==='mars'?20:0,source:p.provenance||p.sources};}
profiles.sol={map:'file:///assets/astronomy/sun-v164.webp'};
function make({software=true,streaming=true,bodyIds=SPACE_BODY_IDS,textureLoader=loader()}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1.5,.045,700);camera.lookAt(towards);camera.updateMatrixWorld(true);const v=createSpaceView({scene,camera,software,bodyIds,lookup,loadDefaults:false,streamingAssets:streaming,textureLoader,fetchImpl:async()=>{throw Error('offline stars fixture');}});return {scene,camera,v,l:textureLoader,update(t=0,selected='mars',origin=observer){const samples=v.update({observerKm:origin,unixMs:epoch,selectedBodyId:selected,assetNowMs:t,starVisibility:0});scene.updateMatrixWorld(true);return samples;}};
}
function names(rows){return rows.map(x=>x.id);}
function globe(s,id){return s.v.group.children.find(o=>o.name.toLowerCase()===id+' / cpu orbital view')?.userData.globe;}
function sampleCore(s){return [s.position,s.direction,s.rangeKm,s.angularRadiusRad,s.illuminatedFraction,s.visualEquatorialRadiusKm,s.visualPolarRadiusKm];}
test('native source URLs deferred, selected Mars first, exact geometry/pose and authored source texture; concurrent body jobs bounded',async()=>{
 const s=make();try{
  await s.v.setPlanetAssets(profiles);assert.equal(s.l.requested.length,0);
  const original=s.update(0);const inv=s.v.streamInventory();assert(inv.pending<=2);assert.equal(s.l.requested[0], 'planetary/mars/mars-color-2k.jpg');assert(!s.l.requested.some(x=>x.startsWith('astronomy/')&&x!=='astronomy/sun-v164.webp'));
  await s.l.settle();const current=s.update(100);await s.l.settle();
  for(const a of original){const b=current.find(x=>x.id===a.id);assert.deepEqual(sampleCore(a),sampleCore(b));}
  const map=globe(s,'mars').material.map;assert(map);assert.equal(map.userData.sourceURL,profiles.mars.map);assert.equal(map.image.width,2048);assert.equal(map.image.height,1024);assert(s.v.streamInventory().resident.includes('mars'));
  assert(s.l.requested.length<13,JSON.stringify(s.l.requested));assert(s.v.streamInventory().ownedDecodedBytes>=8*1024**2);
  const n=s.l.requested.length;s.v.update({observerKm:observer,unixMs:epoch,selectedBodyId:'mars',assetNowMs:200,starVisibility:0});await s.l.settle();const unique=new Set(s.l.requested);assert.equal(unique.size,s.l.requested.length,'no duplicate URL while resident');assert(s.l.requested.length>=n);
 }finally{s.v.dispose();}
});
test('hysteresis, selected preview pin, exact return source, no stale pending or disposed texture',async()=>{
 const s=make({bodyIds:['mars','earth']});try{
  await s.v.setPlanetAssets(profiles);s.update(0);await s.l.settle();const old=globe(s,'mars').material.map;assert(old);
  const earth=lookup('earth',epoch),look=new T.Vector3(...earth).sub(new T.Vector3(...observer)).normalize();s.camera.lookAt(look);s.camera.updateMatrixWorld(true);s.update(5000,'earth');await s.l.settle();assert.equal(globe(s,'mars').material.map,old,'20s hysteresis');
  const earthObserver=earth.map((x,i)=>x+toSun.getComponent(i)*9000),awayFromMars=new T.Vector3(...center).sub(new T.Vector3(...earthObserver)).normalize().negate();s.camera.lookAt(awayFromMars);s.camera.updateMatrixWorld(true);s.update(26000,'earth',earthObserver);await s.l.settle();assert.equal(globe(s,'mars').material.map,null);assert(s.l.disposed.includes(old),'unseen source disposed');assert(globe(s,'earth').material.map);
  s.camera.lookAt(towards);s.camera.updateMatrixWorld(true);s.update(27000,'mars');assert.equal(s.v.streamInventory().loading.includes('mars'),true);s.v.releaseStreamTextures();await s.l.settle();assert.equal(globe(s,'mars').material.map,null);assert.equal(s.v.streamInventory().ownedTextureCount,0);
  s.update(28000,'mars');await s.l.settle();assert.equal(globe(s,'mars').material.map.userData.sourceURL,profiles.mars.map);assert.notEqual(globe(s,'mars').material.map,old);
 }finally{s.v.dispose();}
});
test('failed asset retries bounded; shared URL not disposed until last resident; dispose during inflight',async()=>{
 const path='planetary/mars/mars-color-2k.jpg',s=make({bodyIds:['mars','earth'],textureLoader:loader({failOnce:[path]})});try{
  await s.v.setPlanetAssets(profiles);s.update(0);await s.l.settle();assert(s.v.streamInventory().retry.includes('mars'));const n=s.l.requested.length;s.update(1000);await s.l.settle();assert.equal(s.l.requested.filter(x=>x===path).length,1);s.update(16000);await s.l.settle();assert.equal(s.l.requested.filter(x=>x===path).length,2);assert(globe(s,'mars').material.map);
  const shared='file:///assets/shared-source.jpg';await s.v.setPlanetAssets({mars:{map:shared},earth:{map:shared}});s.update(17000,'mars');await s.l.settle();s.update(17100,'earth');await s.l.settle();assert.equal(s.l.requested.filter(x=>x==='shared-source.jpg').length,1);const a=globe(s,'mars').material.map;assert.equal(a,globe(s,'earth').material.map);
  await s.v.setPlanetAssets({mars:{map:'file:///assets/another.jpg'}});await tick();assert(!s.l.disposed.includes(a),'shared texture remains resident in other body');s.update(18000,'mars');await s.l.settle();s.v.releaseStreamTextures();await tick();assert(s.l.disposed.includes(a));assert.equal(s.v.streamInventory().ownedTextureCount,0);
  s.update(19000,'mars');s.v.dispose();await s.l.settle();assert.equal(s.v.streamInventory().ownedTextureCount,0);assert.equal(s.l.disposed.length,s.l.textures.length);
 }finally{s.v.dispose();}
});
test('GPU and eager API keep exact source texture and ring metadata',async()=>{
 const s=make({software:false,streaming:true,bodyIds:['saturn']});try{await s.v.setPlanetAssets(profiles);s.update(0,'saturn');await s.l.settle();const u=s.v.group.children.find(o=>o.name==='Saturn / real angular disk').material.uniforms;assert.equal(u.uHasMap.value,1);assert.equal(u.uHasRingMap.value,1);assert.equal(u.uRingMap.value.image.width,4096);assert.equal(u.uRingMap.value.userData.orbitalBilinear,true);assert(u.uRingCount.value>0);}finally{s.v.dispose();}
 const e=make({streaming:false,bodyIds:['mars']});try{const p=e.v.setPlanetAssets(profiles);assert.equal(e.l.requested.length,1);await e.l.settle();await p;assert(globe(e,'mars').material.map);}finally{e.v.dispose();}
});

test('actual station frame routes selected preview demand and suspends inactive sky without changing navigation or camera',async()=>{
 const {frameStationWorld,releaseStationWorld,stationFlight}=await import('../src/station-world-v168.mjs');
 const {makeMission}=await import('../src/state-mars-v119.mjs');
 const m=makeMission(new Date(epoch).toISOString());m.carrierVisit={mode:'carrier'};const f=stationFlight(m),plan=JSON.stringify(f);
 const a=new T.Scene(),b=new T.Scene(),camera=new T.PerspectiveCamera(69,480/330,.045,700),deck=new T.Group();deck.userData.stationV168={};
 a.add(deck);camera.lookAt(1,0,0);camera.updateMatrixWorld(true);const pose=camera.quaternion.toArray(),q=loader();let active=a,time=epoch;
 const savedDate=Date.now,oldLoad=T.TextureLoader.prototype.load,oldDocument=globalThis.document,oldFetch=globalThis.fetch;
 const w={m,camera,settings:{quality:'low'},software:true,_carrierView:{deck},activeScene:()=>active,activeAstra:()=>false,stage:{host:{dataset:{}}}};
 Date.now=()=>time;globalThis.document={};globalThis.fetch=async()=>new Response('',{status:404});T.TextureLoader.prototype.load=function(...args){return q.load(...args);};
 try{
  const frame=async()=>{frameStationWorld(w);await tick();await q.settle();};
  // Profile module imports and request gate cross real asynchronous promises.
  for(let i=0;i<15;i++){time+=100;await frame();}
  const av=w._stationSkyViews.get(a);assert(av.streamInventory().resident.includes('mars'));assert(q.requested.includes('planetary/mars/mars-color-2k.jpg'));assert(!q.requested.includes('mars-globe/Mars-optical-high.webp'));
  w._stationViewTarget='venus';for(let i=0;i<6;i++){time+=100;await frame();}assert(av.streamInventory().resident.includes('venus'));assert.equal(JSON.stringify(f),plan);assert.deepEqual(camera.quaternion.toArray(),pose);
  active=b;for(let i=0;i<15;i++){time+=100;await frame();}const bv=w._stationSkyViews.get(b);assert(bv.streamInventory().resident.includes('venus'));assert(av.streamInventory().ownedDecodedBytes>0,'short transition preserves source');
  time+=9000;await frame();assert.equal(av.streamInventory().ownedDecodedBytes,0);assert.equal(av.streamSuspended,true);assert(bv.streamInventory().ownedDecodedBytes>0);
  w.planetSurface={active:true};time+=9000;await frame();assert.equal(bv.streamInventory().ownedDecodedBytes,0,'actual inactive surface view releases space textures without moving mission');
  w.planetSurface=null;active=a;for(let i=0;i<8;i++){time+=100;await frame();}assert(av.streamInventory().resident.includes('venus'));assert.equal(JSON.stringify(f),plan);assert.deepEqual(camera.quaternion.toArray(),pose);
  releaseStationWorld(w);await tick();assert.equal(w._stationViewTarget,undefined);assert.equal(w._stationSkyViews.size,0);assert.equal(w.stage.host.dataset.stationPlanetTextures,undefined);assert.equal(av.streamInventory().ownedDecodedBytes,0);assert.equal(bv.streamInventory().ownedDecodedBytes,0);
 }finally{releaseStationWorld(w);Date.now=savedDate;T.TextureLoader.prototype.load=oldLoad;globalThis.document=oldDocument;globalThis.fetch=oldFetch;}
});
