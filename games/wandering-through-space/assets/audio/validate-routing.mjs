import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canPlay, permittedRoutes, SILENT_CONTEXT } from './audio-pack.mjs';

const { assets } = JSON.parse(await readFile(new URL('./manifest.json', import.meta.url), 'utf8'));
let checks = 0;
for (const asset of assets) {
  assert.equal(canPlay(asset, SILENT_CONTEXT), false, `${asset.id}: detached observer in vacuum must hear nothing`); checks++;
  assert.equal(canPlay(asset, { medium:'vacuum', listener:'external', externalMic:true, groundContact:true, hullContact:true, cabinPressurized:true, gasPath:true }), false); checks++;
  assert.equal(canPlay(asset, { medium:'unknown', listener:'suit', groundContact:true }), false); checks++;
  assert.equal(canPlay(asset, { medium:'vacuum', listener:'cabin' }), false, `${asset.id}: empty detached cabin cannot carry airborne sound`); checks++;
  assert.ok(asset.loop.enabled && asset.loop.end_seconds > 0); checks++;
  assert.equal(asset.measured_inputs.length, 0); checks++;
}
const get = id => assets.find(x=>x.id===id);
assert.ok(canPlay(get('suit-breath-calm'), {listener:'suit'})); checks++;
assert.equal(canPlay(get('footsteps-fine-regolith'),{listener:'suit'}),false); checks++;
assert.ok(canPlay(get('footsteps-fine-regolith'),{listener:'suit',groundContact:true})); checks++;
assert.equal(canPlay(get('mars-wind'),{medium:'vacuum',listener:'suit',externalMic:true}),false); checks++;
assert.ok(canPlay(get('mars-wind'),{medium:'atmosphere',listener:'external'})); checks++;
assert.equal(canPlay(get('mars-wind'),{medium:'atmosphere',listener:'suit'}),false); checks++;
assert.ok(canPlay(get('mars-wind'),{medium:'atmosphere',listener:'suit',externalMic:true})); checks++;
assert.equal(canPlay(get('airlock-pump'),{listener:'cabin',cabinPressurized:true}),false); checks++;
assert.equal(canPlay(get('airlock-pump'),{listener:'cabin',gasPath:true}),false); checks++;
assert.ok(canPlay(get('airlock-pump'),{listener:'cabin',cabinPressurized:true,gasPath:true})); checks++;
assert.equal(canPlay(get('hatch-seal'),{medium:'vacuum',listener:'external',hullContact:true}),false); checks++;
assert.deepEqual(permittedRoutes(get('hatch-seal'),{listener:'suit',hullContact:true}),['hull_contact']); checks++;
console.log(JSON.stringify({status:'pass',assertions:checks,assets:assets.length}));
