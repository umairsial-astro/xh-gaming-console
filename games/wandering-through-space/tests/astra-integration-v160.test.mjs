import test from 'node:test';
import assert from 'node:assert/strict';
import {impulse,shipMass,carrierMass} from '../src/astra-impact-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {startFlight,engage} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {frameFlash} from '../src/astra-flash-v160.mjs';
import {Scene} from '../vendor/three/three.module.min.js';
test('normal impact conserves momentum, retains tangential speed and accounts for lost energy',()=>{
 const {a,b,heat}=impulse([120,9,0],[0,0,0],[1,0,0]);
 assert.equal(a[1],9);assert(b[0]>0);
 assert(Math.abs(a[0]*shipMass+b[0]*carrierMass-120*shipMass)<1e-7);
 assert(Math.abs(.5*shipMass*(120**2-a[0]**2)-.5*carrierMass*b[0]**2-heat)<1e-6);
});
test('impact fragments expire and release scene resources',()=>{
 const rec={},scene=new Scene(),q={positionM:[0,0,0],burst:{center:[8,0,0],heat:1e9,age:.15}};
 frameFlash(rec,scene,q);assert.equal(scene.children.length,1);
 q.burst.age=1;frameFlash(rec,scene,q);assert.equal(scene.children.length,0);
});
test('closed computer continues the route, respects pause, permits manual cancellation',()=>{
 const body=id=>BODIES.find(b=>b.id===id);
 const f=startFlight(body('mars'),positionKm('mars'));
 const w={m:{astraNavigation:f},onNotice(){},activeAstra:()=>true};
 engage(f,body('earth'),positionKm('earth'));
 w.overlay='inventory';advanceCourse(w,{},.05);assert.equal(f.route.t,0);
 w.overlay=null;advanceCourse(w,{},.05);assert.equal(f.route.t,.05);
 advanceCourse(w,{jump:true},.05);assert.equal(f.route,null);
 engage(f,body('earth'),positionKm('earth'));
 for(let i=0;i<700;i++)advanceCourse(w,{},.05);
 assert.equal(f.lock,'earth');
});
