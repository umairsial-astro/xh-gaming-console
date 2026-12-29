import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {sourceMotionCycleM,acceptedSourceCadence,standWalkStrideM} from '../src/source-gait-cadence-v209.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stepCarrierVisit,carrierFootY,carrierPosition,canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {enrichAstraMotionInput} from '../src/astra-motion-input-v113.mjs';
import {SurfaceAudio,carrierDeckPosition,primaryDeckPosition,hoverAudioPosition,hoverAudioMotion,desiredAudio} from '../src/surface-audio-astra-v159.mjs';
import {astraGroundChapter} from '../src/astra-ground-chapter-v226.mjs';
import {onStairs} from '../src/surface-physics-core-mars-v118.mjs';
import {moonSortieActive} from '../src/moon-sortie-state-v139.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v159.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));manifest.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
const tick=()=>new Promise(r=>setImmediate(r));
class MockPack{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.audioContext=null;}
 async unlock(){this.audioContext={state:'running'};}async init(){}async load(){}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}setVolume(v){this.volume=v;}
 async play(id,o){const asset=this.getAsset(id),c=o.contactEvent?{...this.context,hullContact:true}:this.context;assert(asset,id);assert(canPlay(asset,c),id);if(o.guard&&!o.guard())return null;this.calls.push({id,...o});let v={asset,stop:()=>this.voices.delete(v),setGain(){},setRate(){}};this.voices.add(v);return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;}
}
const deckPosition=m=>m.carrierVisit?carrierDeckPosition(m.carrierVisit):primaryDeckPosition(m);
const text=readFileSync(new URL('../src/surface-world-deck-audio-v145.mjs',import.meta.url),'utf8');
const methods=text.slice(text.indexOf(' frame(t){'),text.lastIndexOf('\n}'));
assert(methods.includes('acceptedSourceCadence'));
const dt=1/60;
class Base {
 frame(){const d=this.stepSimulation(this.control,dt);if(this.visiblePose){const p=carrierPosition(this.m.carrierVisit),root=this.player;root.position.set(...p);root.rotation.y=this.m.player.bodyYawRad+Math.PI;poseUserAstronaut(root,enrichAstraMotionInput(this,{stance:this.m.player.stance,dt,speed:this.accepted/dt,strideDistance:this.accepted,grounded:true,sprint:this.control.sprint}));}this.audio.update(dt,{flightControl:this.control,inside:true,grounded:false,speed:0});return d;}
 stepSimulation(input,step){const p=carrierPosition(this.m.carrierVisit);const r=stepCarrierVisit(this.m,input,step),q=carrierPosition(this.m.carrierVisit);this.accepted=Math.hypot(q[0]-p[0],q[2]-p[2]);return r;}
}
const World=new Function('Base','moonSortieActive','deckPosition','hoverAudioPosition','hoverAudioMotion','acceptedSourceCadence','carrierFootY','onStairs','astraGroundChapter','return class extends Base{'+methods+'}')(Base,moonSortieActive,deckPosition,hoverAudioPosition,hoverAudioMotion,acceptedSourceCadence,carrierFootY,onStairs,astraGroundChapter);
async function fixture(stance,visiblePose){
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const c=m.carrierVisit;Object.assign(c,{mode:'carrier',x:-13,z:0,yaw:-Math.PI/2,seated:false});m.player.stance=stance;m.player.bodyYawRad=c.yaw;
 c.doors.Hatch_2=true;c.doorProgress.Hatch_2=1;c.doors.Hatch_3=true;c.doorProgress.Hatch_3=1;assert(canWalkCarrier(c,c.x,c.z));
 const player=await loadUserAstronaut({software:true}),rig=player.userData.userRig;assert.equal(rig.meta.jointNames.length,71);assert(rig.astraMotion);
 player.position.set(...carrierPosition(c));player.rotation.y=c.yaw+Math.PI;
 if(visiblePose)for(let i=0;i<(stance==='stand'?30:150);i++)poseUserAstronaut(player,enrichAstraMotionInput({m,player},{stance,dt,speed:0,strideDistance:0,grounded:true}));
 const pack=new MockPack(),audio=new SurfaceAudio({sound:true,masterVolume:65,externalMic:true},m,{pack});
 audio.activate();await tick();const world=new World();Object.assign(world,{m,player,audio,visiblePose,_carrierView:{deck:{}},control:{forward:1}});
 const captured=[];const update=audio.update;audio.update=function(d,o){captured.push(o);return update.call(this,d,o);};
 return {m,c,world,player,rig,audio,pack,captured};
}
test('actual source rig contact cadence equals accepted carrier walk and independent fresh FPP audio, including stale rig',async()=>{
 const A=await fixture('stand',false),B=await fixture('stand',true);let travel=0,actualContacts=0,prior=B.rig.motionDiagnostics.support.slice(),phase=0;
 const legacyPack=new MockPack(),legacy=new SurfaceAudio({sound:true,masterVolume:65,externalMic:true},A.m,{pack:legacyPack});legacy.activate();await tick();
 // A deliberately stale visible-pose record must not change fresh FPP routing.
 const hiddenPose=A.rig.astraMotion.output.slice();A.rig.motionDiagnostics={clip:'walk',strideM:.90,stale:true};
 for(let i=0;i<360;i++){
  A.world.frame();B.world.frame();await tick();assert.equal(A.world.accepted,B.world.accepted);travel+=A.world.accepted;const a=A.captured.at(-1),b=B.captured.at(-1);assert(a.sourceCadence);assert.equal(a.sourceStepM,b.sourceStepM);
  assert.equal(a.sourceStepM,B.rig.motionDiagnostics.strideM*.5);const {sourceCadence,sourceStepM,sourceSprint,...old}=a;legacy.update(dt,old);await tick();
  phase+=A.world.accepted/a.sourceStepM;const support=B.rig.motionDiagnostics.support;for(let j=0;j<2;j++)if(support[j]&&!prior[j])actualContacts++;prior=support.slice();
 }
 assert.deepEqual(A.rig.astraMotion.output,hiddenPose,'no hidden-avatar skinning');assert.equal(A.rig.motionDiagnostics.stale,true);assert.equal(A.audio.events,B.audio.events);assert.equal(A.audio.events,Math.floor(phase));assert(Math.abs(A.audio.events-actualContacts)<=1);assert(A.audio.events<legacy.events);
 assert.equal(A.pack.calls.filter(x=>x.id==='metal-deck-contact').length,A.audio.events);assert(!A.pack.calls.some(x=>x.id==='mars-wind'));
 A.world.control={};B.world.control={};for(let i=0;i<30;i++){A.world.frame();B.world.frame();await tick();}
 assert.equal(A.audio.events,B.audio.events);const count=A.audio.events;A.audio.update(0,{paused:true});assert.equal(A.pack.voices.size,0);A.audio.settings.sound=false;A.world.control={forward:1};for(let i=0;i<40;i++)A.world.frame();assert.equal(A.audio.events,count);A.audio.destroy();B.audio.destroy();
 console.log(JSON.stringify({travel,sourceAudioSteps:count,oldFreshFPP:legacy.events,actualSourceContacts:actualContacts,stepM:standWalkStrideM(1.45)*.5}));legacy.destroy();
});
test('current crouch adaptation and variable actual stride use normalized step phase without stale walk record',async()=>{
 const f=await fixture('crouch',true);let phase=0;for(let i=0;i<160;i++){f.world.frame();await tick();const o=f.captured.at(-1);assert.equal(o.sourceStepM,.255);assert.equal(f.rig.motionDiagnostics.strideM*.5,.255);phase+=f.world.accepted/o.sourceStepM;}
 assert.equal(f.audio.events,Math.floor(phase));const before=f.audio.events;
 for(let i=0;i<80;i++){f.world.control={forward:i%2?.5:1};f.world.frame();await tick();phase+=f.world.accepted/f.captured.at(-1).sourceStepM;}
 assert.equal(f.audio.events,Math.floor(phase));assert(f.audio.events>before);f.audio.destroy();
});
test('source gait options match stand/run/stairs, and isolated non-walking/legacy routes remain unchanged',()=>{
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);m.player.stance='stand';const o={speed:1.45,deckTravelM:.025,flightControl:{sprint:true}};
 assert.equal(acceptedSourceCadence(m,o,true).sourceStepM,standWalkStrideM(1.45)*.5);assert.equal(acceptedSourceCadence(m,o,true).sourceSprint,false);assert.equal(acceptedSourceCadence(m,o,true,true).sourceStepM,.25335);assert.equal(acceptedSourceCadence(m,{...o,flightControl:{}},true).sourceStepM,standWalkStrideM(1.45)*.5);
 assert.deepEqual(acceptedSourceCadence(m,{...o,paused:true},true),{});assert.deepEqual(acceptedSourceCadence(m,{...o,speed:0},true),{});assert.deepEqual(acceptedSourceCadence(m,o,false),{});
 m.carrierVisit.seated=true;assert.deepEqual(acceptedSourceCadence(m,o,true),{});m.carrierVisit.seated=false;m.carrierVisit.mode='hover-flight';assert.deepEqual(acceptedSourceCadence(m,o,true),{});
 delete m.carrierVisit;delete m.spaceTravel;m.surface.rover.driving=true;assert.deepEqual(acceptedSourceCadence(m,{...o,grounded:true},true),{});
 m.surface.rover.driving=false;m.player.stance='prone';assert.deepEqual(acceptedSourceCadence(m,{...o,grounded:true},true),{});
 assert.equal(sourceMotionCycleM({stance:'stand',speed:1.55}),1.336);assert.equal(desiredAudio(m,{speed:0,grounded:true},{sound:true}).breathDemand,0);
});
test('stand analog speed changes retain exact normalized source-contact phase and live suit breath uses accepted movement only',async()=>{
 const f=await fixture('stand',true);let phase=0;for(let i=0;i<180;i++){f.world.control={forward:i%24<12?.4:1};f.world.frame();await tick();const o=f.captured.at(-1);assert.equal(o.sourceStepM,f.rig.motionDiagnostics.strideM*.5);phase+=f.world.accepted/o.sourceStepM;}assert.equal(f.audio.events,Math.floor(phase));f.audio.destroy();
 const m=f.m;Object.assign(m.carrierVisit,{mode:'carrier',x:-26,z:4,seated:false});const wet={deckTravelM:.024,speed:1.44,flightControl:{sprint:false}},a=desiredAudio(m,wet,{sound:true,externalMic:true});assert.equal(a.breathDemand,1.44/2.7);assert.equal(a.q.context.medium,'vacuum');assert(!a.loops.has('mars-wind'));assert.equal(a.loops.get('suit-breath-calm'),.17+.03*a.breathDemand);
 assert.equal(desiredAudio(m,{...wet,speed:0,deckTravelM:0},{sound:true}).breathDemand,0);assert.deepEqual(acceptedSourceCadence(m,{...wet,speed:0,deckTravelM:0},true),{});
});

test('actual accepted carrier Shift uses exact walk source pose and existing foot cue cadence, never a false run',async()=>{
 const A=await fixture('stand',true),B=await fixture('stand',true);const start=A.c.x;
 A.world.control={forward:1};B.world.control={forward:1,sprint:true};let travel=0,phase=0;for(let i=0;i<180;i++){
  A.world.frame();B.world.frame();await tick();assert.equal(A.world.accepted,B.world.accepted);assert.equal(A.c.x,B.c.x);assert.equal(A.c.z,B.c.z);travel+=A.world.accepted;
  const a=A.captured.at(-1),b=B.captured.at(-1);assert.deepEqual({sourceCadence:a.sourceCadence,sourceStepM:a.sourceStepM,sourceSprint:a.sourceSprint},{sourceCadence:b.sourceCadence,sourceStepM:b.sourceStepM,sourceSprint:b.sourceSprint});assert.equal(a.sourceSprint,false);assert.equal(A.rig.motionDiagnostics.clip,'walk');assert.equal(B.rig.motionDiagnostics.clip,'walk');assert.equal(A.rig.gait.phase,B.rig.gait.phase);assert.deepEqual(A.rig.astraMotion.output,B.rig.astraMotion.output);assert.deepEqual(A.rig.motionDiagnostics.support,B.rig.motionDiagnostics.support);phase+=A.world.accepted/a.sourceStepM;
 }
 assert(Math.abs(travel-1.45*3)<1e-7);assert.equal(A.audio.events,B.audio.events);assert.equal(A.audio.events,Math.floor(phase));assert.equal(A.pack.calls.filter(x=>x.id==='metal-deck-contact').length,B.pack.calls.filter(x=>x.id==='metal-deck-contact').length);assert.equal(A.c.x,B.c.x);assert(A.c.x!==start);A.audio.destroy();B.audio.destroy();
 console.log('same accepted 4.35m carrier Shift and ordinary, original source walk output and metal foot cues exact');
});
