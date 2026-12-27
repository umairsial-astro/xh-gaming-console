import {test} from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {DATED_SNAPSHOT,DATED_MARS_MOONS_SNAPSHOT,DATED_GALILEAN_SNAPSHOT,APPROX_SNAPSHOT,SNAPSHOT_COVERAGE} from '../src/game-celestial-reference-mode-v177.mjs';
import {gameBodyCenter,gameCelestialSource,gameHasDatedMarsMoons,gameHasDatedGalileanMoons} from '../src/game-celestial-reference-v177.mjs';
import {galileanRelativeGameKm,GALILEAN_REFERENCE} from '../src/galilean-ephemeris-v181.mjs';import {marsMoonRelativeGameKm,MARS_MOON_REFERENCE} from '../src/mars-moon-ephemeris-v180.mjs';import {horizonsGameCenterKm,HORIZONS_REFERENCE} from '../src/solar-ephemeris-v176.mjs';import {positionKm,BODIES} from '../src/cosmos-data-v160.mjs';import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';import {watchSnapshot} from '../src/course-watch-v161.mjs';import {validFlight} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-27T12:00:00Z'),future=SNAPSHOT_COVERAGE.endMs+90*86400000,body=id=>BODIES.find(b=>b.id===id),delta=(a,b)=>a.map((x,i)=>x-b[i]),near=(a,b)=>assert(Math.hypot(...delta(a,b))<1e-6);
const storage={data:new Map(),getItem(k){return this.data.get(k)??null;},setItem(k,v){this.data.set(k,v);}};
test('existing v181 reference exact Jupiter-relative source, previous Mars and primary sources retained, cutoff inclusive and frozen',()=>{
 for(const requested of [SNAPSHOT_COVERAGE.startMs-1,epoch,SNAPSHOT_COVERAGE.endMs,SNAPSHOT_COVERAGE.endMs+1,future]){
  const m=makeMission(new Date(requested).toISOString()),selected=Math.min(SNAPSHOT_COVERAGE.endMs,Math.max(SNAPSHOT_COVERAGE.startMs,requested));m.celestialReference={mode:DATED_GALILEAN_SNAPSHOT,epochMs:selected,...(selected===requested?{}:{requestedEpochMs:requested,coverageClamped:true})};const f=stationFlight(m);assert.equal(f.celestialReference.mode,DATED_GALILEAN_SNAPSHOT);assert.equal(f.celestialReference.epochMs,selected);assert(gameHasDatedMarsMoons(f)&&gameHasDatedGalileanMoons(f));assert.equal(m.createdAt,new Date(requested).toISOString());
  for(const id of HORIZONS_REFERENCE.ids)assert.deepEqual(gameBodyCenter(f,id,future+86400000),horizonsGameCenterKm(id,selected));
  for(const id of MARS_MOON_REFERENCE.ids){near(delta(gameBodyCenter(f,id,future),gameBodyCenter(f,'mars',future)),marsMoonRelativeGameKm(id,selected));assert.match(gameCelestialSource(f,id).label,/mar099/);}
  for(const id of GALILEAN_REFERENCE.ids){const j=gameBodyCenter(f,'jupiter',future),moon=gameBodyCenter(f,id,future);near(delta(moon,j),galileanRelativeGameKm(id,selected));assert.deepEqual(moon,gameBodyCenter(f,id,epoch));assert.equal(gameCelestialSource(f,id).bodySource,'dated-horizons');assert.match(gameCelestialSource(f,id).label,/jup365_merged Jupiter-relative centre/);assert.equal(gameCelestialSource(f,id).provenanceAsset,'horizons-galilean-20261226-provenance.json');}
  assert.equal(gameCelestialSource(f,'titan').bodySource,'approximate');m.phase='space';const raw=JSON.stringify(f);assert(saveSlot(storage,1,m,{overwrite:true}).ok);const loaded=loadSlot(storage,1).mission;assert.equal(JSON.stringify(stationFlight(loaded)),raw);
 }
});
test('all earlier reference modes incl v180 Mars moons preserve approximate Galilean source and active route',()=>{
 for(const ref of [{mode:DATED_MARS_MOONS_SNAPSHOT,epochMs:epoch},{mode:DATED_MARS_MOONS_SNAPSHOT,epochMs:SNAPSHOT_COVERAGE.endMs,requestedEpochMs:future,coverageClamped:true},{mode:DATED_SNAPSHOT,epochMs:epoch},{mode:APPROX_SNAPSHOT,epochMs:future},null]){
  const m=makeMission(new Date(epoch).toISOString());if(ref)m.celestialReference={...ref};else delete m.celestialReference;const f=stationFlight(m);assert(!gameHasDatedGalileanMoons(f));assert.equal(gameHasDatedMarsMoons(f),ref?.mode===DATED_MARS_MOONS_SNAPSHOT);const t=ref?.epochMs??epoch;
  for(const id of GALILEAN_REFERENCE.ids){const p=positionKm(id,t),oldJ=positionKm('jupiter',t),chosenJ=gameBodyCenter(f,'jupiter',t),expected=[DATED_MARS_MOONS_SNAPSHOT,DATED_SNAPSHOT].includes(ref?.mode)?p.map((x,i)=>x-oldJ[i]+chosenJ[i]):p;assert.deepEqual(gameBodyCenter(f,id,t),expected);assert.equal(gameCelestialSource(f,id).bodySource,'approximate');}
  if(ref?.mode===DATED_MARS_MOONS_SNAPSHOT)for(const id of MARS_MOON_REFERENCE.ids)near(delta(gameBodyCenter(f,id,t),gameBodyCenter(f,'mars',t)),marsMoonRelativeGameKm(id,t));
  f.lock=null;f.target='earth';f.speed=100;f.warp=1;f.route={start:f.position.slice(),approach:[0,0,100],t:1,duration:100};f.phase='Cruise';assert(validFlight(f,body));const raw=JSON.stringify(f);m.celestialReference={mode:DATED_GALILEAN_SNAPSHOT,epochMs:epoch};assert.equal(stationFlight(m),f);assert.equal(JSON.stringify(f),raw);
 }
});
test('actual station sky and radar share new source centers and physical angular ratios; v180 retains old source sky',()=>{
 for(const mode of [DATED_GALILEAN_SNAPSHOT,DATED_MARS_MOONS_SNAPSHOT,DATED_SNAPSHOT]){
  const m=makeMission(new Date(epoch).toISOString());m.celestialReference={mode,epochMs:epoch};m.carrierVisit={active:true};const f=stationFlight(m),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.08,190),deck=new T.Group();scene.add(camera,deck);
  // Pure fictional scene fixture observing Jupiter at fixed reference pose; no
  // route/guidance calculation. Use source planet center and known offset.
  f.target=f.lock='jupiter';f.offset=[0,0,300000];f.position=gameBodyCenter(f,'jupiter',epoch).map((x,i)=>x+f.offset[i]);
  const w={m,camera,activeScene:()=>scene,_carrierView:{deck,scene},settings:{quality:'low'},software:true,stage:{host:{dataset:{}}},activeAstra:()=>false};
  frameStationWorld(w);const controller=w._stationSkyViews.get(scene),radar=watchSnapshot(f,future);assert(controller&&radar);
  for(const id of GALILEAN_REFERENCE.ids){const sample=controller.samples.find(s=>s.id===id),row=radar.rows.find(r=>r.body.id===id);assert(row);if(mode===DATED_GALILEAN_SNAPSHOT){assert(sample);assert.deepEqual(sample.position,gameBodyCenter(f,id,future));assert(Math.abs(sample.rangeKm-row.range)<1e-8);near(delta(sample.position,gameBodyCenter(f,'jupiter',future)),galileanRelativeGameKm(id,epoch));assert(Math.abs(sample.angularRadiusRad-Math.asin(body(id).radiusKm/sample.rangeKm))<1e-12);}else assert.equal(sample,undefined);}
  assert.equal(controller.samples.some(s=>s.id==='phobos'),mode!==DATED_SNAPSHOT);releaseStationWorld(w);
 }
});
