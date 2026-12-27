import test from 'node:test';import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,setAstraSpeedScale,setAstraCruiseHold,astraApproach,selectAstraManualPace,astraManualPace,astraManualTravelFactor,toggleAstraPrecision} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {syncVehicleOwner,authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';import {BODIES} from '../src/cosmos-data-v160.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {gameFlightMeasurements} from '../src/game-flight-measurements-v193.mjs';
import {heading,engage} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-27T14:47:11.822Z');Date.now=()=>epoch;const mars=BODIES.find(b=>b.id==='mars');
function world(m){if(!m){m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));}return {m,activeAstra(){return this.m.astraFlight.active&&syncVehicleOwner(this.m).owner==='astra-pilot';},overlay:null,onNotice(){}};}
function tick(w,input,n=1,dt=1/60){for(let i=0;i<n;i++){advanceCourse(w,input,dt);if(w.overlay)continue;const before=stationStepSnapshot(w);assert(stepAstraPilot(w.m,input,dt));finishStationStep(w,before,dt,input);assert(w.activeAstra());assert.deepEqual(w.m.manualSpace.positionM,astraApproach(w.m));} }
function contact(dt=1/60){const w=world(),f=stationFlight(w.m),c=gameBodyCenter(f,'mars',epoch);f.offset=[0,0,mars.radiusKm+3];f.position=c.map((n,i)=>n+f.offset[i]);f.lock='mars';f.target='mars';f.yaw=f.pitch=0;assert(setAstraSpeedScale(w.m,10));let ticks=0;while(f.phase!=='Clearance hold'&&ticks<500){tick(w,{sprint:true},1,dt);assert(Math.hypot(...f.position.map((n,i)=>n-c[i]))-mars.radiusKm>=1-1e-6);ticks++;}assert(f.phase==='Clearance hold');return {w,f,c,ticks,anchor:JSON.stringify(w.m.spaceTravel.anchor)};}
const range= (f,c)=>Math.hypot(...f.position.map((n,i)=>n-c[i]))-mars.radiusKm;


const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
test('native A/D azimuth-only across level and inclined initial heading, cosmetic bank remains and no translation while turning',()=>{
 for(const yaw of [0,.6,-2,3.1])for(const pitch of [0,.3,-.5,1.2])for(const right of [-1,1]){const w=world(),f=stationFlight(w.m),q=w.m.astraFlight,p=f.position.slice(),local=q.positionM.slice(),anchor=JSON.stringify(w.m.spaceTravel.anchor);f.yaw=yaw;f.pitch=pitch;const h=heading(f);tick(w,{right},144);assert.equal(heading(f)[1],h[1]);assert(Math.abs(angle(f.yaw,yaw)+q.yaw)<1e-10);assert(Math.abs(q.bank)>.19);assert.deepEqual(f.position,p);assert.deepEqual(q.positionM,local);assert.equal(JSON.stringify(w.m.spaceTravel.anchor),anchor);tick(w,{},50);assert.equal(heading(f)[1],h[1]);assert.deepEqual(f.position,p);assert(Math.abs(angle(f.yaw,yaw)+q.yaw)<1e-10);}
 console.log('32 actual starting heading/pitch/direction cases + release; exact elevation unchanged');
});
test('W/S elevation independent of azimuth; actual accepted forward and left/right translation while banking remains level',()=>{
 for(const forward of [-1,1]){const w=world(),f=stationFlight(w.m),q=w.m.astraFlight,p=f.position.slice();f.yaw=.6;f.pitch=.3;tick(w,{forward},90);assert.equal(f.yaw,.6);assert(Math.abs(f.pitch-(.3+q.pitch))<1e-8);assert(Math.abs(q.pitch)>.2);assert(Math.abs(q.positionM[1]-120300)>40);assert(distance(f.position,p)>.04);}
 for(const right of [-1,1]){const w=world(),f=stationFlight(w.m),p=f.position.slice(),q=w.m.astraFlight;f.yaw=Math.PI;f.pitch=0;setAstraSpeedScale(w.m,10);tick(w,{right,sprint:true},144);assert.equal(f.pitch,0);assert.equal(q.positionM[1],120300);assert.equal(f.position[1],p[1]);assert(distance(f.position,p)>13);assert(Math.sign(f.position[0]-p[0])===-right);console.log('moving bank',right,'accepted XYZ delta',f.position.map((x,i)=>x-p[i]),'pitch',f.pitch,'visual bank',q.bank);}
});
test('compressed accepted game translation follows command turn and stays level',()=>{for(const pace of ['travel1000','travel100000']){const w=world(),f=stationFlight(w.m),p=f.position.slice();f.yaw=Math.PI;f.pitch=0;assert(selectAstraManualPace(w.m,pace));tick(w,{right:1,sprint:true},30);assert.equal(f.position[1],p[1]);assert.equal(f.pitch,0);assert(f.yaw<0);assert(distance(f.position,p)>100);assert(f.position[0]<p[0]);console.log(pace,'actual game XYZ delta',f.position.map((x,i)=>x-p[i]));}});
