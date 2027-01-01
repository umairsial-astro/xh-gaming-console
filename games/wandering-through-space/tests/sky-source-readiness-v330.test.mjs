import test from 'node:test';import assert from 'node:assert/strict';
import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {loadPlanetModule} from '../src/planetary-assets-v168.mjs';
import {marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';
import {frameStationSkyContact,toggleStationOpticalView,clearStationOpticalView} from '../src/astra-target-view-v190.mjs';
import {syncAstraSkySourceCaption} from '../src/surface-world-mobile-controls-v149.mjs';
const sharp=createRequire(import.meta.url)('sharp'),tick=()=>new Promise(r=>setImmediate(r));
const epoch=Date.parse('2027-01-01T14:44:00Z'),mission=makeMission(new Date(epoch).toISOString());mission.pendingAstraStart=true;initializeAstraStart(mission);assert(beginAstraPilot(mission));
const f=stationFlight(mission),observer=f.position.slice(),lookup=(id,ms)=>gameBodyCenter(f,id,ms),normal=id=>new T.Vector3(...lookup(id,epoch)).sub(new T.Vector3(...observer)).normalize();
const specs={};for(const id of ['mars','saturn']){const {profile:p}=await loadPlanetModule(id);specs[id]={map:p.globeTextureUrl,ringMap:p.ringTextureUrl,profile:p,...(id==='mars'?marsMdimAsset('balanced'):{})};}
const solarMap=new URL('../assets/astronomy/sun-v164.webp',import.meta.url).href;
function controlledLoader(){const jobs=new Map(),requests=[],textures=[];return{jobs,requests,textures,load(url,ok,_,fail){const key=String(url);assert(key.startsWith('file:'));assert(!jobs.has(key));const t=new T.DataTexture(new Uint8Array(4),1,1);jobs.set(key,{t,ok,fail});requests.push(key);textures.push(t);return t;},async finish(key,failed=false){const job=jobs.get(key);assert(job,'actual requested source '+key);jobs.delete(key);if(failed){job.fail();await tick();return;}const {data,info}=await sharp(fileURLToPath(key)).ensureAlpha().raw().toBuffer({resolveWithObject:true});job.t.image={data:new Uint8Array(data),width:info.width,height:info.height};job.t.flipY=true;job.t.needsUpdate=true;job.ok(job.t);await tick();}};}
const caption=()=>({hidden:true,textContent:'',dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},removeAttribute(k){delete this.attrs[k]}});
function fixture(software){const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,760/522,.00005,18000),root=new T.Group(),deck=new T.Group(),loader=controlledLoader();scene.add(camera,root);const v=createSpaceView({scene,camera,software,bodyIds:['mars','saturn','sol','ross128'],lookup,loadDefaults:false,streamingAssets:true,textureLoader:loader,fetchImpl:async()=>{throw Error('isolated catalogue fixture');}});const host={dataset:{stationViewContact:'mars'}},w={m:mission,settings:{camera:'third-person'},stage:{host},activeAstra:()=>true,_carrierView:{deck},_astraPilotVisual:{root},_stationSkyViews:new Map([[scene,v]]),activeScene:()=>scene,camera};const c=caption(),update=(now,id)=>{camera.lookAt(normal(id));camera.updateMatrixWorld(true);v.update({observerKm:observer,unixMs:epoch,assetNowMs:now,selectedBodyId:id,assetViewport:{width:760,height:522},starVisibility:0});syncAstraSkySourceCaption(w,c);};return{v,w,c,update,loader};}
for(const software of [true,false])test('actual '+(software?'CPU':'GPU uniforms')+' source map readiness follows camera, partial rings, retry, restore and honest reconstruction',async()=>{
 const {v,w,c,update,loader}=fixture(software),nav=JSON.stringify(f),owner=JSON.stringify(mission.vehicleControl);
 const globe=id=>v.group.children.find(o=>o.name.startsWith(id+' / CPU orbital view'))?.userData.globe;
 try{
  update(0,'mars');assert.equal(c.dataset.sourceState,'waiting');assert.match(c.textContent,/Mars.*Awaiting source texture.*colour-only disk/);
  await v.setPlanetAssets(specs);await v.setPlanetAssets({sol:{map:solarMap}});update(100,'mars');assert.equal(c.dataset.sourceState,'loading');assert.match(c.textContent,/Mars.*Source texture loading.*colour-only disk/);assert.equal(v.sourceReadiness('mars').state,'loading');
  await loader.finish(specs.mars.map);update(200,'mars');assert.equal(v.sourceReadiness('mars').state,'ready');assert(c.hidden);assert.equal(c.dataset.sourceState,undefined);
  const marsSource=v.group.children.find(x=>x.name==='Mars / real angular disk').material.uniforms;assert.equal(marsSource.uMap.value.image.width,2048);assert.equal(marsSource.uMarsMdimSourceUV.value,1);if(software)assert.equal(globe('Mars').material.map,marsSource.uMap.value);
  // Only two jobs/normal demand; complete other unrelated requests before the target is selected.
  for(const key of [...loader.jobs.keys()])await loader.finish(key);
  assert(frameStationSkyContact(w,'saturn',epoch));update(300,'saturn');assert.equal(c.dataset.sourceContact,'saturn');assert.equal(c.dataset.sourceState,'loading');assert.match(c.textContent,/Saturn.*colour-only disk/);assert(toggleStationOpticalView(w,epoch));syncAstraSkySourceCaption(w,c);assert.match(c.textContent,/OPTICS · Saturn.*true angular diameter.*Source texture loading/);assert(!c.textContent.includes('texture loaded'));
  await loader.finish(specs.saturn.map);update(400,'saturn');assert.equal(c.dataset.sourceState,'partial');assert.match(c.textContent,/Globe texture loaded · ring loading/);assert.match(c.attrs.title,/ring texture not resident yet/);
  await loader.finish(specs.saturn.ringMap,true);update(500,'saturn');assert.equal(c.dataset.sourceState,'partial');assert.match(c.textContent,/ring retry pending/);const oldRequests=loader.requests.filter(x=>x===specs.saturn.ringMap).length;update(600,'saturn');assert.equal(loader.requests.filter(x=>x===specs.saturn.ringMap).length,oldRequests);
  update(16000,'saturn');assert.match(c.textContent,/ring loading/);await loader.finish(specs.saturn.ringMap);update(16100,'saturn');assert.equal(c.dataset.sourceState,'ready');assert.match(c.attrs.title,/PIA11142 historical radial ring/);assert.match(c.textContent,/Source texture loaded · not live imagery/);
  const u=v.group.children.find(x=>x.name==='Saturn / real angular disk').material.uniforms;assert.equal(u.uHasMap.value,1);assert.equal(u.uHasRingMap.value,1);assert.equal(u.uRingMap.value.image.width,4096);
  clearStationOpticalView(w);syncAstraSkySourceCaption(w,c);assert(c.hidden);
  // Explicit Sun does not inherit a Mars or Saturn success. Retire the
  // independent source leases, then genuinely fail/retry the selected URL.
  for(const key of [...loader.jobs.keys()])await loader.finish(key);v.releaseStreamTextures();await tick();
  assert(frameStationSkyContact(w,'sol',epoch));w.stage.host.dataset.stationViewContact='sol';update(16200,'sol');assert(toggleStationOpticalView(w,epoch));syncAstraSkySourceCaption(w,c);
  assert(loader.jobs.has(solarMap));assert.equal(c.dataset.sourceState,'loading');await loader.finish(solarMap,true);update(16300,'sol');assert.equal(c.dataset.sourceState,'retry');assert.match(c.textContent,/Texture unavailable · retry pending · colour-only disk/);update(32000,'sol');await loader.finish(solarMap);update(32100,'sol');
  assert.equal(c.dataset.sourceContact,'sol');assert.equal(c.dataset.sourceState,'ready');
  assert(frameStationSkyContact(w,'ross128',epoch));w.stage.host.dataset.stationViewContact='ross128';update(32200,'ross128');assert(toggleStationOpticalView(w,epoch));syncAstraSkySourceCaption(w,c);assert.equal(c.dataset.sourceState,'representative');assert.match(c.textContent,/Representative view · not live imagery/);assert.match(c.attrs.title,/no resolved surface image/);
  w.overlay='map';syncAstraSkySourceCaption(w,c);assert(c.hidden);assert.equal(c.dataset.sourceContact,undefined);w.overlay=null;clearStationOpticalView(w);w.settings.camera='first-person';syncAstraSkySourceCaption(w,c);assert(c.hidden);w.settings.camera='third-person';w._stationExteriorTracking=false;syncAstraSkySourceCaption(w,c);assert(c.hidden);
  assert.equal(JSON.stringify(f),nav);assert.equal(JSON.stringify(mission.vehicleControl),owner);
  console.log('PASS actual source register, Mars fallback→MDIM, Saturn cloud/ring partial→retry→ready, Sun selection, representative star, no route/owner changes',software?'CPU':'GPU uniforms');
 }finally{for(const key of [...loader.jobs.keys()])await loader.finish(key);v.dispose();}
});
