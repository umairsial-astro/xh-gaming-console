import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {deployPlanetSurface,framePlanetSurface,lookPlanetSurface,sampleSurfaceWeather,usePlanetSurface,closePlanetSurface} from '../src/planet-surface-v168.mjs';
import {MERCURY_SOLAR_REFERENCE,attachMercurySolarDisk} from '../src/mercury-vacuum-sun-v245.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {engage,validFlight} from '../src/navigation-flight-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {isAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {paintMarsSky} from '../src/mars-sky-raster-v135.mjs';
import {RenderStage} from '../src/render-stage-continuity-v124.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const W=480,H=330,hash=a=>createHash('sha256').update(a).digest('hex'),lookup=id=>BODIES.find(x=>x.id===id),near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e,a+' != '+b);
const pixelDiff=(a,b)=>{let n=0,r=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){n++;r=Math.max(r,Math.hypot(i/4%W+.5-W/2,Math.floor(i/4/W)+.5-H/2));}return {n,r};};
test('actual registered Mercury survey uses a depth-correct source angular Sun and no fictitious atmospheric halo',async()=>{
 const oldLoad=T.TextureLoader.prototype.load,oldDoc=globalThis.document,oldFetch=globalThis.fetch,oldDate=Date.now;
 const weatherEl={textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}};
 globalThis.fetch=fetchLocal;globalThis.document={hidden:false,getElementById:id=>id==='weather-reading'?weatherEl:null,createElement:()=>createCanvas(1,1)};
 Date.now=()=>Date.parse('2026-12-28T15:00:00Z');
 T.TextureLoader.prototype.load=function(url,ok,_progress,fail){const t=new T.Texture();fetchLocal(url).then(r=>{if(!r.ok)throw Error('source absent');return r.blob();}).then(createImageBitmap).then(image=>{t.image=image;t.needsUpdate=true;ok(t);}).catch(fail);return t;};
 const m=makeMission(new Date(Date.now()).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);const f=stationFlight(m),root=new T.Scene(),camera=new T.PerspectiveCamera(69,W/H,.08,1000),notices=[];
 const w={m,activeAstra:()=>isAstraPilot(m),root:{hidden:false},scene:root,camera,settings:{...DEFAULT_SETTINGS,quality:'low'},software:true,disposed:false,overlay:null,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){},onNotice(x){notices.push(x);}};root.add(camera);
 try{
  assert(engage(f,lookup('mercury'),gameBodyCenter(f,'mercury'),{speed:100000,warp:100000000}));for(let i=0;i<10000&&f.route;i++){advanceCourse(w,{},.05);assert(validFlight(f,lookup));}
  assert.equal(f.lock,'mercury');assert.equal(f.phase,'Station keeping');const frozen=JSON.stringify(m);
  assert(await deployPlanetSurface(w,'mercury'),notices.at(-1));const v=w.planetSurface,disk=v.mercurySolarDisk.mesh;
  assert(v.field.measuredSourceValidated);assert.match(v.field.sourceLabel,/NASA MESSENGER\/PDS/);assert.equal(v.weather.pressurePa,0);assert.equal(v.weather.atmosphericScattering,0);assert.equal(v.weather.windMps,0);assert.equal(v.scene.fog,null);assert.equal(v.scene.userData.sky.vacuum,true);assert.match(weatherEl.attrs.title,/mean-distance angular diameter/);
  assert.equal(disk.userData.solarReference,MERCURY_SOLAR_REFERENCE);assert.equal(MERCURY_SOLAR_REFERENCE.radiusKm,695700);assert.equal(MERCURY_SOLAR_REFERENCE.meanDistanceKm,57909000);near(MERCURY_SOLAR_REFERENCE.angularRadiusRad,Math.asin(695700/57909000));
  const samples=v.field.start,point=v.position.clone(),floor=v.field.heightAt(point.x,point.z);let terrainMesh;v.root.traverse(o=>{if(!terrainMesh&&o.isMesh&&o.material?.map)terrainMesh=o;});assert(terrainMesh);
  const geom=terrainMesh.geometry,map=terrainMesh.material.map,gridHash=hash(Buffer.from(geom.attributes.position.array.buffer)),mapHash=hash(map.image.data);
  const aim=(direction=v.sunDirection)=>{const yaw=Math.atan2(-direction.x,-direction.z),pitch=Math.asin(direction.y);lookPlanetSurface(w,-(yaw-v.yaw)/(.0024*w.settings.sensitivity),-(pitch-v.pitch)/(.0024*w.settings.sensitivity));framePlanetSurface(w);v.scene.updateMatrixWorld(true);};
  const canvas=createCanvas(W,H),stage={canvas,ctx:canvas.getContext('2d'),host:{dataset:{}}},render=()=>{RenderStage.prototype.cpuDraw.call(stage,v.scene,camera);return new Uint8ClampedArray(stage.ctx.getImageData(0,0,W,H).data);};
  aim();assert(camera.getWorldDirection(new T.Vector3()).dot(v.sunDirection)>.99999);assert(disk.visible);
  near(Math.atan(disk.scale.x/disk.position.distanceTo(camera.position)),MERCURY_SOLAR_REFERENCE.angularRadiusRad,1e-10);
  // Actual prior generic painter from this source scene (the old CPU path
  // had no vacuum marker); quantify nonphysical warm halo independently.
  const legacyCtx=createCanvas(W,H).getContext('2d');paintMarsSky(legacyCtx,W,H,camera,{...v.scene.userData.sky,vacuum:false});const legacy=legacyCtx.getImageData(0,0,W,H).data;let halo=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(Math.hypot(x+.5-W/2,y+.5-H/2)>4&&Math.max(legacy[i],legacy[i+1],legacy[i+2])>2)halo++;}
  assert(halo>2000);
  const actual=render(),depth=Float32Array.from(stage.raster.buffer.depth),receiver=Uint8Array.from(stage.raster.buffer.receivers);disk.visible=false;const hidden=render(),delta=pixelDiff(actual,hidden);
  const expectedPx=H*.5/Math.tan(camera.fov*Math.PI/360)*Math.tan(MERCURY_SOLAR_REFERENCE.angularRadiusRad);
  assert(delta.n>=10&&delta.n<=40);assert(delta.r<expectedPx+1);assert.deepEqual(stage.raster.buffer.depth,depth);assert.deepEqual(stage.raster.buffer.receivers,receiver);
  // Day sky has no glow: the actual complete native render's central
  // sky annulus is exactly black beyond the small real angular disk.
  for(let y=H/2-27;y<H/2+27;y++)for(let x=W/2-27;x<W/2+27;x++){if(Math.hypot(x+.5-W/2,y+.5-H/2)<4)continue;const i=(y*W+x)*4;assert.equal(actual[i]|actual[i+1]|actual[i+2],0);}
  console.log('actual legacy halo pixels outside 4px',halo,'new native disk changed pixels',delta.n,'radius px',delta.r,'expected',expectedPx,'angular diameter deg',MERCURY_SOLAR_REFERENCE.angularRadiusRad*360/Math.PI);
  // Representative sunrise sample at this exact source site. Test elapsed
  // phase selection is controlled native QA, not a current observed ephemeris.
  const phaseAt=hour=>{v.elapsed=((hour-10.5+24)%24)/24*v.clock.solarDaySeconds;sampleSurfaceWeather(v);aim();};
  phaseAt(6.03);assert(disk.visible);assert(disk.geometry.drawRange.count<48*3-6);
  const pos=disk.geometry.attributes.position,world=new T.Vector3();for(let i=0;i<disk.geometry.drawRange.count;i++){world.fromBufferAttribute(pos,i).applyMatrix4(disk.matrixWorld);assert(world.y>=camera.position.y-1e-3,'disk above representative horizon only');}
  const hit=new T.Raycaster(camera.position,v.sunDirection,.08,camera.far*.9).intersectObject(v.root,true)[0];assert(hit&&hit.distance<100);
  const occluded=render();disk.visible=false;const occludedNoDisk=render();assert.deepEqual(occluded,occludedNoDisk,'actual measured source hill occludes disk');
  phaseAt(22.5);assert(v.sunDirection.y<0);assert(!disk.visible);assert.equal(v.sun.intensity,0);assert.equal(v.weather.pressurePa,0);
  assert.equal(terrainMesh.geometry,geom);assert.equal(terrainMesh.material.map,map);assert.equal(hash(Buffer.from(geom.attributes.position.array.buffer)),gridHash);assert.equal(hash(map.image.data),mapHash);assert.deepEqual(v.position,point);assert.equal(v.field.heightAt(point.x,point.z),floor);assert.equal(v.field.start,samples);
  let disposedGeometry=0,disposedMaterial=0;disk.geometry.addEventListener('dispose',()=>disposedGeometry++);disk.material.addEventListener('dispose',()=>disposedMaterial++);
  assert(usePlanetSurface(w));assert.equal(JSON.stringify(m),frozen);assert.equal(disposedGeometry,1);assert.equal(disposedMaterial,1);
  // Same real high source survey's native GPU-scene contract; this is
  // not a hardware WebGL draw claim. The visual disk is no shader or UI.
  w.software=false;w.settings.quality='high';assert(await deployPlanetSurface(w,'mercury'),notices.at(-1));const high=w.planetSurface,h=high.mercurySolarDisk.mesh;assert(high.field.measuredSourceValidated);assert.equal(high.scene.userData.sky.vacuum,true);
  assert(h.isMesh&&h.material.isMeshBasicMaterial);assert.equal(h.material.depthTest,true);assert.equal(h.material.depthWrite,false);assert.equal(h.material.fog,false);assert.equal(h.material.toneMapped,false);assert.equal(h.userData.solarReference,MERCURY_SOLAR_REFERENCE);
  const d=high.sunDirection;lookPlanetSurface(w,-(Math.atan2(-d.x,-d.z)-high.yaw)/.0024,-(Math.asin(d.y)-high.pitch)/.0024);framePlanetSurface(w);near(Math.atan(h.scale.x/h.position.distanceTo(camera.position)),MERCURY_SOLAR_REFERENCE.angularRadiusRad,1e-10);assert(h.visible);assert(usePlanetSurface(w));assert.equal(JSON.stringify(m),frozen);
  const other={id:'earth',scene:new T.Scene()};other.scene.userData.sky={};assert.equal(attachMercurySolarDisk(other),false);assert.equal(other.scene.userData.sky.vacuum,undefined);assert(!other.mercurySolarDisk);
  console.log('actual source hill hit',hit.distance,'m; no pixel through measured terrain, night hidden, high native scene geometry contract and disposal passed.');
 }finally{closePlanetSurface(w,true);T.TextureLoader.prototype.load=oldLoad;globalThis.document=oldDoc;globalThis.fetch=oldFetch;Date.now=oldDate;}
});
