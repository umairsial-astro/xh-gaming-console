import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {SurfaceAudio,desiredAudio,moonSortieAudioOptions,carrierDeckPosition,carrierCabinSoundState} from '../src/surface-audio-astra-v145.mjs';
import {SILENT_CONTEXT,canPlay,AstraAudioPack} from '../src/astra-audio-pack-v143.mjs';
import {FOLEY_ASSETS,METAL_DECK_CENTERS} from '../assets/audio/foley/manifest-v143.mjs';
import {MOON_SORTIE} from '../src/moon-sortie-state-v139.mjs';
import {createMoonCabin,stepMoonCabin,moonCabinTarget,cabinActionMoon} from '../src/moon-cabin-state-v142.mjs';
import {beginCarrierDock,stepCarrierVisit,carrierAction,carrierTarget,restoreCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));manifest.assets.push(...FOLEY_ASSETS);
const tick=()=>new Promise(r=>setImmediate(r));const settings=()=>({sound:true,masterVolume:65,externalMic:true});
const tile={heightAt:()=>0};
const base=()=>({player:{healthPercent:100,oxygenPercent:100,stance:'stand'},elapsedSimulationSeconds:0,spaceTravel:{version:1,phase:'orbit'},surface:{interior:null,flight:{energyPercent:100},rover:{driving:false},cabins:{ship:{airSeconds:10000,powerPercent:100}}}});
function moonMission(){let m=base();m.carrierVisit={version:1,mode:'carrier',x:-11,z:0,doors:{Hatch_1:false,Hatch_2:false,Hatch_3:false}};m.planetExpedition={bodyId:'moon',phase:'observing',moonSortie:{version:1,phase:'parked',ship:{x:0,z:0,heading:0,altitudeM:0,access:0,accessTarget:false},player:{health:100,oxygen:MOON_SORTIE.oxygenSeconds,grounded:true}}};return m;}
class MockPack{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.audioContext=null;this.unlocks=0;}
 async unlock(){this.audioContext={state:'running'};this.unlocks++;}async init(){}async load(){}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}setVolume(v){this.volume=v;}
 async play(id,o){const asset=this.getAsset(id),c=o.contactEvent?{...this.context,hullContact:true}:this.context;assert(asset,id);assert(canPlay(asset,c),id);this.calls.push({id,...o});if(o.guard&&!o.guard())return null;let v={asset,stop:()=>this.voices.delete(v),setGain(){}};this.voices.add(v);return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;this.disposed=true;}
}
const ids=p=>[...p.voices].map(v=>v.asset.id);
test('Original six-contact bank exact bytes and bounds; original pack preserved',()=>{
 const a=FOLEY_ASSETS[0],data=fs.readFileSync(new URL('../assets/audio/'+a.file,import.meta.url)),verify=JSON.parse(fs.readFileSync(new URL('../assets/audio/foley/verification-v143.json',import.meta.url)));
 assert.equal(data.toString('ascii',0,4),'OggS');assert.equal(crypto.createHash('sha256').update(data).digest('hex'),a.sha256);assert.equal(a.sha256,verify.sha256);assert.equal(verify.clipped,0);assert.equal(a.loop.enabled,false);
 for(let t of METAL_DECK_CENTERS)assert(t-.06>=0&&t-.06+.4<=verify.durationSeconds);
});
test('Astra source manifest loaded once then additive original foley registered, no audio fetch before gesture',async()=>{
 let fetches=0;const old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>{fetches++;return{assets:manifest.assets.filter(a=>a.id!=='metal-deck-contact')};}});
 try{const p=new AstraAudioPack();assert.equal(fetches,0);assert.equal(p.manifest,null);await p.init();assert.equal(fetches,1);assert.equal(p.getAsset('metal-deck-contact').file,FOLEY_ASSETS[0].file);assert.equal(p.manifest.assets.length,17);await p.dispose();}finally{globalThis.fetch=old;}
});
test('Actual Moon connected cabin route, source doors, seat, finite reserve, deck steps, no Mars ambience',async()=>{
 const m=moonMission(),s=m.planetExpedition.moonSortie,cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});
 audio.activate();await tick();audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('cabin-ventilation'));
 const c=createMoonCabin(s);audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(pack.calls.some(x=>x.id==='cabin-seat-creak'));
 let nstep=0,travel=0;
 async function tickCabin(n,input={}){for(let k=0;k<n;k++){const r=stepMoonCabin(s,input,1/60);travel+=r?.travel||0;nstep++;if(nstep%6===0){audio.update(.1,moonSortieAudioOptions(m,.1,{distanceM:travel}));travel=0;await tick();}}}
 await tickCabin(80);assert.equal(c.mode,'walk');
 async function move(x,z){for(let k=0;k<2000&&Math.hypot(c.x-x,c.z-z)>.025;k++){c.yaw=Math.atan2(-(x-c.x),-(z-c.z));await tickCabin(1,{forward:1});}assert(Math.hypot(c.x-x,c.z-z)<.03);}
 await move(-.58,-3.72);await move(-.58,-2.43);await move(0,-2.43);assert.equal(moonCabinTarget(s),'pilot-door');
 assert(cabinActionMoon(s,tile).ok);await tickCabin(40);
 assert(pack.calls.some(x=>x.id==='hatch-unlatch'&&!x.loop));assert(pack.calls.some(x=>x.id==='metal-deck-contact'&&!x.loop&&x.duration===.4));
 assert(!pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'||x.id==='footsteps-fine-regolith'));
 await move(0,-1.4);assert(c.airSeconds<4*3600);c.airSeconds=0;audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(!ids(pack).includes('cabin-ventilation'));assert(ids(pack).includes('suit-breath-calm'));
 s.player.oxygen=0;audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(!ids(pack).includes('suit-breath-calm'));
 cfg.sound=false;audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert.equal(pack.voices.size,0);audio.destroy();await tick();assert(pack.disposed);
});
test('Actual carrier saved deck walk and door state, conservative exposed dock/garage and sealed crew bulkheads',async()=>{
 const m=base();assert(beginCarrierDock(m).ok);for(let i=0;i<370;i++)stepCarrierVisit(m,{},1/60);assert.equal(m.carrierVisit.mode,'ship-cabin');
 const cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});audio.activate();await tick();audio.update(.1,{inside:true,deckTravelM:0,speed:0});await tick();assert(ids(pack).includes('cabin-ventilation'));
 assert(carrierAction(m,'leave-seat').ok);audio.update(.1,{inside:true,deckTravelM:0,speed:0});await tick();assert(pack.calls.some(x=>x.id==='cabin-seat-creak'));assert(pack.calls.some(x=>x.id==='hatch-unlatch'));
 // Valid restored crew room state (not a movement teleport); then actual continuous stepCarrierVisit.
 Object.assign(m.carrierVisit,{mode:'carrier',x:-14,z:0,yaw:Math.PI/2,seated:false});restoreCarrierVisit(m);
 assert.equal(carrierCabinSoundState(m).zone,'crew');assert.equal(carrierCabinSoundState(m).context.listener,'cabin');
 let d=0;for(let i=0;i<100;i++){const a=carrierDeckPosition(m.carrierVisit);stepCarrierVisit(m,{forward:1},1/60);const b=carrierDeckPosition(m.carrierVisit);if(a&&b)d+=Math.hypot(b.x-a.x,b.z-a.z);if(i%6===5){audio.update(.1,{inside:true,deckTravelM:d,speed:d/.1});d=0;await tick();}}
 assert(pack.calls.some(x=>x.id==='metal-deck-contact'));
 // Actual successful door action opens the only path to exposed dock; no false vent thereafter.
 const c=m.carrierVisit;c.x=-16.5;c.z=0;assert.equal(carrierTarget(m),'Hatch_1');assert(carrierAction(m,'Hatch_1').ok);audio.update(.1,{inside:true,deckTravelM:0,speed:0});await tick();assert.equal(carrierCabinSoundState(m).context.listener,'suit');assert(!ids(pack).includes('cabin-ventilation'));
 c.x=-26;c.z=4;assert.equal(carrierCabinSoundState(m).context.medium,'vacuum');assert.equal(carrierCabinSoundState(m).context.listener,'suit');
 c.x=-30;c.z=8;assert.equal(carrierCabinSoundState(m).zone,'garage');assert.equal(carrierCabinSoundState(m).context.listener,'suit');
 assert(!pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'||x.id==='airlock-pump'));
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);audio.destroy();await tick();assert(pack.disposed);assert.equal(pack.unlocks,1);
});
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {enterCabin,stepCabin,cabinAction} from '../src/interior-state-mars-v124.mjs';
import {primaryDeckPosition} from '../src/surface-audio-astra-v145.mjs';
test('Primary actual Surveyor and HAB movement produces deck contact only, exterior remains regolith',async()=>{
 const m=ensureSurface(makeMission()),cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});
 audio.activate();await tick();m.surface.habDeployed=true;
 const weather={pressurePa:610,densityKgM3:.016,dust:0,gustMps:0};
 for(const kind of ['ship','hab']){
  assert(enterCabin(m,kind));
  const c=m.surface.interior;
  if(kind==='ship'){c.x=0;c.z=1.38;m.player.yawRad=0;assert.match(cabinAction(m,'crew-door',weather),/opened/);}
  else {c.x=-31;c.z=0;m.player.yawRad=-Math.PI/2;}
  audio.update(.1,{inside:true,weather,grounded:true,deckTravelM:0,speed:0});await tick();
  const begin=pack.calls.length;let d=0,total=0;
  const input={forward:kind==='ship'?-1:1};
  for(let i=0;i<130;i++){
   const a=primaryDeckPosition(m);stepCabin(m,input,1/60);const b=primaryDeckPosition(m);
   if(a&&b&&a.anchor===b.anchor){const n=Math.hypot(b.x-a.x,b.z-a.z);d+=n;total+=n;}
   if(i%6===5){audio.update(.1,{inside:true,weather,grounded:true,deckTravelM:d,speed:d/.1});d=0;await tick();}
  }
  assert(total>.58,kind+' actual deck moved '+total);
  const calls=pack.calls.slice(begin);assert(calls.some(x=>x.id==='metal-deck-contact'),kind+' deck sound');
  assert(!calls.some(x=>x.id.startsWith('footsteps-')));
  m.surface.flight.preparing=true;
  assert.equal(primaryDeckPosition(m),null);assert.notEqual(desiredAudio(m,{inside:true,weather,grounded:true,deckTravelM:1,speed:1},cfg).stepAsset,'metal-deck-contact');
  m.surface.flight.preparing=false;
 }
 m.surface.interior=null;
 assert.equal(desiredAudio(m,{weather,grounded:true,speed:1},cfg).stepAsset,'footsteps-fine-regolith');
 audio.update(.8,{weather,grounded:true,speed:1});await tick();assert(pack.calls.some(x=>x.id==='footsteps-fine-regolith'));
 m.surface.interior={kind:'ship',x:0,z:1};m.surface.access.door=1;m.surface.access.targetOpen=true;
 const q=desiredAudio(m,{inside:true,weather:{pressurePa:0,densityKgM3:0,dust:1,gustMps:12},grounded:true,deckTravelM:1,speed:1},cfg);
 assert.equal(q.stepAsset,'metal-deck-contact');assert.equal(q.q.context.medium,'vacuum');assert.equal(q.q.context.listener,'suit');assert(!q.loops.has('mars-wind')&&!q.loops.has('dust-hull-contact'));
 audio.destroy();
});
test('Pause/resume destroys and recreates a single voice bank without mutating game ownership or cabin',async()=>{
 const m=ensureSurface(makeMission());enterCabin(m,'ship');m.vehicleControl={owner:'surveyor'};m.surface.travel={mode:'travel',blend:1,departureQueued:false};
 const cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});
 const weather={pressurePa:610,densityKgM3:.016,gustMps:0,dust:0};
 audio.activate();await tick();audio.update(.1,{inside:true,weather,grounded:true,speed:0});await tick();assert(ids(pack).includes('cabin-ventilation'));
 const before=JSON.stringify(m);audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);audio.destroy();await tick();assert(pack.disposed);assert.equal(JSON.stringify(m),before);
 const resumedPack=new MockPack(),resumed=new SurfaceAudio(cfg,m,{pack:resumedPack});assert.equal(resumedPack.audioContext,null);resumed.activate();await tick();resumed.update(.1,{inside:true,weather,grounded:true,speed:0});await tick();assert(ids(resumedPack).includes('cabin-ventilation'));assert.equal(resumedPack.unlocks,1);assert.equal(pack.voices.size,0);
 m.surface.interior.x=0;m.surface.interior.z=1.38;m.player.yawRad=0;cabinAction(m,'crew-door',weather);resumed.update(.1,{inside:true,weather,grounded:true,speed:0});await tick();
 let d=0;for(let i=0;i<135;i++){const a=primaryDeckPosition(m);stepCabin(m,{forward:-1},1/60);const b=primaryDeckPosition(m);if(a&&b&&a.anchor===b.anchor)d+=Math.hypot(b.x-a.x,b.z-a.z);if(i%6===5){resumed.update(.1,{inside:true,weather,grounded:true,deckTravelM:d,speed:d/.1});d=0;await tick();}}
 assert(resumedPack.calls.some(x=>x.id==='metal-deck-contact'));cfg.masterVolume=0;resumed.update(0,{inside:true,weather});await tick();assert.equal(resumedPack.voices.size,0);resumed.destroy();await tick();assert(resumedPack.disposed);
});
