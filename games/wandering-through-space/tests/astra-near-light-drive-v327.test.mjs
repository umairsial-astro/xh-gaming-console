import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,astraApproach,setAstraSpeedScale,selectAstraManualPace} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {astraLightDriveStatus,ASTRA_LIGHT_BOOST_KMS,clearAstraLightDrive} from '../src/astra-light-drive-v327.mjs';
import {drawAstraLightStreaks} from '../src/astra-light-streak-v327.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {release} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-31T12:00:00Z');Date.now=()=>epoch;
function world(){const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const w={m,overlay:null,activeAstra(){return m.astraFlight.active&&syncVehicleOwner(m).owner==='astra-pilot';}};const f=stationFlight(m);return{w,m,f};}
function tick(w,input,n=1,dt=1/60){for(let j=0;j<n;j++){const before=stationStepSnapshot(w);assert(stepAstraPilot(w.m,input,dt));finishStationStep(w,before,dt,input,{lightDrive:true});assert(w.activeAstra());assert.deepEqual(w.m.manualSpace.positionM,astraApproach(w.m));}}
const rate=f=>Math.hypot(...f.velocity);
test('actual accepted fictional Shift speed approaches capped light drive, preserves real positions and eases release even at maximum legacy throttle',()=>{
 for(const legacy of [false,true]){const {w,m,f}=world();release(f);f.position=[1e10,1e10,1e10];f.yaw=f.pitch=0;const origin=f.position.slice(),anchor=JSON.stringify(m.spaceTravel.anchor);
 if(legacy){setAstraSpeedScale(m,10);assert(selectAstraManualPace(m,'travel100000'));}
 tick(w,{sprint:true},1);const first=rate(f);assert(first>1000&&first<ASTRA_LIGHT_BOOST_KMS*.1);tick(w,{sprint:true},180);
 assert(Math.abs(rate(f)-ASTRA_LIGHT_BOOST_KMS)<1);assert(astraLightDriveStatus(m).strength>.99999);assert(f.coveredKm>700000);assert(Math.hypot(...f.position.map((x,i)=>x-origin[i]))>700000);assert.equal(JSON.stringify(m.spaceTravel.anchor),anchor);
 const full=rate(f);tick(w,{},1);assert(rate(f)<full&&rate(f)>full*.5);tick(w,{},420);assert(rate(f)<.05);assert(!astraLightDriveStatus(m));
 assert.equal(astraLightDriveStatus(normalizeMission(JSON.parse(JSON.stringify(m)))),null);console.log('actual boost',legacy?'prior legacy travel':'ordinary',first,full,'accepted km',f.coveredKm,'released rate',rate(f));}
});
test('actual maximum boost swept game collision preserves original boundary and stops, no resume on inward Shift',()=>{
 const {w,m,f}=world(),mars=BODIES.find(b=>b.id==='mars'),center=gameBodyCenter(f,'mars',epoch);release(f);f.position=center.map((v,i)=>v+[0,0,mars.radiusKm+1.3][i]);f.yaw=0;f.pitch=0;
 for(let i=0;i<120;i++){tick(w,{sprint:true});if(f.phase==='Clearance hold')break;}
 assert.equal(f.phase,'Clearance hold');assert.equal(f.lock,'mars');assert(Math.abs(Math.hypot(...f.position.map((v,i)=>v-center[i]))-mars.radiusKm-1.25)<1e-6);assert.equal(rate(f),0);assert(!astraLightDriveStatus(m));const p=f.position.slice();tick(w,{sprint:true},30);assert.deepEqual(f.position,p);assert(!astraLightDriveStatus(m));clearAstraLightDrive(m);
});
test('nearby Mars limits forward Shift before contact without removing actual visible propulsion',()=>{
 const {w,m,f}=world(),mars=BODIES.find(b=>b.id==='mars'),center=gameBodyCenter(f,'mars',epoch);release(f);f.position=center.map((v,i)=>v+[0,0,mars.radiusKm+12000][i]);f.yaw=0;f.pitch=0;const before=f.position.slice();
 tick(w,{sprint:true},65);assert(m.astraFlight.boost);assert(astraLightDriveStatus(m)?.limited);assert(rate(f)>1&&rate(f)<ASTRA_LIGHT_BOOST_KMS);assert(Math.hypot(...f.position.map((v,i)=>v-before[i]))>100);assert(Math.hypot(...f.position.map((v,i)=>v-center[i]))>mars.radiusKm+1.25);console.log('near-body capped accepted rate',rate(f));
});
test('native straight cinematic streaks animate at edges only, original central disk/hull area transparent',()=>{
 const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'),canvas=createCanvas(420,260),ctx=canvas.getContext('2d');assert(drawAstraLightStreaks(ctx,420,260,.95,1.23)>20);
 const a=ctx.getImageData(0,0,420,260).data;let changed=0,center=0;for(let y=0;y<260;y++)for(let x=0;x<420;x++){if(!a[(y*420+x)*4+3])continue;changed++;if(Math.hypot((x-210)/210,(y-130)/130)<.44)center++;}
 assert(changed>300);assert.equal(center,0);drawAstraLightStreaks(ctx,420,260,.95,1.7);assert.notDeepEqual(ctx.getImageData(0,0,420,260).data,a);console.log('actual animated outer trail pixels',changed);
});
