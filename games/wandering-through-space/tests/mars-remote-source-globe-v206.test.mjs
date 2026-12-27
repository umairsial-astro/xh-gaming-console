import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {ensureSurface,terrainHeight,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';
import {beginManualSpace,stepManualSpace,restoreManualSpace,MANUAL} from '../src/manual-space-state-v124.mjs';
import {manualStatus} from '../src/manual-space-state-v127.mjs';
import {syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {activateGroundFrame,activeGroundCoordinates,groundTangent} from '../src/mars-ground-frame-v134.mjs';
import {radialFromGeo,geoFromRadial,geodesicChartXY,geodesicCoordinates,basisFor} from '../src/mars-geodesic-flight-v133.mjs';
import {createMola16Store,mola16SourceRevision,activeMola16Elevation,activeMola16Coverage,activeMola16Keys,MOLA16} from '../src/mars-mola16-v144.mjs';
import {globalMolaElevation} from '../src/mars-global-mola4-v132.mjs';
import {GALE_SITE} from '../src/gale-measured-terrain-v118.mjs';
import {orbitalElevation,makeContinuityGlobe,SITE,manualPlanetFrame} from '../src/mars-geo-continuity-v124.mjs';
import {makeLocalOrbitView,releaseLocalOrbit} from '../src/local-space-art-v105.mjs';
import {frameManualSpace,releaseManualPreview} from '../src/manual-space-art-v124.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {initializeEnvironment} from '../src/environment-mars-v119.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {paintSky} from '../src/render-stage-v051.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas'),W=480,H=330,settings={...DEFAULT_SETTINGS,camera:'third-person',quality:'low'},opts={terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true};
const fetchLocal=async u=>{if(!String(u).startsWith('file:'))return new Response('',{status:404});try{return new Response(await fs.readFile(new URL(u)));}catch{return new Response('',{status:404});}};
const sourceAt=(lat,lon)=>activeMola16Elevation(lat,lon,globalMolaElevation(lat,lon));
function mission(lat,lon,agl){
 activateGroundFrame(null);const m=makeMission();ensureSurface(m);const f=m.surface.flight;Object.assign(f,{piloting:true,x:0,z:0,altitudeM:170,heading:0,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[0,terrainHeight(0,0)+170,0];assert(beginManualSpace(m,{...opts,cameraMode:'third-person'}).ok);
 // Construct a disposable valid remote canonical starting fixture; no claim
 // of travelling Gale→remote within this test. Actual controller below moves.
 const radial=radialFromGeo(lat,lon),east=radialFromGeo(0,lon+.001).sub(radialFromGeo(0,lon-.001));east.addScaledVector(radial,-east.dot(radial)).normalize();
 const q=m.manualSpace,a=m.spaceTravel.anchor;q.geodesic={version:1,radial:radial.toArray(),east:east.toArray()};const xy=geodesicChartXY(q.geodesic);q.positionM=[xy[0]-a.x,sourceAt(lat,lon)-GALE_SITE.datumElevationM-a.sourceGroundM+agl,xy[1]-a.z];m.spaceTravel.altitudeM=q.positionM[1];restoreManualSpace(m);assert.equal(syncVehicleOwner(m).owner,'surveyor');return m;
}
function renderScene(scene,camera){const c=createCanvas(W,H),ctx=c.getContext('2d');paintSky(ctx,W,H,camera,scene.userData.sky);const im=ctx.getImageData(0,0,W,H),raster=new SoftwareRaster();raster.draw(scene,camera,im,W,H);ctx.putImageData(im,0,0);return {pixels:Uint8ClampedArray.from(im.data),png:c.toBuffer('image/png')};}
async function viewFor(m,{landscape=false}={}){
 const old={Image:globalThis.Image,fetch:globalThis.fetch,loader:T.TextureLoader.prototype.load};
 const pending=new Set(),requests=[];globalThis.Image=class{};globalThis.fetch=async u=>{requests.push(String(u));return fetchLocal(u);};
 T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.Texture();requests.push(String(url));const task=Promise.resolve().then(async()=>{const b=String(url).startsWith('data:')?Buffer.from(String(url).slice(String(url).indexOf(',')+1),'base64'):await fs.readFile(new URL(url));const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.flipY=true;t.needsUpdate=true;ok(t);}).catch(e=>fail?.(e)).finally(()=>pending.delete(task));pending.add(task);return t;};
 const view=makeLocalOrbitView({software:true,quality:'low'}),camera=new T.PerspectiveCamera(69,W/H,.00005,18000),scene=new T.Scene();initializeEnvironment(scene,null);const ground=new T.Group();scene.add(ground);
 const land=landscape?buildLandscape(scene,'low',true,{deferUntilGround:true,sourceGround:ground}):null;
 function frame(){const q=manualStatus(m);if(land&&q.mappedLocation?.remoteGroundReady&&q.groundClearanceM<1000)land.updateLOD(q.mappedLocation.x,q.mappedLocation.z,q.groundClearanceM);assert(frameManualSpace(view,m,camera,settings,true,ground,[],land?.horizon));return q;}
 async function settle(){for(let n=0;n<12;n++){await Promise.allSettled([...pending]);await new Promise(r=>setImmediate(r));if(!pending.size)break;}}
 return{view,camera,land,scene,frame,settle,requests,dispose(){releaseManualPreview(view);releaseLocalOrbit(view,camera);land?.dispose();globalThis.Image=old.Image;globalThis.fetch=old.fetch;T.TextureLoader.prototype.load=old.loader;}};
}
const ray=new T.Raycaster(),DOWN=new T.Vector3(0,-1,0);
function radialClearance(view){view.world.updateMatrixWorld(true);ray.set(new T.Vector3(),DOWN);const hit=ray.intersectObject(view.world,false)[0];assert(hit,'actual source planet surface invisible directly below game observer');return hit.distance*1000;}
function visualElevation(g,lat,lon){const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld(true);ray.set(new T.Vector3(),radialFromGeo(lat,lon));const hit=ray.intersectObject(mesh,false)[0];mesh.material.dispose();assert(hit);return hit.distance/100*SITE.planetRadius-SITE.planetRadius;}
function step(m,input,n){let moved=0;for(let i=0;i<n;i++){const q=manualStatus(m);const r=stepManualSpace(m,input,1/60,opts);assert.equal(syncVehicleOwner(m).owner,'surveyor');if(r==='surface-returned')return r;const a=manualStatus(m);assert(a);if(q.globalFlight&&a.globalFlight){const g0=q.mappedLocation.coordinates,g1=a.mappedLocation.coordinates,d=radialFromGeo(g0.latitudeDeg,g0.longitudeDeg).angleTo(radialFromGeo(g1.latitudeDeg,g1.longitudeDeg))*3396190;assert(d<25,'unexpected game coordinate jump');moved+=d;}}return moved;}
test('actual remote Olympus-region source globe same as existing canonical MOLA game ground before/after verified source residency and manual descent',async()=>{
 const lat=18,lon=-134,m=mission(lat,lon,30000),original=JSON.stringify(m.spaceTravel.anchor),p=m.manualSpace.positionM.slice(),f=await viewFor(m,{landscape:true}),store=createMola16Store({fetchImpl:fetchLocal});
 try{let q=f.frame(),g=f.view.world.geometry,rayM=radialClearance(f.view);assert(Math.abs(rayM-q.groundClearanceM)<1);assert.equal(g.userData.focusSourcePostingM,14818.67);assert(g.index.count/3<60000);assert(Math.abs(orbitalElevation(null,lat,lon)-globalMolaElevation(lat,lon))<1e-4);assert.deepEqual(m.manualSpace.positionM,p);const before=g;
  const candidate=await store.prepareKeys(['4:3']);assert(candidate.ok);const commit=store.commit(candidate,{terrainInactive:true});assert(commit.ok);assert(activeMola16Coverage(lat,lon).weight>.999);assert.deepEqual(activeMola16Keys(),['4:3']);
  q=f.frame();g=f.view.world.geometry;assert(g!==before,'source revision must rebuild once');assert.equal(g.userData.focusSourcePostingM,3705);assert.equal(g.userData.sourceRevision,mola16SourceRevision());assert(Math.abs(radialClearance(f.view)-q.groundClearanceM)<1);assert.deepEqual(m.manualSpace.positionM,p);assert.equal(JSON.stringify(m.spaceTravel.anchor),original);
  await f.settle();q=f.frame();assert(f.view.world.geometry===g,'source optical callback must not replace focused geometry');assert(f.view.world.material.map);assert(!f.requests.some(x=>x.endsWith('/Mars-height.png')));assert.equal(f.land.tiles.size,0,'remote source terrain still dormant above descent gate');
  const sourceA=globalMolaElevation(lat,lon),sourceB=sourceAt(lat,lon);assert(Math.abs(sourceA-sourceB)>1);console.log('actual Olympus-region source baseline MOLA4 / resident verified MOLA16 m',sourceA,sourceB,'clearance source ray',radialClearance(f.view),'game',q.groundClearanceM,'triangles',g.index.count/3);
  // Actual S+Shift game descent from existing high-altitude remote fixture.
  let count=0;while(manualStatus(m).groundClearanceM>2000&&count++<10000)step(m,{forward:-1,sprint:true},1);assert(count<10000);q=f.frame();assert(q.groundClearanceM>1900&&q.groundClearanceM<=2000);assert(Math.abs(radialClearance(f.view)-q.groundClearanceM)<1);assert(f.view.world.geometry===g,'stable remote source focus');assert.equal(f.land.tiles.size,0);assert(q.globalFlight);
  const im=renderScene(f.view.scene,f.camera);if(process.env.WTS_REMOTE_QA_DIR)await fs.writeFile(process.env.WTS_REMOTE_QA_DIR+'/candidate-olympus.png',im.png);
  // Actual source handoff still uses its verified resident source. No forced
  // preview/camera/owner change while manually holding S.
  let steps=0,last=q,streamed=false;while(m.manualSpace&&steps++<8000){const before=manualStatus(m),e=step(m,{forward:-1},1);if(e==='surface-returned'){last=before;break;}if(steps%120===0){last=f.frame();if(last.mappedLocation.remoteGroundReady){assert(f.land.tiles.size>0);streamed=true;assert(Math.abs(radialClearance(f.view)-last.groundClearanceM)<1);}}}
  assert(!m.manualSpace&&!m.spaceTravel&&streamed);const pos=m.surface.flight,geo=activeGroundCoordinates(pos.x,pos.z);assert.equal(syncVehicleOwner(m).owner,'surveyor');assert(pos.piloting&&pos.altitudeM>169&&pos.altitudeM<=170);assert(radialFromGeo(lat,lon).distanceTo(radialFromGeo(geo.latitudeDeg,geo.longitudeDeg))*3396190<.1);assert(Math.abs(m.player.positionM[1]-terrainHeight(pos.x,pos.z)-pos.altitudeM)<1e-7);console.log('actual remote manual source descent',count+steps,'steps',geo,'local altitude',pos.altitudeM,'owner Surveyor; source streamed');
 }finally{f.dispose();activateGroundFrame(null);store.dispose({terrainInactive:true});}
});
test('actual canonical dateline motion and pole source geometry, bounded remote focus and no spherical coordinate discontinuity',async()=>{
 const store=createMola16Store({fetchImpl:fetchLocal});try{const c=await store.prepareKeys(['0:0','0:23']);assert(c.ok);assert(store.commit(c,{terrainInactive:true}).ok);
 const m=mission(80,179.999,2500),f=await viewFor(m);try{let q=f.frame(),geom=f.view.world.geometry;assert(Math.abs(radialClearance(f.view)-q.groundClearanceM)<1);m.manualSpace.heading=Math.PI/2;const dist=step(m,{jump:true},110);q=f.frame();assert(dist>150);assert(q.mappedLocation.coordinates.longitudeDeg< -179.9);assert(f.view.world.geometry===geom,'date line should not invalidate stable focus');assert(Math.abs(radialClearance(f.view)-q.groundClearanceM)<80);assert.equal(syncVehicleOwner(m).owner,'surveyor');console.log('actual date-line movement',dist,'m',q.mappedLocation.coordinates,'source ray-vs-ground m',radialClearance(f.view)-q.groundClearanceM);
 }finally{f.dispose();}
 for(const [lat,lon] of [[89.999,179.95],[-89.999,-120.5],[90,179.9],[-90,-17.5]]){const g=makeContinuityGlobe(null,{software:true,remoteFocus:{latitudeDeg:lat,longitudeDeg:lon}});assert(g.index.count/3<60000);assert(g.attributes.position.array.every(Number.isFinite));assert(Math.abs(visualElevation(g,lat,lon)-sourceAt(lat,lon))<1);g.dispose();}
 console.log('actual polar source mean/cap rendered without forced zero elevation, verified resident north and embedded coarse south source');
 }finally{activateGroundFrame(null);store.dispose({terrainInactive:true});}
});
