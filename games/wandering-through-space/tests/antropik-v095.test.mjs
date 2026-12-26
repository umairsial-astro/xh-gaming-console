import test from 'node:test';
import assert from 'node:assert/strict';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-astronaut-v095.mjs';
import meta from '../assets/models/antropik-astronaut-rig-v095.mjs';
test('user-supplied Antropik avatar matches USD reference pose and original mesh counts',async()=>{
 const model=await loadUserAstronaut({software:true}),r=model.userData.userRig;
 assert.equal(r.parts.length,4);assert.equal(r.parents.length,71);
 assert.equal(r.parts.reduce((n,p)=>n+p.count,0),13756);
 assert.equal(r.parts.reduce((n,p)=>n+p.mesh.geometry.index.count/3,0),19584);
 assert.ok(Math.abs(r.bounds.maxY-r.bounds.minY-1.82)<.00015);
 for(const sample of meta.poseSamples){const v=r.parts[sample.mesh].mesh.geometry.attributes.position.array,i=sample.vertex*3;assert.ok(Math.hypot(v[i]-sample.p[0],v[i+1]-sample.p[1],v[i+2]-sample.p[2])<.00015);}
});
test('actual skin moves through four stance/swing transitions and returns to idle upright',async()=>{
 const model=await loadUserAstronaut({software:true}),r=model.userData.userRig,initial=r.parts.map(p=>p.mesh.geometry.attributes.position.array.slice());let stance=new Set(),maxChange=0;
 for(let i=0;i<50;i++){poseUserAstronaut(model,{strideDistance:.06,speed:1.25,grounded:true,dt:.05});assert.ok(Math.abs(r.bounds.minY)<.002);assert.ok(r.bounds.maxY>1.7);stance.add(r.gait.legs.map(l=>l.stance).join('/'));for(let j=0;j<r.parts.length;j++){const arr=r.parts[j].mesh.geometry.attributes.position.array;for(let k=0;k<arr.length;k+=3)maxChange=Math.max(maxChange,Math.abs(arr[k+2]-initial[j][k+2]));}}
 assert.ok(stance.size>=3);assert.ok(maxChange>.12);
 for(let i=0;i<45;i++)poseUserAstronaut(model,{speed:0,dt:.06});assert.equal(r.active,0);assert.ok(Math.abs(r.bounds.maxY-1.82)<.002);
});
