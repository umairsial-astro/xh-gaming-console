import test from 'node:test';import assert from 'node:assert/strict';
import {makeMission,saveSlot,loadSlot} from '../src/state.mjs';
import {ensureSurface,currentTarget,interact,stepSurface,SITES,ENV} from '../src/surface-physics-v08.mjs';
import {CABINS,canWalk,entryTarget,cabinTarget} from '../src/interior-state-v08.mjs';
const tick=(m,input,n)=>{for(let i=0;i<n;i++)stepSurface(m,input,1/60);};
test('actual exterior hatch entry, independent walkable ship cabin, fixture collision, finite air, exit and save',()=>{
 const m=ensureSurface(makeMission());m.player.positionM=[SITES.ship.x,0,SITES.ship.z+5];assert.equal(entryTarget(m),'ship-enter');assert.equal(currentTarget(m),'ship-enter');interact(m);
 assert.equal(m.surface.interior.kind,'ship');const s=m.surface.interior,v=m.surface.cabins.ship,air=v.airSeconds,oxy=m.player.oxygenPercent;
 tick(m,{forward:1},102);assert.ok(s.z<-.5);assert.ok(v.airSeconds<air);assert.equal(m.player.oxygenPercent,oxy);
 tick(m,{forward:1},500);assert.ok(canWalk('ship',s.x,s.z));assert.ok(s.z> -CABINS.ship.length/2+.28);assert.equal(cabinTarget(m),'diagnostics');
 const storage=new Map(),local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};assert.ok(saveSlot(local,1,m).ok);const restored=ensureSurface(loadSlot(local,1).mission);assert.deepEqual(restored.surface.interior,m.surface.interior);assert.equal(restored.surface.cabins.ship.airSeconds,v.airSeconds);
 tick(restored,{forward:-1},240);assert.equal(currentTarget(restored),'cabin-exit');interact(restored);assert.equal(restored.surface.interior,null);assert.ok(restored.player.positionM[2]>SITES.ship.z+4.0);
});
test('habitat separate layout, usable oxygen station, finite stores and no walking through furniture',()=>{
 const m=ensureSurface(makeMission());m.surface.kitRecovered=true;m.surface.habDeployed=true;m.player.positionM=[SITES.hab.x+4.5,0,SITES.hab.z];
 assert.equal(currentTarget(m),'hab-enter');interact(m);assert.equal(m.surface.interior.kind,'hab');const c=m.surface.interior;tick(m,{forward:1},175);assert.ok(c.z<0);tick(m,{right:-1},30);assert.ok(canWalk('hab',c.x,c.z));assert.equal(currentTarget(m),'oxygen');m.player.oxygenPercent=50;const reserve=m.surface.oxygenReserveSeconds;interact(m);assert.ok(m.player.oxygenPercent>99);assert.ok(m.surface.oxygenReserveSeconds<reserve);
 const hab=m.surface.cabins.hab;hab.airSeconds=0;const oxy=m.player.oxygenPercent;tick(m,{},60);assert.ok(m.player.oxygenPercent<oxy);assert.equal(m.surface.interior.kind,'hab');
});
