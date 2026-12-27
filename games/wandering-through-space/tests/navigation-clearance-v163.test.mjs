import test from 'node:test';
import assert from 'node:assert/strict';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,step,release,engage,validFlight} from '../src/navigation-flight-v160.mjs';
import {firstEncounter} from '../src/flight-clearance-v163.mjs';
import {watchSnapshot} from '../src/course-watch-v161.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';

const epoch=Date.UTC(2026,11,27),get=id=>positionKm(id,epoch);
const body=id=>BODIES.find(b=>b.id===id),mars=body('mars'),earth=body('earth');
const diff=(a,b)=>a.map((x,i)=>x-b[i]),distance=(a,b)=>Math.hypot(...diff(a,b));
const idle=new Set();

test('manual transit stops on the near side, survives reload and reverses away from a moving Mars',()=>{
 let f=startFlight(mars,get('mars'));
 release(f);
 f.velocity=[0,0,-300000];
 step(f,.1,get,idle);
 assert.equal(watchSnapshot(f,epoch).phase,'Clearance hold');
 assert.equal(f.lock,'mars');
 assert.deepEqual(f.velocity,[0,0,0]);
 assert.equal(f.boost,false);
 assert.ok(Math.abs(f.position[2]-get('mars')[2]-mars.radiusKm-1.25)<.001);
 f=JSON.parse(JSON.stringify(f));
 assert.ok(validFlight(f,body));
 assert.ok(!validFlight({...f,clearanceBody:'unknown'},body));
 const reverse=new Set(['KeyS']);
 for(let i=1;i<=40;i++){
  const moving=id=>id==='mars'?get(id).map((x,j)=>j===2?x+2*i:x):get(id);
  step(f,.05,moving,reverse);
  assert.equal(f.phase,'Reverse');
  assert.ok(distance(f.position,moving('mars'))>mars.radiusKm+1.25);
 }
 assert.ok(!f.clearanceBody);
 assert.ok(f.velocity[2]>210);
});

test('automatic boosters turn around Mars and resume a saved detour without cutting through it',()=>{
 let f=startFlight(mars,get('mars'));
 const away=diff(get('mars'),get('earth'));
 f.position=get('mars').map((x,i)=>x+4*mars.radiusKm*away[i]/Math.hypot(...away));
 engage(f,earth,get('earth'));
 const start=f.position;
 for(let i=0;i<350&&f.route;i++){
  const prev=f.position;
  step(f,.1,get,idle);
  assert.equal(firstEncounter(prev,f.position,[mars],get),null);
  if(i===0){
   assert.ok(distance(f.position,start)<distance(start,get('earth'))*.01);
   assert.equal(f.phase,'Avoiding Mars');
   assert.equal(f.boost,true);
   assert.match(watchSnapshot(f,epoch).phase,/Detour/);
   f=JSON.parse(JSON.stringify(f));
   assert.ok(validFlight(f,body));
  }
 }
 assert.equal(f.lock,'earth');
 assert.equal(f.phase,'Station keeping');
 assert.equal(f.boost,false);
});

test('a planet detour also avoids the departure moon',()=>{
 for(const [from,to] of [['callisto','adrastea'],['thebe','adrastea'],['thebe','metis']]){
  const f=startFlight(body(from),get(from));
  engage(f,body(to),get(to));
  for(let i=0;i<160&&f.route;i++){
   const prev=f.position;
   step(f,.25,get,idle);
   assert.equal(firstEncounter(prev,f.position,BODIES,get),null,from+' to '+to);
  }
  assert.equal(f.lock,to);
 }
});

test('an unsafe arrival point produces a single crew warning instead of a false arrival',()=>{
 const f=startFlight(mars,positionKm('mars'));
 engage(f,mars,positionKm('mars'));
 f.route.approach=[0,0,0];
 const notices=[],w={overlay:null,crewDeck:{active:true},m:{astraNavigation:f},onNotice:m=>notices.push(m)};
 for(let i=0;i<100;i++)advanceCourse(w,{},.1);
 assert.equal(f.phase,'Clearance hold');
 assert.deepEqual(notices,['Flight computer · Mars · Clearance hold']);
});
