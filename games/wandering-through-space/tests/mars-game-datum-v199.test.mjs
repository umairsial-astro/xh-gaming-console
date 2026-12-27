import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {createSpaceView} from '../src/space-view-v168.mjs';import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,normalizeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,astraPosition,astraApproach} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {heading,point} from '../src/navigation-flight-v160.mjs';
import {ensureMarsGameDatum,marsGameMapEpoch,validMarsGameDatum} from '../src/mars-game-datum-v199.mjs';import {marsVisualRotation,marsMdimBodyUV,marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';
import {validateAstraPointToLocal,validateLocalPointToAstra} from '../src/mars-local-link-validation-v199.mjs';
import {stationMapContext,stationMapDetail} from '../src/astra-context-map-v189.mjs';
import {activateGroundFrame,activeGroundFrame} from '../src/mars-ground-frame-v134.mjs';import {geoFromRadial} from '../src/mars-geodesic-flight-v133.mjs';import {SITE,sourceLocalPoint} from '../src/mars-geo-continuity-v124.mjs';import {terrainHeight} from '../src/surface-physics-core-mars-v118.mjs';import {surveyorDispatchScope} from '../src/carrier-state-v124-dock.mjs';
const epoch=Date.parse('2026-12-27T14:47:11.822Z'),body=BODIES.find(b=>b.id==='mars'),RAD=Math.PI/180;
const qDist=(a,b)=>a.angleTo(b),distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const bodyVector=(lat,lon)=>new T.Vector3(Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD));
function mission(){activateGroundFrame(null);const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));stationFlight(m);return m;}
function mount(m,local,at=epoch){const f=stationFlight(m),pose=validateLocalPointToAstra(m,local,at);assert(pose);f.position=pose.positionKm;const centre=gameBodyCenter(f,'mars',at);f.offset=f.position.map((n,i)=>n-centre[i]);f.lock='mars';f.target='mars';f.velocity=[0,0,0];return pose;}
function faceLocal(f,frame,m,at,localDirection){const p=localDirection.clone().applyQuaternion(frame.quaternion.clone().invert()),geo=geoFromRadial(p),world=bodyVector(geo.latitudeDeg,geo.longitudeDeg).applyQuaternion(marsVisualRotation(body,marsGameMapEpoch(m,at)));point(f,world.toArray());}
test('legacy first current appearance exact; versioned optional datum uses game time, pauses, roundtrips through explicit disposable save only',()=>{
 const m=mission(),initial=JSON.stringify(m);assert.equal(marsGameMapEpoch(m,epoch),epoch);assert.equal(JSON.stringify(m),initial);m.elapsedSimulationSeconds=73.5;
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const wall=epoch+123456;assert.equal(ensureMarsGameDatum(m,wall),wall);assert(validMarsGameDatum(m.marsGameDatum));assert.equal(qDist(marsVisualRotation(body,marsGameMapEpoch(m,wall)),marsVisualRotation(body,wall)),0);assert.equal(store.size,0);
 const datum=JSON.stringify(m.marsGameDatum);assert.equal(marsGameMapEpoch(m,wall+3600000),wall);m.elapsedSimulationSeconds+=600;assert.equal(marsGameMapEpoch(m,wall+999999),wall+600000);
 assert.equal(ensureMarsGameDatum(m,wall+999999),wall+600000);assert.equal(JSON.stringify(m.marsGameDatum),datum);const q=marsVisualRotation(body,marsGameMapEpoch(m,wall));m.elapsedSimulationSeconds+=body.siderealHours*3600;assert(qDist(q,marsVisualRotation(body,marsGameMapEpoch(m,wall)))<1e-7);
 assert(saveSlot(storage,1,m,{now:new Date(wall).toISOString()}).ok);const loaded=loadSlot(storage,1).mission;assert(loaded);assert.equal(JSON.stringify(loaded.marsGameDatum),datum);assert.equal(marsGameMapEpoch(loaded,wall+1e9),marsGameMapEpoch(m,wall));assert.equal(loaded.spaceTravel.anchor.x,m.spaceTravel.anchor.x);assert.equal(loaded.astraNavigation.target,m.astraNavigation.target);
 const legacy=normalizeMission(JSON.parse(initial));assert(!legacy.marsGameDatum);assert.equal(marsGameMapEpoch(legacy,wall),wall);
 console.log('same first quaternion; frozen wall time; 600 game seconds and one catalogue sidereal day; explicit disposable saved datum restored');
});
test('actual native body render uses one persistent map epoch across station view changes without changing observer',async()=>{
 const m=mission(),f=stationFlight(m),source=JSON.stringify(f),scene=new T.Scene(),scene2=new T.Scene(),camera=new T.PerspectiveCamera(62,480/330,.001,1000),deck=new T.Group();deck.userData.stationV168=true;scene.add(deck);let active=scene;
 const w={m,camera,settings:{quality:'low'},software:true,_carrierView:{deck},activeScene:()=>active,activeAstra:()=>false,stage:{host:{dataset:{}}}};
 const old=Date.now,doc=globalThis.document,fetch=globalThis.fetch;let now=epoch;Date.now=()=>now;globalThis.document={};globalThis.fetch=async()=>new Response('',{status:404});
 try{frameStationWorld(w);assert(validMarsGameDatum(m.marsGameDatum));assert.equal(scene.userData.spaceMarsMapEpochMs,epoch);assert.deepEqual(scene.userData.spaceObserverKm,f.position);
 now+=86400000;frameStationWorld(w);assert.equal(scene.userData.spaceMarsMapEpochMs,epoch);m.elapsedSimulationSeconds+=50;frameStationWorld(w);assert.equal(scene.userData.spaceMarsMapEpochMs,epoch+50000);
 active=scene2;frameStationWorld(w);assert.equal(scene2.userData.spaceMarsMapEpochMs,epoch+50000);assert.deepEqual(scene2.userData.spaceObserverKm,f.position);assert.equal(JSON.stringify(f),source);releaseStationWorld(w);assert.equal(scene2.userData.spaceMarsMapEpochMs,undefined);}
 finally{releaseStationWorld(w);Date.now=old;globalThis.document=doc;globalThis.fetch=fetch;}
});
test('same actual overlapping source observer/range/direction and local carrier/dock geometry validate without launching or changing owner',()=>{
 const m=mission(),f=stationFlight(m),anchor=JSON.stringify(m.spaceTravel.anchor);ensureMarsGameDatum(m,epoch);
 const far=validateAstraPointToLocal(m,epoch);assert(!far.geometryCompatible&&!far.dispatchLinked);assert.match(far.reason,/outside.*local orbital/);
 const local=astraPosition(m),pose=mount(m,local),expected=new T.Vector3(1,0,0);faceLocal(f,pose.frame,m,epoch,expected);
 const state=JSON.stringify(m),result=validateAstraPointToLocal(m,epoch);assert(result.geometryCompatible&&!result.dispatchLinked);assert(result.localDockGeometryAligned);assert(result.existingDockRecord);assert(result.stationary);assert(result.errorM<.001);assert(distance(result.localPositionM,local)<.001);assert(distance(result.localDirection,[1,0,0])<1e-8);assert(result.carrierErrorM<.001);assert(Math.abs(result.rangeM-pose.frame.point.length())<.001);assert(Math.abs(result.localAltitudeM-local[1])<.001);assert(Math.abs(result.terrainClearanceM-(result.rangeM-SITE.planetRadius-SITE.datum-terrainHeight(pose.frame.absoluteX,pose.frame.absoluteZ)))<1e-6);
 assert(Math.abs(result.ellipsoidReferenceOffsetM-result.terrainClearanceM)>1000);assert.equal(JSON.stringify(m),state);assert.equal(JSON.stringify(m.spaceTravel.anchor),anchor);assert.equal(syncVehicleOwner(m).owner,'astra-pilot');assert(!surveyorDispatchScope(m).blocked);
 console.log('shared actual source overlap',result.localPositionM,'centre radius m',result.rangeM,'true local terrain clearance m',result.terrainClearanceM,'ellipsoid reference offset m',result.ellipsoidReferenceOffsetM,'reversed error m',result.errorM,'heading alignment',result.headingAlignment,'dock error m',result.carrierErrorM);
 // A displaced source position can match the local terrain geometry without
 // matching the existing carrier/dock. It must never become a launch grant.
 mount(m,[local[0]+1000,local[1],local[2]]);const offset=validateAstraPointToLocal(m,epoch);assert(offset.geometryCompatible&&!offset.dispatchLinked);assert(offset.carrierErrorM>999);assert(!offset.localDockGeometryAligned);assert.equal(JSON.stringify(m.spaceTravel.anchor),anchor);
 const map=stationMapContext({m,activeAstra:()=>true,overlay:'map'},epoch);assert(map.marsReference&&map.marsLinkCheck.geometryCompatible);assert.match(stationMapDetail(map),/local source geometry overlaps.*not linked/);
});
test('registered local/regional/broad chart roundtrip preserves source point; cap, chart, remote body and remote anchor reject without mutation',()=>{
 const m=mission(),f=stationFlight(m);ensureMarsGameDatum(m,epoch);
 for(const local of [[-90,150000,-125],[26000,155000,0],[49000,165000,0],[500000,145000,-250000],[3500000,170000,400000]]){const pose=mount(m,local),s=JSON.stringify(m),check=validateAstraPointToLocal(m,epoch);assert(check.geometryCompatible&&!check.dispatchLinked);assert(check.errorM<.5);assert(distance(check.localPositionM,local)<.5);assert.equal(JSON.stringify(m),s);console.log('source',local,check.coverage.source,'error m',check.errorM);}
 mount(m,[0,190000,0]);assert(!validateAstraPointToLocal(m,epoch).geometryCompatible);
 const centre=gameBodyCenter(f,'mars',epoch),p=bodyVector(85,-40).applyQuaternion(marsVisualRotation(body,epoch)).multiplyScalar(3530).add(new T.Vector3(...centre)).toArray();f.position=p;assert(!validateAstraPointToLocal(m,epoch).geometryCompatible);
 f.target=f.lock='venus';const remote=JSON.stringify(m);assert(!validateAstraPointToLocal(m,epoch).geometryCompatible);assert.equal(validateLocalPointToAstra(m,[0,120300,0],epoch),null);assert(surveyorDispatchScope(m).blocked);assert.equal(JSON.stringify(m),remote);
 f.target=f.lock='mars';m.groundFrame={version:1,origin:[0,1,0],east:[1,0,0]};const rebased=JSON.stringify(m),before=activeGroundFrame();assert(!validateAstraPointToLocal(m,epoch).geometryCompatible);assert.equal(JSON.stringify(m),rebased);assert.equal(activeGroundFrame(),before);delete m.groundFrame;
 m.manualSpace.geodesic={version:1,radial:[0,1,0],east:[1,0,0]};const geodesic=JSON.stringify(m);assert(!validateAstraPointToLocal(m,epoch).geometryCompatible);assert.equal(JSON.stringify(m),geodesic);delete m.manualSpace.geodesic;
 delete f.celestialReference;const oldReference=JSON.stringify(m);assert.match(validateAstraPointToLocal(m,epoch).reason,/fixed native centre/);assert.equal(validateLocalPointToAstra(m,[0,120300,0],epoch),null);assert.equal(JSON.stringify(m),oldReference);
});

test('actual shared historical Mars source pixels have no first-frame or pause jump; elapsed game spin moves only body texture frame',async()=>{
 const m={elapsedSimulationSeconds:1234},W=320,H=200,scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.01,1000),observer=bodyVector(-4.6,137.4).applyQuaternion(marsVisualRotation(body,epoch)).multiplyScalar(3530),sun=observer.clone().multiplyScalar(1e5).toArray();
 camera.lookAt(observer.clone().negate());camera.updateMatrixWorld(true);
 const src=readFileSync(new URL('../assets/mars-globe/Mars-MDIM21-low.webp',import.meta.url)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:src,maxBuffer:4e6}),tex=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));tex.flipY=true;tex.needsUpdate=true;
 const loader={load(url,ok){queueMicrotask(()=>ok(tex));return tex;}},view=createSpaceView({scene,camera,software:true,loadDefaults:false,streamingAssets:true,bodyIds:['mars'],lookup:id=>id==='mars'?[0,0,0]:sun,textureLoader:loader,fetchImpl:async()=>new Response('',{status:404})});
 await view.setPlanetAssets({mars:marsMdimAsset('low')});
 const draw=(now,mapEpoch)=>{view.update({observerKm:observer.toArray(),unixMs:now,marsMapEpochMs:mapEpoch,selectedBodyId:'mars'});scene.updateMatrixWorld(true);const im=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,camera,{data:im,width:W,height:H},W,H);const shader=view.group.children.find(n=>n.name==='Mars / real angular disk');return {im,matrix:shader.material.uniforms.uBodyFromScene.value.toArray()};};
 draw(epoch,epoch);await new Promise(r=>setImmediate(r));assert(view.visualSource('mars').ready);
 const original=draw(epoch,epoch),first=draw(epoch,ensureMarsGameDatum(m,epoch));assert.deepEqual(first.im,original.im);assert.deepEqual(first.matrix,original.matrix);
 const later=draw(epoch+6*3600000,marsGameMapEpoch(m,epoch+6*3600000));assert.deepEqual(later.im,first.im);assert.deepEqual(later.matrix,first.matrix);
 m.elapsedSimulationSeconds+=body.siderealHours*3600/4;const moved=draw(epoch+6*3600000,marsGameMapEpoch(m,epoch+6*3600000));assert.notDeepEqual(moved.matrix,first.matrix);let changed=0;for(let i=0;i<moved.im.length;i+=4)if(moved.im[i]!==first.im[i]||moved.im[i+1]!==first.im[i+1]||moved.im[i+2]!==first.im[i+2])changed++;assert(changed>1000);assert.deepEqual(scene.userData.spaceObserverKm,observer.toArray());view.dispose();console.log('actual source pixels',W*H,'first/paused exact; elapsed quarter sidereal day changed',changed,'pixels; same observer');
});
