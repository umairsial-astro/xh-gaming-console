import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {SurfaceAudio,desiredAudio,moonSortieAudioOptions,carrierDeckPosition,carrierCabinSoundState} from '../src/surface-audio-astra-v159.mjs';
import {SILENT_CONTEXT,canPlay,AstraAudioPack} from '../src/astra-audio-pack-v143.mjs';
import {FOLEY_ASSETS,METAL_DECK_CENTERS} from '../assets/audio/foley/manifest-v143.mjs';
import {MOON_SORTIE} from '../src/moon-sortie-state-v139.mjs';
import {createMoonCabin,stepMoonCabin,moonCabinTarget,cabinActionMoon} from '../src/moon-cabin-state-v142.mjs';
import {beginCarrierDock,stepCarrierVisit,carrierAction,carrierTarget,restoreCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));manifest.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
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
 let fetches=0;const old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>{fetches++;return{assets:manifest.assets.filter(a=>a.id!=='metal-deck-contact'&&a.id!=='game-atmosphere-boundary-warning'&&a.id!=='game-resource-warning')};}});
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
import {primaryDeckPosition} from '../src/surface-audio-astra-v159.mjs';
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
import {flightMachineryDemand} from '../src/surface-audio-astra-v159.mjs';
import {beginManualSpace,stepManualSpace,MANUAL} from '../src/manual-space-state-v124.mjs';
import {terrainHeight,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';
import {syncVehicleOwner,authorizeVehicleDock,authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,stepAstraPilot,astraApproach} from '../src/astra-pilot-state-v127.mjs';
import {startMoonSortie,stepMoonSortie} from '../src/moon-sortie-state-v139.mjs';
import {conditionsAt} from '../src/weather-art-mars-v135.mjs';
function flightMission(){const m=ensureSurface(makeMission());Object.assign(m.surface.flight,{piloting:true,altitudeM:170,x:12,z:17,heading:0,energyPercent:100});assert(beginManualSpace(m,{terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true}).ok);syncVehicleOwner(m);return m;}
const activePack=async m=>{const cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});audio.activate();await tick();return{cfg,pack,audio};};
const vacuum={pressurePa:0,densityKgM3:0,gustMps:50,dust:1};
const loop='equipment-coolant-pump';
test('Actual Surveyor boost held/released and atmospheric→vacuum transition; finite power, source-gated pause and no duplicate loop',async()=>{
 const m=flightMission();for(let i=0;i<6000&&m.manualSpace.positionM[1]<1000;i++)stepManualSpace(m,{forward:1,sprint:true},1/60,{terrainHeight});const {cfg,pack,audio}=await activePack(m),input={sprint:true};let opts={inside:true,flightControl:input,weather:conditionsAt(m.elapsedSimulationSeconds,m.player.positionM,170)};
 const run=async (i,weather=opts.weather)=>{stepManualSpace(m,i,1/60,{terrainHeight});audio.update(.04,{...opts,flightControl:i,weather});await tick();};
 await run(input);assert(m.manualSpace.boost);assert.equal(flightMachineryDemand(m,opts),1);assert(ids(pack).includes(loop));assert(ids(pack).includes('mars-wind'));
 for(let i=0;i<12;i++)await run(input);assert.equal(pack.calls.filter(x=>x.id===loop).length,1);
 m.manualSpace.positionM[1]=120100;m.spaceTravel.altitudeM=120100;m.spaceTravel.phase='orbit';await run(input,vacuum);assert(ids(pack).includes(loop));assert(!ids(pack).includes('mars-wind')&&!ids(pack).includes('dust-hull-contact'));
 await run({},vacuum);assert.equal(m.manualSpace.boost,false);assert(!ids(pack).includes(loop));
 await run(input,vacuum);assert(ids(pack).includes(loop));audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);m.manualSpace.boost=false;m.manualSpace.throttle=0;await run({},vacuum);assert(!ids(pack).includes(loop));
 m.surface.cabins.ship.powerPercent=0;await run(input,vacuum);assert(!ids(pack).includes('cabin-ventilation')&&ids(pack).includes('suit-breath-calm')&&ids(pack).includes(loop));
 cfg.masterVolume=0;await run(input,vacuum);assert.equal(pack.voices.size,0);audio.destroy();await tick();assert(pack.disposed);
});
test('Actual authorized Astra bridge boost, coasting, expiry and unauthorized stale state have no duplicate/external sounds',async()=>{
 const m=flightMission();m.manualSpace.positionM=astraApproach(m);m.spaceTravel.phase='orbit';m.spaceTravel.altitudeM=m.manualSpace.positionM[1];syncVehicleOwner(m);assert(beginCarrierDock(m).ok);assert(authorizeVehicleDock(m));for(let i=0;i<400;i++)stepCarrierVisit(m,{},1/60);Object.assign(m.carrierVisit,{mode:'carrier',x:11.2,z:-1.73});assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));syncVehicleOwner(m);assert.equal(m.vehicleControl.owner,'astra-pilot');
 const {pack,audio}=await activePack(m);
 const run=async i=>{stepAstraPilot(m,i,1/60);audio.update(.05,{inside:true,flightControl:i,weather:vacuum});await tick();};
 for(let i=0;i<10;i++)await run({sprint:true});assert(m.astraFlight.boost);assert(ids(pack).includes(loop));assert.equal(pack.calls.filter(x=>x.id===loop).length,1);
 await run({});assert(!ids(pack).includes(loop));assert(Math.hypot(...m.astraFlight.velocityGameMps)>0,'still coasting, not still powered');
 await run({jump:true});assert(ids(pack).includes(loop));m.astraFlight.energyPercent=0;await run({sprint:true});assert(!ids(pack).includes(loop));
 m.astraFlight.boost=true;m.astraFlight.energyPercent=100;m.vehicleControl.bridgeAuthorized=false;audio.update(.05,{inside:true,flightControl:{sprint:true},weather:vacuum});await tick();assert(!ids(pack).includes(loop));assert(!pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'));audio.destroy();
});
test('Moon source readiness, actual flight command and EVA vacuum contact remain separate',async()=>{
 const m=moonMission();delete m.planetExpedition.moonSortie;assert(startMoonSortie(m,{ready:true}).ok);
 const {pack,audio}=await activePack(m),control={jump:true,sprint:true};const frame=(ready,paused=false)=>moonSortieAudioOptions(m,.05,{ready,paused,flightControl:control});
 audio.update(.05,frame(false));await tick();assert.equal(pack.voices.size,0);
 stepMoonSortie(m,tile,control,1/60);audio.update(.05,frame(true));await tick();assert(ids(pack).includes(loop));assert(!ids(pack).includes('mars-wind'));
 audio.update(.05,moonSortieAudioOptions(m,.05,{flightControl:{}}));await tick();assert(!ids(pack).includes(loop));
 m.planetExpedition.moonSortie.phase='eva';m.planetExpedition.moonSortie.player.grounded=true;audio.update(.05,frame(true));await tick();assert(!ids(pack).includes(loop));assert(ids(pack).includes('suit-breath-calm'));assert(!pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'));audio.destroy();
});
import {hoverAudioPosition,hoverAudioMotion,hoverMachineryDemand} from '../src/surface-audio-astra-v159.mjs';
test('Actual owner-authorized garage launch, hovercar travel and turn, source interruption, return and pause/mute never leak vacuum ambience',async()=>{
 const m=flightMission();m.manualSpace.positionM=astraApproach(m);m.spaceTravel.phase='orbit';m.spaceTravel.altitudeM=m.manualSpace.positionM[1];syncVehicleOwner(m);assert(beginCarrierDock(m).ok);assert(authorizeVehicleDock(m));for(let i=0;i<400;i++)stepCarrierVisit(m,{},1/60);assert(carrierAction(m,'leave-seat').ok);
 Object.assign(m.carrierVisit,{mode:'carrier',x:-30.2,z:7.2});syncVehicleOwner(m);assert.equal(carrierTarget(m),'board-hovercar');
 const {cfg,pack,audio}=await activePack(m);assert(carrierAction(m,'board-hovercar').ok);syncVehicleOwner(m);assert.equal(m.vehicleControl.owner,'hovercar');
 const dt=1/60;let sample=null;let launchHolds=0,launchRestarts=0,launchWait=false;
 async function run(input={},ready=true){
  const before=hoverAudioPosition(m),priorT=m.carrierVisit.t,wasActive=ids(pack).includes(loop),starts=pack.calls.filter(x=>x.id===loop).length;
  if(ready)stepCarrierVisit(m,input,dt);syncVehicleOwner(m);const after=hoverAudioPosition(m);sample=ready?hoverAudioMotion(before,after,dt):null;
  const opts={inside:true,hoverSourceReady:ready,hoverMotion:sample,flightControl:input,weather:vacuum};audio.update(dt,opts);await tick();
  const count=ids(pack).filter(id=>id===loop).length,demand=hoverMachineryDemand(m,opts),expected=cfg.sound&&cfg.masterVolume>0&&demand>0;
  assert.equal(count,expected?1:0,'one internal loop only for actual accepted, source-ready motion');
  assert.equal(pack.calls.filter(x=>x.id===loop).length-starts,expected&&!wasActive?1:0,'never restart a continuously active voice');
  assert(!ids(pack).some(x=>['mars-wind','dust-hull-contact','cabin-ventilation','rover-cabin-drive'].includes(x)),'no exterior or unrelated ambience even during a transition');
  // Outer shutter now genuinely holds the vehicle at a stationary safe point.
  // A continuous launch may therefore contain two distinct movement intervals.
  if(ready&&before?.mode==='hover-launch'&&after?.mode==='hover-launch'){
   const door=m.carrierVisit.outerDoorProgress.garage;
   if(sample?.linear===0&&sample?.angular===0){launchWait=true;launchHolds++;assert.deepEqual(before,after);assert.equal(m.carrierVisit.t,priorT);assert(door<.99999);assert.equal(count,0);}
   else if(launchWait){launchWait=false;launchRestarts++;assert(door>=.99999,'restart only after actual outer shutter clearance');assert(demand>0);assert.equal(count,1);assert.equal(pack.calls.filter(x=>x.id===loop).length-starts,1);}
  }
 }
 for(let i=0;i<90;i++)await run();assert(ids(pack).includes(loop));assert(launchHolds>0);assert.equal(launchRestarts,1);assert.equal(pack.calls.filter(x=>x.id===loop).length,1+launchRestarts);assert(ids(pack).includes('suit-breath-calm'));
 for(let i=0;i<100;i++)await run();assert.equal(m.carrierVisit.mode,'hover-flight');await run();assert(!ids(pack).includes(loop));
 const before=hoverAudioPosition(m);for(let i=0;i<12;i++)await run({forward:1,jump:true});assert(m.carrierVisit.hover.y>before.y);assert(ids(pack).includes(loop));assert(hoverMachineryDemand(m,{hoverSourceReady:true,hoverMotion:sample})>0);
 await run({forward:1},false);assert(!ids(pack).includes(loop));const still=hoverAudioPosition(m);await run({forward:1},false);assert.deepEqual(hoverAudioPosition(m),still);
 await run({right:1});assert(ids(pack).includes(loop),'actual turn-only game motion cue');
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);
 await run({});assert(!ids(pack).includes(loop));
 await run({forward:1});cfg.masterVolume=0;await run({forward:1});assert.equal(pack.voices.size,0);cfg.masterVolume=65;
 assert(carrierAction(m,'return-hovercar').ok);for(let i=0;i<120;i++)await run();assert(ids(pack).includes(loop));for(let i=0;i<130;i++)await run();assert.equal(m.carrierVisit.mode,'carrier');assert(!ids(pack).includes(loop));assert(!pack.calls.some(x=>['mars-wind','dust-hull-contact','cabin-ventilation','rover-cabin-drive'].includes(x.id)));
 audio.destroy();await tick();assert(pack.disposed);
});
import {AstraAudioPack as BreathPack} from '../src/astra-audio-pack-v157.mjs';
import {BREATH_ASSETS} from '../assets/audio/foley/manifest-breath-v157.mjs';
import {suitBreathDemand} from '../src/surface-audio-astra-v159.mjs';
import {stepSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
test('Original replacement breath file exact smooth envelopes, original source manifest intact, suit-only route',async()=>{
 const a=BREATH_ASSETS[0],verify=JSON.parse(fs.readFileSync(new URL('../assets/audio/foley/verification-breath-v157.json',import.meta.url))),bytes=fs.readFileSync(new URL('../assets/audio/'+a.file,import.meta.url));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.equal(verify.generated.clipped_samples,0);assert(verify.generated.crest_dB<verify.originals['suit-breath-calm'].crest_dB-5);assert(verify.generated.max_10ms_rms_step_dBFS<verify.originals['suit-breath-calm'].max_10ms_rms_step_dBFS-8);assert.equal(verify.breaths_per_loop,4);
 const raw=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));
 for(const id of ['suit-breath-calm','suit-breath-exertion']){const x=raw.assets.find(v=>v.id===id);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL('../assets/audio/'+x.file,import.meta.url))).digest('hex'),x.sha256);}
 const old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>raw});
 try{const p=new BreathPack();await p.init();assert.equal(p.getAsset('suit-breath-calm').file,a.file);assert.equal(p.getAsset('suit-breath-exertion').file,a.file);assert.equal(p.getAsset('hatch-unlatch').file,raw.assets.find(v=>v.id==='hatch-unlatch').file);assert.equal(p.manifest.assets.length,17);assert(canPlay(a,{...SILENT_CONTEXT,listener:'suit'}));assert(!canPlay(a,{...SILENT_CONTEXT,listener:'external'}));assert(!canPlay(a,{...SILENT_CONTEXT,listener:'cabin',cabinPressurized:true}));await p.dispose();}finally{globalThis.fetch=old;}
});
test('Continuous breath cue starts once and ramps with actual Moon EVA walk/sprint displacement; stops and recovers naturally without hatch sounds',async()=>{
 const m=moonMission(),s=m.planetExpedition.moonSortie;Object.assign(s,{phase:'eva'});Object.assign(s.player,{x:20,z:20,y:0,yaw:0,vy:0,grounded:true});
 const cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});const rates=[],originalPlay=pack.play.bind(pack);pack.play=async(id,o)=>{const voice=await originalPlay(id,o);if(id==='suit-breath-calm'&&voice)voice.setRate=r=>rates.push(r);return voice;};
 audio.activate();await tick();audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert.equal(audio.breathRate,1);assert(ids(pack).includes('suit-breath-calm'));
 const advance=async(input,n)=>{let d=0;for(let i=0;i<n;i++){const r=stepMoonSortie(m,tile,input,1/60);d+=r?.travel||0;if(i%6===5){audio.update(.1,moonSortieAudioOptions(m,.1,{distanceM:d,sprint:!!input.sprint}));d=0;await tick();}}};
 await advance({forward:1},180);const walk=audio.breathRate;assert(walk>1.2&&walk<1.42,walk);
 await advance({forward:1,sprint:true},180);const sprint=audio.breathRate;assert(sprint>walk&&sprint<1.59,sprint);
 await advance({},600);assert(audio.breathRate<1.03);assert.equal(pack.calls.filter(x=>x.id==='suit-breath-calm').length,1);assert(!pack.calls.some(x=>x.id==='suit-breath-exertion'||x.id.startsWith('hatch-')||x.id==='mars-wind'||x.id==='dust-hull-contact'));assert(rates.length>30);
 assert.equal(suitBreathDemand({suited:true,breathAllowed:true,walking:false,deckWalking:false},{speed:1200,sprint:true}),0);
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert(ids(pack).includes('suit-breath-calm'));cfg.sound=false;audio.update(.1,moonSortieAudioOptions(m,.1));await tick();assert.equal(pack.voices.size,0);audio.destroy();
});
import {gameAtmosphereWarning} from '../src/astra-game-warning-v157.mjs';
import {AstraAudioPack as WarningPack} from '../src/astra-audio-pack-v158.mjs';
test('Original game-only alert file exact, cabin/suit one-shot route, no exterior vacuum audio',async()=>{
 const a=BOUNDARY_WARNING_ASSETS[0],x=fs.readFileSync(new URL('../assets/audio/'+a.file,import.meta.url)),v=JSON.parse(fs.readFileSync(new URL('../assets/audio/foley/verification-boundary-v158.json',import.meta.url)));
 assert.equal(crypto.createHash('sha256').update(x).digest('hex'),a.sha256);assert.equal(v.clipped_samples,0);assert.equal(a.loop.enabled,false);assert(canPlay(a,{...SILENT_CONTEXT,listener:'suit'}));assert(canPlay(a,{...SILENT_CONTEXT,listener:'cabin',cabinPressurized:true}));assert(!canPlay(a,{...SILENT_CONTEXT,listener:'external'}));
 const raw=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url))),old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>raw});
 try{const p=new WarningPack();await p.init();assert.equal(p.manifest.assets.length,18);assert.equal(p.getAsset(a.id).file,a.file);assert.equal(p.getAsset('suit-breath-calm').file,'foley/suit-breath-v157.ogg');await p.dispose();}finally{globalThis.fetch=old;}
});
test('Actual owned Astra game warning hysteresis with one internal cue per entry, no repeats/paused/muted cue',async()=>{
 const m=flightMission();m.manualSpace.positionM=astraApproach(m);m.spaceTravel.phase='orbit';m.spaceTravel.altitudeM=m.manualSpace.positionM[1];syncVehicleOwner(m);assert(beginCarrierDock(m).ok);assert(authorizeVehicleDock(m));for(let i=0;i<400;i++)stepCarrierVisit(m,{},1/60);Object.assign(m.carrierVisit,{mode:'carrier',x:11.2,z:-1.73});assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));syncVehicleOwner(m);assert(gameAtmosphereWarning(m)?.active);
 const {pack,audio,cfg}=await activePack(m),warn='game-atmosphere-boundary-warning';
 const run=async (i={})=>{stepAstraPilot(m,i,1/60);audio.update(.05,{inside:true,flightControl:i,weather:vacuum});await tick();};
 await run();assert.equal(pack.calls.filter(x=>x.id===warn).length,1);assert.equal(pack.calls.find(x=>x.id===warn).loop,false);
 for(let i=0;i<30;i++)await run({forward:-1});assert.equal(pack.calls.filter(x=>x.id===warn).length,1);
 m.astraFlight.positionM[1]=125500;await run();assert(gameAtmosphereWarning(m)?.active);assert.equal(pack.calls.filter(x=>x.id===warn).length,1);
 m.astraFlight.positionM[1]=126100;await run();assert.equal(gameAtmosphereWarning(m),null);
 m.astraFlight.positionM[1]=124900;await run({forward:-1});assert(gameAtmosphereWarning(m)?.active);assert.equal(pack.calls.filter(x=>x.id===warn).length,2);
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);await run();assert.equal(pack.calls.filter(x=>x.id===warn).length,2);
 m.astraFlight.positionM[1]=126100;await run();cfg.sound=false;m.astraFlight.positionM[1]=124900;await run();assert.equal(pack.calls.filter(x=>x.id===warn).length,2);assert.equal(pack.voices.size,0);cfg.sound=true;
 m.astraFlight.active=false;syncVehicleOwner(m);await run();assert.equal(gameAtmosphereWarning(m),null);assert.equal(pack.calls.filter(x=>x.id===warn).length,2);assert(!pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'));
 audio.destroy();
});
test('Source stand-walk full stride maps to half-cycle footstep distance, stationary resets and no phantom sound',async()=>{
 const m=ensureSurface(makeMission());m.surface.interior=null;const {cfg,pack,audio}=await activePack(m),weather={pressurePa:610,densityKgM3:.016,gustMps:0,dust:0};
 const stride=1.336,step=stride/2,speed=1.55;let distance=0;for(let i=0;i<100;i++){const dt=.02;distance+=speed*dt;audio.update(dt,{speed,grounded:true,weather,sourceStepM:step});await tick();}
 assert.equal(audio.events,Math.floor(distance/step));assert(audio.events>=4&&audio.events<=5);
 const before=audio.events;for(let i=0;i<10;i++)audio.update(.02,{speed:0,grounded:true,weather,sourceStepM:step});assert.equal(audio.events,before);audio.destroy();
});
import {gameResourceWarning} from '../src/surface-audio-astra-v159.mjs';
import {AstraAudioPack as ResourcePack} from '../src/astra-audio-pack-v159.mjs';
test('Existing game-only resource warnings reuse exact internal one-shot asset and never invent atmospheric conditions',async()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url))),old=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>raw});
 try{const p=new ResourcePack();await p.init();assert.equal(p.manifest.assets.length,19);assert.equal(p.getAsset('game-resource-warning').file,p.getAsset('game-atmosphere-boundary-warning').file);assert.equal(p.getAsset('game-resource-warning').loop.enabled,false);await p.dispose();}finally{globalThis.fetch=old;}
 const m=flightMission();m.manualSpace.positionM[1]=1000;m.spaceTravel.altitudeM=1000;const {cfg,pack,audio}=await activePack(m);const id='game-resource-warning';
 stepManualSpace(m,{forward:1},1/60,{terrainHeight});audio.update(.05,{inside:true,weather:vacuum});await tick();assert(!pack.calls.some(x=>x.id===id));
 m.surface.flight.energyPercent=1;stepManualSpace(m,{forward:1},1/60,{terrainHeight});assert(m.manualSpace.lowReserve);audio.update(.05,{inside:true,weather:vacuum});await tick();assert.equal(pack.calls.filter(x=>x.id===id).length,1);
 for(let i=0;i<10;i++){audio.update(.05,{inside:true,weather:vacuum});await tick();}assert.equal(pack.calls.filter(x=>x.id===id).length,1);
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);
 // Other already-existing actual game state (depleted hovercar auto-return).
 const h=flightMission();h.manualSpace.positionM=astraApproach(h);h.spaceTravel.phase='orbit';h.spaceTravel.altitudeM=h.manualSpace.positionM[1];syncVehicleOwner(h);assert(beginCarrierDock(h).ok);assert(authorizeVehicleDock(h));for(let i=0;i<400;i++)stepCarrierVisit(h,{},1/60);assert(carrierAction(h,'leave-seat').ok);Object.assign(h.carrierVisit,{mode:'carrier',x:-30.2,z:7.2});assert(carrierAction(h,'board-hovercar').ok);syncVehicleOwner(h);for(let i=0;i<200;i++)stepCarrierVisit(h,{},1/60);h.carrierVisit.hover.charge=1.99;stepCarrierVisit(h,{},1/60);assert.equal(h.carrierVisit.mode,'hover-return');assert.equal(gameResourceWarning(h,{hoverSourceReady:true}),'hovercar-existing-depleted-return');assert.equal(gameResourceWarning(h,{hoverSourceReady:false}),null);
 const b=await activePack(h);b.audio.update(.05,{inside:true,hoverSourceReady:true,weather:vacuum});await tick();assert.equal(b.pack.calls.filter(x=>x.id===id).length,1);b.cfg.sound=false;b.audio.update(.05,{inside:true,hoverSourceReady:true,weather:vacuum});await tick();assert.equal(b.pack.voices.size,0);assert(!b.pack.calls.some(x=>x.id==='mars-wind'||x.id==='dust-hull-contact'));b.audio.destroy();
 const r=ensureSurface(makeMission());r.vehicleControl={owner:'rover'};r.surface.rover.driving=true;r.surface.rover.chargePercent=0;assert.equal(gameResourceWarning(r),'rover-existing-depleted');
 cfg.sound=false;audio.destroy();
});

test('Breath mix 10dB quieter, nonzero suit loop, no source replacement, preserves rate, master and pause',async()=>{
 const m=moonMission(),s=m.planetExpedition.moonSortie;s.phase='eva';s.player.grounded=true;
 const cfg=settings(),pack=new MockPack(),audio=new SurfaceAudio(cfg,m,{pack});const gains=[];const play=pack.play.bind(pack);pack.play=async(id,o)=>{const voice=await play(id,o);if(id==='suit-breath-calm'&&voice)voice.setGain=g=>gains.push(g);return voice;};
 const opt=moonSortieAudioOptions(m,.1);assert.equal(desiredAudio(m,opt,cfg).loops.get('suit-breath-calm'),.17);
 const sprint={...opt,speed:3,sprint:true,moonTravelM:.3};assert.equal(desiredAudio(m,sprint,cfg).loops.get('suit-breath-calm'),.2);
 audio.activate();await tick();audio.update(.1,opt);await tick();assert.equal(pack.calls.find(v=>v.id==='suit-breath-calm').gain,.17);assert.equal(pack.volume,.52);
 for(let i=0;i<90;i++){audio.update(.1,sprint);await tick();}assert(audio.breathRate>1.5);assert(gains.at(-1)>.19&&gains.at(-1)<=.20);assert.equal(pack.calls.filter(v=>v.id==='suit-breath-calm').length,1);
 cfg.masterVolume=25;audio.update(.1,sprint);await tick();assert.equal(pack.volume,.2);assert(ids(pack).includes('suit-breath-calm'));
 audio.update(0,{paused:true});await tick();assert.equal(pack.voices.size,0);audio.update(.1,opt);await tick();assert(ids(pack).includes('suit-breath-calm'));
 cfg.masterVolume=0;audio.update(.1,opt);await tick();assert.equal(pack.voices.size,0);cfg.masterVolume=65;cfg.sound=false;audio.update(.1,opt);await tick();assert.equal(pack.voices.size,0);audio.destroy();await tick();assert(pack.disposed);
 const v=JSON.parse(fs.readFileSync(new URL('../assets/audio/foley/verification-breath-v157.json',import.meta.url))).generated;assert(v.peak_dBFS+20*Math.log10(.2*.8)<-29);assert(20*Math.log10(.17/.53)<-9.8);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL('../assets/audio/foley/suit-breath-v157.ogg',import.meta.url))).digest('hex'),v.sha256);
});
