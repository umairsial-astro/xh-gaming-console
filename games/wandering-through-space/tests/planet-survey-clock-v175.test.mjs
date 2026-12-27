import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import * as mercury from '../src/planetary/mercury.mjs';import * as venus from '../src/planetary/venus.mjs';import * as earth from '../src/planetary/earth.mjs';
import {surveyClock,sampleSurfaceWeather} from '../src/planet-surface-v168.mjs';
import {surveyDaySeconds,solarSurveyPresentation} from '../src/survey-solar-clock-v175.mjs';
const make=(id,module)=>{
 const timing=surveyClock(id,module.profile,module),sky=new T.Color(),scene=new T.Scene();scene.userData.sky={horizon:new T.Color(),ground:new T.Color()};
 return {id,profile:module.profile,elapsed:0,clock:timing.state,weatherArgs:timing.args,weatherSampler:timing.sample,wind:new T.Vector3(),sunDirection:new T.Vector3(),sun:new T.DirectionalLight(),ambient:new T.HemisphereLight(),sky,dayColor:new T.Color(.5,.5,.5),nightColor:new T.Color(),cloudColor:new T.Color(),scene,starOrientation:new T.Quaternion(),starMatrix:new T.Matrix4(),skyOptions:{}};
};
for(const [id,module,period,expected] of [['mercury',mercury,4222.6*3600,'175.94 Earth d'],['venus',venus,2802*3600,'116.75 Earth d'],['earth',earth,86400,'24h']]){
 const v=make(id,module);sampleSurfaceWeather(v);assert.equal(v.clock.solarDaySeconds,period);assert(Math.abs(v.clock.localSolarHours24-10.5)<1e-8);assert(v.sunDirection.y>0);const start=v.sunDirection.clone(),temperature=v.weather.temperatureK,t0=solarSurveyPresentation(v);assert(t0.text.includes(expected));assert(t0.text.includes('DAY'));assert(!t0.text.includes('/ 24 h'));assert(t0.title.includes('Not a dated ephemeris'));
 // Physical Earth elapsed seconds, not an artificial normalized 24-hour day.
 v.elapsed=3600;sampleSurfaceWeather(v);assert(Math.abs(v.clock.localSolarHours24-((10.5+24*3600/period)%24))<1e-8);
 v.elapsed=period/2;sampleSurfaceWeather(v);assert(v.sunDirection.y<0);assert(solarSurveyPresentation(v).text.includes('NIGHT'));
 if(id==='mercury'){assert.equal(v.weather.windMps,0);assert.equal(v.weather.pressurePa,0);assert(v.weather.temperatureK<temperature-300);assert.equal(v.skyOptions.visibility>.9,true);}
 if(id==='venus'){assert.equal(v.weather.temperatureK,737);assert.equal(v.weather.pressurePa,9200000);assert(v.weather.windMps>=.3&&v.weather.windMps<=1);assert.equal(v.weather.precipitation,0);assert.equal(v.skyOptions.visibility,0);assert(start.x<0,'retrograde morning lights west');}
 v.elapsed=period;sampleSurfaceWeather(v);assert(v.sunDirection.distanceTo(start)<1e-8);assert(Math.abs(v.clock.localSolarHours24-10.5)<1e-8);
 console.log(id,period,t0.text);
}
assert.equal(surveyDaySeconds('mars',{}),88775.244);assert.equal(surveyDaySeconds('moon',{}),29.53*86400);assert.equal(surveyDaySeconds('pluto',{}),153.3*3600);
const noon=earth.sampleTerrainWeather({timeSeconds:43200,longitudeDeg:0}),night=earth.sampleTerrainWeather({timeSeconds:43200,longitudeDeg:180});assert(Math.abs(noon.temperatureK-night.temperatureK-2.2)<1e-9);
console.log('PASS mean solar cycle actual Earth-unit periods, light/thermal sync, lunar/Mars/Pluto source fallback, Ruby Beach longitude thermal phase; not live weather.');
