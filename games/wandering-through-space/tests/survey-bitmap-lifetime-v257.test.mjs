import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {registerHooks,createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import * as T from '../vendor/three/three.module.min.js';import {fetchLocal} from './node-gltf-shim.mjs';
const path=fileURLToPath(import.meta.url),sha=x=>createHash('sha256').update(x).digest('hex'),digest=x=>sha(JSON.stringify(x));
if(process.argv[2]==='--child'){
 const baseline=process.argv[3]==='baseline';
 if(baseline)registerHooks({load(url,ctx,next){const r=next(url,ctx);if(!url.endsWith('/planet-surface-v168.mjs'))return r;let s=Buffer.from(r.source).toString();s=s.replace(',loadSurveyModel,releaseSurveyModel}', '}').replaceAll('loadModel:loadSurveyModel,releaseModel:releaseSurveyModel','loadModel,releaseModel').replaceAll('loadSurveyModel(', 'loadModel(').replaceAll('releaseSurveyModel(', 'releaseModel(');return {...r,source:s};}});
 const originalDate=Date.now;Date.now=()=>Date.parse("2026-12-28T12:00:00Z");
 const originalDecode=globalThis.createImageBitmap,originalLoad=T.TextureLoader.prototype.load,originalFetch=globalThis.fetch,originalDocument=globalThis.document,originalBitmap=globalThis.ImageBitmap;
 const bitmaps=[],directImages=[],requests=[];let hold=false,entered,unblock=null;
 class Bitmap{constructor(img){this.width=img.width;this.height=img.height;this.data=img.data;this.bytes=this.data.byteLength;this.sha=sha(this.data);this.closes=0;}close(){assert.equal(++this.closes,1,'ImageBitmap must close at most once');this.data=new Uint8Array(0);}}
 globalThis.ImageBitmap=Bitmap;
 globalThis.createImageBitmap=async blob=>{const b=new Bitmap(await originalDecode(blob));bitmaps.push(b);if(hold){hold=false;entered();await new Promise(r=>unblock=r);}return b;};
 // Native TextureLoader is a separate HTMLImage ownership path. This shim
 // deliberately exposes only data for actual native rendering, not Bitmap.
 T.TextureLoader.prototype.load=function(url,done,progress,fail){
  const t=new T.Texture();fetchLocal(url).then(r=>{if(!r.ok)throw Error('Texture unavailable '+url);return r.blob();}).then(originalDecode).then(img=>{directImages.push({img,bytes:img.data.byteLength,sha:sha(img.data)});t.image=img;t.needsUpdate=true;done(t);}).catch(fail);return t;};
 globalThis.fetch=(url,...args)=>{requests.push(String(url));return fetchLocal(url,...args);};globalThis.document={getElementById:()=>null,hidden:false};
 const [{makeMission},{initializeAstraStart},{stationFlight},{BODIES},{engage,validFlight},{advanceCourse},{gameBodyCenter},{authorizeBridgePilot},{beginAstraPilot,isAstraPilot},surface,assets,{SoftwareRaster},{paintSky},canvasModule]=await Promise.all([
 import('../src/state-mars-v119.mjs'),import('../src/new-astra-mission-v151.mjs'),import('../src/station-world-v168.mjs'),import('../src/cosmos-data-v160.mjs'),import('../src/navigation-flight-v160.mjs'),import('../src/astra-terminal-v160.mjs'),import('../src/game-celestial-reference-v177.mjs'),import('../src/vehicle-control-owner-v127.mjs'),import('../src/astra-pilot-state-v127.mjs'),import('../src/planet-surface-v168.mjs'),import('../src/planetary-assets-v168.mjs'),import('../src/software-raster-source-occlusion-v149.mjs'),import('../src/render-stage-v051.mjs'),Promise.resolve(createRequire(import.meta.url)('@napi-rs/canvas'))]);
 const {deployPlanetSurface,framePlanetSurface,stepPlanetSurface,usePlanetSurface,closePlanetSurface}=surface;
 const m=makeMission('2026-12-28T12:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const f=stationFlight(m),find=id=>BODIES.find(b=>b.id===id),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,480/330,.08,1000),notices=[];
 scene.add(camera);const w={m,activeAstra:()=>isAstraPilot(m),root:{hidden:false},scene,camera,settings:{quality:'low'},software:true,disposed:false,overlay:null,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){},onNotice(n){notices.push(n);}};
 const originalOwner=digest(m.vehicleControl),originalAnchor=digest(m.spaceTravel),snapshots=[],lifecycle=[];
 const arrive=id=>{const target=find(id);assert(target,id);assert(engage(f,target,gameBodyCenter(f,id),{speed:100000,warp:100000000,mode:'demo'}),id);let n=0;for(;f.route&&n<20000;n++){advanceCourse(w,{},.05);assert(validFlight(f,find));}assert(!f.route&&f.lock===id&&f.phase==='Station keeping',id+' actual route lock');assert.equal(digest(m.vehicleControl),originalOwner);assert.equal(digest(m.spaceTravel),originalAnchor);};
 const hashGeometry=g=>{const h=createHash('sha256');for(const key of Object.keys(g.attributes).sort()){h.update(key);h.update(Buffer.from(g.attributes[key].array.buffer));}if(g.index)h.update(Buffer.from(g.index.array.buffer));return h.digest('hex');};
 const render=v=>{w.cameraFrame();v.scene.updateMatrixWorld(true);const W=480,H=330,c=canvasModule.createCanvas(W,H),ctx=c.getContext('2d');paintSky(ctx,W,H,camera,v.scene.userData.sky);const im=ctx.getImageData(0,0,W,H),r=new SoftwareRaster();r.draw(v.scene,camera,im,W,H);return [sha(im.data),sha(Buffer.from(r.buffer.depth.buffer))];};
 const sceneState=v=>{const rows=[];v.root.traverse(o=>{if(o.isMesh){const image=o.material?.map?.image;rows.push([o.name,hashGeometry(o.geometry),image?.width??0,image?.height??0,image?.data?sha(image.data):null]);}});return digest(rows);};
 let ordinary;
 try{
  // Real independent GLTF owner must not be touched by survey teardown.
  const mercury=await assets.loadPlanetModule('mercury');ordinary=await assets.loadModel(mercury.profile.globeUrl);const other=bitmaps.slice();assert(other.length>0);const otherSha=other.map(b=>b.sha);
  const cases=[['earth',null,true,'low'],['mercury',null,true,'low'],['moon',null,false,'high'],['moon',null,true,'low'],['europa',null,true,'low'],['pluto','pluto-wright-west',true,'low'],['mars',null,true,'low']];
  for(const [id,site,software,quality] of cases){
   if(f.lock!==id)arrive(id);w.software=software;w.settings.quality=quality;const start=bitmaps.length,startDirect=directImages.length,mission=digest(m);
   assert(await deployPlanetSurface(w,id,{site}),notices.at(-1));const v=w.planetSurface;assert(v.active&&v.measured);assert.equal(camera.parent,v.scene);assert.equal(digest(m),mission);
   await v.scene.userData.catalogueSky?.pending;
   const images=bitmaps.slice(start),direct=directImages.slice(startDirect);assert(images.every(b=>b.closes===0&&sha(b.data)===b.sha));
   const currentMaps=[],geometries=new Set(),materials=new Set(),textures=new Set();v.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(mat);for(const t of Object.values(mat))if(t?.isTexture)textures.add(t);}if(o.isMesh&&o.material?.map?.image)currentMaps.push(o.material.map.image);});
   let geometryDisposals=0,materialDisposals=0,textureDisposals=0;for(const g of geometries)g.addEventListener('dispose',()=>geometryDisposals++);for(const mat of materials)mat.addEventListener('dispose',()=>materialDisposals++);for(const t of textures)t.addEventListener('dispose',()=>textureDisposals++);
   if(id==='moon'&&!software){assert.equal(v.field.opticalPostingM,.5);assert(images.length>0);assert(images.some(b=>!currentMaps.includes(b)),'original real Apollo map superseded, ownership must still track it');}
   if(id==='europa'||id==='mars'||site==='pluto-wright-west')assert.equal(images.length,0,'direct source decoder path is not GLTF bitmap');
   if(['earth','mercury','moon'].includes(id))assert(images.length>0);
   const [pixels,depth]=render(v),initial=v.position.toArray(),floor=v.field.heightAt(v.position.x,v.position.z),geos=sceneState(v);assert(Number.isFinite(floor));
   for(let i=0;i<30;i++)stepPlanetSurface(w,{forward:1},1/60);assert(v.position.distanceTo(new T.Vector3(...initial))>.05);assert(Number.isFinite(v.field.heightAt(v.position.x,v.position.z)));const [movedPixels,movedDepth]=render(v);assert.equal(geos,sceneState(v));assert(images.every(b=>b.closes===0&&b.data.byteLength===b.bytes));assert.equal(geometryDisposals+materialDisposals+textureDisposals,0);
   snapshots.push({id,site,quality,pixels,depth,movedPixels,movedDepth,initial,floor,moved:v.position.toArray(),geos,mission,source:images.map(b=>[b.width,b.height,b.sha]),direct:direct.map(b=>b.sha)});
   assert(usePlanetSurface(w));assert.equal(w.planetSurface,null);assert.equal(camera.parent,scene);assert.equal(digest(m),mission);assert(other.every((b,i)=>b.closes===0&&sha(b.data)===otherSha[i]));
   assert(images.every(b=>b.closes===(baseline?0:1)));assert(direct.every(b=>b.img.data.byteLength===b.bytes),'direct source image owner unchanged');
   assert.equal(geometryDisposals,geometries.size);assert.equal(materialDisposals,materials.size);assert.equal(textureDisposals,textures.size);closePlanetSurface(w,true);assert.equal(geometryDisposals,geometries.size);assert.equal(materialDisposals,materials.size);assert.equal(textureDisposals,textures.size);assert(images.every(b=>b.closes===(baseline?0:1)));
   lifecycle.push({id,quality,ownedBitmapBytes:images.reduce((n,b)=>n+b.bytes,0),bitmapCloses:images.reduce((n,b)=>n+b.closes,0),directBytes:direct.reduce((n,b)=>n+b.bytes,0),directCount:direct.length});
  }
  // Actual async Mercury survey parse held at ImageBitmap decode. Match
  // the top-world destroy hook's token invalidation; no new scene published.
  arrive('mercury');w.software=true;w.settings.quality='low';const start=bitmaps.length,ready=new Promise(r=>entered=r);hold=true;
  const pending=deployPlanetSurface(w,'mercury');await ready;assert(w.overlay==='planet-loading');w._surfaceLoadToken=null;w.disposed=true;unblock();assert.equal(await pending,false);assert.equal(w.planetSurface,null);const stale=bitmaps.slice(start);assert(stale.length&&stale.every(b=>b.closes===(baseline?0:1)));
  lifecycle.push({id:'stale Mercury parse',ownedBitmapBytes:stale.reduce((n,b)=>n+b.bytes,0),bitmapCloses:stale.reduce((n,b)=>n+b.closes,0)});
  // Same real source parser, authorization changed before publish, normal
  // error teardown. Fixture resets disposable control state after destroy.
  w.disposed=false;w.overlay=null;const s2=bitmaps.length,r2=new Promise(r=>entered=r);hold=true;
  const pending2=deployPlanetSurface(w,'mercury');await r2;const lock=f.lock;f.lock='mars';unblock();assert.equal(await pending2,false);f.lock=lock;assert.equal(w.planetSurface,null);const auth=bitmaps.slice(s2);assert(auth.length&&auth.every(b=>b.closes===(baseline?0:1)));
  lifecycle.push({id:'authorization lost',ownedBitmapBytes:auth.reduce((n,b)=>n+b.bytes,0),bitmapCloses:auth.reduce((n,b)=>n+b.closes,0)});
  // Explicit cache-enabled guard: ownership cannot be assumed. Any actual
  // global cache user and ordinary shared GLTF owner remains unchanged.
  // Two native texture objects can share one decoded source inside one
  // owned GLTF model. Retire the original and clone resources, bitmap once.
  const duplicateStart=bitmaps.length,owned=await assets.loadSurveyModel(mercury.profile.globeUrl),duplicateImages=bitmaps.slice(duplicateStart);let nativeMesh;owned.traverse(o=>{if(!nativeMesh&&o.isMesh&&o.material?.map)nativeMesh=o;});assert(nativeMesh&&duplicateImages.length);const duplicate=nativeMesh.clone(false);duplicate.material=nativeMesh.material.clone();duplicate.material.map=nativeMesh.material.map.clone();assert.equal(duplicate.material.map.image,nativeMesh.material.map.image);owned.add(duplicate);let retiredOriginal=0,retiredClone=0;nativeMesh.material.map.addEventListener('dispose',()=>retiredOriginal++);duplicate.material.map.addEventListener('dispose',()=>retiredClone++);
  assets.releaseSurveyModel(owned);assets.releaseSurveyModel(owned);assert.equal(retiredOriginal,1);assert.equal(retiredClone,1);assert(duplicateImages.every(b=>b.closes===1));
  const ordinaryCount=bitmaps.length;T.Cache.enabled=true;const cached=await assets.loadSurveyModel(mercury.profile.globeUrl),cachedImages=bitmaps.slice(ordinaryCount);assert(cachedImages.length);assets.releaseSurveyModel(cached);assets.releaseSurveyModel(cached);assert(cachedImages.every(b=>b.closes===0));T.Cache.enabled=false;T.Cache.clear();
  assert(other.every(b=>b.closes===0));assert.equal(digest(m.vehicleControl),originalOwner);assert.equal(digest(m.spaceTravel),originalAnchor);
  console.log('BITMAP_AUDIT '+JSON.stringify({snapshots,lifecycle,requests:requests.length,otherCount:other.length,cachedCount:cachedImages.length}));
 }finally{closePlanetSurface(w,true);assets.releaseModel(ordinary);for(const b of bitmaps)if(!b.closes)b.close();T.Cache.enabled=false;T.Cache.clear();T.TextureLoader.prototype.load=originalLoad;globalThis.fetch=originalFetch;globalThis.createImageBitmap=originalDecode;globalThis.ImageBitmap=originalBitmap;globalThis.document=originalDocument;Date.now=originalDate;}
}else test('actual multi-body survey-owned native ImageBitmap decoding/retirement only; exact source render, collision, route/owner parity and stale guards',()=>{
 const run=variant=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;const r=spawnSync(process.execPath,[path,'--child',variant],{encoding:'utf8',timeout:180000,maxBuffer:4e6,env});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);const line=r.stdout.split('\n').find(s=>s.startsWith('BITMAP_AUDIT '));assert(line,r.stdout);return JSON.parse(line.slice('BITMAP_AUDIT '.length));};
 const a=run('baseline'),b=run('candidate');assert.deepEqual(a.snapshots,b.snapshots);assert.equal(a.requests,b.requests);assert.equal(a.otherCount,b.otherCount);assert.equal(a.cachedCount,b.cachedCount);assert.deepEqual(a.lifecycle.map(x=>({...x,bitmapCloses:0})),b.lifecycle.map(x=>({...x,bitmapCloses:0})));assert(a.lifecycle.every(x=>x.bitmapCloses===0));assert(b.lifecycle.some(x=>x.bitmapCloses>0));console.log('actual source survey native-decoder lifetime baseline',a.lifecycle,'candidate',b.lifecycle,'exact measured RGB/depth/geometry/collision and full mission parity');
});
