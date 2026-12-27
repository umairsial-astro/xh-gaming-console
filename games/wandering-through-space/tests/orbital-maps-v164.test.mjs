import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fetchLocal} from './node-gltf-shim.mjs';
import {BODIES,makeGlobe} from '../src/cosmos-v160.mjs';
test('eight orbital profiles and five survey regions',async t=>{
 const previousFetch=globalThis.fetch;
 globalThis.fetch=fetchLocal;
 t.after(()=>{globalThis.fetch=previousFetch;});
 const planets=BODIES.filter(b=>b.planet);
 assert.equal(planets.length,8);
 for(const b of planets){
  for(const n of [b.radiusKm,b.year,b.gravity,Math.abs(b.siderealHours),b.tiltDeg])assert.ok(n>0 && Number.isFinite(n));
  const g=makeGlobe(b.id);
  assert.ok(await g.ready,g.userData.assetError||b.id);
  g.update(123456789);
  assert.ok(Number.isFinite(g.children[0].children[0].rotation.y));
  g.dispose();
 }
 assert.deepEqual(BODIES.filter(b=>b.region).map(b=>b.id),['main-belt','trojans-l4','trojans-l5','kuiper','oort']);
});
test('bundled 2K maps have JPEG data and attribution',()=>{
 const root=new URL('../assets/astronomy/',import.meta.url);
 const credits=readFileSync(new URL('ORBITAL-MAPS.md',root),'utf8');
 for(const id of ['mercury','venus_surface','venus_atmosphere','saturn','uranus','neptune']){
  const file='2k_'+id+'.jpg';
  assert.ok(credits.includes(file));
  const data=readFileSync(new URL(file,root));
  assert.equal(data.readUInt16BE(0),0xffd8);
  assert.equal(data.readUInt16BE(data.length-2),0xffd9);
 }
});
