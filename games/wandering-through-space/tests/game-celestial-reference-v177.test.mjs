import {test} from 'node:test';import {readFile} from 'node:fs/promises';import {prepareExtensionWorld,extendedMajorGame} from '../src/horizons-extension-cache-v207.mjs';import assert from 'node:assert/strict';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {newGameCelestialReference,SNAPSHOT_COVERAGE,EXTENSION_COVERAGE,DATED_EXTENSION_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';
import {gameBodyCenter,gameCelestialSource,gameSourceShortLabel,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {HORIZONS_REFERENCE,horizonsGameCenterKm} from '../src/solar-ephemeris-v176.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {startFlight,validFlight} from '../src/navigation-flight-v160.mjs';
import {watchSnapshot} from '../src/course-watch-v161.mjs';
import {spaceBodySample,createSpaceView} from '../src/space-view-v168.mjs';
import * as T from '../vendor/three/three.module.min.js';
const body=id=>BODIES.find(b=>b.id===id),epoch=Date.parse('2026-12-27T12:00:00Z'),later=HORIZONS_REFERENCE.endMs+90*864e5;
const priorFetch=globalThis.fetch;globalThis.fetch=async url=>new Response(await readFile(new URL(url)));try{await prepareExtensionWorld();}finally{globalThis.fetch=priorFetch;}
const storage={m:new Map,setItem(k,v){this.m.set(k,v);},getItem(k){return this.m.get(k)??null;}};
function near(a,b,tol=1e-7){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert(Math.abs(a[i]-b[i])<tol,`${a[i]} ≠ ${b[i]}`);}
test('new dated game snapshot matches exact source; unsupported moons use approximate parent-relative offset; cache expiry cannot jump centre',()=>{
 assert.equal(SNAPSHOT_COVERAGE.startMs,HORIZONS_REFERENCE.startMs);assert.equal(SNAPSHOT_COVERAGE.endMs,HORIZONS_REFERENCE.endMs);
 const m=makeMission(new Date(epoch).toISOString()),f=stationFlight(m);
 assert.equal(f.celestialReference.mode,'horizons-snapshot-v184-uranian');assert.equal(f.celestialReference.epochMs,epoch);
 for(const id of HORIZONS_REFERENCE.ids){const expected=horizonsGameCenterKm(id,epoch);assert.deepEqual(gameBodyCenter(f,id,epoch),expected);assert.deepEqual(gameBodyCenter(f,id,later),expected);assert.equal(gameCelestialSource(f,id).bodySource,'dated-horizons');}
 const approxMimas=positionKm('mimas',epoch),oldSaturn=positionKm('saturn',epoch),newSaturn=gameBodyCenter(f,'saturn',epoch);
 near(gameBodyCenter(f,'mimas',epoch),approxMimas.map((x,i)=>x-oldSaturn[i]+newSaturn[i]));
 assert.equal(gameCelestialSource(f,'mimas').bodySource,'approximate');assert.match(gameCelestialSource(f,'mimas').label,/Approximate/);
 const copy=gameBodyCenter(f,'mars');copy[0]=99;assert.notEqual(gameBodyCenter(f,'mars')[0],99);
 // Actual game start is station-kept at its chosen reference, not old catalogue.
 near(f.position,gameBodyCenter(f,'mars').map((x,i)=>x+f.offset[i]));assert(validFlight(f,body));
 m.phase='space';const before=JSON.stringify(f);assert(saveSlot(storage,1,m).ok);const restored=loadSlot(storage,1).mission;assert.equal(JSON.stringify(restored.astraNavigation),before);assert.equal(stationFlight(restored),restored.astraNavigation);assert.deepEqual(gameBodyCenter(restored.astraNavigation,'mars',later),gameBodyCenter(f,'mars',epoch));
});
test('old save valid active course and legacy dynamic game catalogue remain byte-identical, existing legacy/approximate snapshot preserved; new outside-range chooses nearest dated source',()=>{
 const legacy=makeMission(new Date(epoch).toISOString());delete legacy.celestialReference;
 const f=startFlight(body('mars'),positionKm('mars',epoch));f.lock=null;f.target='earth';f.speed=100;f.warp=1;f.route={start:f.position.slice(),approach:[0,0,100],t:1,duration:100};f.phase='Cruise';legacy.astraNavigation=f;
 assert(validFlight(f,body));const before=JSON.stringify(f);assert.equal(stationFlight(legacy),f);assert.equal(JSON.stringify(f),before);
 assert.deepEqual(gameBodyCenter(f,'earth',epoch),positionKm('earth',epoch));assert.deepEqual(gameBodyCenter(f,'earth',later),positionKm('earth',later));assert.match(gameCelestialSource(f,'earth').label,/Legacy approximate/);
 // Even if a mission has a new game reference, already valid navigation without
 // that reference is never silently converted by stationFlight.
 legacy.celestialReference=newGameCelestialReference(epoch);assert.equal(stationFlight(legacy),f);assert.equal(JSON.stringify(f),before);
 // An already-saved approximate game must not change modes or centres.
 const oldApprox=makeMission(new Date(later).toISOString());oldApprox.celestialReference={mode:'approximate-snapshot-v177',epochMs:later};const saved=stationFlight(oldApprox),savedJson=JSON.stringify(saved);assert.equal(saved.celestialReference.mode,'approximate-snapshot-v177');assert.deepEqual(gameBodyCenter(saved,'mars',epoch),positionKm('mars',later));assert.match(gameCelestialSource(saved,'mars').label,/outside dated coverage/);assert.equal(stationFlight(oldApprox),saved);assert.equal(JSON.stringify(saved),savedJson);
 const outside=makeMission(new Date(later).toISOString()),fallback=stationFlight(outside);assert.equal(fallback.celestialReference.mode,DATED_EXTENSION_SNAPSHOT);assert.equal(fallback.celestialReference.epochMs,EXTENSION_COVERAGE.endMs);assert.equal(fallback.celestialReference.requestedEpochMs,later);assert.equal(outside.createdAt,new Date(later).toISOString());assert.deepEqual(gameBodyCenter(fallback,'mars',epoch),extendedMajorGame('mars',EXTENSION_COVERAGE.endMs));assert.match(gameCelestialSource(fallback,'mars').label,/Historical.*outside source coverage/);
});
test('real camera angular samples and radar use identical chosen perceived game centres and preserve distances across camera changes',()=>{
 const m=makeMission(new Date(later).toISOString()),f=stationFlight(m),lookup=(id,ms)=>gameBodyCenter(f,id,ms);
 const radar=watchSnapshot(f,later);assert(radar);const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,500);scene.add(camera);
 const view=createSpaceView({scene,camera,software:true,bodyIds:['earth','moon','mars','jupiter'],lookup,loadDefaults:false,fetchImpl:async()=>new Response('',{status:404})});
 try{
  const samples=view.update({observerKm:f.position,unixMs:later,orientation:new T.Quaternion(),starVisibility:0});
  const turned=view.update({observerKm:f.position,unixMs:later,orientation:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.2),starVisibility:0});
  for(const a of samples){const row=radar.rows.find(r=>r.body.id===a.id),other=turned.find(s=>s.id===a.id),direct=spaceBodySample(a.id,f.position,epoch,lookup);assert(row);assert(Math.abs(row.range-a.rangeKm)<1e-7);assert.equal(a.rangeKm,other.rangeKm);assert.deepEqual(a.position,direct.position);assert.equal(a.angularRadiusRad,direct.angularRadiusRad);}
  assert.deepEqual(scene.userData.spaceObserverKm,f.position);
 }finally{view.dispose();}
});

test('exact inclusive coverage bounds and nearest outside epoch; no source jump across future time, metadata preserved on save',()=>{
 const {startMs,endMs}=SNAPSHOT_COVERAGE;
 for(const requested of [startMs-1,startMs,startMs+1,endMs-1,endMs,endMs+1,later]){
  const ext=requested>endMs,coverage=ext?EXTENSION_COVERAGE:SNAPSHOT_COVERAGE,clamped=requested<coverage.startMs||requested>coverage.endMs,selected=Math.max(coverage.startMs,Math.min(coverage.endMs,requested)),ref=newGameCelestialReference(requested);
  assert.equal(ref.mode,ext?DATED_EXTENSION_SNAPSHOT:'horizons-snapshot-v184-uranian');assert.equal(ref.epochMs,selected);assert.equal(ref.coverageClamped===true,clamped);assert.equal(ref.requestedEpochMs,clamped?requested:undefined);
  const m=makeMission(new Date(requested).toISOString()),f=stationFlight(m),source=gameCelestialSource(f,'mars');
  assert.equal(m.createdAt,new Date(requested).toISOString());assert.equal(source.epochUTC,new Date(selected).toISOString());assert.equal(source.requestedEpochUTC,clamped?m.createdAt:undefined);assert.equal(gameSourceShortLabel(f,'mars'),clamped?'JPL HISTORICAL':'JPL SNAPSHOT');
  for(const id of HORIZONS_REFERENCE.ids)assert.deepEqual(gameBodyCenter(f,id,later+864e5),ext?extendedMajorGame(id,selected):horizonsGameCenterKm(id,selected));
  assert.equal(gameCelestialSource(f,'mimas').bodySource,'approximate');assert.match(gameCelestialSource(f,'mimas').label,/Approximate/);
  m.phase='space';const raw=JSON.stringify(f);assert(saveSlot(storage,2,m,{overwrite:true}).ok);const restored=loadSlot(storage,2).mission;assert.equal(JSON.stringify(restored.astraNavigation),raw);assert.equal(stationFlight(restored),restored.astraNavigation);
 }
 assert.equal(newGameCelestialReference(NaN),null);assert.equal(newGameCelestialReference(1e20),null);
});
