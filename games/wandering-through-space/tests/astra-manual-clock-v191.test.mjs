// Exact production manual/frame methods, scoped fixture isolates rendering/audio/DOM.
// Test from game directory (or set WTS_SOURCE_ROOT to an exact stage).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const src=resolve(process.env.WTS_SOURCE_ROOT||resolve(import.meta.dirname,'..'),'src');
const read=f=>readFileSync(resolve(src,f+'.mjs'),'utf8');
const imp=f=>import(pathToFileURL(resolve(src,f+'.mjs')));
const {beginAstraPilot,stepAstraPilot}=await imp('astra-pilot-state-v127');
const {stationFlight,stationStepSnapshot,finishStationStep}=await imp('station-world-v168');
const {astraGroundChapter,stepAstraGroundChapter}=await imp('astra-ground-chapter-v226');
const {startFlight,engage,release}=await imp('navigation-flight-v160');
const {BODIES,positionKm}=await imp('cosmos-data-v160');
// Source inheritance graph from exactly active entry; fail if manual layer not active.
let chain=[],f='surface-world-mobile-controls-v149';
while(f){chain.push(f);const s=read(f),n=s.match(/import\s*\{SurfaceWorld as (?:Base|PilotBase)\}\s*from\s*['"]\.\/([^'"]+)\.mjs/);if(!n)break;f=n[1];}
assert(chain.includes('surface-world-astra-pilot-v127'));
// The actual machinery override, not a reconstructed cap. Rendering at the
// end is inert in fixture, every real fixed tick and collision step retained.
const machinery=read('surface-world-machinery-mars-v125'),core=machinery.slice(machinery.indexOf(' frame(t){'),machinery.indexOf(' cameraFrame(',machinery.indexOf(' frame(t){')));
const pilot=read('surface-world-astra-pilot-v127'),pilotFrame=pilot.split('\n').find(s=>s.startsWith(' frame(t){')),pilotStep=pilot.split('\n').find(s=>s.startsWith(' stepSimulation(input,dt){'));
const control=read('surface-world-controls-v126'),clock=control.split('\n').filter(s=>s.startsWith('export const MANUAL_WALL_CLOCK=')||s.startsWith('export function extraManualSeconds(')).join('\n').replaceAll('export ','');
const top=read('surface-world-mobile-controls-v149'),topStep=top.slice(top.indexOf(' stepSimulation(input,dt){'),top.indexOf(' activeScene(){',top.indexOf(' stepSimulation(input,dt){')));
const doc={hidden:false};
const C=new Function('document','requestAnimationFrame','isLocalSpace','conditionsAt','ENV','stepAstraPilot','stationFlight','stationStepSnapshot','finishStationStep','astraGroundChapter','stepAstraGroundChapter',`${clock}\nclass Core{${core}}class Pilot extends Core{${pilotFrame}\n${pilotStep}}class Top extends Pilot{${topStep}}return Top;`)(doc,()=>0,()=>true,()=>({}),{extentM:1},stepAstraPilot,stationFlight,stationStepSnapshot,finishStationStep,astraGroundChapter,stepAstraGroundChapter);
const mars=BODIES.find(b=>b.id==='mars');
function world(){const w=new C(),m={id:'clock-fixture',surface:{rover:{},flight:{}},player:{healthPercent:100,oxygenPercent:100,positionM:[0,0,0]},spaceTravel:{anchor:{x:0,z:0,altitudeM:0,heading:0}},elapsedSimulationSeconds:0,vehicleControl:{owner:'astra-pilot',bridgeAuthorized:true}};m.astraNavigation=startFlight(mars,[1e10,1e10,1e10]);release(m.astraNavigation);m.astraNavigation.position=[1e10,1e10,1e10];beginAstraPilot(m);m.astraFlight.speedScale=3;w.m=m;Object.assign(w,{last:1000,lastHUD:Infinity,acc:0,overlay:null,_carrierView:{deck:{}},activeAstra:()=>m.vehicleControl.owner==='astra-pilot',input:()=>({sprint:true}),cameraFrame(){},audio:{update(){}},stage:{draw(){}},activeScene(){},updateHUD(){}});return w;}
function run(rate){const w=world();for(let i=1;i<=rate*10;i++)w.frame(1000+i*1000/rate);return w;}
const fast=run(60),slow=run(3);
const motion=w=>({distance:w.m.astraNavigation.coveredKm,elapsed:w.m.elapsedSimulationSeconds/30,speed:Math.hypot(...w.m.astraNavigation.velocity),energy:w.m.astraFlight.energyPercent});
const a=motion(fast),b=motion(slow);console.log({fps60:a,fps3:b,percent:100*b.distance/a.distance});
assert(Math.abs(a.distance-b.distance)<.05);assert(Math.abs(b.elapsed-10)<.02);assert(Math.abs(b.speed-a.speed)<.01);assert.equal(slow.m.vehicleControl.owner,'astra-pilot');assert.deepEqual(slow.m.spaceTravel.anchor,fast.m.spaceTravel.anchor);
const before=motion(slow);slow.overlay='map';slow.frame(12000);slow.frame(15000);assert.deepEqual(motion(slow),before);slow.overlay=null;doc.hidden=true;slow.frame(16000);assert.deepEqual(motion(slow),before);doc.hidden=false;slow.last=0;slow.acc=0;slow.frame(20000);assert.deepEqual(motion(slow),before);
console.log('PASS actual production fixed-step/manual extra frame clock + native game station displacement, stationary pause/hidden/reset, owner/anchor invariant. No render/device FPS claim.');
