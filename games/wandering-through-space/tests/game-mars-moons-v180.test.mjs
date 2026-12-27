import {test} from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {DATED_SNAPSHOT,DATED_MARS_MOONS_SNAPSHOT,APPROX_SNAPSHOT,SNAPSHOT_COVERAGE} from '../src/game-celestial-reference-mode-v177.mjs';import {gameBodyCenter,gameCelestialSource,gameHasDatedMarsMoons} from '../src/game-celestial-reference-v177.mjs';import {marsMoonRelativeGameKm,MARS_MOON_REFERENCE} from '../src/mars-moon-ephemeris-v180.mjs';import {horizonsGameCenterKm,HORIZONS_REFERENCE} from '../src/solar-ephemeris-v176.mjs';import {positionKm,BODIES} from '../src/cosmos-data-v160.mjs';import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';import {watchSnapshot} from '../src/course-watch-v161.mjs';import {startFlight,validFlight} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-27T12:00:00Z'),future=SNAPSHOT_COVERAGE.endMs+90*86400000,body=id=>BODIES.find(b=>b.id===id),delta=(a,b)=>a.map((x,i)=>x-b[i]),near=(a,b)=>assert(Math.hypot(...delta(a,b))<1e-6);
const store={data:new Map(),getItem(k){return this.data.get(k)??null;},setItem(k,v){this.data.set(k,v);}};
test('v180 existing reference mode exact parent-relative source; all old primary body source centers unchanged and cutoff preserved',()=>{
 for(const requested of [SNAPSHOT_COVERAGE.startMs-1,epoch,SNAPSHOT_COVERAGE.endMs,SNAPSHOT_COVERAGE.endMs+1,future]){
  const m=makeMission(new Date(requested).toISOString()),selected=Math.min(SNAPSHOT_COVERAGE.endMs,Math.max(SNAPSHOT_COVERAGE.startMs,requested));m.celestialReference={mode:DATED_MARS_MOONS_SNAPSHOT,epochMs:selected,...(selected===requested?{}:{requestedEpochMs:requested,coverageClamped:true})};const f=stationFlight(m);
  assert.equal(f.celestialReference.mode,DATED_MARS_MOONS_SNAPSHOT);assert.equal(f.celestialReference.epochMs,selected);assert(gameHasDatedMarsMoons(f));assert.equal(m.createdAt,new Date(requested).toISOString());
  for(const id of HORIZONS_REFERENCE.ids)assert.deepEqual(gameBodyCenter(f,id,future+86400000),horizonsGameCenterKm(id,selected));
  for(const id of MARS_MOON_REFERENCE.ids){const mars=gameBodyCenter(f,'mars',future),moon=gameBodyCenter(f,id,future);near(delta(moon,mars),marsMoonRelativeGameKm(id,selected));assert.deepEqual(moon,gameBodyCenter(f,id,epoch));assert.equal(gameCelestialSource(f,id).bodySource,'dated-horizons');assert.match(gameCelestialSource(f,id).label,/Horizons mar099 Mars-relative centre/);assert.equal(gameCelestialSource(f,id).provenanceAsset,'horizons-mars-moons-20261226-provenance.json');}
  assert.equal(gameCelestialSource(f,'io').bodySource,'approximate');m.phase='space';const raw=JSON.stringify(f);assert(saveSlot(store,1,m,{overwrite:true}).ok);const loaded=loadSlot(store,1).mission;assert.equal(JSON.stringify(stationFlight(loaded)),raw);
 }
});
test('legacy dated v176 including cutoff-clamped reference, approximate v177 and dynamic old mode keep old moons and active route unchanged',()=>{
 for(const ref of [{mode:DATED_SNAPSHOT,epochMs:epoch},{mode:DATED_SNAPSHOT,epochMs:SNAPSHOT_COVERAGE.endMs,requestedEpochMs:future,coverageClamped:true},{mode:APPROX_SNAPSHOT,epochMs:future},null]){
  const m=makeMission(new Date(epoch).toISOString());if(ref)m.celestialReference={...ref};else delete m.celestialReference;
  const f=stationFlight(m);assert(!gameHasDatedMarsMoons(f));const t=ref?.epochMs??epoch;
  for(const id of MARS_MOON_REFERENCE.ids){
   const p=positionKm(id,t),oldMars=positionKm('mars',t),chosenMars=gameBodyCenter(f,'mars',t),expected=ref?.mode===DATED_SNAPSHOT?p.map((x,i)=>x-oldMars[i]+chosenMars[i]):p;
   assert.deepEqual(gameBodyCenter(f,id,t),expected);assert.equal(gameCelestialSource(f,id).bodySource,'approximate');
  }
  f.lock=null;f.target='earth';f.speed=100;f.warp=1;f.route={start:f.position.slice(),approach:[0,0,100],t:1,duration:100};f.phase='Cruise';assert(validFlight(f,body));const raw=JSON.stringify(f);
  // Even a future v180 mission-level tag cannot silently reselect an already
  // valid legacy or old snapshot route source.
  m.celestialReference={mode:DATED_MARS_MOONS_SNAPSHOT,epochMs:epoch};assert.equal(stationFlight(m),f);assert.equal(JSON.stringify(f),raw);
 }
});
test('actual station sky samples and radar share v180 Mars moon centers; old reference does not gain renamed source',()=>{
 for(const mode of [DATED_MARS_MOONS_SNAPSHOT,DATED_SNAPSHOT]){
  const m=makeMission(new Date(epoch).toISOString());m.celestialReference={mode,epochMs:epoch};m.carrierVisit={active:true};
  const f=stationFlight(m),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.08,190),deck=new T.Group();scene.add(camera,deck);
  const w={m,camera,activeScene:()=>scene,_carrierView:{deck,scene},settings:{quality:'low'},software:true,stage:{host:{dataset:{}}},activeAstra:()=>false};
  frameStationWorld(w);const controller=w._stationSkyViews.get(scene),radar=watchSnapshot(f,future);assert(controller&&radar);
  for(const id of MARS_MOON_REFERENCE.ids){const sample=controller.samples.find(s=>s.id===id),row=radar.rows.find(r=>r.body.id===id);assert(row);if(mode===DATED_MARS_MOONS_SNAPSHOT){assert(sample);assert.deepEqual(sample.position,gameBodyCenter(f,id,future));assert(Math.abs(sample.rangeKm-row.range)<1e-8);near(delta(sample.position,gameBodyCenter(f,'mars',future)),marsMoonRelativeGameKm(id,epoch));}else assert.equal(sample,undefined);}
  releaseStationWorld(w);
 }
});
