import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {makeAtmosphericFlow,updateAtmosphericFlow,disposeAtmosphericFlow,wrappedParticlePosition,marsOptics,applyWeather} from '../src/weather-art-mars-v135.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
import {initializeEnvironment} from '../src/environment-mars-v119.mjs';
import {installAstraSkyShader} from '../src/astra-mars-sky-v135.mjs';
const wx={dust:.84,day:1,fogDensity:.004,windVectorMps:[10,0,0],altitudeM:0},ground=(x,z)=>.01*x+.02*z;
test('particles stay world anchored as camera moves; wind integrates metre velocity and avoids absolute timestamp jumps',()=>{
 const s=new T.Scene();initializeEnvironment(s,null);const c=new T.PerspectiveCamera(65,1,.1,180);c.position.set(10,1.7,10);
 const f=makeAtmosphericFlow(s,true);f.astra.dust={dispose(){}};
 updateAtmosphericFlow(f,c,ground,wx,1000);const p=f.particles.find(q=>q.layer==='near'&&q.mesh.visible&&Math.abs(q.mesh.position.x-10)<8);
 assert.ok(p);let x=p.mesh.position.x,z=p.mesh.position.z;c.position.x+=.5;
 updateAtmosphericFlow(f,c,ground,wx,1000);assert.ok(Math.abs(p.mesh.position.x-x)<1e-8);assert.ok(Math.abs(p.mesh.position.z-z)<1e-8);
 updateAtmosphericFlow(f,c,ground,wx,1000.1);assert.ok(Math.abs(p.mesh.position.x-x-.72)<1e-6);
 assert.ok(p.mesh.position.y>ground(p.mesh.position.x,p.mesh.position.z));assert.equal(p.mesh.material.depthWrite,false);
 assert.ok(f.particles.some(q=>q.layer==='far'&&q.mesh.visible));
 updateAtmosphericFlow(f,c,ground,wx,1000.2,{reducedMotion:true});assert.equal(f.group.visible,false);
 disposeAtmosphericFlow(f);assert.equal(f.group.parent,null);
});
test('modulo particle position stays precise at 4 million metres',()=>{const x=3999800.123;const a=wrappedParticlePosition(x,36,.37,22.1),b=wrappedParticlePosition(x+.25,36,.37,22.1);assert.ok(Math.abs(a-b)<1e-8);assert.ok(Math.abs(a-x)<=18);});
test('surface-to-high atmosphere optical exposure continuous and localized twilight sky finite',()=>{
 const sky={direction:new T.Vector3(.99,.05,0).normalize(),day:.4};const a=marsOptics({...wx,day:.4,altitudeM:19999},sky),b=marsOptics({...wx,day:.4,altitudeM:20001},sky);
 assert.ok(Math.abs(a.horizon.r-b.horizon.r)<.0001);assert.ok(a.twilight>0);
 const s=new T.Scene();initializeEnvironment(s,null);applyWeather(s,wx);const c=new T.PerspectiveCamera(70,1.5,.1,300);c.lookAt(0,0,-1);c.updateMatrixWorld(true);const px=renderMarsSkyPixels(c,s.userData.sky,96,64);assert.equal(px.length,96*64*4);assert.ok(px.some((v,i)=>i%4!==3&&v>0));assert.equal(px[3],255);
 const shader={uniforms:{},fragmentShader:'void main(){vec3 c;vec3 d;vec3 sunDir;float angle=max(0.0,dot(d,normalize(sunDir)));}',userData:{}};
 assert.equal(installAstraSkyShader(shader,{},{}),true);assert.ok(shader.fragmentShader.includes('astraTwilightHalo*astraPressureVisual'));
});
