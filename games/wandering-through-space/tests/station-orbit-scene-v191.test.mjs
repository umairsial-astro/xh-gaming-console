import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {makeStationOrbitScene,releaseStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {makeLocalOrbitView,releaseLocalOrbit} from '../src/local-space-art-v105.mjs';
test('station-only scene has no illustrative globe/stars/mesh, original lights and camera release; no unrelated source disposal',()=>{
 const a=makeStationOrbitScene();assert(a.stationOnly);assert.equal(a.scene.background.getHex(),0x000000);assert.equal(a.scene.userData.sky.vacuum,true);assert.equal(a.scene.children.length,2);assert(a.scene.children.every(o=>o.isLight));assert.equal(a.sun.color.getHex(),0xffeed4);assert.equal(a.sun.intensity,2.5);assert.equal(a.ambient.color.getHex(),0x88929a);assert.equal(a.ambient.intensity,.17);assert.deepEqual(a.sunPosition.toArray(),new T.Vector3(-200,95,170).normalize().toArray());
 const native=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial()),camera=new T.PerspectiveCamera(85,1,.00005,18000);a.scene.add(native,camera);let disposed=0;native.geometry.addEventListener('dispose',()=>disposed++);releaseStationOrbitScene(a,camera);releaseStationOrbitScene(a,camera);assert.equal(disposed,0);assert.equal(native.parent,a.scene);assert.equal(camera.parent,a.scene);assert.equal(camera.near,.08);assert.equal(camera.far,190);assert.equal(camera.fov,69);assert.equal(a.scene.children.length,2);native.geometry.dispose();native.material.dispose();
});
test('unchanged Surveyor local view keeps its original world and artwork; independent station creation does not mutate them',()=>{
 const manual=makeLocalOrbitView({software:true,quality:'low'});try{const original=manual.world,material=original.material,map=material.map,children=manual.scene.children.slice(),a=makeStationOrbitScene();assert.notEqual(manual.scene,a.scene);assert.equal(map.image.width,512);assert.equal(map.image.height,256);assert.equal(original.geometry.index.count/3,13104);assert(manual.scene.getObjectByName('Fictional field stars'));releaseStationOrbitScene(a);assert.deepEqual(manual.scene.children,children);assert.equal(manual.world,original);assert.equal(original.material,material);assert.equal(material.map,map);}finally{releaseLocalOrbit(manual);}
});
test('actual top source gate and station frame ordering attach physical sky before first visible draw; Astra uses no manual preview dependency',async()=>{
 const read=name=>readFile(new URL('../src/'+name,import.meta.url),'utf8'),[top,core,carrier,pilot]=await Promise.all(['surface-world-mobile-controls-v149.mjs','surface-world-core-mars-v125.mjs','carrier-art-dock-clearance-v141.mjs','astra-pilot-art-v127.mjs'].map(read));
 assert.match(top,/const result=super\.cameraFrame\(t,input\);this\._groundCrewDeltaX=0;if\(astraGroundChapter\(this\.m\)\)this\.frameGroundChapter\(\);else frameStationWorld\(this\)/);
 assert.match(core,/this\.cameraFrame\(\);this\.stage\.draw\(this\.activeScene\(\),this\.camera/);
 assert.match(carrier,/const bg=makeStationOrbitScene\(\)/);assert(!carrier.includes('makeLocalOrbitView'));
 assert.match(pilot,/const space=makeStationOrbitScene\(\)/);assert(!pilot.includes('frameManualSpace'));assert(!pilot.includes('world.spaceView'));
});
