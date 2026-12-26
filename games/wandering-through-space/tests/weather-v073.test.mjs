import test from 'node:test';import assert from 'node:assert/strict';
import {conditionsAt,applyWeather} from '../src/weather-v073.mjs';
import {ENV} from '../src/surface-physics-v07.mjs';
test('fictional weather is deterministic, changes and remains physically bounded',()=>{
 let a=conditionsAt(0),states=new Set(),fog=[],temps=[];assert.deepEqual(a,conditionsAt(0));
 for(let i=0;i<480;i++){let c=conditionsAt(i*ENV.solarDaySeconds/48);states.add(c.weather);fog.push(c.fogDensity);temps.push(c.temperatureK);assert.ok(c.windMps>=0&&c.pressurePa>0&&c.temperatureK>0&&c.bearing>=0&&c.bearing<360);assert.equal(c.gravityMps2,ENV.gravityMps2);}
 assert.equal(states.size,3);assert.ok(Math.max(...temps)-Math.min(...temps)>20);assert.ok(Math.max(...fog)>Math.min(...fog)*2);
});
test('weather materially changes same rendered scene fog and solar intensity',()=>{
 let s={fog:{density:0},userData:{solarRig:{key:{},hemi:{}},sky:{day:1}}};let low=conditionsAt(0),high=Array.from({length:100},(_,i)=>conditionsAt(i*ENV.solarDaySeconds/20)).sort((a,b)=>b.dust-a.dust)[0];applyWeather(s,low);const clear=s.userData.solarRig.key.intensity;assert.equal(s.fog.density,low.fogDensity);applyWeather(s,high);assert.ok(s.fog.density>low.fogDensity);assert.ok(s.userData.solarRig.key.intensity<clear);assert.ok(high.visibilityM<low.visibilityM);
});
