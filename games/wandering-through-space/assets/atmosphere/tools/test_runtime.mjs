import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lightingState, particlePolicy, panoramaUV, chooseTier, assetURL } from '../atmosphere.mjs';
const worlds = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../presets.json', import.meta.url)))).worlds;
const get = id => worlds.find(x => x.id === id);
let checks = 0;
for (const id of ['moon', 'mercury']) {
  const w = get(id); assert.equal(lightingState(w).ordinaryScattering, false);
  assert.equal(lightingState(w).ambientGain, 0);
  assert.deepEqual(lightingState(w).cloudLayers, []);
  assert.equal(particlePolicy(w, 'storm_wisps').enabled, false);
  assert.equal(particlePolicy(w, 'ballistic_contact_dust').enabled, false);
  const p = particlePolicy(w, 'ballistic_contact_dust', {contactEvent:true});
  assert.equal(p.enabled, true); assert.equal(p.windCoupled, false); checks += 7;
}
for (const id of ['venus', 'titan']) {
  assert.equal(lightingState(get(id),{sunElevation:-30,observer:'low'}).starGain,0);
  assert.equal(lightingState(get(id),{sunElevation:-30,observer:'high'}).starGain,1);
  assert.equal(lightingState(get(id),{sunElevation:20}).crispSunAllowed,false); checks += 3;
}
for (const id of ['jupiter','saturn','uranus','neptune']) {assert.equal(lightingState(get(id)).surfaceAllowed,false);checks++;}
for (const world of worlds) { assert.equal(lightingState(world,{sunElevation:30}).starGain,0); checks++; }
assert.equal(chooseTier({maxTextureSize:1024}), 'mobile');
assert.equal(chooseTier({deviceMemory:2}), 'mobile');
assert.equal(chooseTier({maxTextureSize:4096,deviceMemory:8}), 'desktop');
assert.deepEqual(panoramaUV([0,0,1]),[.5,.5]);
assert.deepEqual(panoramaUV([0,1,0]),[.5,0]);
assert.throws(()=>assetURL('http://localhost/assets/','../secret'));
checks += 6;
console.log(JSON.stringify({passed:true,checks}));
