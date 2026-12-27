import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {URANIAN_REFERENCE,isUranianDate,uranianParent,uranianRelativeEclipticKm,uranianRelativeGameKm,uranianHeliocentricEclipticKm,uranianHeliocentricGameKm,uranianReferenceInfo} from '../src/uranian-ephemeris-v184.mjs';import {horizonsEclipticCenterKm} from '../src/solar-ephemeris-v176.mjs';import data from '../assets/astronomy/horizons-uranian-20261226-v184.mjs';
const hold=JSON.parse(await readFile(new URL('./holdouts-uranian-v184.json',import.meta.url))),errors={},start=URANIAN_REFERENCE.startMs;let tested=0,exact=0;
const ranges={ariel:[188000,193000],umbriel:[263000,269000],titania:[433000,439000],oberon:[580000,587000],miranda:[128000,132000]};
for(const id of URANIAN_REFERENCE.ids){
 const dt=data.bodies[id].nodeSeconds*1000,b=Buffer.from(data.bodies[id].nodesB64,'base64'),mid=Buffer.from(hold.bodies[id].b64,'base64');assert.equal(createHash('sha256').update(b).digest('hex'),data.bodies[id].sha256);assert.equal(createHash('sha256').update(mid).digest('hex'),hold.bodies[id].sha256);
 let max=0,minRange=Infinity,maxRange=0;
 for(let i=0;i<data.bodies[id].count;i++){const expected=[0,1,2].map(k=>b.readDoubleLE((i*6+k)*8)),ms=start+i*dt,q=uranianRelativeEclipticKm(id,ms);assert.deepEqual(q,expected);exact++;}
 const parent=uranianParent(id);assert.equal(parent,'uranus');
 for(let i=0;i<hold.bodies[id].count;i++){const ms=start+(i+.5)*dt,expected=[0,1,2].map(k=>mid.readDoubleLE((i*3+k)*8)),q=uranianRelativeEclipticKm(id,ms);max=Math.max(max,Math.hypot(...q.map((x,k)=>x-expected[k])));const range=Math.hypot(...q);minRange=Math.min(minRange,range);maxRange=Math.max(maxRange,range);assert.deepEqual(uranianRelativeGameKm(id,ms),[q[0],q[2],-q[1]]);
 const P=horizonsEclipticCenterKm(parent,ms),heliocentric=uranianHeliocentricEclipticKm(id,ms);assert.deepEqual(heliocentric,q.map((x,k)=>x+P[k]));assert.deepEqual(uranianHeliocentricGameKm(id,ms),[heliocentric[0],heliocentric[2],-heliocentric[1]]);tested++;}
 assert(max<=data.holdoutMetrics[id].max3dKm+1e-9);assert(minRange>ranges[id][0]&&maxRange<ranges[id][1]);errors[id]={parent,maxHoldoutKm:max,minCenterRangeKm:minRange,maxCenterRangeKm:maxRange};
}
assert.equal(tested,1512);assert.equal(exact,1517);
for(const t of [start-1,URANIAN_REFERENCE.endMs+1,NaN,Infinity]){assert(!isUranianDate(t));assert.equal(uranianRelativeGameKm('ariel',t),null);assert.equal(uranianHeliocentricGameKm('miranda',t),null);}
assert.equal(uranianRelativeGameKm('phobos',start),null);for(const id of URANIAN_REFERENCE.ids){const info=uranianReferenceInfo(id,start);assert(info.referenceOnly&&!info.live);assert.match(info.kernel,/ura184_merged/);}
console.log(JSON.stringify({tested,exact,errors},null,2));console.log('PASS exact source checksums and nodes, withheld source values, parent reference and game axes, declared dates.');
