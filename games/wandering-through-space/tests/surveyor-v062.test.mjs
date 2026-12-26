import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {makeSurveyor062,SURVEYOR,placeSurveyor,retireSurveyor} from '../src/surveyor-v062.mjs';
import {SITES,ENV,terrainHeight,ensureSurface,stepSurface,distance,interact,currentTarget} from '../src/surface-physics-v062.mjs';
import {makeMission} from '../src/state.mjs';
import {loadZ2Crew,poseZ2} from '../src/z2-crew-v062.mjs';
import {mipLevels,chooseMip,DepthBuffer,SoftwareRaster} from '../src/software-raster-v062.mjs';
import {OBJECTS} from '../src/field-guide-v062.mjs';
const make=()=>ensureSurface(makeMission());const tick=(m,input,sec)=>{for(let i=0;i<Math.round(sec*60);i++)stepSurface(m,input,1/60);};
test('Surveyor original model includes four feet, cabin windows, hatch and finite model bounds',()=>{
 const model=makeSurveyor062(true),box=new T.Box3().setFromObject(model),p=new T.Vector3();let count=0,feet=0,windows=0,radius=0;
 model.updateMatrixWorld(true);
 model.traverse(o=>{if(o.name==='Landing foot pad')feet++;if(o.name==='Cockpit glazing')windows++;if(!o.isMesh)return;count++;let attr=o.geometry.attributes.position;for(let i=0;i<attr.count;i++){p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);radius=Math.max(radius,Math.hypot(p.x,p.z));}});
 assert.equal(feet,4);assert.equal(windows,1);assert.ok(count>115);assert.ok(box.min.y>=0&&box.max.y<SURVEYOR.height+.02);assert.ok(radius<=SURVEYOR.radius+.02);assert.equal(SITES.ship.r,SURVEYOR.radius);
});
test('landed model aligns with local terrain and disposal is marked',()=>{const m=makeSurveyor062(true);placeSurveyor(m,terrainHeight,SITES.ship.x,SITES.ship.z);assert.equal(m.position.x,SITES.ship.x);assert.ok(Math.abs(m.position.y-terrainHeight(SITES.ship.x,SITES.ship.z))<.1);assert.ok(m.quaternion.toArray().every(Number.isFinite));retireSurveyor(m);assert.equal(m.userData.disposed,true);});
test('new circular craft collision prevents walking through all four radial directions',()=>{
 for(const [x,z,input,yaw] of [[SITES.ship.x,SITES.ship.z+8,{forward:1},0],[SITES.ship.x,SITES.ship.z-8,{forward:1},Math.PI],[SITES.ship.x+8,SITES.ship.z,{forward:1},Math.PI/2],[SITES.ship.x-8,SITES.ship.z,{forward:1},-Math.PI/2]]){
  const m=make();m.player.positionM=[x,terrainHeight(x,z),z];m.player.yawRad=yaw;tick(m,input,6);
  assert.ok(distance(m.player.positionM,SITES.ship)>=SURVEYOR.radius+.21);assert.ok(distance(m.player.positionM,SITES.ship)<SURVEYOR.radius+.5);
 }
});
test('prior save overlapping new lander clears collision without changing inventory or oxygen',()=>{const m=make();m.player.positionM=[SITES.ship.x,0,SITES.ship.z];m.player.oxygenPercent=63;m.inventory.push({id:'sample'});ensureSurface(m);assert.ok(distance(m.player.positionM,SITES.ship)>SURVEYOR.radius+.25);assert.equal(m.player.oxygenPercent,63);assert.equal(m.inventory[0].id,'sample');assert.equal(currentTarget(m),'inspect');assert.match(interact(m),/Surveyor hull integrity/);});
test('NASA Z2 software LOD preserves real geometry scale, normal and animated pose, GPU uses full LOD',async()=>{const low=await loadZ2Crew({software:true}),full=await loadZ2Crew({software:false}),mesh=low.userData.z2Rig.mesh;assert.equal(mesh.geometry.index.count/3,5499);assert.equal(full.userData.z2Rig.mesh.geometry.index.count/3,14000);const size=new T.Box3().setFromObject(low).getSize(new T.Vector3());assert.ok(Math.abs(size.y-1.82)<.01);const before=mesh.geometry.attributes.position.array.slice();poseZ2(low,{strideDistance:.36,speed:1.55,grounded:true});assert.ok(mesh.geometry.attributes.position.array.some((v,i)=>Math.abs(v-before[i])>.0001));assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));});
test('mipmap reduces black-white aliasing and conservatively chooses a lower texture level',()=>{const n=64,arr=new Uint8ClampedArray(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4;arr[k]=arr[k+1]=arr[k+2]=((x+y)%2)*255;arr[k+3]=255;}const levels=mipLevels(arr,n,n);assert.equal(levels[1].width,32);assert.equal(levels[1].data[0],128);const tex={data:arr,width:n,height:n,repeatS:true,repeatT:true,levels};const a=[0,0,1,0,0,1,1,1,0],b=[8,0,1,1,0,1,1,1,0],c=[0,8,1,0,1,1,1,1,0];assert.ok(chooseMip(tex,a,b,c).width<n);assert.equal(chooseMip(tex,a,[256,0,1,1,0,1,1,1,0],[0,256,1,0,1,1,1,1,0]).width,n);});
test('active visual library uses same dimensions and authentic Z2 source',()=>{assert.match(OBJECTS.find(x=>x.id==='ship').fact,/6.3 m/);assert.match(OBJECTS.find(x=>x.id==='astronaut').url,/z2-spacesuit/);});
