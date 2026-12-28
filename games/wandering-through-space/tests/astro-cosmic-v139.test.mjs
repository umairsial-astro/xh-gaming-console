import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COSMIC_IDS,COSMIC_OBJECTS,compareAtlas,atlasSelection,cosmicSelection,cosmicDistanceLy,cosmicScaleX,capability,drawCosmicDistances} from '../src/astro-cosmic-v139.mjs';
import {ATLAS_IDS,normalizeAtlasState} from '../src/astro-atlas-state-v109.mjs';
import {J2000,dateToJd} from '../src/astro-catalog-v105.mjs';
test('source distances are monotonic, approximate and never a game travel coordinate',()=>{assert.deepEqual(ATLAS_IDS.cosmic,COSMIC_IDS);let prev=0;for(const o of COSMIC_OBJECTS){const d=cosmicDistanceLy(o);assert.ok(d>prev);prev=d;const p=cosmicSelection(o.id);assert.equal(p.xyz,null);assert.ok(p.referenceOnly);assert.ok(o.source.startsWith('https://'));}assert.equal(cosmicSelection('unknown'),null);assert.equal(cosmicDistanceLy(COSMIC_OBJECTS.at(-1)),2500000);assert.ok(cosmicScaleX(2500000,360)>cosmicScaleX(160000,360));});
test('selected/mark comparison uses each frame, actual lunar centres, and rejects genuinely unavailable dated geometry',()=>{
 assert.match(compareAtlas('m31','lmc','cosmic',J2000).value,/15.6/);
 assert.match(compareAtlas('mars','earth','solar',J2000).value,/AU/);
 const fallback=compareAtlas('moon','earth','solar',J2000);assert.equal(fallback.label,'Reference separation');assert.equal(fallback.value,'400,080 km');assert.match(fallback.note,/Approximate catalogue.*outside source cache.*Not route distance/);
 assert.equal(compareAtlas('earth','moon','solar',J2000).value,fallback.value);
 const dated=compareAtlas('earth','moon','solar',dateToJd('2026-12-27'));assert.equal(dated.value,'365,669 km');assert.match(dated.note,/Dated NASA\/JPL Horizons geometric centres/);assert.match(dated.note,/Not route distance/);
 const missing=compareAtlas('ceres','earth','solar',J2000);assert.equal(missing.label,'Comparison unavailable');assert.equal(missing.value,'—');assert.equal(atlasSelection('ceres','solar',J2000).xyz,null);
 assert.equal(compareAtlas('unknown','earth','solar',J2000),null);
 assert.match(compareAtlas('proxima','barnard','sky',J2000).label,/angular/);assert.equal(compareAtlas('proxima','proxima','sky',J2000),null);
 assert.match(capability('m31').label,/Reference only/);assert.match(capability('moon').note,/Apollo 11 512 m source-backed local sortie/i);assert.match(capability('moon').note,/Tycho western-flank 512 m-class survey/);
});
test('old state migration preserves marks and cosmic additions stay independent',()=>{const st=normalizeAtlasState({layer:'cosmic',selected:{cosmic:'lmc'},marks:{cosmic:'m31',solar:'mars'}});assert.equal(st.layer,'cosmic');assert.equal(st.selected.cosmic,'lmc');assert.equal(st.marks.cosmic,'m31');assert.equal(st.marks.solar,'mars');assert.equal(normalizeAtlasState(st).marks.cosmic,'m31');});
test('canvas plot has four finite selectable markers at mobile and desktop sizes',()=>{let ctx={};for(const k of ['fillRect','fillText','beginPath','moveTo','lineTo','stroke','arc','fill'])ctx[k]=()=>{};for(const w of [290,720]){const frame=drawCosmicDistances(ctx,w,370,{selected:'lmc',mark:'m31'});assert.equal(frame.count,4);for(const {pos} of frame.points)assert.ok(pos[0]>=0&&pos[0]<=w&&pos[1]>=0&&pos[1]<=370);}});
