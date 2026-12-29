import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {ensureSurface,terrainHeight,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';
import {beginManualSpace,stepManualSpace,MANUAL} from '../src/manual-space-state-v124.mjs';
import {manualStatus} from '../src/manual-space-state-v127.mjs';
import {syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {activateGroundFrame} from '../src/mars-ground-frame-v134.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {playableCoverageAt} from '../src/gale-wide-height-v126.mjs';
import {makeLocalOrbitView,releaseLocalOrbit} from '../src/local-space-art-v105.mjs';
import {frameManualSpace,releaseManualPreview} from '../src/manual-space-art-v124.mjs';
import {groundHandoffOpacity,frameLocalGroundHandoff,releaseLocalGroundHandoff} from '../src/mars-local-handoff-v124.mjs';
import {handoffViewMetres} from '../src/mars-handoff-clip-v146.mjs';
import {initializeEnvironment,updateEnvironment} from '../src/environment-mars-v119.mjs';
import {applyWeather} from '../src/weather-art-mars-v135.mjs';
import {conditionsAt} from '../src/atmosphere-survival-mars-v119.mjs';
import {marsSolarContext} from '../src/mars-solar-context-v147.mjs';
import {manualWeatherFog} from '../src/mars-manual-weather-v146.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {paintSky} from '../src/render-stage-v051.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas');
const W=480,H=330,settings={...DEFAULT_SETTINGS,camera:'third-person',quality:'low'};
const opts={terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true};
const sourceCTX=new URL('../assets/mars-continuity/gale-ctx-regional.webp',import.meta.url),sourceMDIM=new URL('../assets/mars-globe/Mars-MDIM21-low.webp',import.meta.url),sourceLocal=new URL('../assets/mars-continuity/gale-local-ortho-feather.webp',import.meta.url);
const hashGit=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');assert.equal(hashGit(await fs.readFile(sourceLocal)),'fe2978fc2cc63a7cd116bda06a5815a3c3792e27');assert.equal(hashGit(await fs.readFile(sourceCTX)),'066c4c112ea2adca2893da3923c79b6c25ac13a6');assert.equal(hashGit(await fs.readFile(sourceMDIM)),'70d1bfad975078d58076ae83b82b4febd0227571');
function mission(){activateGroundFrame(null);const m=makeMission();ensureSurface(m);const f=m.surface.flight;Object.assign(f,{piloting:true,x:-110,z:-190,altitudeM:170,heading:0,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[f.x,terrainHeight(f.x,f.z)+170,f.z];assert(beginManualSpace(m,{...opts,cameraMode:'third-person'}).ok);assert.equal(syncVehicleOwner(m).owner,'surveyor');return m;}
const local=m=>manualStatus(m).mappedLocation;
const ticks=(m,input,n)=>{for(let i=0;i<n;i++){const before=manualStatus(m);const ev=stepManualSpace(m,input,1/60,opts);assert.equal(syncVehicleOwner(m).owner,'surveyor');if(ev==='surface-returned')return ev;const after=manualStatus(m);assert(after);const distance=Math.hypot(...after.positionM.map((x,j)=>x-before.positionM[j]));assert(distance<5,'game source pose discontinuity');}return null;};
function cloneFor(view,source){const p=view.manualPreview.handoff.terrainPairs.find(p=>p.source===source);assert(p);return p.copy;}
function render(scene,camera,raster=new SoftwareRaster()){const c=createCanvas(W,H),ctx=c.getContext('2d');paintSky(ctx,W,H,camera,scene.userData.sky);const im=ctx.getImageData(0,0,W,H);raster.draw(scene,camera,im,W,H);ctx.putImageData(im,0,0);return {pixels:Uint8ClampedArray.from(im.data),depth:Float32Array.from(raster.buffer.depth),png:c.toBuffer('image/png')};}
function changed(a,b){let n=0,sum=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++){const x=Math.abs(a[i+k]-b[i+k]);d+=x;sum+=x;max=Math.max(max,x);}if(d)n++;}return {count:n,mean:sum/(a.length/4*3),max};}
async function fixture(){
 const prior={Image:globalThis.Image,fetch:globalThis.fetch,load:T.TextureLoader.prototype.load};
 const pending=new Set(),held=[],seen=new Map();let readyCTX=false;
 globalThis.Image=class{};globalThis.fetch=async (url,...args)=>{if(String(url).startsWith('file:'))try{return new Response(await fs.readFile(new URL(url)));}catch{return new Response('',{status:404});}return prior.fetch(url,...args);};
 T.TextureLoader.prototype.load=function(url,ok,progress,fail){const texture=new T.Texture();const task=Promise.resolve().then(async()=>{let bytes;if(String(url).startsWith('data:'))bytes=Buffer.from(String(url).slice(String(url).indexOf(',')+1),'base64');else bytes=await fs.readFile(new URL(url));const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});texture.image={data:new Uint8Array(data),width:info.width,height:info.height};texture.flipY=true;texture.needsUpdate=true;seen.set(String(url),texture);if(String(url)===sourceCTX.href&&!readyCTX){held.push(()=>ok(texture));return;}ok(texture);}).catch(e=>fail?.(e)).finally(()=>pending.delete(task));pending.add(task);return texture;};
 const m=mission(),scene=new T.Scene(),camera=new T.PerspectiveCamera(69,W/H,.00005,18000),view=makeLocalOrbitView({software:true,quality:'low'});initializeEnvironment(scene,null);const land=buildLandscape(scene,'low',true,{registeredStoryOptics:true});
 const orig=JSON.stringify(m.spaceTravel.anchor);const frame=()=>{const q=manualStatus(m);assert(q&&q.mappedLocation);land.updateLOD(q.mappedLocation.x,q.mappedLocation.z,q.groundClearanceM);assert(frameManualSpace(view,m,camera,settings,true,land.ground,[],land.horizon));return q;};
 const settle=async()=>{for(let i=0;i<12;i++){await Promise.allSettled([...pending]);await new Promise(r=>setImmediate(r));if(!pending.size)break;}};
 return {m,scene,camera,view,land,orig,frame,settle,seen,held,releaseCTX(){readyCTX=true;while(held.length)held.shift()();},dispose(){releaseManualPreview(view);releaseLocalOrbit(view,camera);land.dispose();globalThis.Image=prior.Image;globalThis.fetch=prior.fetch;T.TextureLoader.prototype.load=prior.load;}};
}
test('actual original Surveyor manual mapped Gale climb/descent, current borrowed source optical and horizon weather stay coherent',async()=>{
 const f=await fixture();try{
  const {m,land,view,camera}=f;
  // Actual accepted manual game W / forward cruise / S steps, not relocation.
  let n=0;while(manualStatus(m).groundClearanceM<430&&n++<3000)ticks(m,{forward:1},1);assert(n<3000);
  ticks(m,{jump:true},90);ticks(m,{},60);let q=f.frame();assert(q.groundClearanceM>430&&q.groundClearanceM<680);assert(playableCoverageAt(q.mappedLocation.x,q.mappedLocation.z).playable);assert(Math.max(Math.abs(q.mappedLocation.x),Math.abs(q.mappedLocation.z))<450);assert.equal(JSON.stringify(m.spaceTravel.anchor),f.orig);
  await f.settle();assert(f.held.length>=1,'actual pending CTX source callback');q=f.frame();
  const localTile=[...land.tiles.values()].find(t=>t.root.geometry.attributes.galeStoryXZ);assert(localTile);assert(localTile.root.material.userData.galeStoryOptics);const localCopy=cloneFor(view,localTile.root);assert.equal(localCopy.geometry,localTile.root.geometry);assert.equal(localCopy.material.userData.galeStoryOptics,localTile.root.material.userData.galeStoryOptics);const src=[...land.tiles.values()].find(t=>t.mapped==='ctx').root,oldCopy=cloneFor(view,src),oldMat=oldCopy.material;assert(src.material.userData.receiverTerrain);assert(!src.material.terrainCliffMap||src.material.terrainCliffMap!==f.seen.get(sourceCTX.href));
  f.releaseCTX();await f.settle();q=f.frame();const copy=cloneFor(view,src);assert.equal(copy.geometry,src.geometry);assert.notEqual(copy.material,oldMat);assert.equal(copy.material.userData.secondaryTerrainMap,src.material.userData.secondaryTerrainMap);assert(src.material.terrainCliffMap);assert.deepEqual(src.material.terrainCliffMap.image.data,f.seen.get(sourceCTX.href).image.data);assert(view.world.material.map&&f.seen.has(sourceMDIM.href));
  // Direct actual native shader hooks preserved after asynchronous source load.
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};copy.material.onBeforeCompile(shader,{});assert(shader.uniforms.terrainCliffMap);assert(shader.uniforms.marsHandoffDepthM);assert.match(shader.fragmentShader,/vViewPosition.z,0.0\)\*marsHandoffDepthM/);
  copy.onBeforeRender(null,null,camera,null,copy.material);assert(Math.abs(shader.uniforms.marsHandoffDepthM.value-1000)<1e-9);
  const holder=new T.Group(),scaled=new T.PerspectiveCamera(69,W/H,.05,18000000);holder.scale.setScalar(.001);holder.add(scaled);holder.updateMatrixWorld(true);copy.onBeforeRender(null,null,scaled,null,copy.material);assert(Math.abs(shader.uniforms.marsHandoffDepthM.value-1)<1e-12);
  // The same actual native game observer/camera ray in two render scales:
  // TPP scene km and cockpit metres. Original geometry and source image
  // must not change colour merely because of the view coordinate scale.
  scaled.fov=camera.fov;scaled.aspect=camera.aspect;scaled.near=camera.near*1000;scaled.far=camera.far*1000;scaled.position.copy(camera.getWorldPosition(new T.Vector3())).multiplyScalar(1000);scaled.quaternion.copy(camera.getWorldQuaternion(new T.Quaternion()));scaled.updateProjectionMatrix();holder.updateMatrixWorld(true);
  const fog=view.scene.fog?.density,one=render(view.scene,camera);if(view.scene.fog)view.scene.fog.density=fog/1000;const two=render(view.scene,scaled);if(view.scene.fog)view.scene.fog.density=fog;const parity=changed(one.pixels,two.pixels);assert(parity.mean<.25,'actual source camera unit parity '+JSON.stringify(parity));console.log('actual mapped native render same observer km/metre view',parity);
  if(process.env.WTS_GALE_QA_DIR){await fs.writeFile(process.env.WTS_GALE_QA_DIR+'/candidate-km.png',one.png);await fs.writeFile(process.env.WTS_GALE_QA_DIR+'/candidate-metres.png',two.png);}
  // Original native source mesh and current borrowed clone exact geometry,
  // source material opacity and visibility, even when actual simulated weather
  // changes under the same top-level source tile IDs.
  const elapsed=m.elapsedSimulationSeconds,ids=land.ground.children.map(o=>o.id),priorColors=land.horizon.group.children.map(o=>o.material.opacity),priorRoot=view.manualPreview.handoff.root;
  let storm=null;for(let t=0;t<5*88776;t+=1000)if(conditionsAt(t,[q.mappedLocation.x,0,q.mappedLocation.z],q.groundClearanceM).dust>.58){storm=t;break;}assert(storm!==null);m.elapsedSimulationSeconds=storm;q=f.frame();
  assert.deepEqual(land.ground.children.map(o=>o.id),ids);assert.equal(view.manualPreview.handoff.root,priorRoot);
  const opacity=groundHandoffOpacity(q.groundClearanceM);let reduced=0;
  for(const [i,r]of land.horizon.group.children.entries()){const c=cloneFor(view,r);assert.equal(c.geometry,r.geometry);assert.equal(c.visible,r.visible);assert(Math.abs(c.material.opacity-r.material.opacity*opacity)<1e-12);assert.equal(c.material.depthWrite,r.material.depthWrite);if(r.material.opacity<priorColors[i]-.05)reduced++;}assert(reduced>0);
  m.elapsedSimulationSeconds=elapsed;q=f.frame();assert.equal(JSON.stringify(m.spaceTravel.anchor),f.orig);assert.equal(syncVehicleOwner(m).owner,'surveyor');
  let count=0,last=q;
  // Actual S held until normal measured local game chart handoff.
  while(m.manualSpace&&count++<4000){const before=manualStatus(m);const e=ticks(m,{forward:-1},1);if(e==='surface-returned'){last=before;break;}if(count%60===0){last=f.frame();assert(last.groundClearanceM<=q.groundClearanceM+1);}}
  assert(!m.manualSpace&&!m.spaceTravel);const flight=m.surface.flight;assert(flight.piloting&&m.phase==='surface');assert.equal(syncVehicleOwner(m).owner,'surveyor');
  assert(Math.hypot(flight.x-last.mappedLocation.x,flight.z-last.mappedLocation.z)<1);assert(Math.abs(m.player.positionM[1]-terrainHeight(flight.x,flight.z)-flight.altitudeM)<1e-9);assert(flight.altitudeM<=170&&flight.altitudeM>169);assert(Math.abs(flight.x+110)<1e-8&&Math.abs(flight.z-35)<1e-6);assert(playableCoverageAt(flight.x,flight.z).playable);
  releaseManualPreview(view);assert(!view.manualPreview);land.updateLOD(flight.x,flight.z,flight.altitudeM);console.log('actual source manual Gale handoff',flight.x,flight.z,'altitude',flight.altitudeM,'source',playableCoverageAt(flight.x,flight.z).source,'ticks',count,'horizon rings reduced',reduced);
 }finally{f.dispose();}
});
test('actual nested native Gale source horizon replacement under same root IDs is never rendered from disposed/stale clone meshes',async()=>{
 const f=await fixture();try{const {m,land,view}=f;let n=0;while(manualStatus(m).groundClearanceM<350&&n++<3000)ticks(m,{forward:1},1);ticks(m,{},80);const q=f.frame();assert(q.groundClearanceM<680);await f.settle();f.releaseCTX();await f.settle();f.frame();
 const root=view.manualPreview.handoff.root,top=land.ground.children.map(o=>o.id),sourceRings=[...land.horizon.group.children],oldGeom=sourceRings.map(r=>r.geometry),sourceFrame={x:q.mappedLocation.x,y:q.mappedLocation.anchorGroundM+q.positionM[1],z:q.mappedLocation.z,rotationY:0};
 // Source's actual horizon streamer may replace a nested ring group before
 // any top-level terrain tile replacements. Recreate using exact source mesh.
 assert(land.horizon.update(sourceFrame.x+304,sourceFrame.z,q.groundClearanceM,true));assert.deepEqual(land.ground.children.map(o=>o.id),top);
 frameLocalGroundHandoff(view,view.manualPreview,land.ground,new T.Vector3(),q.groundClearanceM,sourceFrame,[]);
 const fresh=view.manualPreview.handoff.root;assert.notEqual(fresh,root);assert.equal(root.parent,null);for(const r of land.horizon.group.children){const copy=cloneFor(view,r);assert.equal(copy.geometry,r.geometry);assert(!oldGeom.includes(copy.geometry));}
 console.log('actual nested measured source horizon rebuilt',sourceRings.length,'→',land.horizon.group.children.length,'without changing direct terrain IDs');
 }finally{f.dispose();}
});
