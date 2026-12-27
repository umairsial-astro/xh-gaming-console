import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {MARS_MOON_REFERENCE,isMarsMoonDate,marsMoonRelativeEclipticKm,marsMoonRelativeGameKm,marsMoonHeliocentricEclipticKm,marsMoonHeliocentricGameKm,marsMoonReferenceInfo} from '../src/mars-moon-ephemeris-v180.mjs';import {horizonsEclipticCenterKm} from '../src/solar-ephemeris-v176.mjs';import data from '../assets/astronomy/horizons-mars-moons-20261226-v180.mjs';
const hold=JSON.parse(await readFile(new URL('./holdouts-mars-moons-v180.json',import.meta.url))),errors={},start=MARS_MOON_REFERENCE.startMs,dt=MARS_MOON_REFERENCE.nodeSeconds*1000;let tested=0,exact=0;
for(const id of MARS_MOON_REFERENCE.ids){
 const b=Buffer.from(data.bodies[id].nodesB64,'base64'),mid=Buffer.from(hold.bodies[id].b64,'base64');
 assert.equal(createHash('sha256').update(b).digest('hex'),data.bodies[id].sha256);
 assert.equal(createHash('sha256').update(mid).digest('hex'),hold.bodies[id].sha256);
 let max=0,minRange=Infinity,maxRange=0;
 for(let i=0;i<data.count;i++){const expected=[0,1,2].map(k=>b.readDoubleLE((i*6+k)*8)),ms=start+i*dt,q=marsMoonRelativeEclipticKm(id,ms);assert.deepEqual(q,expected);exact++;}
 for(let i=0;i<hold.bodies[id].count;i++){const ms=start+(i+.5)*dt,expected=[0,1,2].map(k=>mid.readDoubleLE((i*3+k)*8)),q=marsMoonRelativeEclipticKm(id,ms);max=Math.max(max,Math.hypot(...q.map((x,k)=>x-expected[k])));const range=Math.hypot(...q);minRange=Math.min(minRange,range);maxRange=Math.max(maxRange,range);assert.deepEqual(marsMoonRelativeGameKm(id,ms),[q[0],q[2],-q[1]]);
 const mars=horizonsEclipticCenterKm('mars',ms),heliocentric=marsMoonHeliocentricEclipticKm(id,ms);assert.deepEqual(heliocentric,q.map((x,k)=>x+mars[k]));assert.deepEqual(marsMoonHeliocentricGameKm(id,ms),[heliocentric[0],heliocentric[2],-heliocentric[1]]);tested++;}
 assert(max<=data.holdoutMetrics[id].max3dKm+1e-9);if(id==='phobos')assert(minRange>9000&&maxRange<10000);else assert(minRange>23000&&maxRange<24000);
 errors[id]={maxHoldoutKm:max,minMarsCenterRangeKm:minRange,maxMarsCenterRangeKm:maxRange};
}
assert.equal(tested,1680);assert.equal(exact,1682);
for(const t of [start-1,MARS_MOON_REFERENCE.endMs+1,NaN,Infinity]){assert(!isMarsMoonDate(t));assert.equal(marsMoonRelativeGameKm('phobos',t),null);assert.equal(marsMoonHeliocentricGameKm('deimos',t),null);}
assert.equal(marsMoonRelativeGameKm('io',start),null);
for(const id of MARS_MOON_REFERENCE.ids){const info=marsMoonReferenceInfo(id,start);assert(info.referenceOnly&&!info.live);assert.match(info.kernel,/mar099/);}
console.log(JSON.stringify({tested,exact,errors},null,2));console.log('PASS exact binary source checksums and nodes; 1680 withheld source values; source frames/game axes and date limits.');
