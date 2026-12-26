import test from 'node:test';import assert from 'node:assert/strict';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-astronaut-v096.mjs';
import {makeMission,normalizeMission} from '../src/state-v096.mjs';
import {ensureSurface,stepSurface,changeStance,stanceClear,SITES} from '../src/surface-physics-v096.mjs';
import {stanceInput,stanceFootprint,STANCES} from '../src/stance-v096.mjs';
import meta from '../assets/models/antropik-astronaut-rig-v095.mjs';
const settle=(m,params)=>{for(let i=0;i<85;i++)poseUserAstronaut(m,{...params,dt:.05});return m.userData.userRig;};
const vertices=r=>r.parts.map(p=>p.mesh.geometry.attributes.position.array.slice());
const maxDelta=(a,b)=>Math.max(...a.map((p,i)=>p.reduce((n,v,j)=>Math.max(n,Math.abs(v-b[i][j])),0)));
test('original 71-joint source fidelity retained; head rotates and arms independently articulate',async()=>{
 const m=await loadUserAstronaut({software:true}),r=m.userData.userRig;
 for(const s of meta.poseSamples){const a=r.parts[s.mesh].mesh.geometry.attributes.position.array,i=s.vertex*3;assert.ok(Math.hypot(a[i]-s.p[0],a[i+1]-s.p[1],a[i+2]-s.p[2])<.00015);}
 const base=vertices(r);settle(m,{headYaw:.8,headPitch:.3});assert.ok(maxDelta(base,vertices(r))>.04);assert.ok(r.posture.headYaw>.78);
 const head=vertices(r);settle(m,{headYaw:.8,headPitch:.3,gesture:'raise'});assert.ok(maxDelta(head,vertices(r))>.4);assert.ok(r.bounds.maxY>1.8);
 settle(m,{gesture:'side'});assert.ok(r.posture.side>.99);
 const v=vertices(r);settle(m,{gesture:'reach'});assert.ok(maxDelta(v,vertices(r))>.4);
 settle(m,{});assert.ok(maxDelta(base,vertices(r))<.005);
});
test('crouch and prone share grounded articulated roots and move with genuine skin deformation',async()=>{
 const m=await loadUserAstronaut({software:true}),r=m.userData.userRig;
 settle(m,{stance:'crouch'});assert.ok(r.bounds.maxY>1.20&&r.bounds.maxY<1.55);assert.ok(Math.abs(r.bounds.minY)<.002);
 const crouch=vertices(r);for(let i=0;i<40;i++)poseUserAstronaut(m,{stance:'crouch',speed:.8,strideDistance:.05,dt:.05});assert.ok(maxDelta(crouch,vertices(r))>.02);
 settle(m,{stance:'prone'});assert.ok(r.bounds.maxY>.4&&r.bounds.maxY<.75);assert.ok(Math.abs(r.bounds.minY)<.002);
 const prone=vertices(r);for(let i=0;i<40;i++)poseUserAstronaut(m,{stance:'prone',speed:.45,strideDistance:.035,dt:.05});assert.ok(maxDelta(prone,vertices(r))>.04);
 settle(m,{});assert.ok(Math.abs(r.bounds.maxY-1.82)<.005);
});
test('stance physics scales speed, blocks jumping while low, preserves body heading and persists state',()=>{
 for(const s of ['stand','crouch','prone']){const m=ensureSurface(makeMission());assert.ok(changeStance(m,s));const start=m.player.positionM[2];for(let i=0;i<30;i++)stepSurface(m,{forward:1,sprint:false,jump:s!=='stand'},1/60);assert.ok(Math.abs(m.player.positionM[2]-start+1.55*.5*STANCES[s].speed)<.001);assert.equal(m.surface.grounded,true);assert.equal(normalizeMission(m).player.stance,s);}
 const m=ensureSurface(makeMission());stepSurface(m,{right:1},1/60);const h=m.player.bodyYawRad;assert.ok(Math.abs(h+Math.PI/2)<.01);stepSurface(m,{},1/60);assert.equal(m.player.bodyYawRad,h);m.player.yawRad+=.5;stepSurface(m,{},1/60);assert.equal(m.player.bodyYawRad,h);assert.equal(normalizeMission({...m,player:{...m.player,stance:'invalid'}}).player.stance,'stand');
 assert.deepEqual(stanceFootprint(0,0,0,'prone'),[[0,0],[0,.79],[0,-.79]]);assert.equal(stanceInput({jump:true,sprint:true},'prone').jump,false);
});
test('lower stance checks actual full footprint near equipment and cannot toggle during flight or airborne',()=>{
 const m=ensureSurface(makeMission());m.player.positionM=[SITES.ship.x,SITES.ship.y||0,SITES.ship.z+SITES.ship.r+.36];m.player.bodyYawRad=0;assert.equal(stanceClear(m,'prone',0),false);assert.equal(changeStance(m,'prone'),false);m.player.positionM=[0,0,0];m.surface.grounded=false;assert.equal(changeStance(m,'crouch'),false);m.surface.grounded=true;m.surface.rover.driving=true;assert.equal(changeStance(m,'prone'),false);
});
