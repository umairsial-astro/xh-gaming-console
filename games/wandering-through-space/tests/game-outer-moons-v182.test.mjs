import {test} from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {DATED_SNAPSHOT,DATED_MARS_MOONS_SNAPSHOT,DATED_GALILEAN_SNAPSHOT,DATED_OUTER_MOONS_SNAPSHOT,DATED_URANIAN_SNAPSHOT,APPROX_SNAPSHOT,SNAPSHOT_COVERAGE} from '../src/game-celestial-reference-mode-v177.mjs';
import {gameBodyCenter,gameCelestialSource,gameHasDatedMarsMoons,gameHasDatedGalileanMoons,gameHasDatedOuterMoons} from '../src/game-celestial-reference-v177.mjs';
import {outerMoonRelativeGameKm,outerMoonParent,OUTER_MOON_REFERENCE} from '../src/outer-moon-ephemeris-v182.mjs';import {galileanRelativeGameKm,GALILEAN_REFERENCE} from '../src/galilean-ephemeris-v181.mjs';import {marsMoonRelativeGameKm,MARS_MOON_REFERENCE} from '../src/mars-moon-ephemeris-v180.mjs';import {horizonsGameCenterKm,HORIZONS_REFERENCE} from '../src/solar-ephemeris-v176.mjs';import {positionKm,BODIES} from '../src/cosmos-data-v160.mjs';import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';import {watchSnapshot} from '../src/course-watch-v161.mjs';import {validFlight} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-27T12:00:00Z'),future=SNAPSHOT_COVERAGE.endMs+90*86400000,body=id=>BODIES.find(b=>b.id===id),delta=(a,b)=>a.map((x,i)=>x-b[i]),near=(a,b)=>assert(Math.hypot(...delta(a,b))<1e-6);
const storage={data:new Map(),getItem(k){return this.data.get(k)??null;},setItem(k,v){this.data.set(k,v);}};
test('existing v184 saved snapshots preserve existing primary, Mars and Galilean source; exact Saturn/Neptune parent-relative source and cutoff',()=>{
 for(const requested of [SNAPSHOT_COVERAGE.startMs-1,epoch,SNAPSHOT_COVERAGE.endMs,SNAPSHOT_COVERAGE.endMs+1,future]){
  const m=makeMission(new Date(requested).toISOString()),selected=Math.min(SNAPSHOT_COVERAGE.endMs,Math.max(SNAPSHOT_COVERAGE.startMs,requested));m.celestialReference={mode:DATED_URANIAN_SNAPSHOT,epochMs:selected,...(selected===requested?{}:{requestedEpochMs:requested,coverageClamped:true})};const f=stationFlight(m);assert.equal(f.celestialReference.mode,DATED_URANIAN_SNAPSHOT);assert.equal(f.celestialReference.epochMs,selected);assert(gameHasDatedMarsMoons(f)&&gameHasDatedGalileanMoons(f)&&gameHasDatedOuterMoons(f));assert.equal(m.createdAt,new Date(requested).toISOString());
  for(const id of HORIZONS_REFERENCE.ids)assert.deepEqual(gameBodyCenter(f,id,future+86400000),horizonsGameCenterKm(id,selected));
  for(const id of MARS_MOON_REFERENCE.ids)near(delta(gameBodyCenter(f,id,future),gameBodyCenter(f,'mars',future)),marsMoonRelativeGameKm(id,selected));
  for(const id of GALILEAN_REFERENCE.ids)near(delta(gameBodyCenter(f,id,future),gameBodyCenter(f,'jupiter',future)),galileanRelativeGameKm(id,selected));
  for(const id of OUTER_MOON_REFERENCE.ids){const parent=outerMoonParent(id),P=gameBodyCenter(f,parent,future),moon=gameBodyCenter(f,id,future);near(delta(moon,P),outerMoonRelativeGameKm(id,selected));assert.deepEqual(moon,gameBodyCenter(f,id,epoch));assert.equal(gameCelestialSource(f,id).bodySource,'dated-horizons');assert.match(gameCelestialSource(f,id).label,id==='triton'?/nep098_merged Neptune-relative centre/:/sat441l Saturn-relative centre/);assert.equal(gameCelestialSource(f,id).provenanceAsset,'horizons-outer-moons-20261226-provenance.json');}
  assert.equal(gameCelestialSource(f,'titania').bodySource,'dated-horizons');m.phase='space';const raw=JSON.stringify(f);assert(saveSlot(storage,1,m,{overwrite:true}).ok);assert.equal(JSON.stringify(stationFlight(loadSlot(storage,1).mission)),raw);
 }
});
test('v181/v180/v176/approx/legacy outer moon placement unchanged, valid active route bytes preserved even after new mission-level source tag',()=>{
 for(const ref of [{mode:DATED_GALILEAN_SNAPSHOT,epochMs:epoch},{mode:DATED_GALILEAN_SNAPSHOT,epochMs:SNAPSHOT_COVERAGE.endMs,requestedEpochMs:future,coverageClamped:true},{mode:DATED_MARS_MOONS_SNAPSHOT,epochMs:epoch},{mode:DATED_SNAPSHOT,epochMs:epoch},{mode:APPROX_SNAPSHOT,epochMs:future},null]){
  const m=makeMission(new Date(epoch).toISOString());if(ref)m.celestialReference={...ref};else delete m.celestialReference;const f=stationFlight(m);assert(!gameHasDatedOuterMoons(f));const t=ref?.epochMs??epoch,dated=[DATED_GALILEAN_SNAPSHOT,DATED_MARS_MOONS_SNAPSHOT,DATED_SNAPSHOT].includes(ref?.mode);
  for(const id of OUTER_MOON_REFERENCE.ids){const parent=outerMoonParent(id),p=positionKm(id,t),old=positionKm(parent,t),chosen=gameBodyCenter(f,parent,t),expected=dated?p.map((x,i)=>x-old[i]+chosen[i]):p;assert.deepEqual(gameBodyCenter(f,id,t),expected);assert.equal(gameCelestialSource(f,id).bodySource,'approximate');}
  if(ref?.mode===DATED_GALILEAN_SNAPSHOT)for(const id of GALILEAN_REFERENCE.ids)near(delta(gameBodyCenter(f,id,t),gameBodyCenter(f,'jupiter',t)),galileanRelativeGameKm(id,t));
  f.lock=null;f.target='earth';f.speed=100;f.warp=1;f.route={start:f.position.slice(),approach:[0,0,100],t:1,duration:100};f.phase='Cruise';assert(validFlight(f,body));const raw=JSON.stringify(f);m.celestialReference={mode:DATED_OUTER_MOONS_SNAPSHOT,epochMs:epoch};assert.equal(stationFlight(m),f);assert.equal(JSON.stringify(f),raw);
 }
});
test('actual Saturn and Neptune station sky and radar share v182 moon centres; earlier v181 actual source sky unchanged',()=>{
 for(const [mode,parent]of [[DATED_OUTER_MOONS_SNAPSHOT,'saturn'],[DATED_OUTER_MOONS_SNAPSHOT,'neptune'],[DATED_GALILEAN_SNAPSHOT,'saturn']]){
  const m=makeMission(new Date(epoch).toISOString());m.celestialReference={mode,epochMs:epoch};m.carrierVisit={active:true};const f=stationFlight(m),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.08,190),deck=new T.Group();scene.add(camera,deck);
  // Pure game scene fixture, fixed reference observer. No real flight command.
  f.target=f.lock=parent;f.offset=[0,0,170000];f.position=gameBodyCenter(f,parent,epoch).map((x,i)=>x+f.offset[i]);
  const w={m,camera,activeScene:()=>scene,_carrierView:{deck,scene},settings:{quality:'low'},software:true,stage:{host:{dataset:{}}},activeAstra:()=>false};
  frameStationWorld(w);const controller=w._stationSkyViews.get(scene),radar=watchSnapshot(f,future);assert(controller&&radar);
  for(const id of OUTER_MOON_REFERENCE.ids){const sample=controller.samples.find(s=>s.id===id),row=radar.rows.find(r=>r.body.id===id);assert(row);if(mode===DATED_OUTER_MOONS_SNAPSHOT){assert(sample);assert.deepEqual(sample.position,gameBodyCenter(f,id,future));assert(Math.abs(sample.rangeKm-row.range)<1e-8);near(delta(sample.position,gameBodyCenter(f,outerMoonParent(id),future)),outerMoonRelativeGameKm(id,epoch));assert(Math.abs(sample.angularRadiusRad-Math.asin(body(id).radiusKm/sample.rangeKm))<1e-12);}else assert.equal(sample,undefined);}
  assert(controller.samples.some(s=>s.id==='phobos'));assert(controller.samples.some(s=>s.id==='io'));releaseStationWorld(w);
 }
});
