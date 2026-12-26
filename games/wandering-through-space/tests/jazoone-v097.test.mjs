import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {loadJazooneShip} from '../src/jazoone-surveyor-v097.mjs';
import {makeMission} from '../src/state-v096.mjs';import {ensureSurface,shipSite,shipBlocked,shipLocal,currentTarget,interact,stepSurface} from '../src/surface-physics-v097.mjs';
test('both source LODs preserve the hull footprint within 1 cm and have actual surface UV and material geometry',async()=>{
 const boxes=[];for(const sw of [true,false]){const model=await loadJazooneShip(sw),hull=model.children[0];assert.equal(hull.geometry.index.count/3,sw?11999:23999);assert.ok(hull.geometry.attributes.uv.count>12000);assert.ok(hull.geometry.attributes.normal.count===hull.geometry.attributes.position.count);assert.ok(model.children.some(n=>n.name.includes('crew access')));const b=new T.Box3().setFromObject(model);boxes.push(b);assert.ok(Math.abs((b.max.z-b.min.z)-9.847)<.01);assert.ok(b.min.y>=-.01);assert.ok(b.max.y>4.2&&b.max.y<4.3);}assert.ok(boxes[0].max.distanceTo(boxes[1].max)<.01);assert.ok(boxes[0].min.distanceTo(boxes[1].min)<.01);
});
test('real oriented hull and starboard ladder collision, access/exit roundtrip and early flight',()=>{
 const m=ensureSurface(makeMission()),q=shipSite(m),local=(x,z)=>[q.x+x*Math.cos(q.yaw)+z*Math.sin(q.yaw),q.z-x*Math.sin(q.yaw)+z*Math.cos(q.yaw)];
 assert.ok(shipBlocked(q,...local(0,4.8)));assert.ok(shipBlocked(q,...local(2.7,.25)));assert.equal(shipBlocked(q,...local(3.5,.25)),false);assert.equal(shipBlocked(q,...local(3.5,-3)),false);
 const [x,z]=local(3.5,.25);m.player.positionM=[x,0,z];assert.equal(currentTarget(m),'ship-enter');assert.match(interact(m),/Surveyor/);assert.equal(m.surface.interior.kind,'ship');assert.match(interact(m),/outside/);assert.equal(currentTarget(m),'ship-enter');const pos=shipLocal(q,m.player.positionM[0],m.player.positionM[2]);assert.ok(Math.abs(pos[0]-3.45)<.01);
 interact(m);m.surface.interior.x=-.5;m.surface.interior.z=.8;assert.equal(currentTarget(m),'pilot');assert.match(interact(m),/Pilot station/);for(let k=0;k<60;k++)stepSurface(m,{jump:true},1/60);assert.ok(m.surface.flight.altitudeM>4);
});
