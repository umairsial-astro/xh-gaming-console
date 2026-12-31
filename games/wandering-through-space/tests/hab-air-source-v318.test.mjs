import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface,stepSurface,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';
import {enterCabin,cabinAirSource,cabinAirStatus,stepCabin} from '../src/interior-state-mars-v124.mjs';
import {requestHabHatch,habOuterOpen} from '../src/astra-habitat-v110.mjs';

test('actual cabin breathing status follows open HAB airlock, seal, room and finite reserve',()=>{
 const m=ensureSurface(makeMission()),s=m.surface,p=m.player;
 s.habDeployed=s.kitRecovered=true;assert(enterCabin(m,'hab'));
 const c=s.interior,r=s.cabins.hab;Object.assign(c,{x:-32.95,z:0});
 const tick=n=>{for(let i=0;i<n;i++)stepSurface(m,{},1/60);};
 const source=()=>cabinAirSource(s);
 const label=()=>cabinAirStatus(s);
 const open=()=>requestHabHatch(s,'hab-hatch-1',c);
 assert.equal(source(),'cabin');assert.equal(label(),'CABIN · life support active');assert(open().ok);
 tick(65);assert(habOuterOpen(s));assert.equal(source(),'open-airlock');
 assert.equal(label(),'AIRLOCK OPEN · suit O₂ in use');
 let air=r.airSeconds,oxy=p.oxygenPercent;tick(60);
 assert.equal(r.airSeconds,air);assert(p.oxygenPercent<oxy);
 assert(open().ok);tick(65);assert(!habOuterOpen(s));assert.equal(source(),'cabin');
 assert.equal(label(),'CABIN · life support active');
 air=r.airSeconds;oxy=p.oxygenPercent;tick(60);
 assert(r.airSeconds<air);assert.equal(p.oxygenPercent,oxy);
 // Pressure isolation is per original modeled room. Opening the outer
 // hatch does not deplete suit oxygen when crew is in the interior wing.
 assert(open().ok);tick(65);Object.assign(c,{x:-25,z:0});
 assert.equal(source(),'cabin');air=r.airSeconds;oxy=p.oxygenPercent;tick(60);
 assert(r.airSeconds<air);assert.equal(p.oxygenPercent,oxy);
 // Finite depleted reserve and power are not presented as cabin breathing.
 r.airSeconds=0;assert.equal(label(),'CABIN · suit reserve only');
 oxy=p.oxygenPercent;stepCabin(m,{},1/60);assert(p.oxygenPercent<oxy);
 r.airSeconds=100;r.powerPercent=0;assert.equal(label(),'CABIN · suit reserve only');
 oxy=p.oxygenPercent;stepCabin(m,{},1/60);assert.equal(r.airSeconds,100);assert(p.oxygenPercent<oxy);
 // A partially available reserve is consumed once, with the same original
 // remainder taken from suit oxygen, then the displayed status switches.
 r.powerPercent=100;const seconds=ENV.playClockRate/60;r.airSeconds=seconds/2;oxy=p.oxygenPercent;
 assert.equal(source(),'cabin');stepCabin(m,{},1/60);assert.equal(r.airSeconds,0);
 assert(Math.abs(p.oxygenPercent-(oxy-seconds/2/ENV.oxygenEVASeconds*100))<1e-8);
 assert.equal(source(),'suit');
 // Ordinary Surveyor state is not misidentified as a HAB airlock.
 s.interior={kind:'ship',x:-32,z:0};s.cabins.ship.airSeconds=100;s.cabins.ship.powerPercent=100;
 assert.equal(source(),'cabin');assert.equal(label(),'CABIN · life support active');
});
