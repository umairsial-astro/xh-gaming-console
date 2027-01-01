import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';import {readFileSync} from 'node:fs';import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {beginAstraPilot,astraPosition,stepAstraPilot,setAstraSpeedScale,selectAstraManualPace,astraManualTravelFactor} from '../src/astra-pilot-state-v127.mjs';import {frameManualSpace} from '../src/manual-space-art-v124.mjs';import {makeLocalOrbitView} from '../src/local-space-art-v105.mjs';import {frameAstraExteriorCamera,installAstraSternVisual,frameAstraSternVisual} from '../src/astra-stern-visual-v154.mjs';import {frameStationWorld,stationFlight,stationStepSnapshot,finishStationStep,releaseStationWorld} from '../src/station-world-v168.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {markStationExteriorMetal} from '../src/station-design-v168.mjs';import {frameAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';import assert from 'node:assert/strict';import {astraLightDriveStatus} from '../src/astra-light-drive-v327.mjs';import {preserveVisibleCockpitContact,canReframeStationExteriorContact,reframeStationExteriorContact,selectedStationDirection,faceStationTarget,canFrameStationTarget,releaseStationExteriorTracking,trackStationExterior,nearbyStationCameraTarget,frameNearbyStationBody,stationTrackingSummary,beginStationManualChase,stationExteriorOrbitAngles,startStationCourseTracking} from '../src/astra-target-view-v190.mjs';import {engage,step,point,release,startFlight,heading} from '../src/navigation-flight-v160.mjs';import {SoftwareRaster,DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';import {BODIES} from '../src/cosmos-data-v160.mjs';import {writeFileSync} from 'node:fs';import {DATED_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';import {execFileSync} from 'node:child_process';
const fetched=[];globalThis.fetch=(url,...rest)=>{fetched.push(String(url));return fetchLocal(url,...rest);};let epoch=Date.parse('2026-12-27T14:47:11.822Z');Date.now=()=>epoch;const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));const f=stationFlight(m);const initial=structuredClone(f);m.astraFlight.cameraYaw=-Math.PI/2;m.astraFlight.cameraElevation=.24;
async function glb(n){const b=readFileSync(new URL('../assets/station-v168/'+n,import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const hull=await glb('station-shell-low.glb'),detail=await glb('station-interior-detail.glb');markStationExteriorMetal(hull);const space=makeLocalOrbitView({software:true,quality:'low'}),root=new T.Group(),shell=new T.Group(),garage=new T.Group();root.scale.setScalar(.001);shell.add(hull);garage.add(detail);root.add(shell,garage);space.scene.add(root);const stern=installAstraSternVisual(shell,{software:true}),camera=new T.PerspectiveCamera(62,480/330,.00005,18000),settings={...DEFAULT_SETTINGS,quality:'balanced',camera:'third-person'},deck=new T.Group(),player=new T.Group(),hand=new T.Group(),dash=new T.Group(),flightDash=new T.Group();deck.userData.astra={loaded:new Map([['shell',shell],['garage',garage]])};deck.userData.stationV168=true;const rec={space,root,groups:[{id:'shell',o:shell},{id:'garage',o:garage}],stern,actor:null,actorParent:null,camera},world={m,settings,software:true,camera,player,hand,dash,flightDash,_carrierView:{deck},_astraPilotVisual:rec,stage:{host:{dataset:{}}},activeAstra:()=>true,activeScene:()=>space.scene,frameDt:1/60,disposed:false};
const proxy=()=>{const q=m.astraFlight;return {...m,manualSpace:{...m.manualSpace,positionM:astraPosition(m),velocityGameMps:q.velocityGameMps,heading:q.yaw,pitch:q.pitch,bank:q.bank,cameraYaw:q.cameraYaw,cameraElevation:q.cameraElevation},spaceTravel:{...m.spaceTravel,lookYaw:q.lookYaw,lookPitch:q.lookPitch},carrierVisit:null};};
space.scene.add(camera);frameManualSpace(space,proxy(),camera,settings,true,null);space.manualPreview.pending=null;space.manualPreview.shell=root.clone(true);space.manualPreview.shell.name='Actual cached manual duplicate Astra';space.scene.add(space.manualPreview.shell);space.manualPreview.shell.visible=false;
const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url)),maxBuffer:16e6});const map=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));map.flipY=true;map.needsUpdate=true;
const eraw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/planetary/earth/earth-color.jpg',import.meta.url)),maxBuffer:16e6});const earthMap=new T.DataTexture(new Uint8Array(eraw.subarray(8)),eraw.readUInt32LE(0),eraw.readUInt32LE(4));earthMap.flipY=true;earthMap.needsUpdate=true;
const sraw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/astronomy/sun-v164.webp',import.meta.url)),maxBuffer:16e6});const sunMap=new T.DataTexture(new Uint8Array(sraw.subarray(8)),sraw.readUInt32LE(0),sraw.readUInt32LE(4));sunMap.flipY=true;sunMap.needsUpdate=true;
globalThis.document={hidden:false};T.TextureLoader.prototype.load=function(url,onLoad,p,onError){if(String(url).endsWith('Mars-MDIM21-high.webp')){queueMicrotask(()=>onLoad(map));return map;}if(String(url).endsWith('sun-v164.webp')){queueMicrotask(()=>onLoad(sunMap));return sunMap;}if(String(url).endsWith('earth-color.jpg')){queueMicrotask(()=>onLoad(earthMap));return earthMap;}const empty=new T.Texture();queueMicrotask(()=>onError?.(Error('isolated fixture load: '+url)));return empty;};
frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);await new Promise(r=>setTimeout(r,350));frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);await new Promise(r=>setTimeout(r,20));
const controller=world._stationSkyViews.get(space.scene);assert(controller.group.children.find(o=>o.name==='Mars / CPU orbital view').userData.globe.material.map===map);

const {toggleAstraView}=await import('../src/surface-world-mobile-controls-v149.mjs');
const q=m.astraFlight,frame=()=>{frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);space.scene.updateMatrixWorld(true);};
world.cameraFrame=frame;world.updateHUD=()=>{};world.onNotice=()=>{};


// Actual original metallic Astra source, historical texture controller and
// active game steering/Shift translation. Compare the specialized opaque
// fill against its own original generic implementation pixel for pixel,
// independently at two compatibility sizes, using the same accepted scene.
const W=600,H=412;
camera.aspect=W/H;camera.updateProjectionMatrix();assert(faceStationTarget(world,epoch,'mars'));frame();
function pair(w,h){
 const image={data:new Uint8ClampedArray(w*h*4),width:w,height:h},original={data:new Uint8ClampedArray(w*h*4),width:w,height:h},fast=new SoftwareRaster(),slow=new SoftwareRaster();
 fast.buffer=new DepthBuffer(w,h,image.data);slow.buffer=new DepthBuffer(w,h,original.data);
 let selected=0,fragments=0,baseline=0;
 const specialized=fast.buffer.opaqueStationMetalTriangle;
 fast.buffer.opaqueStationMetalTriangle=function(...args){selected++;const before=this.fragments,result=specialized.apply(this,args);fragments+=this.fragments-before;return result;};
 // The tested dispatch only accepts a fogless, opaque, untextured source
 // with depth write and no receiver/overlay. Exact old call, no new math.
 slow.buffer.opaqueStationMetalTriangle=function(a,b,c){baseline++;return this.triangle(a,b,c,null,[0,0,0],1,false,null,true);};
 return {draw(){
  image.data.fill(0);original.data.fill(0);
  const newStats=fast.draw(space.scene,camera,image,w,h),oldStats=slow.draw(space.scene,camera,original,w,h);
  assert.deepEqual(newStats,oldStats);assert.deepEqual(image.data,original.data);assert.deepEqual(fast.buffer.depth,slow.buffer.depth);assert.deepEqual(fast.buffer.receivers,slow.buffer.receivers);
 },counts(){assert.equal(selected,baseline);return {selected,fragments};}};
}
const pairs=[pair(W,H),pair(480,330)];let frames=0;
for(let j=0;j<360;j++){
 const input=j<240?{right:1}:j<300?{sprint:true,right:.15}:{sprint:true};
 const before=stationStepSnapshot(world);assert(stepAstraPilot(m,input,1/60));finishStationStep(world,before,1/60,input,{lightDrive:true});
 frameAstraPilotVisual(rec,world,j*1000/60,input);frameStationWorld(world);space.scene.updateMatrixWorld(true);
 if(j%15===0){for(const p of pairs)p.draw();frames++;}
}
for(const p of pairs){const c=p.counts();assert(c.selected>10000&&c.fragments>10000);console.log('actual source opaque path calls/pixels',c,'paired scene frames',frames);}
assert(f.coveredKm>100000);assert(m.astraFlight.active);assert.equal(f.route,null);
releaseStationWorld(world);
console.log('PASS actual moving source hull RGBA/depth/receiver/statistics parity at both sizes; no hardware GPU/device timing claim');

// An independently mutable material exercises the strict source gate.
// Existing generic behavior remains for textured, fogged, translucent,
// non-depth-writing or unmarked geometry, including a source transition.
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,20),mat=new T.MeshStandardMaterial({color:0xbcbcbc,metalness:.8,roughness:.5}),mesh=new T.Mesh(new T.BoxGeometry(1,1,1),mat);
mat.userData.stationExteriorMetal=true;mesh.position.z=-3;scene.add(mesh,cam);cam.updateProjectionMatrix();scene.updateMatrixWorld(true);
const W2=100,H2=100,data=new Uint8ClampedArray(W2*H2*4),raster=new SoftwareRaster();raster.buffer=new DepthBuffer(W2,H2,data);let fastCalls=0;
const selected=raster.buffer.opaqueStationMetalTriangle;raster.buffer.opaqueStationMetalTriangle=function(...args){fastCalls++;return selected.apply(this,args);};
function frameCount(){fastCalls=0;data.fill(0);raster.draw(scene,cam,{data,width:W2,height:H2},W2,H2);return fastCalls;}
assert(frameCount()>0);scene.fog=new T.FogExp2(0x808080,.02);assert.equal(frameCount(),0);scene.fog=null;
const tex=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);tex.needsUpdate=true;mat.map=tex;assert.equal(frameCount(),0);mat.map=null;
mat.transparent=true;mat.opacity=.5;assert.equal(frameCount(),0);mat.transparent=false;mat.opacity=1;
mat.depthWrite=false;assert.equal(frameCount(),0);mat.depthWrite=true;
mat.userData.stationExteriorMetal=false;assert.equal(frameCount(),0);mat.userData.stationExteriorMetal=true;
assert(frameCount()>0);console.log('PASS source eligibility and texture/fog/alpha/depth-write/ordinary-material fallback');
