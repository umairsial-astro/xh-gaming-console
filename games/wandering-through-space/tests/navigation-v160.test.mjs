import test from 'node:test';
import assert from 'node:assert/strict';
import {validFlight,startFlight,engage,step,contacts} from '../src/navigation-flight-v160.mjs';
import {positionKm,BODIES} from '../src/cosmos-v160.mjs';
const get=id=>positionKm(id,1798310400000),mars=BODIES.find(x=>x.id==='mars');
test('Astra reaches each catalog destination and holds separation',()=>{
 const f=startFlight(mars,get('mars'));
 for(const b of BODIES){
  engage(f,b,get(b.id));
  for(let i=0;i<350&&f.route;i++)step(f,.1,get,new Set());
  assert.equal(f.lock,b.id);
  const c=contacts(f,[b],get)[0];
  assert.ok(Math.abs(c.range-3.8*b.radiusKm)<1,b.id);
  assert.deepEqual(f.velocity,[0,0,0]);
 }
});
test('manual input takes control and braking reduces speed',()=>{
 const f=startFlight(mars,get('mars'));
 engage(f,BODIES[0],get(BODIES[0].id));step(f,.1,get,new Set());
 assert.equal(f.boost,true);
 step(f,.1,get,new Set(['KeyA']));assert.equal(f.route,null);
 const v=Math.hypot(...f.velocity);
 step(f,.1,get,new Set(['Space']));assert.ok(Math.hypot(...f.velocity)<v);
});
test('saved route restores safely and malformed course is rejected',()=>{
 const f=startFlight(mars,get('mars')),lookup=id=>BODIES.find(x=>x.id===id);
 engage(f,BODIES[0],get(BODIES[0].id));step(f,.1,get,new Set());
 assert.ok(validFlight(JSON.parse(JSON.stringify(f)),lookup));
 assert.ok(!validFlight({...f,target:'unavailable'},lookup));
 assert.ok(!validFlight({...f,route:{duration:0}},lookup));
 assert.ok(!validFlight({...f,velocity:[0,NaN,0]},lookup));
});
