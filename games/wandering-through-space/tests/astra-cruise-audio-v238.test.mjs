import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {SurfaceAudio,flightMachineryDemand} from '../src/surface-audio-astra-v159.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v159.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,setAstraCruiseHold,astraApproach,selectAstraManualPace} from '../src/astra-pilot-state-v127.mjs';
import {syncVehicleOwner,authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
const orig=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));orig.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
class Pack{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.starts=[];this.audioContext=null;}
 async unlock(){this.audioContext={state:'running'};}async init(){}
 getAsset(id){return orig.assets.find(a=>a.id===id);}setVolume(v){this.volume=v;}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 async play(id,o){const asset=this.getAsset(id),c=o.contactEvent?{...this.context,hullContact:true}:this.context;assert(asset,id);assert(canPlay(asset,c),id);if(o.guard&&!o.guard())return null;const v={asset,loop:o.loop,stop:()=>this.voices.delete(v),setGain(){},setRate(){}};this.voices.add(v);this.starts.push({id,loop:o.loop,gain:o.gain});return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;this.disposed=true;}
}
const tick=()=>new Promise(r=>setImmediate(r)),epoch=Date.parse('2026-12-27T14:47:11.822Z');
const vacuum={pressurePa:0,densityKgM3:0,gustMps:50,dust:1},loop='equipment-coolant-pump';
test('Actual owned Astra manual cruise hold drives one internal source voice, stops on cancellation/pause/mute, no vacuum exterior',async()=>{
 Date.now=()=>epoch;const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const w={m,activeAstra:()=>m.astraFlight.active&&syncVehicleOwner(m).owner==='astra-pilot',overlay:null,onNotice(){}};
 const f=stationFlight(m),q=m.astraFlight;f.yaw=Math.PI;f.pitch=0;const pack=new Pack(),cfg={sound:true,masterVolume:65,externalMic:true},audio=new SurfaceAudio(cfg,m,{pack});
 audio.activate();await tick();
 const asset=pack.getAsset(loop),bytes=fs.readFileSync(new URL('../assets/audio/'+asset.file,import.meta.url));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'696482087c1c2255cf132b8dbdb9a69bc61b2125abaa0afcf3f57423c519465e');assert.deepEqual(asset.routes,['cabin_air','hull_contact']);assert.equal(pack.volume,.52);
 const starts=()=>pack.starts.filter(x=>x.id===loop).length,voices=()=>[...pack.voices].filter(x=>x.asset.id===loop).length;
 const step=async(input={},paused=false)=>{if(!paused){advanceCourse(w,input,1/60);const before=stationStepSnapshot(w);assert(stepAstraPilot(m,input,1/60));finishStationStep(w,before,1/60,input);}const opts={paused,inside:true,flightControl:input,weather:vacuum};audio.update(1/60,opts);await tick();assert(![...pack.voices].some(v=>['mars-wind','dust-hull-contact','rover-cabin-drive'].includes(v.asset.id)));return opts;};
 assert(await step({}));assert.equal(voices(),0);
 const before=f.position.slice();assert(setAstraCruiseHold(m,true));for(let i=0;i<60;i++){const o=await step();assert(q.cruiseHold);assert.equal(flightMachineryDemand(m,o),.62,'accepted real game hold without a raw input must demand original onboard sound');assert.equal(voices(),1);assert.equal(starts(),1);assert.equal(pack.starts.find(x=>x.id===loop).gain,.18+.38*.62);}
 assert(Math.hypot(...f.position.map((x,i)=>x-before[i]))>.01);assert.deepEqual(m.manualSpace.positionM,astraApproach(m));
 await step({right:1});assert(!q.cruiseHold);assert.equal(voices(),0);assert(Math.hypot(...q.velocityGameMps)>0,'coasting must not sound like powered hold');
 await step({sprint:true});assert(q.boost);assert.equal(voices(),1);assert.equal(starts(),2);
 await step();assert(!q.boost);assert.equal(voices(),0);
 assert(selectAstraManualPace(m,'travel1000'));assert(setAstraCruiseHold(m,true));const beforeTravel=f.position.slice();for(let i=0;i<30;i++)await step();assert(Math.hypot(...f.position.map((x,i)=>x-beforeTravel[i]))>1);assert.equal(voices(),1);assert.equal(starts(),3);
 await step({},true);assert.equal(pack.voices.size,0);assert(setAstraCruiseHold(m,false));await step();assert.equal(voices(),0);assert.equal(starts(),3);
 assert(setAstraCruiseHold(m,true));await step();assert.equal(voices(),1);cfg.masterVolume=0;await step();assert.equal(pack.voices.size,0);cfg.masterVolume=65;await step();assert.equal(voices(),1);assert.equal(starts(),5);
 assert(setAstraCruiseHold(m,false));await step();assert.equal(voices(),0);
 // Actual existing game-only clearance guard cancels hold and sound.
 const mars=BODIES.find(b=>b.id==='mars'),center=gameBodyCenter(f,'mars',epoch);assert(selectAstraManualPace(m,'10'));f.position=center.map((x,i)=>x+[0,0,mars.radiusKm+3][i]);f.offset=[0,0,mars.radiusKm+3];f.lock='mars';f.target='mars';f.yaw=f.pitch=0;q.velocityGameMps=[0,0,0];assert(setAstraCruiseHold(m,true));
 for(let i=0;i<500&&f.phase!=='Clearance hold';i++)await step();
 assert.equal(f.phase,'Clearance hold');assert.equal(q.cruiseHold,false);assert.equal(voices(),0);
 q.cruiseHold=true;f.route={scope:'test invalid stale concurrent route'};assert.equal(flightMachineryDemand(m,{flightControl:{},weather:vacuum}),0);f.route=null;m.vehicleControl.bridgeAuthorized=false;audio.update(1/60,{inside:true,weather:vacuum});await tick();assert.equal(voices(),0);
 assert(!pack.starts.some(x=>['mars-wind','dust-hull-contact','rover-cabin-drive'].includes(x.id)));audio.destroy();await tick();assert(pack.disposed);assert.equal(pack.voices.size,0);
});
