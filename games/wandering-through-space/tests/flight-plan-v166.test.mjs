import test from 'node:test';
import assert from 'node:assert/strict';
import {startFlight,engage,step,validFlight} from '../src/navigation-flight-v160.mjs';
import {flightPlan,etaLabel,drawTrajectory,recordMotion,courseDisplayPaceLabel} from '../src/flight-plan-v166.mjs';
import {positionKm,BODIES} from '../src/cosmos-data-v160.mjs';

const get=id=>positionKm(id,Date.UTC(2026,11,27));
const body=id=>BODIES.find(b=>b.id===id),mars=body('mars'),earth=body('earth');
const start=()=>startFlight(mars,get('mars')),idle=new Set();
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,a+' differs from '+b);

test('autopilot accepts cruise and warp settings, measures displacement and retains the trip after a save',()=>{
 let f=start();
 const options={speed:'120',warp:'20'};
 const plan=flightPlan(f,earth,get('earth'),options);
 assert.equal(plan.limitKms,2400);
 assert.equal(plan.etaSeconds,plan.remainingKm/2400);
 assert.equal(engage(f,earth,get('earth'),options),true);
 assert.equal(f.route.duration,plan.etaSeconds);
 const p=f.position;
 step(f,.1,get,idle);
 almost(distance(f.position,p),240);
 almost(f.coveredKm,240);
 f=JSON.parse(JSON.stringify(f));
 assert.ok(validFlight(f,body));
 const snapshot=flightPlan(f,earth,get('earth'),{speed:7,warp:1});
 assert.equal(snapshot.limitKms,2400);
 almost(snapshot.etaSeconds,plan.etaSeconds-.1);
 step(f,.1,get,idle);
 almost(f.coveredKm,480);
 step(f,.1,get,new Set(['KeyS']));
 assert.equal(f.route,null);
 assert.ok(f.coveredKm>480);
});

test('invalid requests preserve the previous course, old auto saves still work',()=>{
 const f=start();
 engage(f,earth,get('earth'));
 const original=structuredClone(f);
 for(const options of [{speed:-1},{speed:Infinity},{speed:.5},{speed:299793},{warp:0},{warp:1e10},{warp:'bad'}]){
  assert.equal(engage(f,mars,get('mars'),options),false);
  assert.deepEqual(f,original);
 }
 for(const bad of [{track:[]},{track:[['a',2,3]]},{warp:Infinity},{speed:-1},{coveredKm:NaN}]){
  assert.equal(validFlight({...f,...bad},body),false);
 }
 for(const key of ['speed','warp','coveredKm','track'])delete f[key];
 assert.ok(validFlight(f,body));
 step(f,.1,get,idle);
 assert.ok(f.coveredKm>0);
 assert.ok(validFlight(f,body));
});

test('Auto warp changes flight time, fixed-speed detours obey the cap and stop counting in station keeping',()=>{
 const f=start();
 engage(f,earth,get('earth'));
 const original=f.route.duration;
 engage(f,earth,get('earth'),{speed:'',warp:2});
 assert.equal(f.route.duration,original/2);
 const a=body('thebe'),b=body('metis'),g=startFlight(a,get(a.id));
 engage(g,b,get(b.id),{speed:1000,warp:10});
 let total=0,diverted=false;
 for(let i=0;i<1000&&g.route;i++){
  const p=g.position;
  step(g,.25,get,idle);
  const travel=distance(g.position,p);
  assert.ok(travel<2500.0001);
  total+=travel;
  if(g.route?.via)diverted=true;
  assert.ok(validFlight(g,body));
 }
 assert.ok(diverted);
 assert.equal(g.lock,b.id);
 assert.equal(g.phase,'Station keeping');
 step(g,.25,get,idle);
 almost(total,g.coveredKm);
 assert.equal(flightPlan(g,b,get(b.id)).etaSeconds,0);
 const heldPlan=flightPlan(JSON.parse(JSON.stringify(g)),b,get(b.id),{speed:7,warp:2});
 assert.equal(heldPlan.speed,1000);
 assert.equal(heldPlan.warp,10);
 assert.equal(heldPlan.remainingKm,0);
});

test('moving endpoint cannot force an overspeed jump when the previous ETA expires',()=>{
 const f=start();
 f.position[2]+=10;
 engage(f,mars,get('mars'),{speed:10,warp:1});
 const p=f.position;
 const moving=id=>id==='mars'?get(id).map((n,i)=>i===2?n-100:n):get(id);
 step(f,1,moving,idle);
 almost(distance(p,f.position),10);
 assert.ok(f.route);
 almost(flightPlan(f,mars,moving('mars')).etaSeconds,10);
});

test('chart keeps bounded samples and renders a flat or bent track with finite coordinates',()=>{
 const f=start(),ctx={canvas:{width:420,height:110}};
 let arcs=0;
 for(const k of ['clearRect','save','restore','beginPath','stroke','moveTo','lineTo','arc','fill','setLineDash']){
  ctx[k]=(...args)=>{assert.ok(args.flat().every(Number.isFinite));if(k==='arc')arcs++;};
 }
 drawTrajectory(ctx,flightPlan(f,mars,get('mars')));
 f.position=[0,0,0];
 for(let i=0;i<170;i++){
  const next=[i,i%2,0];
  recordMotion(f,f.position,next);
  f.position=next;
 }
 assert.equal(f.track.length,64);
 drawTrajectory(ctx,flightPlan(f,earth,get('earth')));
 assert.equal(arcs,4);
 assert.equal(etaLabel(30.7),'31s');
 assert.equal(etaLabel(3600),'1h 0m');
 assert.equal(etaLabel(31557600),'1 yr');
});

test('display pace distinguishes a fresh stationary game, active route, unengaged draft and retained settings without mutating flight',()=>{
 const f=start(),show=(b,options={pace:'scale',speed:300})=>courseDisplayPaceLabel(f,b.id,flightPlan(f,b,get(b.id),options));
 const startBefore=JSON.stringify(f);
 assert.equal(show(mars),'NO ACTIVE COURSE');assert.equal(show(earth),'DRAFT GAME-SCALE 300 KM/S');assert.equal(JSON.stringify(f),startBefore);
 assert(engage(f,earth,get('earth'),{pace:'demo',speed:0,warp:20}));
 const routeBefore=JSON.stringify(f);assert.equal(show(earth),'DEMO AUTO ×20');assert.equal(show(mars),'DRAFT GAME-SCALE 300 KM/S');assert.equal(JSON.stringify(f),routeBefore);
 for(let i=0;i<1000&&f.route;i++)step(f,.2,get,idle);
 assert.equal(f.lock,earth.id);assert(f.coveredKm>0);const heldBefore=JSON.stringify(f);
 assert.equal(show(earth),'STORED DEMO AUTO ×20');assert.equal(show(mars),'DRAFT GAME-SCALE 300 KM/S');assert.equal(JSON.stringify(f),heldBefore);
 delete f.lock;f.phase='Manual';const manualBefore=JSON.stringify(f);assert.equal(show(earth),'DRAFT GAME-SCALE 300 KM/S');assert.equal(JSON.stringify(f),manualBefore);
});
