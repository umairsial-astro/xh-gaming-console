import {test} from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {frameLocalGroundHandoff,releaseLocalGroundHandoff,groundHandoffOpacity} from '../src/mars-local-handoff-v124.mjs';
const frame=x=>({x,y:300,z:0,rotationY:0});
const countDispose=resource=>{let n=0;resource.addEventListener('dispose',()=>n++);return()=>n;};
function fixture(){
 const sourceScene=new T.Scene(),ground=new T.Group(),terrainMaterial=new T.MeshStandardMaterial({color:0x7d5b3f}),terrainGeo=new T.BoxGeometry(40,1,40);
 terrainMaterial.userData.receiverTerrain=true;const terrain=new T.Mesh(terrainGeo,terrainMaterial);ground.add(terrain);sourceScene.add(ground);
 const rover=new T.Group(),wheel=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0x999999}));rover.name='Source rover';wheel.name='Source wheel';rover.add(wheel);rover.position.set(701,0,0);sourceScene.add(rover);
 const scene=new T.Scene(),world=new T.Mesh(new T.SphereGeometry(10,8,6),new T.MeshStandardMaterial());scene.add(world);
 return{ground,terrain,rover,wheel,terrainMaterial,terrainGeo,view:{scene,world},rec:{},center:new T.Vector3()};
}
test('actual shared Three scene: eligibility changes without terrain LOD replacement; live source transforms/material/geometry, no source disposal',()=>{
 const f=fixture(),{view,rec,ground,rover,wheel}=f,run=(x,assets=[rover])=>frameLocalGroundHandoff(view,rec,ground,f.center,300,frame(x),assets);
 const disposedSourceGeo=countDispose(wheel.geometry),disposedSourceMat=countDispose(wheel.material),disposedTerrainGeo=countDispose(f.terrainGeo),disposedTerrainMat=countDispose(f.terrainMaterial);
 run(0);const terrainRoot=rec.handoff.root,terrainClone=terrainRoot.children[0],terrainCloneMaterial=terrainClone.material;
 assert.equal(rec.handoff.assetCopies.size,0);assert.equal(terrainRoot.getObjectByName('Source rover'),undefined);assert.equal(terrainClone.geometry,f.terrainGeo);
 run(2);assert.equal(rec.handoff.root,terrainRoot,'no terrain clone rebuild when only asset eligibility changes');assert.equal(rec.handoff.assetCopies.size,1);
 let roverCopy=rec.handoff.assetCopies.get(rover).copy,wheelCopy=roverCopy.children[0];assert.equal(roverCopy.position.x,701);assert.equal(wheelCopy.geometry,wheel.geometry);assert.notEqual(wheelCopy.material,wheel.material);
 const oldCloneDisp=countDispose(wheelCopy.material);rover.position.set(690,0,3);wheel.rotation.z=.23;wheel.visible=false;run(2);
 assert.deepEqual(roverCopy.position.toArray(),rover.position.toArray());assert.deepEqual(wheelCopy.quaternion.toArray(),wheel.quaternion.toArray());assert.equal(wheelCopy.visible,false);
 const newGeometry=new T.BoxGeometry(2,1,1),newMaterial=new T.MeshStandardMaterial({color:0x444444});wheel.geometry=newGeometry;wheel.material=newMaterial;
 const newSourceGeoDisposals=countDispose(newGeometry),newSourceMatDisposals=countDispose(newMaterial);run(2);assert.equal(wheelCopy.geometry,newGeometry);assert.notEqual(wheelCopy.material,newMaterial);assert.equal(oldCloneDisp(),1);
 // A native model may fill an existing parent after asynchronous source load.
 const child=new T.Mesh(new T.BoxGeometry(.2,.2,.2),newMaterial);child.name='Native replacement detail';rover.add(child);run(2);
 assert.equal(rec.handoff.root,terrainRoot);assert.equal(rec.handoff.assetCopies.get(rover).copy.children.length,2);assert(rec.handoff.root.getObjectByName(child.name));
 rover.visible=false;run(2);assert.equal(rec.handoff.assetCopies.size,0);assert.equal(terrainRoot.getObjectByName('Source rover'),undefined);
 rover.visible=true;run(2);assert(rec.handoff.assetCopies.has(rover));run(1500);assert.equal(rec.handoff.assetCopies.size,0);assert.equal(rec.handoff.root,terrainRoot);
 assert.equal(terrainClone.material,terrainCloneMaterial);assert.equal(disposedTerrainGeo(),0);assert.equal(disposedTerrainMat(),0);assert.equal(disposedSourceGeo(),0);assert.equal(disposedSourceMat(),0);assert.equal(newSourceGeoDisposals(),0);assert.equal(newSourceMatDisposals(),0);
 releaseLocalGroundHandoff(rec);assert.equal(disposedTerrainGeo(),0);assert.equal(disposedTerrainMat(),0);assert.equal(newSourceGeoDisposals(),0);assert.equal(newSourceMatDisposals(),0);
});
test('departure source handoff clears after actual fade and reacquires current asset set on return; source unavailable falls back cleanly',()=>{
 const f=fixture(),{view,rec,ground,rover}=f;rover.position.x=80;
 const run=(alt,assets=[rover],source=ground)=>frameLocalGroundHandoff(view,rec,source,f.center,alt,frame(0),assets);
 run(300);assert(rec.handoff.assetCopies.has(rover));const before=rec.handoff.root,mat=rec.handoff.materials.get(f.terrainMaterial),disposeCount=countDispose(mat);assert(view.scene.userData.marsHandoffClip.radius>0);
 run(680);assert(groundHandoffOpacity(680)<=.001);assert.equal(rec.handoff,null);assert.equal(before.parent,null);assert.equal(disposeCount(),1);assert.equal(view.scene.userData.marsHandoffClip.radius,0);
 rover.position.x=115;run(300);assert.notEqual(rec.handoff.root,before);assert.equal(rec.handoff.assetCopies.get(rover).copy.position.x,115);assert(view.scene.userData.marsHandoffClip.radius>0);
 run(300,[],null);assert.equal(rec.handoff,null);assert.equal(view.scene.userData.marsHandoffClip.radius,0);
});
