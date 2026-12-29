import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {SurfaceAudio,gameResourceWarning,gameResourceWarnings} from '../src/surface-audio-astra-v159.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v159.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,setAstraCruiseHold,setAstraSpeedScale} from '../src/astra-pilot-state-v127.mjs';
import {syncVehicleOwner,authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';import {gameAtmosphereWarning} from '../src/astra-game-warning-v157.mjs';import {astraLightingState} from '../src/astra-station-lighting-v225.mjs';
const orig=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));orig.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
const idB='game-atmosphere-boundary-warning',idR='game-resource-warning',alert=id=>[idB,idR].includes(id);
class Pack{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.starts=[];this.audioContext=null;this.held=[];this.hold=false;}
 async unlock(){this.audioContext={state:'running'};}async init(){}
 getAsset(id){return orig.assets.find(a=>a.id===id);}setVolume(v){this.volume=v;}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 async play(id,o){const asset=this.getAsset(id);assert(asset,id);if(this.hold&&alert(id))await new Promise(resolve=>this.held.push(resolve));if(o.guard&&!o.guard())return null;const c=o.contactEvent?{...this.context,hullContact:true}:this.context;if(!canPlay(asset,c))return null;const v={asset,loop:o.loop,stop:()=>this.voices.delete(v),setGain(){},setRate(){}};this.voices.add(v);this.starts.push({id,loop:o.loop,gain:o.gain,context:c});return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;this.disposed=true;}
}
const tick=()=>new Promise(r=>setImmediate(r)),epoch=Date.parse('2026-12-27T14:47:11.822Z');
const weather={pressurePa:0,densityKgM3:0,gustMps:50,dust:1};Date.now=()=>epoch;
async function make({ground=false,pilot=true}={}){
 const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;if(ground)m.pendingAstraGroundStart=true;initializeAstraStart(m);
 if(pilot){assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');}
 const pack=new Pack(),cfg={sound:true,masterVolume:65,externalMic:true},audio=new SurfaceAudio(cfg,m,{pack});audio.activate();await tick();
 const opts={inside:true,weather};
 const run=async(extra={})=>{audio.update(1/60,{...opts,...extra});await tick();assert([...pack.voices].filter(v=>alert(v.asset.id)).length<=1,'never overlapping same-file game alerts');assert(!pack.starts.some(x=>['mars-wind','dust-hull-contact'].includes(x.id)));};
 const count=id=>pack.starts.filter(x=>id?x.id===id:alert(x.id)).length;
 const finish=async()=>{audio.destroy();await tick();assert(pack.disposed);assert.equal(pack.voices.size,0);};
 return {m,pack,cfg,audio,run,count,finish};
}
test('Actual game source clearance and existing emergency/low-oxygen states produce internal once-only pulses, pause/mute and recovery do not duplicate',async()=>{
 const a=await make(),{m,audio,run,count,pack,cfg}=a,q=m.astraFlight;
 assert(gameAtmosphereWarning(m));await run();assert.equal(count(idB),1);assert.equal(count(idR),0);
 const original=pack.getAsset(idB);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL('../assets/audio/'+original.file,import.meta.url))).digest('hex'),original.sha256);assert.deepEqual(original.routes,['suit_internal','cabin_air']);assert.equal(original.loop.enabled,false);assert.equal(pack.volume,.52);
 // Existing HUD exactly p.oxygenPercent <20; no invented threshold.
 m.player.oxygenPercent=20;await run();assert.equal(count(idR),0);m.player.oxygenPercent=19.99;await run();assert.equal(gameResourceWarning(m),'astra-existing-low-oxygen');assert.equal(count(idR),1);
 for(let i=0;i<20;i++)await run();assert.equal(count(idR),1);
 // Existing lamp emergency red at zero oxygen; distinct actual critical escalation.
 m.player.oxygenPercent=0;await run();assert.equal(astraLightingState(m).mode,'emergency');assert.deepEqual(gameResourceWarnings(m),['astra-existing-emergency','astra-existing-low-oxygen']);assert.equal(count(idR),2);
 m.player.oxygenPercent=10;await run();assert.equal(count(idR),2,'recovery to still-existing low O2 cannot repeat low warning');m.player.oxygenPercent=100;await run();
 // Actual native game contact path, not a manually fabricated warning phase.
 const w={m,activeAstra:()=>m.astraFlight.active&&syncVehicleOwner(m).owner==='astra-pilot',overlay:null,onNotice(){}};
 const f=stationFlight(m),mars=BODIES.find(b=>b.id==='mars'),center=gameBodyCenter(f,'mars',epoch);
 f.position=center.map((x,i)=>x+[0,0,mars.radiusKm+3][i]);f.offset=[0,0,mars.radiusKm+3];f.lock='mars';f.target='mars';f.yaw=f.pitch=0;assert(setAstraSpeedScale(m,10));q.velocityGameMps=[0,0,0];assert(setAstraCruiseHold(m,true));
 for(let i=0;i<500&&f.phase!=='Clearance hold';i++){advanceCourse(w,{},1/60);const before=stationStepSnapshot(w);assert(stepAstraPilot(m,{},1/60));finishStationStep(w,before,1/60,{});await run();}
 assert.equal(f.phase,'Clearance hold');assert.equal(q.cruiseHold,false);assert.equal(astraLightingState(m).mode,'danger');assert.equal(count(idR),3);assert.equal(gameResourceWarning(m),'astra-existing-clearance-hold');
 // Paused and muted: no duplicate on same surviving source event.
 await run({paused:true});assert.equal(pack.voices.size,0);await run();assert.equal(count(idR),3);cfg.masterVolume=0;await run();assert.equal(pack.voices.size,0);cfg.masterVolume=65;await run();assert.equal(count(idR),3);
 q.energyPercent=0;await run();assert.equal(astraLightingState(m).mode,'emergency');assert.equal(count(idR),4);q.energyPercent=100;await run();assert.equal(count(idR),4,'clearance already active during new emergency; do not repeat on recovery');
 // Return to actual native state approach, independent resource re-entry.
 m.player.oxygenPercent=19;await run();assert.equal(count(idR),5);m.player.oxygenPercent=40;await run();m.player.oxygenPercent=19;await run();assert.equal(count(idR),6);
 // Owner-invalid/stale warning cannot make an audible new station cue.
 m.vehicleControl.bridgeAuthorized=false;m.player.oxygenPercent=100;await run();m.player.oxygenPercent=0;await run();assert.equal(count(idR),6);
 const all=pack.starts.filter(x=>alert(x.id));assert(all.every(x=>x.loop===false&&['cabin','suit'].includes(x.context.listener)&&x.context.medium==='vacuum'));
 await a.finish();
});
test('Actual ground chapter and simultaneous initial conditions: no fictional orbital warning or overlapping duplicate;',async()=>{
 const b=await make({ground:true});assert(b.m.astraGroundChapter);await b.run();assert.equal(b.count(),0,'same ground-vs-orbit exception as HUD');b.m.player.oxygenPercent=19;await b.run();assert.equal(b.count(idR),1);assert.equal(b.count(idB),0);await b.finish();
 const a=await make();a.m.player.oxygenPercent=0;await a.run();assert.equal(a.count(),1);assert.equal(a.count(idR),1);assert.equal(a.count(idB),0);a.m.player.oxygenPercent=100;await a.run();assert.equal(a.count(),1,'clearing high priority state must not replay already-seen boundary');await a.finish();
});
test('New resource cue supersedes unfinished boundary decode; stale, paused or muted cue never resurrects',async()=>{
 const a=await make(),{m,pack}=a;pack.hold=true;await a.run();assert.equal(pack.held.length,1);assert.equal(a.count(),0);
 m.player.oxygenPercent=0;await a.run();assert.equal(pack.held.length,2);for(const r of pack.held.splice(0))r();await tick();assert.equal(a.count(),1);assert.equal(a.count(idR),1);assert.equal(a.count(idB),0);
 m.player.oxygenPercent=100;await a.run();m.player.oxygenPercent=19;await a.run();assert.equal(pack.held.length,1);await a.run({paused:true});for(const r of pack.held.splice(0))r();await tick();assert.equal(a.count(),1);assert.equal(pack.voices.size,0);
 await a.finish();
});
test('Actual source-suited Astra crew and silent muted entry retain no exterior vacuum audio',async()=>{
 const a=await make({pilot:false}),{m,cfg,pack}=a;assert.equal(syncVehicleOwner(m).owner,'astra-walk');
 // Source-validated restored dock walkway location (not a simulated movement).
 const {canWalkCarrier}=await import('../src/carrier-state-v124-dock.mjs');assert(canWalkCarrier(m.carrierVisit,-26,4));m.carrierVisit.x=-26;m.carrierVisit.z=4;assert.equal(syncVehicleOwner(m).owner,'astra-walk');
 cfg.sound=false;m.player.oxygenPercent=19;await a.run();assert.equal(a.count(),0);assert.equal(pack.voices.size,0);
 cfg.sound=true;await a.run();assert.equal(a.count(idR),1);assert.equal(pack.starts.find(x=>x.id===idR).context.listener,'suit');assert.equal(pack.starts.find(x=>x.id===idR).context.medium,'vacuum');
 await a.run();assert.equal(a.count(idR),1);await a.finish();
});
