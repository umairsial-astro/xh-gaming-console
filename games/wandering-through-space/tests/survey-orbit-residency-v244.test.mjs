import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {SurfaceWorld} from '../src/surface-world-mobile-controls-v149.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';
import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {deployPlanetSurface,usePlanetSurface,stepPlanetSurface,closePlanetSurface} from '../src/planet-surface-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {engage,validFlight,heading} from '../src/navigation-flight-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,isAstraPilot} from '../src/astra-pilot-state-v127.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),turn=()=>new Promise(r=>setImmediate(r)),lookup=id=>BODIES.find(b=>b.id===id);
test('actual top foreground survey retires only inactive orbital source textures after grace and reloads exact source on return/retry',async()=>{
 const originalLoad=T.TextureLoader.prototype.load,originalDate=Date.now,originalDocument=globalThis.document,originalFetch=globalThis.fetch;
 let epoch=Date.parse('2026-12-28T15:00:00Z'),failEarthOnce=false;Date.now=()=>epoch;globalThis.fetch=fetchLocal;globalThis.document={hidden:false,getElementById:()=>null};
 const requested=[];
 T.TextureLoader.prototype.load=function(url,ok,progress,fail){
  const t=new T.Texture(),source=String(url);requested.push(source);
  if(failEarthOnce&&source.endsWith('/planetary/earth/earth-color.jpg')){failEarthOnce=false;queueMicrotask(()=>fail?.(Error('controlled first return source unavailable')));return t;}
  fetchLocal(url).then(r=>{if(!r.ok)throw Error('source unavailable '+url);return r.blob();}).then(createImageBitmap).then(image=>{t.image=image;t.needsUpdate=true;t.userData.auditSource=source;ok(t);}).catch(fail);return t;
 };
 let deck,w;const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));
 const f=stationFlight(m),bg=makeStationOrbitScene(),camera=new T.PerspectiveCamera(62,480/330,.045,700),notices=[];
 try{
  deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true});bg.scene.add(camera,deck);
  // Native source carrier, actual game course/arrival, actual top foreground
  // camera path. The inactive orbit frame uses its real station controller
  // directly (fixture does not create the browser/renderer input subsystem).
  w=Object.create(SurfaceWorld.prototype);Object.assign(w,{m,software:true,settings:{...DEFAULT_SETTINGS,quality:'low'},camera,scene:bg.scene,_carrierView:{deck,bg,scene:bg.scene},root:{dataset:{}},disposed:false,overlay:null,stage:{host:{dataset:{},focus(){}}},activeScene(){return this.planetSurface?.active?this.planetSurface.scene:bg.scene},activeAstra(){return isAstraPilot(m)},release(){},cameraFrame(t=0,input={}){if(this.planetSurface?.active)return SurfaceWorld.prototype.cameraFrame.call(this,t,input);return frameStationWorld(this);},updateHUD(){},onNotice(x){notices.push(x);}});
  const target=lookup('earth');assert(engage(f,target,gameBodyCenter(f,'earth',epoch),{speed:100000,warp:100000000,mode:'demo'}));
  for(let i=0;f.route&&i<10000;i++){advanceCourse(w,{},.05);assert(validFlight(f,lookup));}
  assert.equal(f.lock,'earth');assert.equal(f.phase,'Station keeping');
  const lookEarth=()=>{const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(...heading(f)).normalize()).invert(),d=new T.Vector3(...gameBodyCenter(f,'earth',epoch)).sub(new T.Vector3(...f.position)).normalize().applyQuaternion(rot);camera.position.set(0,0,0);camera.lookAt(d);camera.updateMatrixWorld(true);};
  lookEarth();w.cameraFrame();const controller=w._stationSkyViews.get(bg.scene);assert(controller);
  const globe=controller.group.children.find(o=>o.name==='Earth / CPU orbital view').userData.globe,u=controller.group.children.find(o=>o.name==='Earth / real angular disk').material.uniforms;
  const wait=async condition=>{for(let i=0;i<250;i++){w.cameraFrame();await new Promise(r=>setTimeout(r,10));if(condition())return;}assert.fail('source state timeout '+JSON.stringify(controller.streamInventory())+' '+notices.at(-1));};
  await wait(()=>controller.streamInventory().resident.includes('earth')&&controller.streamInventory().pending===0);
  const original=globe.material.map,cloud=globe.material.userData.earthOrbitalCloud.map;
  assert(original?.image?.width===2048&&original.image.height===1024);assert.equal(cloud.image.width,2048);assert(globe.parent.visible);
  const originalHash=hash(original.image.data),cloudHash=hash(cloud.image.data),orbitalBefore=controller.streamInventory().ownedDecodedBytes;
  assert(orbitalBefore>=2*2048*1024*4);let mapDisposed=0,cloudDisposed=0;original.addEventListener('dispose',()=>mapDisposed++);cloud.addEventListener('dispose',()=>cloudDisposed++);
  const owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel),nav=JSON.stringify(m.astraNavigation),frozenClock=m.elapsedSimulationSeconds;
  const eqState=()=>{assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel),anchor);assert.equal(JSON.stringify(m.astraNavigation),nav);assert.equal(m.elapsedSimulationSeconds,frozenClock);};
  const open=async()=>{assert(await deployPlanetSurface(w,'earth'),notices.at(-1));const v=w.planetSurface;assert(v.active&&v.field.measuredSourceValidated);assert.match(v.field.sourceLabel,/USGS 3DEP/);eqState();return v;};
  const v=await open();const p=v.position.clone(),floor=v.field.heightAt(p.x,p.z),sourceMeshes=[];v.root.traverse(o=>{if(o.isMesh)sourceMeshes.push(o);});
  assert(sourceMeshes.length);const sourceMesh=sourceMeshes.find(o=>o.material?.map);assert(sourceMesh?.material?.map);const groundMap=sourceMesh.material.map,groundGeometry=sourceMesh.geometry;
  let groundMapDisposed=0,groundGeometryDisposed=0;groundMap.addEventListener('dispose',()=>groundMapDisposed++);groundGeometry.addEventListener('dispose',()=>groundGeometryDisposed++);
  const geometryHash=hash(Buffer.from(groundGeometry.attributes.position.array.buffer));
  const localFrame=()=>{w.cameraFrame();assert.equal(camera.parent,v.scene);assert.equal(sourceMesh.material.map,groundMap);assert.equal(sourceMesh.geometry,groundGeometry);assert.equal(groundMapDisposed,0);assert.equal(groundGeometryDisposed,0);assert.equal(v.field.heightAt(p.x,p.z),floor);assert.equal(hash(Buffer.from(groundGeometry.attributes.position.array.buffer)),geometryHash);eqState();};
  const loadedAt=epoch,requestCount=controller.streamInventory().requests;
  epoch=loadedAt+7900;localFrame();assert.equal(globe.material.map,original);assert(!controller.streamSuspended);assert.equal(mapDisposed,0);
  epoch=loadedAt+8101;localFrame();await turn();
  assert(controller.streamSuspended,'the actual top survey frame must invoke inactive station source suspension');
  assert.equal(controller.streamInventory().ownedDecodedBytes,0);assert.equal(controller.streamInventory().pending,0);assert.equal(controller.streamInventory().requests,requestCount);
  assert.equal(globe.material.map,null);assert.equal(u.uHasMap.value,0);assert.equal(u.uHasClouds.value,0);assert.equal(mapDisposed,1);assert.equal(cloudDisposed,1);assert.equal(v.root.parent,v.scene);
  for(let i=0;i<30;i++)stepPlanetSurface(w,{forward:1},1/60);
  assert(v.position.distanceTo(p)>.5);localFrame();assert(Number.isFinite(v.field.heightAt(v.position.x,v.position.z)));assert.equal(controller.streamInventory().ownedDecodedBytes,0);
  // Return at beacon via the native E action. Exercise one controlled
  // source-map failure, then existing timed retry; never fake source bytes.
  failEarthOnce=true;assert(usePlanetSurface(w));assert.equal(w.planetSurface,null);assert.equal(camera.parent,bg.scene);eqState();assert.equal(groundMapDisposed,1);assert.equal(groundGeometryDisposed,1);
  lookEarth();await wait(()=>controller.streamInventory().retry.includes('earth'));
  assert.equal(globe.material.map,null);assert.equal(u.uHasMap.value,0);const earthRequests=()=>requested.filter(s=>s.endsWith('/planetary/earth/earth-color.jpg')).length,failedCount=earthRequests();
  epoch+=1000;w.cameraFrame();await turn();assert.equal(earthRequests(),failedCount);
  epoch+=15001;await wait(()=>controller.streamInventory().resident.includes('earth')&&controller.streamInventory().pending===0);
  const returned=globe.material.map;assert(returned&&returned!==original);assert.equal(hash(returned.image.data),originalHash);assert.equal(hash(globe.material.userData.earthOrbitalCloud.map.image.data),cloudHash);assert(globe.parent.visible);assert.equal(earthRequests(),failedCount+1);eqState();
  const second=await open();assert(second.root!==v.root);epoch+=1000;w.cameraFrame();assert.equal(globe.material.map,returned);assert(!controller.streamSuspended);
  assert(usePlanetSurface(w));eqState();assert.equal(globe.material.map,returned);
  console.log('actual Ruby Beach foreground evicted',orbitalBefore,'native decoded bytes after 8.1s; exact Earth optical/cloud source restored after bounded failed retry; repeated short survey retained source. No local scene or mission changes.');
 }finally{if(w){closePlanetSurface(w,true);releaseStationWorld(w);}if(deck)disposeAstraCarrierDeck(deck);T.TextureLoader.prototype.load=originalLoad;Date.now=originalDate;globalThis.document=originalDocument;globalThis.fetch=originalFetch;}
});
