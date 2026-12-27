import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';import {horizonsEclipticCenterKm,horizonsGameCenterKm,horizonsReferenceInfo,HORIZONS_REFERENCE,isHorizonsDate} from '../src/solar-ephemeris-v176.mjs';import data from '../assets/astronomy/horizons-centers-20261226-v176.mjs';
const h=JSON.parse(await readFile(new URL('./holdouts-v176.json',import.meta.url))),errors={};let count=0,nodeCount=0;
for(const [id,midpoints]of Object.entries(h.midpoints)){
 let max=0;for(let i=0;i<midpoints.length;i++){const ms=h.epochMs+(i+.5)*h.stepMs,q=horizonsEclipticCenterKm(id,ms),expected=midpoints[i];assert(q);const e=Math.hypot(...q.map((x,k)=>x-expected[k]));max=Math.max(max,e);const g=horizonsGameCenterKm(id,ms);assert.deepEqual(g,[q[0],q[2],-q[1]]);count++;}
 for(let i=0;i<data.count;i++){assert.deepEqual(horizonsEclipticCenterKm(id,h.epochMs+i*h.stepMs),data.bodies[id].nodes[i].slice(0,3));nodeCount++;}
 assert(max<=data.holdoutMetrics[id].max3dKm+2e-6);errors[id]=max;
}
assert.equal(count,280);assert.equal(nodeCount,290);
for(const ms of [HORIZONS_REFERENCE.startMs-1,HORIZONS_REFERENCE.endMs+1,NaN,Infinity]){assert(!isHorizonsDate(ms));assert.equal(horizonsGameCenterKm('mars',ms),null);}
assert.equal(horizonsGameCenterKm('__proto__',h.epochMs),null);assert.deepEqual(horizonsGameCenterKm('sol',h.epochMs),[0,0,-0]);const info=horizonsReferenceInfo('earth',h.epochMs);assert(info.referenceOnly&&!info.live);assert.equal(info.validUntil,'2027-01-02T00:00:00.000Z');
console.log(JSON.stringify({count,nodeCount,errors,maximumTestedMidpointDeviationKm:HORIZONS_REFERENCE.maximumTestedMidpointDeviationKm},null,2));console.log('PASS exact node reproduction, withheld independent source midpoints, game-axis transform, invalid-date rejection, non-operational reference only.');
