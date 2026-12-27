import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {OUTER_MOON_REFERENCE,isOuterMoonDate,outerMoonParent,outerMoonRelativeEclipticKm,outerMoonRelativeGameKm,outerMoonHeliocentricEclipticKm,outerMoonHeliocentricGameKm,outerMoonReferenceInfo} from '../src/outer-moon-ephemeris-v182.mjs';import {horizonsEclipticCenterKm} from '../src/solar-ephemeris-v176.mjs';import data from '../assets/astronomy/horizons-outer-moons-20261226-v182.mjs';
const hold=JSON.parse(await readFile(new URL('./holdouts-outer-moons-v182.json',import.meta.url))),errors={},start=OUTER_MOON_REFERENCE.startMs,dt=OUTER_MOON_REFERENCE.nodeSeconds*1000;let tested=0,exact=0;
const ranges={titan:[1180000,1265000],enceladus:[236000,241000],triton:[354000,356000]};
for(const id of OUTER_MOON_REFERENCE.ids){
 const b=Buffer.from(data.bodies[id].nodesB64,'base64'),mid=Buffer.from(hold.bodies[id].b64,'base64');assert.equal(createHash('sha256').update(b).digest('hex'),data.bodies[id].sha256);assert.equal(createHash('sha256').update(mid).digest('hex'),hold.bodies[id].sha256);
 let max=0,minRange=Infinity,maxRange=0;
 for(let i=0;i<data.count;i++){const expected=[0,1,2].map(k=>b.readDoubleLE((i*6+k)*8)),ms=start+i*dt,q=outerMoonRelativeEclipticKm(id,ms);assert.deepEqual(q,expected);exact++;}
 const parent=outerMoonParent(id);assert.equal(parent,id==='triton'?'neptune':'saturn');
 for(let i=0;i<hold.bodies[id].count;i++){const ms=start+(i+.5)*dt,expected=[0,1,2].map(k=>mid.readDoubleLE((i*3+k)*8)),q=outerMoonRelativeEclipticKm(id,ms);max=Math.max(max,Math.hypot(...q.map((x,k)=>x-expected[k])));const range=Math.hypot(...q);minRange=Math.min(minRange,range);maxRange=Math.max(maxRange,range);assert.deepEqual(outerMoonRelativeGameKm(id,ms),[q[0],q[2],-q[1]]);
 const P=horizonsEclipticCenterKm(parent,ms),heliocentric=outerMoonHeliocentricEclipticKm(id,ms);assert.deepEqual(heliocentric,q.map((x,k)=>x+P[k]));assert.deepEqual(outerMoonHeliocentricGameKm(id,ms),[heliocentric[0],heliocentric[2],-heliocentric[1]]);tested++;}
 assert(max<=data.holdoutMetrics[id].max3dKm+1e-9);assert(minRange>ranges[id][0]&&maxRange<ranges[id][1]);errors[id]={parent,maxHoldoutKm:max,minCenterRangeKm:minRange,maxCenterRangeKm:maxRange};
}
assert.equal(tested,1512);assert.equal(exact,1515);
for(const t of [start-1,OUTER_MOON_REFERENCE.endMs+1,NaN,Infinity]){assert(!isOuterMoonDate(t));assert.equal(outerMoonRelativeGameKm('titan',t),null);assert.equal(outerMoonHeliocentricGameKm('triton',t),null);}
assert.equal(outerMoonRelativeGameKm('phobos',start),null);for(const id of OUTER_MOON_REFERENCE.ids){const info=outerMoonReferenceInfo(id,start);assert(info.referenceOnly&&!info.live);assert.match(info.kernel,id==='triton'?/nep098_merged/:/sat441l/);}
console.log(JSON.stringify({tested,exact,errors},null,2));console.log('PASS exact source checksums and nodes, withheld source values, parent reference and game axes, declared dates.');
