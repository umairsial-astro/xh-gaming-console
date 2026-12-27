import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {GALILEAN_REFERENCE,isGalileanDate,galileanRelativeEclipticKm,galileanRelativeGameKm,galileanHeliocentricEclipticKm,galileanHeliocentricGameKm,galileanReferenceInfo} from '../src/galilean-ephemeris-v181.mjs';import {horizonsEclipticCenterKm} from '../src/solar-ephemeris-v176.mjs';import data from '../assets/astronomy/horizons-galilean-20261226-v181.mjs';
const hold=JSON.parse(await readFile(new URL('./holdouts-galilean-v181.json',import.meta.url))),errors={},start=GALILEAN_REFERENCE.startMs,dt=GALILEAN_REFERENCE.nodeSeconds*1000;let tested=0,exact=0;
const ranges={io:[415000,430000],europa:[660000,685000],ganymede:[1050000,1090000],callisto:[1850000,1910000]};
for(const id of GALILEAN_REFERENCE.ids){
 const b=Buffer.from(data.bodies[id].nodesB64,'base64'),mid=Buffer.from(hold.bodies[id].b64,'base64');
 assert.equal(createHash('sha256').update(b).digest('hex'),data.bodies[id].sha256);assert.equal(createHash('sha256').update(mid).digest('hex'),hold.bodies[id].sha256);
 let max=0,minRange=Infinity,maxRange=0;
 for(let i=0;i<data.count;i++){const expected=[0,1,2].map(k=>b.readDoubleLE((i*6+k)*8)),ms=start+i*dt,q=galileanRelativeEclipticKm(id,ms);assert.deepEqual(q,expected);exact++;}
 for(let i=0;i<hold.bodies[id].count;i++){const ms=start+(i+.5)*dt,expected=[0,1,2].map(k=>mid.readDoubleLE((i*3+k)*8)),q=galileanRelativeEclipticKm(id,ms);max=Math.max(max,Math.hypot(...q.map((x,k)=>x-expected[k])));const range=Math.hypot(...q);minRange=Math.min(minRange,range);maxRange=Math.max(maxRange,range);assert.deepEqual(galileanRelativeGameKm(id,ms),[q[0],q[2],-q[1]]);
 const jupiter=horizonsEclipticCenterKm('jupiter',ms),heliocentric=galileanHeliocentricEclipticKm(id,ms);assert.deepEqual(heliocentric,q.map((x,k)=>x+jupiter[k]));assert.deepEqual(galileanHeliocentricGameKm(id,ms),[heliocentric[0],heliocentric[2],-heliocentric[1]]);tested++;}
 assert(max<=data.holdoutMetrics[id].max3dKm+1e-9);assert(minRange>ranges[id][0]&&maxRange<ranges[id][1]);errors[id]={maxHoldoutKm:max,minJupiterCenterRangeKm:minRange,maxJupiterCenterRangeKm:maxRange};
}
assert.equal(tested,2016);assert.equal(exact,2020);
for(const t of [start-1,GALILEAN_REFERENCE.endMs+1,NaN,Infinity]){assert(!isGalileanDate(t));assert.equal(galileanRelativeGameKm('io',t),null);assert.equal(galileanHeliocentricGameKm('callisto',t),null);}
assert.equal(galileanRelativeGameKm('phobos',start),null);for(const id of GALILEAN_REFERENCE.ids){const info=galileanReferenceInfo(id,start);assert(info.referenceOnly&&!info.live);assert.match(info.kernel,/jup365_merged/);}
console.log(JSON.stringify({tested,exact,errors},null,2));console.log('PASS exact source checksums/nodes, withheld source values, game axes/frame, declared date validity.');
