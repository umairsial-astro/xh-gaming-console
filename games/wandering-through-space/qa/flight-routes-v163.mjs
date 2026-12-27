// Exhaust the ordered catalog pairs at a reproducible epoch. This tests the
// geometry and guidance logic independently of the wall clock and renderer.
import assert from 'node:assert/strict';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage,step} from '../src/navigation-flight-v160.mjs';
import {firstEncounter} from '../src/flight-clearance-v163.mjs';

const epoch=Date.UTC(2026,11,27);
const moving=process.argv.includes('--moving');
const samples=Array.from({length:moving?166:1},(_,i)=>
 new Map(BODIES.map(b=>[b.id,positionKm(b.id,epoch+i*250)])));
let centers;
const get=id=>centers.get(id),idle=new Set();
let routes=0,diversions=0;
for(const a of BODIES){
 for(const b of BODIES){
  centers=samples[0];
  const label=a.id+' to '+b.id;
  const f=startFlight(a,get(a.id));
  engage(f,b,get(b.id));
  let diverted=false;
  for(let i=0;i<165&&f.route;i++){
   const prev=f.position;
   const previous=centers;
   if(moving)centers=samples[i+1];
   step(f,.25,get,idle);
   if(f.phase.startsWith('Avoiding '))diverted=true;
   assert.equal(firstEncounter(prev,f.position,BODIES,get,id=>previous.get(id)),null,label);
  }
  assert.equal(f.lock,b.id,label);
  assert.equal(f.phase,'Station keeping',label);
  const range=Math.hypot(...f.position.map((x,i)=>x-get(b.id)[i]));
  assert.ok(Math.abs(range-3.8*b.radiusKm)<.1,label);
  if(diverted)diversions++;
  routes++;
 }
}
console.log({epoch:new Date(epoch).toISOString(),moving,routes,diversions});
