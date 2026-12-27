import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule,loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
import {terrainHeightfield} from '../src/planet-heightfield-v168.mjs';
import {canSurveySurface,deployPlanetSurface,stepPlanetSurface,framePlanetSurface,closePlanetSurface} from '../src/planet-surface-v168.mjs';

const originalFetch=globalThis.fetch,originalDocument=globalThis.document;
before(()=>{globalThis.fetch=fetchLocal;globalThis.document={getElementById:()=>null};});
after(()=>{globalThis.fetch=originalFetch;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;});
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

for(const id of solids)test(id+' terrain deploys from the real GLB with finite walking heights and survey physics',async t=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),notices=[];
 scene.add(camera);
 const w={m:{astraNavigation:{lock:id}},scene,camera,settings:{quality:'low'},software:true,disposed:false,overlay:null,
  stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){},onNotice(message){notices.push(message);}};
 try{
  assert.equal(await deployPlanetSurface(w,id),true,notices.join('\n'));
  const v=w.planetSurface,field=v.field;finiteGeometry(v.root);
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
   const water=[];v.root.traverse(o=>{if(o.isMesh&&/water|seabed|shore_foam/i.test(o.name))water.push(o);});
   assert.ok(water.length>=2,'Earth has liquid water geometry');
   const waterOnly=new T.Group();
   for(const mesh of water){assert.equal(mesh.userData.collision,false,mesh.name+' cannot be floor');waterOnly.add(mesh.clone());}
   assert.throws(()=>terrainHeightfield(waterOnly,32),/No walkable triangle coverage/);
   let gaps=0;for(const y of field.grid)if(!Number.isFinite(y))gaps++;
   assert.ok(gaps>field.grid.length*.1,'ocean area remains outside walkable ground');
   waterOnly.clear();
  }
  t.diagnostic(`terrain ${field.size.toArray().map(n=>n.toFixed(2)).join(' × ')} m; start ${Object.values(field.start).map(n=>n.toFixed(3)).join(', ')}`);
 }finally{closePlanetSurface(w,true);}
 assert.equal(w.planetSurface,null);
 assert.equal(camera.parent,scene);
});
