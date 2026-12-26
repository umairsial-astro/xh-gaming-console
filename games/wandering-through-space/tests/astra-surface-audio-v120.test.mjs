import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceAudio,audioState,desiredAudio,stepCue,atmosphericGain} from '../src/surface-audio-astra-v120.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v120.mjs';
import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));
const settings={sound:true,masterVolume:65};
const base=()=>({surface:{interior:null,grounded:true,rover:{driving:false,speedMps:0},flight:{piloting:false,altitudeM:0},access:{targetOpen:false,door:0},cabins:{ship:{airSeconds:120,powerPercent:100},hab:{airSeconds:50,powerPercent:100}}}});
const opts={speed:1,grounded:true,weather:{pressurePa:850,densityKgM3:.016,dust:.5,gustMps:10}};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
class MockPack{
 constructor(){this.audioContext=null;this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.volume=0;this.delayed=null;this.disposed=false;}
 async unlock(){this.audioContext={state:'running'};this.calls.push('unlock');}
 async init(){this.calls.push('manifest');}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 setVolume(v){this.volume=v;}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}
 async play(id,opts){const asset=this.getAsset(id);assert(asset,id);assert(canPlay(asset,opts.contactEvent?{...this.context,hullContact:true}:this.context),id);this.calls.push({id,...opts});if(this.delayed&&this.delayed.id===id)await this.delayed.promise;if(opts.guard&&!opts.guard())return null;
  const v={asset,gain:opts.gain,setGain:g=>{v.gain=g},stop:()=>this.voices.delete(v)};this.voices.add(v);return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}
 async dispose(){this.disposed=true;this.stopAll();this.audioContext=null;}
}
test('real state maps grounded suited Mars to breath and footsteps, not wind unless mic chosen',()=>{
 const m=base(),r=desiredAudio(m,opts,settings);assert.equal(r.q.context.listener,'suit');assert(r.loops.has('suit-breath-calm'));assert.equal(r.stepAsset,'footsteps-fine-regolith');assert(r.loops.has('dust-hull-contact'));assert(!r.loops.has('mars-wind'));
 const mic=desiredAudio(m,opts,{...settings,externalMic:true});assert(mic.loops.has('mars-wind'));
 const air=desiredAudio(m,{...opts,grounded:false},settings);assert.equal(air.stepAsset,null);
});
test('vacuum transition suppresses exterior wind and ground, keeps only sealed cabin internal ventilation',()=>{
 const m=base();m.spaceTravel={altitudeM:160000};m.manualSpace={positionM:[0,160000,0]};m.surface.flight.piloting=true;
 const r=desiredAudio(m,opts,{...settings,externalMic:true});assert.equal(r.q.context.medium,'vacuum');assert.equal(r.q.context.listener,'cabin');assert.deepEqual([...r.loops.keys()],['cabin-ventilation']);
 m.surface.cabins.ship.airSeconds=0;const depleted=desiredAudio(m,opts,settings);assert.equal(depleted.q.context.listener,'suit');assert.deepEqual([...depleted.loops.keys()],['suit-breath-calm']);
});
test('local rover cabin and HAB air depletion route correctly',()=>{
 const m=base();m.surface.rover.driving=true;let r=desiredAudio(m,opts,settings);assert(r.loops.has('rover-cabin-drive'));assert.equal(r.stepAsset,null);
 m.surface.rover.driving=false;m.surface.interior={kind:'hab'};r=desiredAudio(m,opts,settings);assert.equal(r.q.context.listener,'cabin');
 m.surface.habHatches={'hab-hatch-1':true};r=desiredAudio(m,opts,settings);assert.equal(r.q.context.listener,'suit');assert(!r.loops.has('cabin-ventilation'));
});
test('actual carrier dock modes keep cabin sound without exterior Mars audio; hover stays suit-only',()=>{
 const m=base();m.spaceTravel={altitudeM:130000};m.carrierVisit={mode:'ship-cabin',seated:true};let r=desiredAudio(m,opts,settings);assert.equal(r.q.context.medium,'vacuum');assert.equal(r.q.context.listener,'cabin');assert.deepEqual([...r.loops.keys()],['cabin-ventilation']);
 m.carrierVisit={mode:'hover-flight'};r=desiredAudio(m,opts,settings);assert.equal(r.q.context.listener,'suit');assert.deepEqual([...r.loops.keys()],['suit-breath-calm']);
});
test('audio activation, loops, actual hatch cue, master level, pause and disposal',async()=>{
 const m=base(),pack=new MockPack(),a=new SurfaceAudio(settings,m,{pack});
 a.update(1,opts);assert.equal(pack.calls.length,0);a.activate();await tick();assert.equal(pack.calls[0],'unlock');
 a.update(1,opts);await tick();assert(pack.voices.size>=2);assert.equal(a.events,1);assert.equal(pack.volume,.52);
 const before=pack.calls.length;a.update(.1,opts);await tick();assert.equal(pack.calls.length,before);
 m.surface.interior={kind:'ship'};a.update(.1,{...opts,inside:true});await tick();m.surface.access.targetOpen=true;a.update(.1,{...opts,inside:true});await tick();
 assert(pack.calls.some(x=>x.id==='hatch-unlatch'&&x.loop===false));a.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);
 a.destroy();await tick();assert(pack.disposed);assert.equal(pack.audioContext,null);
});
test('late loop decode cannot stay playing after movement release or pause',async()=>{
 const m=base(),pack=new MockPack(),a=new SurfaceAudio(settings,m,{pack});a.activate();await tick();let release;pack.delayed={id:'footsteps-fine-regolith',promise:new Promise(r=>release=r)};a.update(.9,opts);await tick();
 a.update(.1,{...opts,speed:0});release();await tick();assert(![...pack.voices].some(v=>v.asset.id==='footsteps-fine-regolith'));a.update(0,{paused:true});assert.equal(pack.voices.size,0);
 a.destroy();
});
test('muted settings never unlock or fetch audio',async()=>{let pack=new MockPack(),a=new SurfaceAudio({...settings,sound:false},base(),{pack});a.activate();a.update(1,opts);await tick();assert.equal(pack.calls.length,0);assert.equal(pack.audioContext,null);a.destroy();});

test('density fades continuous Mars wind and dust without restarts until vacuum',async()=>{
 const m=base(),pack=new MockPack(),a=new SurfaceAudio({...settings,externalMic:true},m,{pack});
 a.activate();await tick();a.update(.1,opts);await tick();
 const wind=[...pack.voices].find(v=>v.asset.id==='mars-wind'),dust=[...pack.voices].find(v=>v.asset.id==='dust-hull-contact');
 assert(wind.gain>.1);assert(dust.gain>.1);const g=wind.gain,d=dust.gain,n=pack.calls.length;
 a.update(.1,{...opts,weather:{...opts.weather,pressurePa:20,densityKgM3:.0004}});await tick();
 assert.equal(pack.calls.length,n);assert(wind.gain<g*.2);assert(dust.gain<d*.2);
 assert(pack.voices.has(wind));assert(pack.voices.has(dust));
 m.spaceTravel={altitudeM:120000};m.manualSpace={positionM:[0,120000,0]};a.update(.1,opts);await tick();
 assert(!pack.voices.has(wind));assert(!pack.voices.has(dust));a.destroy();
});
test('actual distance produces one-shot original OGG segments, not a gait loop',async()=>{
 const m=base(),pack=new MockPack(),a=new SurfaceAudio(settings,m,{pack});a.activate();await tick();
 a.update(.3,opts);await tick();assert(!pack.calls.some(x=>x.id==='footsteps-fine-regolith'));
 a.update(.5,opts);await tick();let steps=pack.calls.filter(x=>x.id==='footsteps-fine-regolith');
 assert.equal(steps.length,1);assert.equal(steps[0].loop,false);assert.equal(steps[0].duration,.48);assert.equal(a.events,1);
 a.update(.75,opts);await tick();steps=pack.calls.filter(x=>x.id==='footsteps-fine-regolith');assert.equal(steps.length,2);assert.notEqual(steps[0].offset,steps[1].offset);
 a.update(1,{...opts,speed:0});await tick();assert.equal(pack.calls.filter(x=>x.id==='footsteps-fine-regolith').length,2);a.destroy();
});
test('successful pickup contact uses only explicit one-shot transmitted cue; no ambient route fabrication',async()=>{
 const m=base(),pack=new MockPack(),a=new SurfaceAudio(settings,m,{pack});a.activate();await tick();a.update(.1,{...opts,weather:{...opts.weather,dust:0}});await tick();
 assert.equal(pack.context.hullContact,false);assert(!pack.calls.some(x=>x.id==='control-toggle'));
 a.pickupContact();await tick();let cue=pack.calls.find(x=>x.id==='control-toggle');assert(cue);assert.equal(cue.loop,false);assert.equal(cue.contactEvent,true);assert.equal(pack.context.hullContact,false);
 a.destroy();
});
