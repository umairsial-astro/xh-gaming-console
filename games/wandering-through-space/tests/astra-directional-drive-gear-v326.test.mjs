import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,astraApproach,astraDriveGear,changeAstraDriveGear,astraManualTravelFactor,selectAstraManualPace,toggleAstraPrecision} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {heading,release} from '../src/navigation-flight-v160.mjs';
const epoch=Date.parse('2026-12-31T11:00:00Z');Date.now=()=>epoch;
const mars=BODIES.find(b=>b.id==='mars'),magnitude=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function world(){const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const w={m,activeAstra(){return this.m.astraFlight.active&&syncVehicleOwner(this.m).owner==='astra-pilot';},overlay:null};const f=stationFlight(m);f.yaw=Math.PI;f.pitch=0;return{w,m,f,origin:f.position.slice(),q:m.astraFlight};}
function tick(w,input,n=1,dt=1/60){for(let i=0;i<n;i++){if(w.overlay)continue;const before=stationStepSnapshot(w);assert(stepAstraPilot(w.m,input,dt));finishStationStep(w,before,dt,input);assert(w.activeAstra());assert.deepEqual(w.m.manualSpace.positionM,astraApproach(w.m));}}
test('plus and minus step actual ArrowUp/Down and forward game displacement in exact tenfold increments, no idle teleport',()=>{
 for(const input of [{forward:1},{forward:-1},{jump:true}]){
  const a=world(),base=a.f.position.slice();tick(a.w,input,120);const distance=magnitude(a.f.position,base);assert(distance>.1);
  for(const [count,wanted]of [[1,10],[2,100],[3,1000]]){
   const b=world(),p=b.f.position.slice(),local=b.q.positionM.slice();for(let i=0;i<count;i++)assert.equal(changeAstraDriveGear(b.m,1),10**(i+1));
   assert.deepEqual(b.f.position,p);tick(b.w,{},60);assert.deepEqual(b.f.position,p);
   tick(b.w,input,120);const moved=magnitude(b.f.position,p);assert(Math.abs(moved/distance/wanted-1)<.00002);
   assert(Math.abs(magnitude(b.q.positionM,local)-magnitude(a.q.positionM,world().q.positionM))<1e-5);
   console.log(input,wanted,'actual fictional game km',moved);
  }
 }
 const x=world();for(let i=0;i<5;i++)assert.equal(changeAstraDriveGear(x.m,1),10**(i+1));assert.equal(changeAstraDriveGear(x.m,1),false);
 for(let i=4;i>=0;i--)assert.equal(changeAstraDriveGear(x.m,-1),10**i);assert.equal(changeAstraDriveGear(x.m,-1),false);assert.equal(astraDriveGear(x.m),1);
});
test('aircraft-like turn easing retained at 10×, direction is smooth with no position snap and speed transitions preserve current world velocity',()=>{
 const a=world(),b=world();assert(changeAstraDriveGear(b.m,1));tick(a.w,{jump:true},60);tick(b.w,{jump:true},60);
 const startYaw=b.q.yaw,startBank=b.q.bank,p0=b.f.position.slice(),before=b.q.velocityGameMps.map(v=>v*10);
 assert.equal(changeAstraDriveGear(b.m,1),100);assert.deepEqual(b.f.position,p0);assert.deepEqual(b.q.velocityGameMps.map(v=>v*100),before);
 assert.equal(changeAstraDriveGear(b.m,-1),10);assert(magnitude(b.q.velocityGameMps.map(v=>v*10),before)<1e-8);
 tick(a.w,{right:1,jump:true},1);tick(b.w,{right:1,jump:true},1);
 assert(Math.abs(b.q.yaw-startYaw)<.01);assert(Math.abs(b.q.bank-startBank)<.02);assert.notDeepEqual(b.f.position,p0);
 tick(a.w,{right:1,jump:true},90);tick(b.w,{right:1,jump:true},90);assert(Math.abs(b.q.bank)>.08);assert(Math.abs(b.q.yaw-a.q.yaw)<1e-10);assert.deepEqual(heading(b.f),heading(a.f));assert.equal(b.f.route,null);
 const bank=Math.abs(b.q.bank);tick(b.w,{jump:true},180);assert(Math.abs(b.q.bank)<bank*.01);
 const actual=b.f.position.slice();b.w.overlay='pause';tick(b.w,{forward:1},60);assert.deepEqual(b.f.position,actual);
 assert.equal(astraDriveGear(normalizeMission(JSON.parse(JSON.stringify(b.m)))),1);
 assert(selectAstraManualPace(b.m,'travel1000'));assert.equal(astraDriveGear(b.m),1);assert.equal(astraManualTravelFactor(b.m),1000);assert.equal(changeAstraDriveGear(b.m,1),10);assert.equal(astraManualTravelFactor(b.m),1);assert(toggleAstraPrecision(b.m));assert.equal(astraDriveGear(b.m),1);
});
test('maximum directional gear uses existing swept clearance and resets safely at contact; ground gear cap 10×',()=>{
 for(const dt of [1/60,.1]){const x=world(),c=gameBodyCenter(x.f,'mars',epoch);x.f.yaw=x.f.pitch=0;for(let i=0;i<5;i++)assert(changeAstraDriveGear(x.m,1));let hit=false;
  for(let i=0;i<60;i++){tick(x.w,{sprint:true},1,dt);assert(magnitude(x.f.position,c)>=mars.radiusKm+1-1e-5);if(x.f.phase==='Clearance hold'){hit=true;break;}}
  assert(hit);assert.equal(astraDriveGear(x.m),1);assert.equal(magnitude(x.f.position,c).toFixed(2),(mars.radiusKm+1.25).toFixed(2));assert.deepEqual(x.q.velocityGameMps,[0,0,0]);const p=x.f.position.slice();tick(x.w,{sprint:true},60,dt);assert.deepEqual(x.f.position,p);
 }
 const g=world();assert.equal(changeAstraDriveGear(g.m,1,{ground:true}),10);assert.equal(changeAstraDriveGear(g.m,1,{ground:true}),false);assert.equal(changeAstraDriveGear(g.m,-1,{ground:true}),1);
});
