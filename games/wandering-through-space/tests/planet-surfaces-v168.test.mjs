import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule,loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
import {terrainHeightfield} from '../src/planet-heightfield-v168.mjs';
import {canSurveySurface,deployPlanetSurface,stepPlanetSurface,framePlanetSurface,closePlanetSurface,usePlanetSurface} from '../src/planet-surface-v168.mjs';

import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {engage,validFlight} from '../src/navigation-flight-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {isAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';

const originalTextureLoad=T.TextureLoader.prototype.load;let assetRequests=0;
const originalFetch=globalThis.fetch,originalDocument=globalThis.document;
before(()=>{T.TextureLoader.prototype.load=function(url,done,progress,error){const t=new T.Texture();fetchLocal(url).then(r=>{if(!r.ok)throw Error('Texture unavailable: '+r.status);return r.blob();}).then(createImageBitmap).then(image=>{t.image=image;t.needsUpdate=true;done(t);}).catch(error);return t;};globalThis.fetch=(...args)=>{assetRequests++;return fetchLocal(...args);};globalThis.document={getElementById:()=>null};});
after(()=>{T.TextureLoader.prototype.load=originalTextureLoad;globalThis.fetch=originalFetch;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;});
const solids=['mercury','venus','earth','mars','moon','pluto'];
const near=(a,b,tolerance=.01)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b}`);
function assetURLs(value,path='profile',rows=[]){
 if(typeof value==='string'&&value.startsWith('file:'))rows.push([path,value]);
 else if(value&&typeof value==='object')for(const [key,item]of Object.entries(value))assetURLs(item,path+'.'+key,rows);
 return rows;
}
function finiteGeometry(root){
 let meshes=0,vertices=0;
 root.traverse(o=>{
  if(!o.isMesh)return;
  meshes++;const position=o.geometry.attributes.position;
  assert.ok(position?.count>0,o.name+' positions');
  for(let i=0;i<position.count;i++)assert.ok(Number.isFinite(position.getX(i)+position.getY(i)+position.getZ(i)),o.name+' finite vertex');
  if(o.geometry.index)for(const index of o.geometry.index.array)assert.ok(index<position.count,o.name+' valid triangle index');
  vertices+=position.count;
 });
 assert.ok(meshes>0);return {meshes,vertices};
}

test('all ten planet profiles resolve their local models, textures, maps and manifests',async t=>{
 let count=0;
 for(const id of PLANET_ASSET_IDS){
  const {profile:p}=await loadPlanetModule(id);
  assert.ok(p.radiusKm>0&&Number.isFinite(p.radiusKm),id+' physical radius');
  assert.equal(canSurveySurface(id),solids.includes(id));
  assert.equal(!!p.terrainUrl,solids.includes(id),id+' terrestrial/giant surface contract');
  for(const [key,url]of assetURLs(p)){
   const buffer=await fs.readFile(new URL(url));count++;
   assert.ok(buffer.length>0,id+' '+key+' empty asset');
   const ext=new URL(url).pathname.split('.').at(-1).toLowerCase();
   if(ext==='glb'){
    assert.equal(buffer.toString('ascii',0,4),'glTF',id+' '+key);
    assert.equal(buffer.readUInt32LE(4),2);
    assert.equal(buffer.readUInt32LE(8),buffer.length);
   }else if(ext==='json')assert.ok(JSON.parse(buffer.toString()),id+' '+key);
   else if(ext==='png')assert.equal(buffer.subarray(0,8).toString('hex'),'89504e470d0a1a0a',id+' '+key);
   else if(ext==='jpg'||ext==='jpeg')assert.equal(buffer.subarray(0,2).toString('hex'),'ffd8',id+' '+key);
   else if(ext==='webp'){assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',8,12),'WEBP');}
  }
 }
 t.diagnostic(`${PLANET_ASSET_IDS.length} profiles; ${count} local asset references validated`);
});

for(const id of PLANET_ASSET_IDS)test(id+' globe loads through the production GLTFLoader with finite unit-radius geometry',async t=>{
 const {profile:p}=await loadPlanetModule(id);let root;
 try{
  root=await loadModel(p.globeUrl);root.updateMatrixWorld(true);
  const stats=finiteGeometry(root);
  const surface=root.getObjectByName(p.globeNodes?.surface||'')||root.children.find(o=>o.isMesh&&!/cloud|ring/i.test(o.name));
  assert.ok(surface,id+' primary globe mesh');
  const bounds=new T.Box3().setFromObject(surface),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  near(size.x,2);near(size.z,2);
  near(size.y,2*(p.globeGeometry?.polarRadius??1));
  assert.ok(center.length()<.01,id+' globe centered at its origin');
  t.diagnostic(`${stats.meshes} meshes, ${stats.vertices} vertices; body bounds ${size.toArray().map(n=>n.toFixed(4)).join(' × ')}`);
 }finally{releaseModel(root);}
});

for(const id of solids)test(id+' terrain deploys after the real game course with finite native walking heights and survey physics',async t=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),notices=[];
 scene.add(camera);
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const f=stationFlight(m),body=BODIES.find(b=>b.id===id),lookup=id=>BODIES.find(b=>b.id===id);
 const w={m,activeAstra:()=>isAstraPilot(m),root:{hidden:false},scene,camera,settings:{quality:'low'},software:true,disposed:false,overlay:null,
  stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){},onNotice(message){notices.push(message);}};
 try{
  // Exercise the actual optional accelerated game demo route, never fabricate arrival.
  const owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel);
  assert(engage(f,body,gameBodyCenter(f,id),{speed:100000,warp:100000000}));
  const deniedRequests=assetRequests;assert.equal(await deployPlanetSurface(w,id),false);assert.equal(assetRequests,deniedRequests);assert.match(notices.at(-1),/requires arrival and station keeping/);
  for(let i=0;f.route&&i<10000;i++){advanceCourse(w,{},.05);assert(validFlight(f,lookup));}
  assert.equal(f.phase,'Station keeping');assert.equal(f.lock,id);assert.equal(f.target,id);assert(!f.route);assert.equal(m.astraWorldPose.phase,'Station keeping');assert.deepEqual(m.astraWorldPose.positionKm,f.position);assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel),anchor);const arrived=JSON.stringify(m);
  assert.equal(await deployPlanetSurface(w,id),true,notices.join('\n'));
  const v=w.planetSurface,field=v.field;finiteGeometry(v.root);
  if(id==='mars'){assert(v.measured&&field.measuredSourceValidated);assert.equal(field.contextSourceExtentM,1536);assert(v.root.children.every(o=>o.material?.map?.image?.width>0));}
  await v.scene.userData.catalogueSky?.pending;
  assert.ok(v.active);
  assert.ok(field.size.x>1&&field.size.z>1&&field.size.y>=0);
  if(v.profile.terrainFootprintM){near(field.size.x,v.profile.terrainFootprintM[0],.1);near(field.size.z,v.profile.terrainFootprintM[1],.1);}
  assert.ok(Object.values(field.start).every(Number.isFinite));
  assert.ok(v.position.toArray().every(Number.isFinite));
  near(v.position.y,field.heightAt(v.position.x,v.position.z),1e-5);
  assert.equal(field.heightAt(field.bounds.max.x+1,field.bounds.max.z+1),NaN);
  for(let i=0;i<120;i++){
   stepPlanetSurface(w,{forward:1,jump:i===30},1/60);
   assert.ok(v.position.toArray().every(Number.isFinite),id+' finite player pose');
   const floor=field.heightAt(v.position.x,v.position.z);
   assert.ok(Number.isFinite(floor));
   assert.ok(v.position.y>=floor-1e-5,id+' remains above ground');
   for(const key of ['temperatureK','pressurePa','windMps','windDirectionDeg'])assert.ok(Number.isFinite(v.weather[key]),id+' '+key);
  }
  if(id==='earth'){
   assert(v.measured&&field.measuredSourceValidated);assert.equal(field.siteName,'Ruby Beach, Washington');assert(Number.isFinite(field.sourceHeightAt(-100,0)));assert(Number.isNaN(field.heightAt(-100,0)));const retained=await loadModel(v.profile.retainedReconstructionUrl);try{
   const water=[];retained.traverse(o=>{if(o.isMesh&&/water|seabed|shore_foam/i.test(o.name))water.push(o);});
   assert.ok(water.length>=2,'Retained Earth reconstruction has liquid water geometry');
   const waterOnly=new T.Group();
   for(const mesh of water){assert.equal(mesh.userData.collision,false,mesh.name+' cannot be floor');waterOnly.add(mesh.clone());}
   assert.throws(()=>terrainHeightfield(waterOnly,32),/No walkable triangle coverage/);
   let gaps=0;for(const y of field.grid)if(!Number.isFinite(y))gaps++;
   assert.ok(gaps>field.grid.length*.1,'ocean area remains outside walkable ground');
   waterOnly.clear();
   }finally{releaseModel(retained);}
  }
  assert.equal(JSON.stringify(m),arrived);
  t.diagnostic(`terrain ${field.size.toArray().map(n=>n.toFixed(2)).join(' × ')} m; start ${Object.values(field.start).map(n=>n.toFixed(3)).join(', ')}`);
  assert(usePlanetSurface(w));assert.equal(JSON.stringify(m),arrived);
 }finally{closePlanetSurface(w,true);}
 assert.equal(w.planetSurface,null);
 assert.equal(camera.parent,scene);
});
