import test from 'node:test';
import assert from 'node:assert/strict';
import {BODIES,positionKm,makeGlobe} from '../src/cosmos-v160.mjs';
import {AU_M,LY_M,solarPositionAU} from '../src/astro-catalog-v105.mjs';

const t=Date.UTC(2026,11,27),AU=AU_M/1000;
const range=(a,b='sol',ms=t)=>Math.hypot(...positionKm(a,ms).map((v,i)=>v-positionKm(b,ms)[i]));
test('every destination resolves to a finite position and a disposable scene',()=>{
 const ids=new Set(BODIES.map(b=>b.id));
 assert.equal(ids.size,BODIES.length);
 for(const b of BODIES){
  assert.ok(ids.has(b.hostId)&&b.radiusKm>0);
  assert.ok(positionKm(b.id,t).every(Number.isFinite));
  const g=makeGlobe(b.id);
  g.update(t);
  assert.ok(g.children.length);
  g.dispose();g.dispose();
 }
 assert.throws(()=>positionKm('unknown',t));
});
test('JPL heliocentric scale, ecliptic orientation, orbit bounds and host distances',()=>{
 const [x,y,z]=solarPositionAU('mars',t/86400000+2440587.5);
 assert.deepEqual(positionKm('mars',t),[x*AU,z*AU,-y*AU]);
 for(const b of BODIES.filter(b=>b.parent)){
  const [a,e]=b.orbit;
  for(const ms of [t,t+86400000,t+3e10]){
   const d=range(b.id,b.parent,ms);
   assert.ok(d>=a*(1-e)-.01&&d<=a*(1+e)+.01,b.id);
  }
 }
 assert.ok(Math.abs(range('proxima')*1000/LY_M-4.244)<.01);
 assert.ok(Math.abs(range('proxima-b','proxima')/AU-.04848)<1e-8);
 assert.ok(Math.abs(range('jupiter','trojans-l4')/range('jupiter')-1)<.001);
 assert.ok(Math.abs(range('oort')/AU-10000)<.01);
});
test('cached coordinates remain immutable to callers and evolve with the clock',()=>{
 const p=positionKm('mars',t);
 p.fill(0);
 assert.notDeepEqual(p,positionKm('mars',t));
 assert.notDeepEqual(positionKm('mars',t),positionKm('mars',t+1000));
});
