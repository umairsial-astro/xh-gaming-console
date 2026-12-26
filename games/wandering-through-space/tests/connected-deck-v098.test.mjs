import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {makeInterior,syncDoors} from '../src/interior-art-v098.mjs';import {loadJazooneShip} from '../src/jazoone-surveyor-v098.mjs';
import {SHIP_DECK,SHIP_HATCH,shipRoomAt,deckWalk} from '../src/ship-deck-v098.mjs';
import {ensureSurface,stepSurface,interact,currentTarget,shipSite,shipBlocked,shipLocal} from '../src/surface-physics-v098.mjs';
import {enterCabin,doorClearance,canWalk} from '../src/interior-state-v098.mjs';import {makeMission,normalizeMission} from '../src/state-v096.mjs';
const walk=(m,seconds,input={forward:1})=>{for(let i=0;i<Math.floor(seconds*60);i++)stepSurface(m,input,1/60);};
const open=(m,id)=>{assert.equal(currentTarget(m),id);assert.match(interact(m),/opened/);assert.equal(doorClearance(m.surface)[id],false);walk(m,.55,{});assert.equal(doorClearance(m.surface)[id],true);};
test('new source enlarged uniformly, supports and hatch collar physically overlap source; actual exterior footprint and entrance',async()=>{
 const m=ensureSurface(makeMission()),q=shipSite(m),local=(x,z)=>[q.x+x*Math.cos(q.yaw)+z*Math.sin(q.yaw),q.z-x*Math.sin(q.yaw)+z*Math.cos(q.yaw)];
 const high=await loadJazooneShip(false),low=await loadJazooneShip(true);let a=new T.Box3().setFromObject(high),b=new T.Box3().setFromObject(low);assert.ok(a.max.distanceTo(b.max)<.02);assert.ok(a.min.distanceTo(b.min)<.02);assert.ok(a.max.z-a.min.z>13.30);assert.ok(a.max.x>4.0);assert.ok(shipBlocked(q,...local(0,6.4)));assert.ok(shipBlocked(q,...local(4.0,SHIP_HATCH.localZ)));assert.equal(shipBlocked(q,...local(SHIP_HATCH.localX,SHIP_HATCH.localZ)),false);
 m.player.positionM=[local(SHIP_HATCH.localX,SHIP_HATCH.localZ)[0],0,local(SHIP_HATCH.localX,SHIP_HATCH.localZ)[1]];assert.equal(currentTarget(m),'ship-enter');assert.match(interact(m),/Surveyor/);assert.equal(currentTarget(m),'cabin-exit');assert.match(interact(m),/outside/);const p=shipLocal(q,m.player.positionM[0],m.player.positionM[2]);assert.ok(Math.abs(p[0]-SHIP_HATCH.localX)<.01);
});
test('actual independent pilot/control/crew rooms: closed bulkhead blocks, opens over time, routes to pilot and early flight',()=>{
 let m=ensureSurface(makeMission());enterCabin(m,'ship');let c=m.surface.interior;assert.equal(shipRoomAt(c.z).id,'service');assert.equal(deckWalk(0,.70,.28,doorClearance(m.surface)),false);
 c.x=0;c.z=1.30;walk(m,1);assert.ok(c.z>=1.02);assert.equal(currentTarget(m),'control-door');open(m,'control-door');walk(m,2.30);assert.equal(shipRoomAt(c.z).id,'control');assert.ok(c.z>-2.05);assert.equal(currentTarget(m),'pilot-door');open(m,'pilot-door');walk(m,1);assert.equal(shipRoomAt(c.z).id,'pilot');assert.equal(currentTarget(m),'pilot');assert.match(interact(m),/Pilot station/);assert.equal(m.surface.flight.piloting,true);walk(m,1,{jump:true});assert.ok(m.surface.flight.altitudeM>4);
});
test('crew compartment has genuine navigable door and finite water, food and berth; save persists doors',()=>{
 const m=ensureSurface(makeMission());enterCabin(m,'ship');const c=m.surface.interior;c.x=0;c.z=1.38;assert.equal(currentTarget(m),'crew-door');open(m,'crew-door');walk(m,1.20,{forward:-1});assert.equal(shipRoomAt(c.z).id,'crew');
 assert.ok(canWalk('ship',0,3.1,.28,doorClearance(m.surface)));c.x=.32;c.z=2.68;assert.equal(currentTarget(m),'water');const w=m.surface.cabins.ship.waterL;assert.match(interact(m),/ration consumed/);assert.equal(m.surface.cabins.ship.waterL,w-.25);
 c.x=.34;c.z=3.65;assert.equal(currentTarget(m),'food');const meals=m.surface.cabins.ship.meals;interact(m);assert.equal(m.surface.cabins.ship.meals,meals-1);
 c.x=-.34;c.z=3.35;assert.equal(currentTarget(m),'rest');const elapsed=m.elapsedSimulationSeconds;assert.match(interact(m),/Rested/);assert.equal(m.elapsedSimulationSeconds,elapsed+3600);
 const n=normalizeMission(m);assert.equal(n.surface.shipDoors['crew-door'],true);assert.equal(n.surface.shipDoorProgress['crew-door'],1);c.x=0;c.z=1.97;assert.match(interact(m),/Clear the doorway/);
});
test('render scene has all three real sliding leaf meshes aligned to collision timeline',()=>{
 const m=ensureSurface(makeMission());enterCabin(m,'ship');const scene=makeInterior('ship',true);const info=scene.userData.interior;assert.equal(Object.keys(info.doors).length,3);assert.equal(scene.name,SHIP_DECK.name);assert.ok(info.displays.length>=5);
 const door=info.doors['crew-door'],closed=door.right.position.x;m.surface.shipDoors['crew-door']=true;m.surface.shipDoorProgress['crew-door']=1;syncDoors(scene,m);assert.ok(door.right.position.x>closed+.5);m.surface.shipDoors['crew-door']=false;m.surface.shipDoorProgress['crew-door']=0;syncDoors(scene,m);assert.equal(door.right.position.x,closed);
});
