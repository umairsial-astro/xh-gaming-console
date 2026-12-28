// Actual existing source centre math/metadata, no game movement or model changes.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {J2000,dateToJd,ID_MAP,AU_M} from '../src/astro-catalog-v105.mjs';
import {sourceAtlasSelection,atlasSolarPositionAU,atlasSolarEpochMs} from '../src/astro-source-reference-v176.mjs';
import {compareAtlas} from '../src/astro-cosmic-v139.mjs';
import {positionKm} from '../src/cosmos-data-v160.mjs';
import {horizonsEclipticCenterKm} from '../src/solar-ephemeris-v176.mjs';
import {readFile} from 'node:fs/promises';
import {prepareExtensionAtlas,extendedMajorEcliptic} from '../src/horizons-extension-cache-v207.mjs';
test('historical and post-coverage fallback labels match exact modeled Earth/Moon centre coordinates without rewriting physical catalogue',()=>{
 const initial=JSON.stringify(ID_MAP);
 for(const jd of [J2000,dateToJd('2027-01-17')]){
  for(const id of ['earth','moon']){
   const p=sourceAtlasSelection(id,'solar',jd),ms=atlasSolarEpochMs(jd),[x,y,z]=positionKm(id,ms);
   assert.equal(p.ephemerisSource,'approximate-catalogue');assert.equal(p.sourceInfo,null);assert(p.referenceOnly);
   const expected=[x,-z,y].map(n=>n*1000);assert(p.xyz.every((q,k)=>Math.abs(q-expected[k])<.0001));assert.deepEqual(p.xyz,atlasSolarPositionAU(id,jd).map(n=>n*AU_M));
   assert.match(p.object.provenance,/Approximate.*centre estimate/);assert.match(p.object.provenance,/Outside dated Horizons coverage/);assert.doesNotMatch(p.object.provenance,/Physical size only|no independent lunar ephemeris|Position is Earth–Moon barycenter/);
   assert.equal(p.object.radiusM,ID_MAP[id].radiusM);assert.equal(p.object.source,ID_MAP[id].source);
  }
  const comparison=compareAtlas('earth','moon','solar',jd);assert.match(comparison.note,/Approximate catalogue.*Not route distance/);
  assert.equal(comparison.value,compareAtlas('moon','earth','solar',jd).value);
 }
 assert.equal(JSON.stringify(ID_MAP),initial);
});
test('original and January extended dated geometry/credits remain distinct from approximate fallback and unavailable small bodies',async()=>{
 const old=dateToJd('2026-12-27'),extension=dateToJd('2027-01-09'),prior=globalThis.fetch;
 try{
  globalThis.fetch=async url=>new Response(await readFile(new URL(url)));await prepareExtensionAtlas(atlasSolarEpochMs(extension));
  for(const jd of [old,extension])for(const id of ['earth','moon']){
   const p=sourceAtlasSelection(id,'solar',jd),ms=atlasSolarEpochMs(jd),expected=jd===old?horizonsEclipticCenterKm(id,ms):extendedMajorEcliptic(id,ms);
   assert.equal(p.ephemerisSource,'horizons-dated');assert.match(p.object.provenance,/NASA\/JPL Horizons computed geometric body-center/);assert.equal(p.object.source,'https://ssd.jpl.nasa.gov/horizons/');assert(p.referenceOnly);
   assert(p.xyz.every((q,k)=>Math.abs(q-expected[k]*1000)<.0001));assert.match(compareAtlas('moon','earth','solar',jd).note,/Dated NASA\/JPL Horizons.*Not route distance/);
  }
  assert.equal(compareAtlas('ceres','earth','solar',J2000).label,'Comparison unavailable');assert.equal(sourceAtlasSelection('ceres','solar',J2000).xyz,null);
  assert.match(compareAtlas('ceres','earth','solar',extension).note,/Dated NASA\/JPL Horizons/);
 }finally{globalThis.fetch=prior;}
});
