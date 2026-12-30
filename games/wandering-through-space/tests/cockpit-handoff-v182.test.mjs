import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as T from '../vendor/three/three.module.min.js';
import {makeInterior} from '../src/interior-art-v124.mjs';
import * as controls from '../src/pilot-controls-astra-v127.mjs';
import {ensureNativeCockpit} from '../src/astra-cockpit-pilot-v127.mjs';
import {applyAstronautFPP} from '../src/astronaut-fpp-v117.mjs';
import {ACCESS} from '../src/ship-access-v100.mjs';
import {clearScene} from '../src/render-stage-v051.mjs';
import {createHash} from 'node:crypto';
const bytes=readFileSync(process.env.COCKPIT_FIXTURE||new URL('../assets/cockpit/models/surveyor-cockpit-lod2.glb',import.meta.url));
const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.equal(sha,'51abd668ad23b03d71f1ae7f4289e818ef12041b');
const raw=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);let requests=0;
globalThis.self=globalThis;
// Geometry/texture identity test using the exact current source GLB. Node
// substitutes only the browser image decoder: original embedded PNG header
// dimensions are retained, no claim of actual colored pixel rendering.
globalThis.createImageBitmap=async blob=>{const b=await blob.arrayBuffer();const d=new DataView(b);return {width:d.getUint32(16),height:d.getUint32(20),close(){}}};
const sourceFetch=async()=>{requests++;return {ok:true,arrayBuffer:async()=>raw};};
const stats=m=>m.manualSpace?{...m.manualSpace,positionM:[0,199,0],altitudeM:199,groundClearanceM:199,aboveBoundary:false,speedGameMps:0,distanceM:120000}:null;
if(typeof vm.SourceTextModule!=='function'){test('native source handoff',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8',env:process.env});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});}
else test('exact active camera wrapper reuses original loaded source on first manual frame, with reversible light/scene ownership, pending and disposal',async()=>{
 const context=vm.createContext({console,Image:function(){}});
 const dependencies={
 './ship-access-v100.mjs':{ACCESS},'../vendor/three/three.module.min.js':T,
 './interior-art-v124.mjs':{makeInterior},'./render-stage-v051.mjs':{clearScene},
 './pilot-controls-astra-v127.mjs':controls,'./astronaut-fpp-v117.mjs':{applyAstronautFPP},
 './astra-cockpit-pilot-v127.mjs':{ensureNativeCockpit},
 './manual-space-state-v124.mjs':{manualStatus:stats,isManualSpace:m=>!!m.manualSpace},
 './local-space-travel-art-v124.mjs':{paintTravelExhaust(){}}
 };
 const synthetic=(dep,values)=>new vm.SyntheticModule(Object.keys(values),function(){for(const [key,v] of Object.entries(values))this.setExport(key,v);},{context,identifier:dep});
 const load=async(name,link)=>{const src=readFileSync(new URL('../src/'+name,import.meta.url),'utf8'),mod=new vm.SourceTextModule(src,{context,identifier:name});await mod.link(dep=>link(dep,src));await mod.evaluate();return mod.namespace;};
 const cockpit=await load('space-cockpit-native-v127.mjs',dep=>synthetic(dep,dependencies[dep]));
 const makenative=async()=>{delete globalThis.Image;const cabin=makeInterior('ship',true);cabin.userData.nativeCockpitOptions={software:true,quality:'low',fetchImpl:sourceFetch};
  const native=await ensureNativeCockpit(cabin,cabin.userData.nativeCockpitOptions);assert(native?.roomyRoot);globalThis.Image=function(){};return {cabin,native};};
 // Execute the actual inherited machinery cameraFrame and syncObjects/
 // syncCabin, substituting only unrelated renderer/audio/environment pieces.
 let realGroundSync=0,newGroundCabins=0,sceneReleases=0;
 const machinery=await load('surface-world-machinery-mars-v125.mjs',(dep,source)=>{
  if(dep==='../vendor/three/three.module.min.js')return synthetic(dep,T);
  const m=[...source.matchAll(/import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/g)].find(x=>x[2]===dep);
  const names=m?m[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]):['default'];
  const values=Object.fromEntries(names.map(n=>[n,()=>{}]));
  const helpers={SurfaceWorld:class{},ENV:{extentM:1e6},isLocalSpace:m=>!!m.manualSpace,
   makeInterior:(...args)=>{newGroundCabins++;return makeInterior(...args);},terrainHeight:()=>0,
   makeLocalOrbitView:()=>({scene:new T.Scene(),shipAnchor:new T.Group()}),
   frameTravelOrbit:view=>view.shipAnchor.position.set(.05,.199,0),
   releaseTravelOrbit:(view)=>{sceneReleases++;assert(!view.scene.children.some(o=>o.userData?.nativeAstraCockpit),'source cabin restored before old scene release');},
   shipSite:()=>({x:0,z:0,yaw:0})};
  for(const n of names)if(n in helpers)values[n]=helpers[n];return synthetic(dep,values);
 });
 class Base extends machinery.SurfaceWorld{
  syncCabin(){realGroundSync++;return super.syncCabin();}
  flightFrame(){this.syncCabin();} // terrain draw is outside the handoff regression.
  input(){return {forward:0,right:0}}
  destroy(){this.disposed=true;}
 }
 const layer=await load('surface-world-space-pilot-repair-v125.mjs',dep=>synthetic(dep,dep==='./surface-world-pilot-repair-v125.mjs'?{SurfaceWorld:Base}:dep==='./surface-fpp-grip-mixin-v119.mjs'?{makeFppSurfaceWorld:C=>C}:dep==='./astra-range-marker-v120.mjs'?{projectAstraMarker(){},updateAstraMarker(){},hideAstraMarker(){}}:dep==='./carrier-state-v124-dock.mjs'?{isCarrierVisit:m=>!!m.carrierVisit}:dep==='./space-cockpit-native-v127.mjs'?Object.fromEntries(Object.entries(cockpit)):dependencies[dep]));
 const w=new layer.SurfaceWorld();w.m={manualSpace:{emergency:false},spaceTravel:{lookYaw:0,lookPitch:0,phase:'ascent'},surface:{flight:{piloting:true,energyPercent:100},cabins:{ship:{airSeconds:14000}}},player:{oxygenPercent:99,positionM:[0,0,0],yawRad:0,pitchRad:0},vehicle:{conditionPercent:37},vehicleControl:{owner:'surveyor'},saveMarker:'unchanged'};w.scene=new T.Scene();w.camera=new T.PerspectiveCamera();w.player=new T.Group();w.settings={camera:'first-person',quality:'low'};w.software=true;w.hand=new T.Group();w.dash=new T.Group();w.flightDash=new T.Group();w.ship=new T.Group();w.crate=new T.Group();w.beacon=new T.Group();w.frameDt=.03;w.stage={host:{dataset:{},getBoundingClientRect:()=>({width:1200,height:800})}};
 const {cabin,native}=await makenative();w.cabinScene=cabin;w.scene.add(cabin,w.player,w.camera);
 const before=JSON.stringify(w.m),model=native.roomyRoot,screen=native.root.getObjectByName('SCREEN_Navigation_DISPLAY'),modelScale=model.scale.clone(),geo=screen.geometry,mat=screen.material;
 assert(screen?.isMesh);let disposals=0;geo.addEventListener('dispose',()=>disposals++);const light=new T.PointLight(0xffffff,13,4);cabin.add(light);const hemi=new T.HemisphereLight(0xffffff,0x222222,2);cabin.add(hemi);
 cabin.position.set(3,4,5);cabin.rotation.y=.2;
 const initialRequests=requests,position=cabin.position.toArray(),rotation=cabin.quaternion.toArray();
 // Exactly first cameraFrame after game owner/state changed to manual:
 w.syncObjects();assert.equal(realGroundSync,0);assert.equal(w.cabinScene,cabin);w.cameraFrame(100,{});assert.equal(w._spaceCockpit.cabin,cabin);assert.equal(w.cabinScene,null);assert.equal(cabin.userData.nativeAstraCockpit,native);assert.equal(model.parent,cabin);assert.equal(cabin.parent,w.spaceView.scene);assert.equal(w.camera.parent,cabin);assert.equal(cabin.visible,true);assert.equal(cabin.scale.x,.001);assert(model.scale.equals(modelScale));assert.equal(screen.geometry,geo);assert.equal(screen.material,mat);assert.equal(requests,initialRequests);assert.equal(disposals,0);assert.equal(JSON.stringify(w.m),before);
 w.syncObjects();assert.equal(realGroundSync,0);assert.equal(newGroundCabins,0);assert.equal(w.cabinScene,null);assert.equal(light.intensity,13*.001**2);assert.equal(light.distance,4*.001);assert.equal(hemi.intensity,2*.36);
 const projected=screen.getWorldPosition(new T.Vector3());assert(projected.distanceTo(cabin.getWorldPosition(new T.Vector3()))<.01);
 // Same real source survives TPP and FPP toggles; no duplicate fetch/decoder.
 w.settings.camera='third-person';w.cameraFrame(200,{});assert.equal(cabin.visible,false);assert.equal(w.camera.parent,w.spaceView.scene);assert.equal(w._spaceCockpit.cabin,cabin);w.syncObjects();assert.equal(realGroundSync,0);assert.equal(newGroundCabins,0);
 w.settings.camera='first-person';w.cameraFrame(300,{});assert.equal(cabin.visible,true);assert.equal(cabin.userData.nativeAstraCockpit,native);assert.equal(requests,initialRequests);
 // Return restores exact metre scale, source mesh/material/point-light identity.
 w.m.manualSpace=null;const landed=JSON.stringify(w.m);w.cameraFrame(400,{});assert.equal(w._spaceCockpit,null);assert.equal(realGroundSync,1);assert.equal(sceneReleases,1);assert.equal(w.cabinScene,cabin);assert.equal(cabin.parent,w.scene);assert.equal(w.camera.parent,cabin);assert.equal(cabin.scale.x,1);assert.deepEqual(cabin.position.toArray(),position);assert.deepEqual(cabin.quaternion.toArray(),rotation);assert.equal(light.intensity,13);assert.equal(light.distance,4);assert.equal(hemi.intensity,2);assert.equal(disposals,0);assert.equal(JSON.stringify(w.m),landed);
 w.m.manualSpace={emergency:false};w.cameraFrame(500,{});assert.equal(w._spaceCockpit.cabin,cabin);assert.equal(requests,initialRequests);w.destroy();assert.equal(disposals,1);
 // Pending source loads transfer the same single request; the late-installed
 // native record attaches in the correct scene, then returns to exact scale.
 delete globalThis.Image;const pendingCabin=makeInterior('ship',true);globalThis.Image=function(){};let deliver;const waitingFetch=async()=>{requests++;return new Promise(resolve=>{deliver=()=>resolve({ok:true,arrayBuffer:async()=>raw})});};pendingCabin.userData.nativeCockpitOptions={software:true,quality:'low',fetchImpl:waitingFetch};
 const pending=ensureNativeCockpit(pendingCabin,pendingCabin.userData.nativeCockpitOptions);const pWorld={scene:new T.Scene(),player:new T.Group(),camera:new T.PerspectiveCamera(),cabinScene:null,stage:{host:{dataset:{}}}};
 const view={scene:new T.Scene(),shipAnchor:new T.Group()};const count=requests;const r=cockpit.createSpaceCockpit(view,true,'low',pendingCabin);assert.equal(r.cabin,pendingCabin);assert.equal(requests,count);assert.equal(pendingCabin.userData.nativeCockpitPending,pending);
 deliver();const pendingRec=await pending;assert(pendingRec?.roomyRoot);assert.equal(pendingRec.roomyRoot.parent,pendingCabin);cockpit.detachSpaceCockpit(r,pWorld,{dispose:true,restore:true});assert.equal(pWorld.cabinScene,pendingCabin);assert.equal(pendingCabin.scale.x,1);assert.equal(pendingCabin.userData.nativeAstraCockpit,pendingRec);assert.equal(requests,count);
 // Direct saved space FPP has no previous local cockpit: one lazy native
 // request is still necessary, then ready current source may be reused.
 const oldFetch=globalThis.fetch;globalThis.fetch=(url,...args)=>String(url).includes('surveyor-cockpit-lod2.glb')?sourceFetch():oldFetch(url,...args);
 try{const count=requests,saved=new layer.SurfaceWorld();Object.assign(saved,{m:structuredClone(w.m),scene:new T.Scene(),camera:new T.PerspectiveCamera(),player:new T.Group(),settings:{camera:'first-person',quality:'low'},software:true,hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),ship:new T.Group(),crate:new T.Group(),beacon:new T.Group(),frameDt:.03,stage:w.stage});
  saved.cabinScene=null;const syncBefore=realGroundSync;saved.syncObjects();assert.equal(saved.cabinScene,null);assert.equal(realGroundSync,syncBefore);assert.equal(newGroundCabins,0);
  saved.cameraFrame(100,{});const fresh=saved._spaceCockpit;assert.equal(fresh.borrowed,null);assert.equal(requests,count+1);const direct=await fresh.cabin.userData.nativeCockpitPending;
  assert(direct?.roomyRoot);assert.equal(direct.roomyRoot.parent,fresh.cabin);assert.equal(requests,count+1);
  saved.destroy();assert.equal(fresh.cabin.userData.interior.disposed,true);
 }finally{globalThis.fetch=oldFetch;}
});

