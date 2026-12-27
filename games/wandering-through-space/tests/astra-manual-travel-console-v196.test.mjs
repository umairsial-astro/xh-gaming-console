import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraBridgeConsole,attachAstraBridgeConsole,updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';
import {beginAstraPilot,stepAstraPilot,selectAstraManualPace,toggleAstraPrecision} from '../src/astra-pilot-state-v127.mjs';
import {stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {startFlight,engage,release,step} from '../src/navigation-flight-v160.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');const records=new WeakMap();
globalThis.document={createElement(type){assert.equal(type,'canvas');const c=createCanvas(1,1),ctx=c.getContext('2d'),orig=ctx.fillText.bind(ctx);const entries=[];records.set(ctx,entries);ctx.fillText=(txt,...args)=>{entries.push(String(txt));return orig(txt,...args);};return c;}};
const deck=new T.Group(),control=new T.Group();deck.add(control);deck.userData.astra={loaded:new Map([['control',control]]),legacyBridgeDeskRemoved:276};
const rec=await loadAstraBridgeConsole({fetchImpl:fetchLocal});assert(rec.tris>1000);assert(attachAstraBridgeConsole(deck,rec));
const body=id=>BODIES.find(b=>b.id===id),m={id:'native-calc',surface:{flight:{},rover:{}},player:{healthPercent:100,oxygenPercent:100},spaceTravel:{anchor:{x:0,z:0,altitudeM:0,heading:0}},vehicleControl:{bridgeAuthorized:true,docked:true,owner:'astra-pilot'},elapsedSimulationSeconds:0,carrierVisit:{mode:'carrier'}};const f=m.astraNavigation=startFlight(body('mars'),[1e10,1e10,1e10]);release(f);f.position=[1e10,1e10,1e10];beginAstraPilot(m);const w={m,activeAstra:()=>true};
for(let i=0;i<60;i++){const prior=stationStepSnapshot(w);stepAstraPilot(m,{sprint:true},1/60);finishStationStep(w,prior,1/60,{sprint:true});}const state=JSON.stringify(m);assert(updateAstraBridgeConsole(deck,m));assert.equal(JSON.stringify(m),state);const main=rec.screens.MAIN;const lines=records.get(main.ctx);assert(lines.some(x=>x.includes('GAME FRAME KM')));assert(lines.some(x=>x.startsWith('X 10,000,000,')));assert(lines.some(x=>x.endsWith('KM/S')));assert(main.ctx.getImageData(0,0,512,256).data.some(x=>x));
assert(selectAstraManualPace(m,'travel100000'));for(let i=0;i<60;i++){const prior=stationStepSnapshot(w);stepAstraPilot(m,{sprint:true},1/60);finishStationStep(w,prior,1/60,{sprint:true});}
const travelState=JSON.stringify(m);assert(updateAstraBridgeConsole(deck,m));assert.equal(JSON.stringify(m),travelState);assert(lines.some(x=>x.includes('FICTIONAL GAME TRAVEL ×100,000')));assert(lines.some(x=>x.includes('C · LOCAL PRECISION')));assert(main.ctx.getImageData(0,0,512,256).data.some(x=>x));assert(toggleAstraPrecision(m));assert(updateAstraBridgeConsole(deck,m));assert(!main.key.includes('FICTIONAL GAME TRAVEL'));console.log('PASS real physical source display labels explicit fictional compression and actual game speed, C exits travel');
assert(engage(f,body('earth'),gameBodyCenter(f,'earth'),{pace:'scale',speed:300}));step(f,.1,id=>gameBodyCenter(f,id),new Set());const engaged=JSON.stringify(m);assert(updateAstraBridgeConsole(deck,m));assert.equal(JSON.stringify(m),engaged);assert(lines.some(x=>x.includes('FLOWN 30 KM · 300 KM/S')));assert.equal(m.vehicleControl.owner,'astra-pilot');console.log('PASS real native source console',rec.tris,'triangles, actual canvas XYZ/km/s manual, actual autopilot 30 km and 300 km/s, pixels and read-only owner/state.');
