import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SurfaceAudio,audioState,desiredAudio,moonSortieAudioOptions} from '../src/surface-audio-astra-v140.mjs';
import {AstraAudioPack,SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v120.mjs';
import {MOON_SORTIE,startMoonSortie,stepMoonSortie,moonInteract,requestMoonSortieReturn} from '../src/moon-sortie-state-v139.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url))),tick=()=>new Promise(r=>setImmediate(r));
const mars=()=>({surface:{interior:null,grounded:true,rover:{driving:false},flight:{piloting:false,altitudeM:0},access:{targetOpen:false,door:0},cabins:{ship:{airSeconds:100,powerPercent:100},hab:{airSeconds:50,powerPercent:100}},machinery:{actions:{'ship/life_support/fan':1},attempts:9}}});
const marsOpts={speed:2,grounded:true,sprint:true,weather:{pressurePa:850,densityKgM3:.016,dust:.6,gustMps:9}};
const settings=()=>({sound:true,masterVolume:65,externalMic:true});
const tile={heightAt(x,z){return Number.isFinite(x+z)&&Math.abs(x)<=256&&Math.abs(z)<=256?0:null;}};
function start(m){m.carrierVisit={mode:'carrier',hatchTarget:true};m.planetExpedition={bodyId:'moon',phase:'observing',elapsedGameSeconds:0};assert(startMoonSortie(m,{ready:true}).ok);return m.planetExpedition.moonSortie;}
function park(m){let s=m.planetExpedition.moonSortie;for(let k=0;k<4000&&s.ship.altitudeM>.001;k++)stepMoonSortie(m,tile,{forward:-1},1/60);assert.equal(s.ship.altitudeM,0);assert(moonInteract(m,tile).ok);assert.equal(s.phase,'parked');}
function open(m){assert(moonInteract(m,tile).ok);for(let i=0;i<100;i++)stepMoonSortie(m,tile,{},1/60);assert(m.planetExpedition.moonSortie.ship.access>=.99);}
function eva(m){assert(moonInteract(m,tile).ok);assert.equal(m.planetExpedition.moonSortie.phase,'eva');}
class MockPack{
 constructor(){this.audioContext=null;this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.volume=0;this.disposed=false;this.delay=null;this.unlocks=0;this.stops=0;}
 async unlock(){this.audioContext={state:'running'};this.unlocks++;}
 async init(){}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 setVolume(v){this.volume=v;}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}
 async load(){}
 async play(id,o){const asset=this.getAsset(id),body=o.contactEvent?{...this.context,hullContact:true}:this.context;assert(asset,id);assert(canPlay(asset,body),id);this.calls.push({id,...o});if(this.delay?.id===id)await this.delay.promise;if(o.guard&&!o.guard())return null;const v={asset,gain:o.gain,stop:()=>this.voices.delete(v),setGain:g=>{v.gain=g;}};this.voices.add(v);return v;}
 stopAll(){this.stops++;for(const v of [...this.voices])v.stop();}
 async dispose(){this.disposed=true;this.stopAll();this.audioContext=null;}
}
const ids=p=>[...p.voices].map(v=>v.asset.id);
test('Moon flight/parked sealed compartment is cabin only; stale Mars mic/wind/dust/rover never leaks',()=>{
 let m=mars();m.surface.rover.driving=true;let s=start(m);
 let o=moonSortieAudioOptions(m,.1),r=desiredAudio(m,{...marsOpts,...o},settings());
 assert.equal(r.q.context.medium,'vacuum');assert.equal(r.q.context.externalMic,false);assert.equal(r.q.context.listener,'cabin');assert.deepEqual([...r.loops.keys()],['cabin-ventilation']);assert.equal(r.stepAsset,null);assert.equal(o.weather.pressurePa,0);
 park(m);r=desiredAudio(m,moonSortieAudioOptions(m,.1),settings());assert.deepEqual([...r.loops.keys()],['cabin-ventilation']);
 open(m);r=desiredAudio(m,moonSortieAudioOptions(m,.1),settings());assert.equal(r.q.context.listener,'suit');assert.equal(r.q.context.hullContact,true);assert.equal(r.q.context.gasPath,false);assert.deepEqual([...r.loops.keys()],['suit-breath-calm']);
 assert.equal(s.player.oxygen,MOON_SORTIE.oxygenSeconds);
});
test('actual Moon EVA consumes finite oxygen and emits steps only from real grounded travel',()=>{
 let m=mars(),s=start(m);park(m);open(m);eva(m);
 let distance=0;for(let i=0;i<40;i++){const r=stepMoonSortie(m,tile,{forward:1,sprint:true},1/60);if(r?.grounded)distance+=r.travel;}assert(distance>0);assert(s.player.oxygen<MOON_SORTIE.oxygenSeconds);
 const o=moonSortieAudioOptions(m,.667,{distanceM:distance,sprint:true}),r=desiredAudio(m,o,settings());assert.equal(r.q.context.medium,'vacuum');assert.equal(r.q.context.listener,'suit');assert.equal(r.q.context.groundContact,true);assert(r.stepAsset);assert(r.loops.has('suit-breath-exertion'));assert(!r.loops.has('mars-wind'));assert(o.oxygen<100);
 s.player.grounded=false;const airborne=desiredAudio(m,moonSortieAudioOptions(m,.1,{distanceM:1,sprint:true}),settings());assert.equal(airborne.stepAsset,null);assert.equal(airborne.q.context.groundContact,false);
 s.player.oxygen=0;s.player.grounded=true;const empty=desiredAudio(m,moonSortieAudioOptions(m,.1,{distanceM:.2}),settings());assert(!empty.loops.has('suit-breath-calm'));assert(!empty.loops.has('suit-breath-exertion'));
 s.player.health=0;const dead=desiredAudio(m,moonSortieAudioOptions(m,.1,{distanceM:.2}),settings());assert.equal(dead.stepAsset,null);
});
test('same audio instance Mars → Astra → Moon cabin → EVA → paused → reboard → Astra, no duplicate context',async()=>{
 const m=mars(),pack=new MockPack(),cfg=settings(),a=new SurfaceAudio(cfg,m,{pack});a.activate();await tick();a.update(1,marsOpts);await tick();assert(ids(pack).includes('mars-wind'));assert(ids(pack).includes('dust-hull-contact'));
 m.carrierVisit={mode:'carrier'};a.update(.1,{inside:true});await tick();assert(!ids(pack).includes('mars-wind'));assert(ids(pack).includes('cabin-ventilation'));
 const s=start(m);a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert.deepEqual(ids(pack),['cabin-ventilation']);assert.equal(pack.unlocks,1);assert.equal(pack.volume,.52);
 park(m);a.update(.1,moonSortieAudioOptions(m,.1));await tick();
 assert(moonInteract(m,tile).ok);a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(pack.calls.some(x=>x.id==='hatch-unlatch'&&x.loop===false));assert(!ids(pack).includes('cabin-ventilation'));
 for(let i=0;i<100;i++)stepMoonSortie(m,tile,{},1/60);eva(m);a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('suit-breath-calm'));
 a.update(0,moonSortieAudioOptions(m,0,{paused:true}));await tick();assert.equal(pack.voices.size,0);
 a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('suit-breath-calm'));
 // At the actual EVA spawn hatch threshold; immediately reboard without teleport.
 assert(moonInteract(m,tile).ok);a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(pack.calls.some(x=>x.id==='hatch-seal'&&x.loop===false));
 for(let i=0;i<4000&&(s.phase!=='flight'||s.ship.altitudeM<MOON_SORTIE.stagingHeightM);i++)stepMoonSortie(m,tile,{forward:1},1/60);
 assert(s.ship.altitudeM>=MOON_SORTIE.stagingHeightM);a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('cabin-ventilation'));assert(requestMoonSortieReturn(m).ok);
 a.update(.1,{inside:true,weather:marsOpts.weather});await tick();assert(!ids(pack).includes('mars-wind'));assert(ids(pack).includes('cabin-ventilation'));assert.equal(pack.unlocks,1);
 a.destroy();await tick();assert.equal(pack.voices.size,0);assert(pack.disposed);
});
test('Moon footfall actual distance and stop/late decode guard; mute/master changes and loading readiness',async()=>{
 const m=mars(),s=start(m),pack=new MockPack(),cfg=settings(),a=new SurfaceAudio(cfg,m,{pack});park(m);open(m);eva(m);a.activate();await tick();
 a.update(.1,moonSortieAudioOptions(m,.1,{ready:false}));await tick();assert.equal(pack.voices.size,0);
 let release;pack.delay={id:'footsteps-compacted-regolith',promise:new Promise(r=>release=r)};
 // Current real EVA spawn is on the deployed hatch stairs, so contact path is compacted reference.
 const o=moonSortieAudioOptions(m,.5,{distanceM:.8});assert.equal(o.terrain,'compacted');a.update(.5,o);await tick();assert(pack.calls.some(x=>x.id==='footsteps-compacted-regolith'&&x.loop===false));
 a.update(.1,moonSortieAudioOptions(m,.1,{distanceM:0}));release();await tick();assert(!ids(pack).includes('footsteps-compacted-regolith'));
 cfg.masterVolume=25;a.update(.1,moonSortieAudioOptions(m,.1));assert.equal(pack.volume,.2);
 cfg.sound=false;a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert.equal(pack.voices.size,0);assert.equal(a.enabled,false);
 cfg.sound=true;a.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('suit-breath-calm'));
 a.destroy();await tick();assert.equal(pack.unlocks,1);assert.equal(pack.voices.size,0);
});
