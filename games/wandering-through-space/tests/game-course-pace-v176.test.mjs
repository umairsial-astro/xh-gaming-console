// These are intentionally fictional game-space fixtures, not navigational
// trajectories or guidance data. Run via Node --experimental-vm-modules --test.
import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {settings,flightDuration,coursePaceLabel,flightPlan} from '../src/flight-plan-v166.mjs';
import {startFlight,engage,step,validFlight,release} from '../src/navigation-flight-v160.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
const body=id=>BODIES.find(x=>x.id===id);
const positions=new Map(BODIES.map((b,i)=>[b.id,[0,1e12+i*1e9,0]]));
positions.set('earth',[0,0,0]);positions.set('mercury',[2e7,0,0]);
const get=id=>positions.get(id),noKeys=new Set();
function initial(){return startFlight(body('earth'),get('earth'));}
test('game-scale explicit speed at 1× cannot silently inherit acceleration; zero/invalid rejected; demo is deliberate',()=>{
 for(const speed of [0,'',-3,NaN,299793])assert(!settings({pace:'scale',speed,warp:1e9}).valid);
 const cfg=settings({pace:'scale',speed:'300',warp:1e9});assert.equal(cfg.speed,300);assert.equal(cfg.warp,1);assert.equal(cfg.limitKms,300);assert.equal(flightDuration(2e7,cfg),2e7/300);assert.match(coursePaceLabel(cfg),/GAME-SCALE 300 KM\/S/);
 const f=initial();const snapshot=JSON.stringify(f);assert(!engage(f,body('mercury'),get('mercury'),{pace:'scale',speed:0,warp:999}));assert.equal(JSON.stringify(f),snapshot);
 assert(engage(f,body('mercury'),get('mercury'),{pace:'scale',speed:300,warp:1e9}));assert.equal(f.warp,1);assert(f.route.duration>60000);const original=f.position.slice();
 for(let i=0;i<20;i++)step(f,.1,get,noKeys);
 assert(f.route&&!f.lock);assert(f.coveredKm>599.9&&f.coveredKm<600.1);assert(Math.hypot(...f.position.map((v,i)=>v-original[i]))>599.9);assert(Math.abs(Math.hypot(...f.velocity)-300)<1e-5);
 const demo=initial();assert(engage(demo,body('mercury'),get('mercury'),{pace:'demo',speed:300,warp:10}));assert.equal(demo.warp,10);step(demo,.1,get,noKeys);assert(Math.abs(demo.coveredKm-300)<.01);
 const auto=initial();assert(engage(auto,body('mercury'),get('mercury'),{pace:'demo',speed:'',warp:20}));assert(auto.route.duration<2);assert.match(coursePaceLabel(auto),/DEMO AUTO/);assert(validFlight(auto,body));
 // A legacy stored route keeps its recorded compressed settings and is valid;
 // switching mode only changes new explicit drafts, not prior save contents.
 const legacy=JSON.parse(JSON.stringify(auto)),legacyBefore=JSON.stringify(legacy);assert(validFlight(legacy,body));assert.equal(JSON.stringify(legacy),legacyBefore);
 const plan=flightPlan(f,body('mercury'),get('mercury'));assert.equal(plan.warp,1);assert(plan.etaSeconds>60000);assert.equal(plan.coveredKm,f.coveredKm);
});
if(typeof vm.SourceTextModule!=='function')test('actual shared game world clock via VM fixture',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else test('actual Astra terminal clock publishes game-world displacement, keeps owner, pauses and yields to manual control',async()=>{
 const source=readFileSync(new URL('../src/astra-terminal-v160.mjs',import.meta.url),'utf8'),ctx=vm.createContext({console,document:{hidden:false}});
 const mod=new vm.SourceTextModule(source,{context:ctx,identifier:'astra-terminal-v160'});
 await mod.link(dep=>{const names=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===dep)?.[1].split(',').map(x=>x.trim())||[];return new vm.SyntheticModule(names,function(){for(const x of names)this.setExport(x,x==='BODIES'?BODIES:x==='gameBodyCenter'?(_f,id)=>get(id):x==='gameCelestialSource'?()=>({mode:'legacy-approximate'}):x==='positionKm'?get:x==='validFlight'?validFlight:x==='step'?step:x==='release'?release:()=>{});},{context:ctx,identifier:dep});});await mod.evaluate();
 const f=initial();assert(engage(f,body('mercury'),get('mercury'),{pace:'scale',speed:150,warp:9000}));
 const owner={owner:'astra-pilot',docked:true,bridgeAuthorized:true};const w={m:{astraNavigation:f,astraFlight:{velocityGameMps:[0,0,0],cruiseHold:false},vehicleControl:owner},root:{hidden:false},overlay:null,activeAstra:()=>true,input:()=>({}),onNotice(){}};
 const tick=mod.namespace.tickStationCourse;tick(w,0);tick(w,1000);w.settings={camera:'third-person'};tick(w,2000);
 assert(f.route);assert(Math.abs(f.coveredKm-300)<.001);assert.equal(w.m.astraWorldPose.coveredKm,f.coveredKm);assert.deepEqual([...w.m.astraWorldPose.positionKm],f.position);assert.equal(w.m.astraWorldPose.autopilot,true);assert.equal(w.m.vehicleControl,owner);
 const paused=f.coveredKm;w.overlay='map';tick(w,3000);tick(w,10000);assert.equal(f.coveredKm,paused);w.overlay=null;tick(w,11000);assert.equal(f.coveredKm,paused);tick(w,12000);assert(Math.abs(f.coveredKm-paused-150)<.001);
 w.input=()=>({forward:.5});tick(w,12100);assert.equal(f.route,null);assert.equal(w.m.astraWorldPose.autopilot,false);assert.equal(w.m.vehicleControl,owner);
});
