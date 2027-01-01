import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView,rasterContactMayCoverPixel,SPACE_BODY_IDS} from '../src/space-view-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule} from '../src/planetary-assets-v168.mjs';
import {marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';
import {plutoMvicAsset} from '../src/pluto-mvic-render-v203.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const epoch=Date.parse('2027-01-01T13:58:00Z'),W=760,H=522,viewport={width:W,height:H};
const mission=makeMission(new Date(epoch).toISOString());mission.pendingAstraStart=true;initializeAstraStart(mission);const flight=stationFlight(mission),origin=flight.position.slice(),lookup=(id,ms)=>gameBodyCenter(flight,id,ms);
const profiles={};for(const id of PLANET_ASSET_IDS){const {profile:p}=await loadPlanetModule(id);profiles[id]={map:p.globeTextureUrl,cloudMap:id==='venus'?undefined:p.cloudTextureUrl,ringMap:p.ringTextureUrl,profile:p,cloudOpacity:.65,cloudWindMps:id==='earth'?12:id==='mars'?20:0,source:p.provenance||p.sources,...(id==='mars'?marsMdimAsset('balanced'):{}),...(id==='pluto'?plutoMvicAsset(true,'balanced'):{})};}profiles.sol={map:new URL('../assets/astronomy/sun-v164.webp',import.meta.url).href};
const norm=(body)=>new T.Vector3(...lookup(body,epoch)).sub(new T.Vector3(...origin)).normalize();
const tick=()=>new Promise(r=>setImmediate(r));
function loader(){const pending=new Set(),requested=[],disposed=[];return{pending,requested,disposed,load(url,ok,_,fail){const u=String(url),texture=new T.DataTexture(new Uint8Array(4),1,1);texture.addEventListener('dispose',()=>disposed.push(texture));assert(u.startsWith('file:'),'local registered source only');requested.push(u);let job=sharp(fileURLToPath(u)).ensureAlpha().raw().toBuffer({resolveWithObject:true}).then(({data,info})=>{texture.image={data:new Uint8Array(data),width:info.width,height:info.height};texture.flipY=true;texture.needsUpdate=true;ok(texture);}).catch(fail).finally(()=>pending.delete(job));pending.add(job);return texture;},async settle(){await Promise.all([...pending]);await tick();}};}
function make(software=true){const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.00005,18000);scene.add(camera);camera.lookAt(norm('sol'));camera.updateMatrixWorld(true);const l=loader(),v=createSpaceView({scene,camera,software,bodyIds:SPACE_BODY_IDS,lookup,loadDefaults:false,streamingAssets:true,textureLoader:l,fetchImpl:async()=>{throw Error('offline fixture stars');}});return {scene,camera,l,v};}
const core=s=>[s.position,s.direction,s.rangeKm,s.angularRadiusRad,s.visualEquatorialRadiusKm,s.visualPolarRadiusKm];
async function update(s,t,view,selected='sol'){const u=()=>s.v.update({observerKm:origin,unixMs:epoch,assetNowMs:t,starVisibility:0,selectedBodyId:selected,assetViewport:view});for(let i=0;i<10;i++){u();await s.l.settle();}s.scene.updateMatrixWorld(true);return u();}
function render(s){const raster=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4),stats=raster.draw(s.scene,s.camera,{data,width:W,height:H},W,H);return{data,depth:raster.buffer.depth,receivers:raster.buffer.receivers,stats};}
const globe=(s,id)=>s.v.group.children.find(o=>o.name.toLowerCase()===id+' / cpu orbital view')?.userData.globe;
test('conservative actual centre sampling, viewport guard, and missing-dimension fail-open',()=>{
 const v={width:100,height:100},ndc=(x,y)=>[(x/50)-1,1-(y/50)];
 const rect=(x0,y0,x1,y1)=>[ndc(x0,y1)[0],ndc(x0,y1)[1],ndc(x1,y0)[0],ndc(x1,y0)[1]];
 assert.equal(rasterContactMayCoverPixel(rect(40.97,40.97,41.03,41.03),v),false);
 assert.equal(rasterContactMayCoverPixel(rect(40.49,40.49,40.51,40.51),v),true);
 assert.equal(rasterContactMayCoverPixel(rect(40.70,40.70,40.71,40.71),v),true);
 assert.equal(rasterContactMayCoverPixel(rect(40.97,40.97,41.03,41.03),null),true);
 assert.equal(rasterContactMayCoverPixel([-1,-1,1,1],v),true);
 assert.equal(rasterContactMayCoverPixel(rect(40.97,40.97,41.03,41.03),{width:0,height:100}),true);
});
test('real dated sky: skip only incidental no-sample source decodes; exact visible RGBA/depth and physical sizes, selection and retirement unchanged',async()=>{
 const a=make(),b=make(),route=JSON.stringify(flight);
 try{
  await a.v.setPlanetAssets(profiles);await b.v.setPlanetAssets(profiles);
  const aa=await update(a,0,null),bb=await update(b,0,viewport);
  for(const s of aa)assert.deepEqual(core(s),core(bb.find(t=>t.id===s.id)));
  const av=a.v.streamInventory(),bv=b.v.streamInventory();assert(av.ownedDecodedBytes>bv.ownedDecodedBytes+8*1024**2,JSON.stringify({av,bv}));
  assert(bv.resident.includes('sol'));assert(bv.resident.includes('mars'),'nearby prefetch preserved');
  const ar=render(a),br=render(b);assert.deepEqual(ar.data,br.data);assert.deepEqual(ar.depth,br.depth);assert.deepEqual(ar.receivers,br.receivers);assert.deepEqual(ar.stats,br.stats);
  const skipped=av.resident.filter(id=>!bv.resident.includes(id));assert(skipped.length>0);const id=skipped.find(id=>id==='earth')||skipped[0],path=profiles[id].map;
  assert(!b.l.requested.includes(path));
  // Without selecting the body, move its true bearing to a raster sample.
  // The ordinary source request must resume immediately on that footprint.
  b.camera.lookAt(norm(id));b.camera.updateMatrixWorld(true);
  b.camera.rotateY(Math.atan(1/(W*b.camera.projectionMatrix.elements[0])));b.camera.rotateX(-Math.atan(1/(H*b.camera.projectionMatrix.elements[5])));b.camera.updateMatrixWorld(true);
  await update(b,1000,viewport,'sol');assert(b.v.streamInventory().resident.includes(id),'incidental contact reaches a sample');assert(b.l.requested.includes(path));
  const tex=globe(b,id).material.map;assert(tex);
  b.camera.lookAt(norm('sol'));b.camera.updateMatrixWorld(true);
  await update(b,5000,viewport,'sol');assert.equal(globe(b,id).material.map,tex,'normal 20s grace preserved');
  await update(b,27000,viewport,'sol');assert.equal(globe(b,id).material.map,null);assert(b.l.disposed.includes(tex));
  // An explicit user choice always reloads the original source, even if
  // not currently drawable on the raster (or outside the camera).
  await update(b,28000,viewport,id);assert(globe(b,id).material.map);assert.notEqual(globe(b,id).material.map,tex);
  assert.equal(JSON.stringify(flight),route);
  console.log('actual decoded source memory (bytes)',av.ownedDecodedBytes,'→',bv.ownedDecodedBytes,'deferred',skipped.join(','),'source pixel/depth/stat parity at',W,H);
 }finally{a.v.dispose();b.v.dispose();await tick();}
});
test('GPU mode retains original source demand even with a software viewport hint',async()=>{
 const a=make(false),b=make(false);
 try{await a.v.setPlanetAssets(profiles);await b.v.setPlanetAssets(profiles);await update(a,0,null);await update(b,0,viewport);assert.deepEqual(a.v.streamInventory().resident,b.v.streamInventory().resident);assert.deepEqual(a.l.requested,b.l.requested);}
 finally{a.v.dispose();b.v.dispose();await tick();}
});
