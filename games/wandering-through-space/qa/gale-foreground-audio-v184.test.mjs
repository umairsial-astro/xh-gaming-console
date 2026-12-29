import {execFileSync} from 'node:child_process';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import crypto from 'node:crypto';import * as T from '../vendor/three/three.module.min.js';
import * as mars from '../src/planetary/mars.mjs';
import {loadMarsTile} from '../src/mars-source-terrain-v119.mjs';
import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
import {surveyClock,sampleSurfaceWeather,stepPlanetSurface} from '../src/planet-surface-v168.mjs';
import {SurfaceAudio,desiredAudio} from '../src/surface-audio-astra-v159.mjs';
import {AstraAudioPack,SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v159.mjs';
const read=async url=>new Response(await fs.readFile(new URL(url)));
const textureLoader=async url=>{const bytes=await fs.readFile(new URL(url));const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:bytes,maxBuffer:8*1024*1024});return new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);};
const settings=()=>({sound:true,masterVolume:65,externalMic:true});
const tick=()=>new Promise(r=>setImmediate(r));
const manifest=JSON.parse(await fs.readFile(new URL('../assets/audio/manifest.json',import.meta.url),'utf8'));
const wind=manifest.assets.find(a=>a.id==='mars-wind'),windBytes=await fs.readFile(new URL('../assets/audio/'+wind.file,import.meta.url));
const staleMission=()=>({worldId:'mars',phase:'space',player:{healthPercent:100,oxygenPercent:100},spaceTravel:{phase:'orbit'},carrierVisit:{mode:'carrier',x:10,z:0,doors:{Hatch_1:false,Hatch_2:false,Hatch_3:false}},surface:{cabins:{ship:{airSeconds:1000,powerPercent:100}},rover:{driving:false},flight:{piloting:false}},vehicleControl:{owner:'astra-pilot',bridgeAuthorized:true},astraFlight:{active:true,energyPercent:100,boost:true}});
const staleOpts={speed:40,flightControl:{jump:true,sprint:true},grounded:true,deckTravelM:10,inside:true,weather:{pressurePa:999,densityKgM3:10,dust:1,gustMps:30}};
async function gale(){const [a,b]=await Promise.all(['local','context'].map(k=>loadMarsTile(k,{fetchImpl:read,textureLoader})));const {root,field}=createGaleSurvey(a,{context:b,software:true});const timing=surveyClock('mars',mars.profile,mars),anchor=new T.Vector3(field.start.x,field.start.y,field.start.z),sky=new T.Color(0xa08775),direction=new T.Vector3(),scene=new T.Scene();scene.userData.sky={horizon:sky.clone(),ground:sky.clone(),day:1};const v={active:true,id:'mars',profile:mars.profile,module:mars,root,scene,field,measured:true,anchor,position:anchor.clone().add(new T.Vector3(0,0,2.3)),yaw:0,pitch:0,velocityY:0,jumpDown:false,elapsed:0,weather:null,weatherArgs:timing.args,weatherSampler:timing.sample,clock:timing.state,nextWeather:0,wind:new T.Vector3(),sun:new T.DirectionalLight(),ambient:new T.HemisphereLight(),sunDirection:direction,sky,dayColor:sky.clone(),nightColor:new T.Color(0),cloudColor:sky.clone(),starOrientation:new T.Quaternion(),starMatrix:new T.Matrix4(),skyOptions:{},lastHud:-1};v.position.y=field.heightAt(v.position.x,v.position.z);sampleSurfaceWeather(v);return v;}
test('native Gale collision walk and actual local weather select only original optional external wind',async()=>{
 const v=await gale(),start=v.position.clone(),m=staleMission(),before=JSON.stringify(m),cfg=settings();const w={m,planetSurface:v,root:{dataset:{}},overlay:null};const old=globalThis.document;globalThis.document={getElementById:()=>null};
 try{for(let i=0;i<120;i++)stepPlanetSurface(w,{forward:1},1/60);}finally{globalThis.document=old;}
 assert.ok(v.position.distanceTo(start)>2);assert.equal(v.field.measuredSourceValidated,true);assert.ok(v.weather.pressurePa>500&&v.weather.temperatureK>0&&v.weather.windMps>0);
 const a=desiredAudio(m,staleOpts,cfg,v);assert.deepEqual([...a.loops.keys()],['mars-wind']);assert.equal(a.q.context.medium,'atmosphere');assert.equal(a.q.context.listener,'external');assert.equal(a.q.context.hullContact,false);assert.equal(a.q.pressure,v.weather.pressurePa);assert.equal(a.q.gust,v.weather.windMps);assert.equal(a.stepAsset,null);assert.ok(canPlay(wind,a.q.context));assert.ok(!canPlay(manifest.assets.find(a=>a.id==='dust-hull-contact'),a.q.context));assert.equal(JSON.stringify(m),before);
 v.weatherArgs.storm=.8;sampleSurfaceWeather(v);const storm=desiredAudio(m,staleOpts,cfg,v);assert.ok(storm.loops.get('mars-wind')>a.loops.get('mars-wind'));
 for(const id of ['mercury','moon','pluto','venus','earth']){const q=desiredAudio(m,staleOpts,cfg,{...v,id});assert.equal(q.loops.size,0,id);assert.equal(q.q.context.medium,'vacuum');assert.equal(q.stepAsset,null)}
 for(const other of [{...v,kind:'venus-ovda-regional-observation'},{...v,measured:false},{...v,weather:{...v.weather,live:true}},{...v,weather:{...v.weather,windMps:0}},{...v,weather:{...v.weather,pressurePa:0}}])assert.equal(desiredAudio(m,staleOpts,cfg,other).loops.size,0);
 assert.equal(desiredAudio(m,staleOpts,{...cfg,externalMic:false},v).loops.size,0);assert.equal(desiredAudio(m,{...staleOpts,paused:true},cfg,v).loops.size,0);
 console.log(JSON.stringify({groundDistanceM:v.position.distanceTo(start),clearGain:a.loops.get('mars-wind'),stormGain:storm.loops.get('mars-wind'),pressurePa:a.q.pressure,windMps:a.q.gust}));
});
class Param{constructor(){this.value=0}setValueAtTime(v){this.value=v}linearRampToValueAtTime(v){this.value=v}setTargetAtTime(v){this.value=v}cancelScheduledValues(){}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param()}connect(n){return n}disconnect(){this.disconnected=true}}
class Context{constructor(){this.state='running';this.currentTime=0;this.destination=new Node();this.sources=[];this.decodes=0}createGain(){return new Node()}createBiquadFilter(){return new Node()}createBufferSource(){const s=new Node();s.playbackRate=new Param();s.start=()=>{s.started=true};s.stop=()=>{s.stopped=true};this.sources.push(s);return s}async decodeAudioData(data){assert.equal(Buffer.from(data).subarray(0,4).toString(),'OggS');assert.equal(crypto.createHash('sha256').update(Buffer.from(data)).digest('hex'),wind.sha256);this.decodes++;return{duration:wind.duration_seconds}}async close(){this.state='closed'}}
test('actual AstraAudioPack route, native OGG checksum, scope transition, map pause, mute, return/primary isolation',async()=>{
 const oldFetch=globalThis.fetch;globalThis.fetch=async u=>{const url=String(u);if(url.endsWith('/manifest.json'))return new Response(JSON.stringify(manifest));if(url.endsWith('/mars-wind.ogg'))return new Response(windBytes);throw Error('Any stale non-wind request fails fixture: '+url)};
 try{const p=new AstraAudioPack({baseURL:'https://example.invalid/audio/'});await p.init();const ctx=new Context();p.audioContext=ctx;p.master=ctx.createGain();const cfg=settings(),m=staleMission(),a=new SurfaceAudio(cfg,m,{pack:p});a.ready=true;const v=await gale(),before=JSON.stringify(m);a.setForegroundSurvey(v);
 const update=async opts=>{a.update(.033,{...staleOpts,...opts});for(let i=0;i<4;i++)await tick()};const ids=()=>[...p.voices].map(x=>x.asset.id);
 await update();assert.deepEqual(ids(),['mars-wind']);assert.equal(ctx.decodes,1);assert.equal(ctx.sources[0].loop,true);await update();assert.equal(ctx.sources.length,1);
 await update({paused:true});assert.equal(p.voices.size,0);assert.equal(ctx.sources[0].stopped,true);await update({paused:false});assert.deepEqual(ids(),['mars-wind']);assert.equal(ctx.decodes,1);
 cfg.externalMic=false;await update();assert.equal(p.voices.size,0);cfg.externalMic=true;await update();assert.deepEqual(ids(),['mars-wind']);
 cfg.sound=false;await update();assert.equal(p.voices.size,0);cfg.sound=true;cfg.masterVolume=0;await update();assert.equal(p.voices.size,0);cfg.masterVolume=65;await update();assert.deepEqual(ids(),['mars-wind']);
 const moon={...v,id:'moon'};a.setForegroundSurvey(moon);await update();assert.equal(p.voices.size,0);assert.equal(p.context.medium,'vacuum');a.setForegroundSurvey(v);await update();assert.deepEqual(ids(),['mars-wind']);
 v.active=false;await update({paused:true});assert.equal(p.voices.size,0);assert.equal(a.foregroundSurvey,null);assert.deepEqual([...desiredAudio(m,staleOpts,cfg).loops.keys()].sort(),['cabin-ventilation','equipment-coolant-pump']);assert.equal(JSON.stringify(m),before);
 assert.equal(crypto.createHash('sha256').update(windBytes).digest('hex'),wind.sha256);a.destroy();await tick();assert.equal(p.voices.size,0);assert.equal(a.foregroundSurvey,null);
 }finally{globalThis.fetch=oldFetch;}
});
test('late wind decode cannot attach after foreground return, sound-off or map pause',async()=>{
 const oldFetch=globalThis.fetch;globalThis.fetch=async u=>String(u).endsWith('/manifest.json')?new Response(JSON.stringify(manifest)):new Response(windBytes);
 try{for(const stop of ['return','sound-off','map']){const p=new AstraAudioPack({baseURL:'https://example.invalid/audio/'});await p.init();const ctx=new Context();let release;const gate=new Promise(r=>release=r);let began=0;ctx.decodeAudioData=async data=>{began++;await gate;return{duration:wind.duration_seconds}};p.audioContext=ctx;p.master=ctx.createGain();const cfg=settings(),a=new SurfaceAudio(cfg,staleMission(),{pack:p}),v=await gale();a.ready=true;a.setForegroundSurvey(v);a.update(.033,staleOpts);for(let i=0;i<6&&!began;i++)await tick();assert.equal(began,1);
  if(stop==='return'){v.active=false;a.setForegroundSurvey(null);a.update(0,{paused:true});}else if(stop==='sound-off'){cfg.sound=false;a.update(0,staleOpts);}else a.update(0,{paused:true});release();for(let i=0;i<5;i++)await tick();assert.equal(p.voices.size,0,stop);assert.equal(ctx.sources.length,0,stop);a.destroy();await tick();}
 }finally{globalThis.fetch=oldFetch;}
});
const baselineAudioOutputs=JSON.parse(await fs.readFile(new URL('./gale-audio-baseline-v184.json',import.meta.url),'utf8'));
import {conditionsAt} from '../src/atmosphere-survival-mars-v119.mjs';
import {MOON_SORTIE} from '../src/moon-sortie-state-v139.mjs';
const actualOutput=(fn,m,o,c)=>{const q=fn(m,o,c);return {...q,loops:[...q.loops]}};
test('existing primary Mars, manual astronomical vacuum and optional Moon sortie route byte-for-byte unchanged',()=>{
 const cfg=settings(),primary={worldId:'mars',player:{healthPercent:100,oxygenPercent:100,positionM:[0,0,0]},surface:{flight:{piloting:false},rover:{driving:false},cabins:{ship:{airSeconds:1000,powerPercent:100}}}},wx=conditionsAt(30000,[0,0,0],0),o={weather:wx,speed:1.55,grounded:true,sprint:false};
 const surveyor=structuredClone(primary);surveyor.surface.flight={piloting:true,energyPercent:100};surveyor.spaceTravel={phase:'ascent',altitudeM:1700};surveyor.manualSpace={positionM:[0,1700,0],velocityGameMps:[0,10,0],throttle:.5};surveyor.vehicleControl={owner:'surveyor'};
 const vacuum=structuredClone(surveyor);vacuum.spaceTravel.phase='orbit';vacuum.spaceTravel.altitudeM=122000;vacuum.manualSpace.positionM[1]=122000;
 const moon=staleMission();moon.planetExpedition={bodyId:'moon',phase:'observing',moonSortie:{version:1,phase:'eva',ship:{x:0,z:0,heading:0,altitudeM:0,access:0,accessTarget:false},player:{health:100,oxygen:MOON_SORTIE.oxygenSeconds,grounded:true}}};
 const outputs=[];for(const [m,opts]of [[primary,o],[surveyor,{...o,flightControl:{jump:true},weather:conditionsAt(30000,[0,0,0],1700)}],[vacuum,{...o,flightControl:{jump:true},weather:conditionsAt(30000,[0,0,0],122000)}],[moon,{...o,moonTravelM:.7}],[staleMission(),staleOpts]])for(const mic of [false,true])outputs.push(actualOutput(desiredAudio,m,opts,{...cfg,externalMic:mic}));
 assert.deepEqual(JSON.parse(JSON.stringify(outputs)),baselineAudioOutputs);
});
