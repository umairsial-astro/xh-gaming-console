import {test} from 'node:test';import assert from 'node:assert/strict';
import {planetDayReference,planetLightPhase} from '../src/planet-day-reference-v148.mjs';
test('NASA rounded sidereal vs mean solar day, direction and tilt distinguish slow planets and ice giants',()=>{
 const mercury=planetDayReference('mercury'),venus=planetDayReference('venus'),uranus=planetDayReference('uranus'),earth=planetDayReference('earth');
 assert.equal(mercury.mode,'reference');assert.equal(mercury.solarText,'~175.9 Earth days');assert.equal(mercury.rotationText,'~58.6 Earth days');
 assert.equal(venus.direction,'retrograde');assert.equal(venus.solarText,'~116.8 Earth days');assert.equal(venus.rotationText,'~243.0 Earth days');
 assert.equal(uranus.direction,'retrograde');assert.equal(uranus.tiltDeg,97.8);assert.equal(earth.solarDaySeconds,86400);
 for(const id of ['mercury','venus','saturn','uranus','neptune','mars','moon'])assert.equal(planetLightPhase(id,1000),null);
});
test('illustrative mapped-body solar direction cycles at explicit shared mean solar period',()=>{
 for(const id of ['earth','jupiter']){const s=planetDayReference(id).solarDaySeconds,a=planetLightPhase(id,0),b=planetLightPhase(id,s/2),c=planetLightPhase(id,s);assert.deepEqual(a.direction,c.direction);assert(Math.abs(a.direction.reduce((v,x,i)=>v+x*b.direction[i],0)+1)<1e-9);assert.equal(b.phase,.5);}
});
