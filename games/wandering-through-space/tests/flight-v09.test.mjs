import test from 'node:test';import assert from 'node:assert/strict';
import {makeMission,saveSlot,loadSlot} from '../src/state.mjs';
import {ensureSurface,currentTarget,interact,stepSurface,shipSite,SITES,terrainHeight} from '../src/surface-physics-v09.mjs';
import {clearLanding} from '../src/flight-v09.mjs';
const tick=(m,input,n)=>{for(let i=0;i<n;i++)stepSurface(m,input,1/60);};
function pilot(){const m=ensureSurface(makeMission());m.player.positionM=[-2,0,-7];assert.equal(currentTarget(m),'ship-enter');interact(m);assert.equal(m.surface.interior.kind,'ship');tick(m,{forward:1},28);tick(m,{right:-1},15);assert.equal(currentTarget(m),'pilot');assert.match(interact(m),/Pilot station/);assert.equal(m.surface.flight.piloting,true);return m;}
test('optional flight before habitat or supply recovery, independently ascend, translate, hold, descend and land',()=>{
 const m=pilot(),s=m.surface,f=s.flight;assert.equal(s.kitRecovered,false);assert.equal(s.habDeployed,false);assert.equal(m.vehicle.conditionPercent,37);
 tick(m,{jump:true},240);assert.ok(f.altitudeM>17&&f.altitudeM<19);const old=[f.x,f.z],energy=f.energyPercent;tick(m,{forward:1},180);assert.ok(Math.hypot(f.x-old[0],f.z-old[1])>19);assert.ok(f.energyPercent<energy);assert.ok(Math.abs(m.player.positionM[1]-terrainHeight(f.x,f.z)-f.altitudeM)<1e-9);
 const coords=[f.x,f.z];tick(m,{},60);assert.deepEqual([f.x,f.z],coords);assert.ok(clearLanding(m,f.x,f.z));assert.match(interact(m),/Landing requested/);tick(m,{},300);assert.equal(f.piloting,false);assert.equal(f.altitudeM,0);assert.equal(s.interior.kind,'ship');assert.deepEqual([shipSite(m).x,shipSite(m).z],coords);assert.equal(s.kitRecovered,false);
});
test('flight persists across local save, dynamic ship collision and oriented hatch after landing',()=>{
 const m=pilot(),f=m.surface.flight;tick(m,{jump:true},240);tick(m,{right:1},140);assert.ok(f.altitudeM>0);const store=new Map(),local={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};assert.ok(saveSlot(local,1,m).ok);
 const q=ensureSurface(loadSlot(local,1).mission);assert.equal(q.surface.flight.piloting,true);assert.equal(q.surface.flight.altitudeM,f.altitudeM);assert.equal(q.surface.flight.x,f.x);assert.equal(q.surface.flight.energyPercent,f.energyPercent);assert.equal(q.surface.interior,null);
 assert.equal(clearLanding(q,SITES.hab.x,SITES.hab.z),true);q.surface.habDeployed=true;assert.equal(clearLanding(q,SITES.hab.x,SITES.hab.z),false);
 q.surface.flight.x=32;q.surface.flight.z=32;q.surface.flight.altitudeM=0;assert.match(interact(q),/crew cabin/);assert.equal(q.surface.interior.kind,'ship');assert.equal(currentTarget(q),'cabin-exit');assert.match(interact(q),/outside/);assert.equal(q.surface.interior,null);assert.equal(currentTarget(q),'ship-enter');assert.ok(Math.hypot(q.player.positionM[0]-32,q.player.positionM[2]-32)>4.5);
});
