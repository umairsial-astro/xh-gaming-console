import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';import {readFileSync} from 'node:fs';import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {beginAstraPilot,astraPosition,stepAstraPilot,setAstraSpeedScale,selectAstraManualPace,astraManualTravelFactor} from '../src/astra-pilot-state-v127.mjs';import {frameManualSpace} from '../src/manual-space-art-v124.mjs';import {makeLocalOrbitView} from '../src/local-space-art-v105.mjs';import {frameAstraExteriorCamera,installAstraSternVisual,frameAstraSternVisual} from '../src/astra-stern-visual-v154.mjs';import {frameStationWorld,stationFlight,stationStepSnapshot,finishStationStep,releaseStationWorld} from '../src/station-world-v168.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {markStationExteriorMetal} from '../src/station-design-v168.mjs';import {frameAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';import assert from 'node:assert/strict';import {astraLightDriveStatus} from '../src/astra-light-drive-v327.mjs';import {preserveVisibleCockpitContact,canReframeStationExteriorContact,reframeStationExteriorContact,selectedStationDirection,faceStationTarget,canFrameStationTarget,releaseStationExteriorTracking,trackStationExterior,nearbyStationCameraTarget,frameNearbyStationBody,stationTrackingSummary,beginStationManualChase,stationExteriorOrbitAngles,startStationCourseTracking} from '../src/astra-target-view-v190.mjs';import {engage,step,point,release,startFlight,heading} from '../src/navigation-flight-v160.mjs';import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';import {BODIES} from '../src/cosmos-data-v160.mjs';import {writeFileSync} from 'node:fs';import {DATED_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';import {execFileSync} from 'node:child_process';
const fetched=[];globalThis.fetch=(url,...rest)=>{fetched.push(String(url));return fetchLocal(url,...rest);};let epoch=Date.parse('2026-12-27T14:47:11.822Z');Date.now=()=>epoch;const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));const f=stationFlight(m);const initial=structuredClone(f);m.astraFlight.cameraYaw=-Math.PI/2;m.astraFlight.cameraElevation=.24;
async function glb(n){const b=readFileSync(new URL('../assets/station-v168/'+n,import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const hull=await glb('station-shell-low.glb'),detail=await glb('station-interior-detail.glb');markStationExteriorMetal(hull);const space=makeLocalOrbitView({software:true,quality:'low'}),root=new T.Group(),shell=new T.Group(),garage=new T.Group();root.scale.setScalar(.001);shell.add(hull);garage.add(detail);root.add(shell,garage);space.scene.add(root);const stern=installAstraSternVisual(shell,{software:true}),camera=new T.PerspectiveCamera(62,480/330,.00005,18000),settings={...DEFAULT_SETTINGS,quality:'balanced',camera:'third-person'},deck=new T.Group(),player=new T.Group(),hand=new T.Group(),dash=new T.Group(),flightDash=new T.Group();deck.userData.astra={loaded:new Map([['shell',shell],['garage',garage]])};deck.userData.stationV168=true;const rec={space,root,groups:[{id:'shell',o:shell},{id:'garage',o:garage}],stern,actor:null,actorParent:null,camera},world={m,settings,software:true,camera,player,hand,dash,flightDash,_carrierView:{deck},_astraPilotVisual:rec,stage:{host:{dataset:{}},canvas:{width:960,height:540}},activeAstra:()=>true,activeScene:()=>space.scene,frameDt:1/60,disposed:false};
const proxy=()=>{const q=m.astraFlight;return {...m,manualSpace:{...m.manualSpace,positionM:astraPosition(m),velocityGameMps:q.velocityGameMps,heading:q.yaw,pitch:q.pitch,bank:q.bank,cameraYaw:q.cameraYaw,cameraElevation:q.cameraElevation},spaceTravel:{...m.spaceTravel,lookYaw:q.lookYaw,lookPitch:q.lookPitch},carrierVisit:null};};
space.scene.add(camera);frameManualSpace(space,proxy(),camera,settings,true,null);space.manualPreview.pending=null;space.manualPreview.shell=root.clone(true);space.manualPreview.shell.name='Actual cached manual duplicate Astra';space.scene.add(space.manualPreview.shell);space.manualPreview.shell.visible=false;
const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url)),maxBuffer:16e6});const map=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));map.flipY=true;map.needsUpdate=true;
const eraw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/planetary/earth/earth-color.jpg',import.meta.url)),maxBuffer:16e6});const earthMap=new T.DataTexture(new Uint8Array(eraw.subarray(8)),eraw.readUInt32LE(0),eraw.readUInt32LE(4));earthMap.flipY=true;earthMap.needsUpdate=true;
const sraw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/astronomy/sun-v164.webp',import.meta.url)),maxBuffer:16e6});const sunMap=new T.DataTexture(new Uint8Array(sraw.subarray(8)),sraw.readUInt32LE(0),sraw.readUInt32LE(4));sunMap.flipY=true;sunMap.needsUpdate=true;
const nraw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:readFileSync(new URL('../assets/planetary/neptune/neptune-equirectangular-2k.jpg',import.meta.url)),maxBuffer:16e6});const neptuneMap=new T.DataTexture(new Uint8Array(nraw.subarray(8)),nraw.readUInt32LE(0),nraw.readUInt32LE(4));neptuneMap.flipY=true;neptuneMap.needsUpdate=true;
globalThis.document={hidden:false};T.TextureLoader.prototype.load=function(url,onLoad,p,onError){if(String(url).endsWith('Mars-MDIM21-high.webp')){queueMicrotask(()=>onLoad(map));return map;}if(String(url).endsWith('sun-v164.webp')){queueMicrotask(()=>onLoad(sunMap));return sunMap;}if(String(url).endsWith('earth-color.jpg')){queueMicrotask(()=>onLoad(earthMap));return earthMap;}if(String(url).endsWith('neptune-equirectangular-2k.jpg')){queueMicrotask(()=>onLoad(neptuneMap));return neptuneMap;}const empty=new T.Texture();queueMicrotask(()=>onError?.(Error('isolated fixture load: '+url)));return empty;};
frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);await new Promise(r=>setTimeout(r,350));frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);await new Promise(r=>setTimeout(r,20));
const controller=world._stationSkyViews.get(space.scene);assert(controller.group.children.find(o=>o.name==='Mars / CPU orbital view').userData.globe.material.map===map);

const {toggleAstraView}=await import('../src/surface-world-mobile-controls-v149.mjs');
const q=m.astraFlight,frame=()=>{frameAstraPilotVisual(rec,world,0,{});frameStationWorld(world);space.scene.updateMatrixWorld(true);};
world.cameraFrame=frame;world.updateHUD=()=>{};world.onNotice=()=>{};
const rasterOrange=(W,H)=>{const im=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(space.scene,camera,{data:im,width:W,height:H},W,H);let count=0;for(let y=0;y<H*.65;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;if(im[k]>95&&im[k]>im[k+1]*1.23&&im[k+1]>im[k+2]*1.08)count++;}return count;};
const lookAt=id=>{settings.camera='first-person';const d=selectedStationDirection(f,root,epoch,id).direction.applyQuaternion(root.quaternion.clone().invert());q.lookYaw=Math.atan2(-d.x,d.z);q.lookPitch=Math.asin(d.y);frame();};
const view=id=>{const name=BODIES.find(b=>b.id===id).name,globe=controller.group.children.find(o=>o.name===name+' / CPU orbital view'),sample=controller.samples.find(x=>x.id===id);assert(globe, name);return {globe,sample};};
const trueScale=id=>{const {globe,sample}=view(id);assert(globe.visible,id+' not visible');assert(Math.abs(globe.scale.x/globe.position.distanceTo(camera.position)-sample.visualEquatorialRadiusKm/sample.rangeKm)<1e-12,id+' actual angular radius');};
world._stationExteriorTracking=false;world._stationExteriorMode='chase';world._stationCameraRelative=true;
lookAt('mars');trueScale('mars');
const away=selectedStationDirection(f,root,epoch,'mars').direction.applyQuaternion(root.quaternion.clone().invert());q.cameraYaw=Math.atan2(away.x,away.z);q.cameraElevation=Math.asin(away.y);settings.camera='third-person';frame();assert(!view('mars').globe.visible,'reproduced old chase away from cockpit Mars');const baselineOrange=rasterOrange(480,330);
lookAt('mars');const nav=JSON.stringify(f),gaze=[q.lookYaw,q.lookPitch];assert(toggleAstraView(world));assert.equal(settings.camera,'third-person');trueScale('mars');const correctedOrange=rasterOrange(480,330);assert(correctedOrange>baselineOrange+1000,`native Mars pixels ${baselineOrange} → ${correctedOrange}`);assert.equal(view('mars').globe.userData.globe.material.map,map);assert.equal(JSON.stringify(f),nav);assert.deepEqual([q.lookYaw,q.lookPitch],gaze);assert.equal(world._stationExteriorMode,'chase');console.log('PASS actual Mars visible in cockpit and missing in old exterior; recentered physical source disk and preserved flight + gaze');
for(const [W,H] of [[480,330],[320,600]]){camera.aspect=W/H;frame();trueScale('mars');assert(rasterOrange(W,H)>1000);}

function visiblePixels(id,W,H){const globe=view(id).globe,draw=()=>{const im=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(space.scene,camera,{data:im,width:W,height:H},W,H);return im;};const image=draw();globe.visible=false;const skyHidden=draw();globe.visible=true;root.visible=false;const onlySky=draw();globe.visible=false;const allHidden=draw();globe.visible=true;root.visible=true;let visible=0,max=0;for(let i=0;i<image.length;i+=4){if([0,1,2].some(c=>Math.abs(image[i+c]-skyHidden[i+c])>5))visible++;if([0,1,2].some(c=>Math.abs(onlySky[i+c]-allHidden[i+c])>5))max++;}return {visible,max};}

// The old .207 test covered only a centered cockpit target. Reproduce a
// genuine resolved Mars limb through the window with center beyond FPP FOV.
camera.aspect=480/330;lookAt('mars');const centreYaw=q.lookYaw;
q.lookYaw=centreYaw+Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)*1.12;frame();
const contact=selectedStationDirection(f,root,epoch,'mars').direction.applyQuaternion(camera.quaternion.clone().invert());
assert(-contact.z>0&&Math.abs(contact.x/-contact.z)>Math.tan(camera.fov*Math.PI/360)*camera.aspect);
const limb=visiblePixels('mars',480,330);assert(limb.visible>100,JSON.stringify(limb));console.log('Old 70% FOV gate rejected actual visible edge Mars pixels',limb.visible);
assert(toggleAstraView(world));trueScale('mars');const restored=visiblePixels('mars',480,330);assert(restored.visible>1000,JSON.stringify(restored));
console.log('PASS actual cockpit edge limb recovered to real exterior disk',restored.visible);
// Explicit FRAME SKY is a camera-only user action; actual manual orbit can
// intentionally leave Mars offscreen and never gets overridden automatically.
const away2=selectedStationDirection(f,root,epoch,'mars').direction.applyQuaternion(root.quaternion.clone().invert());q.cameraYaw=Math.atan2(away2.x,away2.z);q.cameraElevation=Math.asin(away2.y);world._stationExteriorMode='orbit';world._stationExteriorTracking=false;world._stationCameraRelative=true;frame();
assert(!view('mars').globe.visible);const navBefore=JSON.stringify(f);assert(canReframeStationExteriorContact(world));const recenter=reframeStationExteriorContact(world);assert.equal(recenter.target,'mars');frame();trueScale('mars');assert(visiblePixels('mars',480,330).visible>1000);assert.equal(JSON.stringify(f),navBefore);
console.log('PASS explicit FRAME SKY returns offscreen Mars without changing navigation; native visible pixels');
const priorHeading=heading(f),oldDirection=selectedStationDirection(f,root,epoch,'mars').direction.applyQuaternion(camera.quaternion.clone().invert());
for(let i=0;i<72;i++){const input={right:1},before=stationStepSnapshot(world);assert(stepAstraPilot(m,input,1/60));finishStationStep(world,before,1/60,input);frameAstraPilotVisual(rec,world,1000*i/60,input);frameStationWorld(world);}
const newDirection=selectedStationDirection(f,root,epoch,'mars').direction.applyQuaternion(camera.quaternion.clone().invert());assert.equal(world._stationExteriorMode,'chase');assert(oldDirection.angleTo(newDirection)>.12);assert.notDeepEqual(heading(f),priorHeading);assert(toggleAstraView(world));assert.equal(settings.camera,'first-person');lookAt('mars');assert(toggleAstraView(world));assert.equal(world._stationExteriorMode,'chase');trueScale('mars');
console.log('PASS real manual turn after explicit frame and cockpit roundtrip remains ship-relative; no forced aiming.');

for(const [W,H] of [[960,540],[480,330],[320,600]]){camera.aspect=W/H;frame();const {visible,max}=visiblePixels('mars',W,H);assert(visible>1000&&max>=visible);console.log('Mars physical pixels',W,H,visible,max);}
world._stationExteriorMode='chase';world._stationExteriorTracking=false;world._stationCameraRelative=true;lookAt('sol');await new Promise(r=>setTimeout(r,120));frame();trueScale('sol');assert.equal(view('sol').globe.userData.globe.material.map,sunMap);
assert(toggleAstraView(world));trueScale('sol');camera.aspect=960/540;frame();const sun=visiblePixels('sol',960,540);assert(sun.visible>0);
console.log('PASS source Sun genuinely visible in real physical pixels',sun.visible,'from actual current range',view('sol').sample.rangeKm);
// Explicit optical observation preserves the true source ratio and original
// target/flight state; a narrower actual projection resolves the tiny Sun.
const {faceStationTarget:faceOptical,canStationOpticalView,toggleStationOpticalView,stationDeepOpticalZoom,toggleStationDeepOpticalView,clearStationOpticalView,stationSkyContactOptions,frameStationSkyContact}=await import('../src/astra-target-view-v190.mjs');
for(let i=0;i<180;i++){const before=stationStepSnapshot(world);assert(stepAstraPilot(m,{},1/60));finishStationStep(world,before,1/60,{});}
frame();assert(faceOptical(world,epoch,'sol'));frame();trueScale('sol');
// The previously selected Sun was incorrectly replaced by nearer Mars on
// FRAME SKY. Keep the explicit sky contact and offer all actual source bodies.
const skyNav=JSON.stringify(f),skyOwner=JSON.stringify(m.vehicleControl);
assert.equal(reframeStationExteriorContact(world,epoch)?.target,'sol');
const choices=stationSkyContactOptions(world),ids=choices.map(c=>c.id);
assert(ids.includes('sol')&&ids.includes('mars')&&ids.includes('jupiter')&&ids.includes('saturn'));
assert.equal(new Set(ids).size,ids.length);
assert(ids.every(id=>controller.samples.some(s=>s.id===id&&!s.visualInside&&!s.inside)));
assert.equal(frameStationSkyContact(world,'not-a-body',epoch),null);
assert.equal(world._stationViewTarget,'sol');
assert.equal(frameStationSkyContact(world,'jupiter',epoch)?.target,'jupiter');frame();trueScale('jupiter');
assert.equal(frameStationSkyContact(world,'',epoch)?.target,'mars');frame();trueScale('mars');
assert.equal(frameStationSkyContact(world,'sol',epoch)?.target,'sol');frame();trueScale('sol');
assert.equal(JSON.stringify(f),skyNav);assert.equal(JSON.stringify(m.vehicleControl),skyOwner);
console.log('PASS exact source sky choices, selected Sun reframe, direct Jupiter, automatic Mars and invalid contact rejection; original navigation/owner unchanged');
const physical=view('sol').sample.visualEquatorialRadiusKm/view('sol').sample.rangeKm,navBeforeOptical=JSON.stringify(f),ownerBeforeOptical=JSON.stringify(m.vehicleControl),ordinaryFov=camera.fov;
const sunCoarse=view('sol').globe.userData.globe.geometry;assert.equal(sunCoarse.parameters.widthSegments,24);
assert(canStationOpticalView(world));const optical=toggleStationOpticalView(world,epoch);assert.equal(optical.id,'sol');assert(optical.zoom>=16&&optical.zoom<=512);frame();assert.equal(root.visible,false);assert(camera.fov<ordinaryFov/10);assert.equal(world.stage.host.dataset.stationOpticalZoom,String(optical.zoom));trueScale('sol');
assert.equal(view('sol').globe.userData.globe.material.map,sunMap);assert.equal(view('sol').sample.visualEquatorialRadiusKm/view('sol').sample.rangeKm,physical);
if(process.env.WTS_OPTICS_QA){const {writeFileSync}=await import('node:fs');const out=new Uint8ClampedArray(960*540*4);new SoftwareRaster().draw(space.scene,camera,{data:out,width:960,height:540},960,540);const rgb=Buffer.alloc(960*540*3);for(let i=0,j=0;i<out.length;i+=4,j+=3){rgb[j]=out[i];rgb[j+1]=out[i+1];rgb[j+2]=out[i+2];}writeFileSync(process.env.WTS_OPTICS_QA,Buffer.concat([Buffer.from('P6\n960 540\n255\n'),rgb]));}
// Rotating a fitted landscape optical scene into a long portrait viewport
// formerly kept 89x: at 320x800 and 320x900 the actual Sun disk extended
// past both sides. Refitting only the camera lens, not the source geometry.
const resizeAngle=view('sol').sample.visualEquatorialRadiusKm/view('sol').sample.rangeKm;
const resizeFov=camera.fov;
for (const [rw,rh] of [[390,844],[320,800],[320,900]]) {
 camera.aspect=rw/rh;camera.updateProjectionMatrix();world.stage.canvas.width=rw;world.stage.canvas.height=rh;frame();
 const ratio=Math.tan(Math.asin(resizeAngle))/(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
 const oldRatio=Math.tan(Math.asin(resizeAngle))/(Math.tan(resizeFov*Math.PI/360)*camera.aspect);
 assert(ratio<=.42+1e-8);assert(world._stationOptics.zoom<optical.zoom);
 assert.equal(world.stage.host.dataset.stationOpticalZoom,String(world._stationOptics.zoom));
 const globe=view('sol').globe,draw=()=>{const im=new Uint8ClampedArray(rw*rh*4);new SoftwareRaster().draw(space.scene,camera,{data:im,width:rw,height:rh},rw,rh);return im;};
 const on=draw();globe.visible=false;const off=draw();globe.visible=true;
 let pixels=0,minX=rw,maxX=-1;for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const i=(y*rw+x)*4;if(on[i]!==off[i]||on[i+1]!==off[i+1]||on[i+2]!==off[i+2]){pixels++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);}}
 assert(pixels>1000&&minX>rw*.2&&maxX<rw*.8,JSON.stringify({pixels,minX,maxX,rw}));
 assert.equal(view('sol').sample.visualEquatorialRadiusKm/view('sol').sample.rangeKm,resizeAngle);trueScale('sol');assert.equal(JSON.stringify(f),navBeforeOptical);assert.equal(JSON.stringify(m.vehicleControl),ownerBeforeOptical);
 console.log('Actual source Sun resized',rw,rh,'old ratio',oldRatio,'new ratio',ratio,'zoom',world._stationOptics.zoom,'pixels',pixels,'bounds',minX,maxX);
}
camera.aspect=960/540;camera.updateProjectionMatrix();world.stage.canvas.width=960;world.stage.canvas.height=540;frame();assert.equal(world._stationOptics.zoom,optical.zoom);assert.equal(camera.fov,resizeFov);
const zoomed=visiblePixels('sol',960,540);assert(zoomed.visible>1000&&zoomed.visible>sun.visible*20,JSON.stringify(zoomed));assert.equal(JSON.stringify(f),navBeforeOptical);assert.equal(JSON.stringify(m.vehicleControl),ownerBeforeOptical);console.log('PASS real Sun optical projection',optical.zoom,'times, actual pixels',sun.visible,'→',zoomed.visible,'physical ratio unchanged',physical);
// Measure the actual source-mapped, native optical disk against the
// analytic ray/sphere intersection, not a hand-drawn circle or enlarged body.
const optGlobe=view('sol').globe.userData.globe,sunFine=optGlobe.geometry;
assert.equal(sunFine.parameters.widthSegments,48);assert.equal(sunFine.parameters.heightSegments,32);
const isolated=new T.Scene();isolated.background=new T.Color(0);const bodyClone=view('sol').globe.clone(true);isolated.add(bodyClone);const measured=bodyClone.children[0],W=960,H=540,center=view('sol').globe.position.clone().applyMatrix4(camera.matrixWorldInverse),radius=view('sol').globe.scale.x;
const expected=new Uint8Array(W*H),d=new T.Vector3();let analyticPixels=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){d.set((x+.5)*2/W-1,1-(y+.5)*2/H,.5).applyMatrix4(camera.projectionMatrixInverse).normalize();const t=d.dot(center);if(t>0&&center.lengthSq()-t*t<=radius*radius){expected[y*W+x]=1;analyticPixels++;}}
function measureSolarGeometry(g){measured.geometry=g;isolated.updateMatrixWorld(true);const raster=new SoftwareRaster(),im=new Uint8ClampedArray(W*H*4);raster.draw(isolated,camera,{data:im,width:W,height:H},W,H);let miss=0,extra=0;for(let i=0;i<expected.length;i++){const present=im[i*4]+im[i*4+1]+im[i*4+2]>0;if(expected[i]&&!present)miss++;if(!expected[i]&&present)extra++;}return {im,miss,extra};}
const coarseSolar=measureSolarGeometry(sunCoarse),fineSolar=measureSolarGeometry(sunFine),referenceGeo=new T.SphereGeometry(1,96,64);
referenceGeo.setAttribute('color',new T.BufferAttribute(new Float32Array(referenceGeo.attributes.position.count*3).fill(1),3));const referenceSolar=measureSolarGeometry(referenceGeo);referenceGeo.dispose();
const rgbError=(a,b)=>{let err=0;for(let i=0;i<expected.length;i++)if(expected[i])for(let c=0;c<3;c++)err+=Math.abs(a.im[i*4+c]-b.im[i*4+c]);return err/(analyticPixels*3);};
assert(coarseSolar.miss>200);assert(fineSolar.miss<coarseSolar.miss*.25);assert.equal(fineSolar.extra,0);assert(rgbError(fineSolar,referenceSolar)<rgbError(coarseSolar,referenceSolar));
console.log('Native source Sun silhouette missed analytic samples',coarseSolar.miss,'→',fineSolar.miss,'of',analyticPixels,'no false enlargement; original-map RGB error against 96×64 reference',rgbError(coarseSolar,referenceSolar),'→',rgbError(fineSolar,referenceSolar));
// The actual backing raster gate and hysteresis do not move the observer.
world.stage.canvas.width=160;world.stage.canvas.height=90;frame();assert.equal(optGlobe.geometry,sunCoarse);
world.stage.canvas.width=960;world.stage.canvas.height=540;frame();assert.equal(optGlobe.geometry,sunFine);assert.equal(optGlobe.material.map,sunMap);assert.equal(JSON.stringify(f),navBeforeOptical);
frame();assert(!root.visible);assert.equal(frameStationSkyContact(world,'not-a-body',epoch),null);assert(world._stationOptics);
assert.equal(frameStationSkyContact(world,'mars',epoch)?.target,'mars');frame();assert(root.visible);assert(!world._stationOptics);trueScale('mars');assert.equal(optGlobe.geometry,sunCoarse);
assert.equal(frameStationSkyContact(world,'sol',epoch)?.target,'sol');frame();assert(toggleStationOpticalView(world,epoch)?.zoom);frame();assert(!root.visible);assert(toggleStationOpticalView(world,epoch).closed);frame();assert(root.visible);assert.equal(camera.fov,ordinaryFov);assert.equal(world.stage.host.dataset.stationOpticalZoom,undefined);assert.equal(optGlobe.geometry,sunCoarse);
assert(toggleStationOpticalView(world,epoch)?.zoom);frame();const motion={jump:true},before=stationStepSnapshot(world);assert(stepAstraPilot(m,motion,1/60));finishStationStep(world,before,1/60,motion);frameAstraPilotVisual(rec,world,0,motion);frameStationWorld(world);assert(root.visible);assert.equal(camera.fov,ordinaryFov);assert.equal(world._stationOptics,undefined);assert(!canStationOpticalView(world));assert.equal(optGlobe.geometry,sunCoarse);
for(let i=0;i<180;i++){const stepBefore=stationStepSnapshot(world);assert(stepAstraPilot(m,{},1/60));finishStationStep(world,stepBefore,1/60,{});}
frame();assert(faceOptical(world,epoch,'sol'));frame();assert(toggleStationOpticalView(world,epoch)?.zoom);frame();assert(toggleAstraView(world));assert.equal(settings.camera,'first-person');assert.equal(world._stationOptics,undefined);assert(root.visible);assert.equal(camera.fov,74);assert(toggleAstraView(world));assert.equal(camera.fov,62);frame();
console.log('PASS accepted actual movement and X camera exit restore ordinary FOV and hull, no persisted mode');

// Real distant Neptune texture. Default normal optics still cap at 512×;
 // explicit deep optics changes only camera focal length and restores exactly.
camera.aspect=960/540;camera.updateProjectionMatrix();assert.equal(frameStationSkyContact(world,'neptune',epoch)?.target,'neptune');frame();for(let i=0;i<30&&controller.sourceReadiness('neptune').state!=='ready';i++){await new Promise(r=>setTimeout(r,10));frame();}
console.log('neptune source check',controller.sourceReadiness('neptune'),view('neptune').globe.userData.globe.material.map?.image?.width,neptuneMap.image.width);assert(view('neptune').globe.userData.globe.material.map===neptuneMap);const nepBefore=JSON.stringify(f),nepOwner=JSON.stringify(m.vehicleControl),nepRatio=view('neptune').sample.visualEquatorialRadiusKm/view('neptune').sample.rangeKm;
assert.equal(toggleStationOpticalView(world,epoch).zoom,512);frame();const oldFov=camera.fov;assert(!root.visible);assert(stationDeepOpticalZoom(world).zoom>512);
function nepPixels(){const globe=view('neptune').globe,draw=()=>{const W=960,H=540,im=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(space.scene,camera,{data:im,width:W,height:H},W,H);return im;};const a=draw();globe.visible=false;const b=draw();globe.visible=true;let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;}
const standardPixels=nepPixels(),deep=toggleStationDeepOpticalView(world,epoch);assert(deep.deep&&deep.zoom>512&&deep.zoom<=32768);frame();assert.equal(world.stage.host.dataset.stationOpticalZoom,String(deep.zoom));assert(camera.fov<oldFov);assert(!root.visible);trueScale('neptune');assert.equal(view('neptune').sample.visualEquatorialRadiusKm/view('neptune').sample.rangeKm,nepRatio);const deepPixels=nepPixels();
assert(deepPixels>1000&&deepPixels>standardPixels*100);assert.equal(JSON.stringify(f),nepBefore);assert.equal(JSON.stringify(m.vehicleControl),nepOwner);
assert.equal(toggleStationDeepOpticalView(world,epoch).zoom,512);frame();assert.equal(camera.fov,oldFov);assert.equal(nepPixels(),standardPixels);
// Deep→standard after orientation change must restore the *current* fitted lens.
assert(toggleStationDeepOpticalView(world,epoch).deep);frame();camera.aspect=320/900;camera.updateProjectionMatrix();world.stage.canvas.width=320;world.stage.canvas.height=900;frame();
const portraitDeep=world._stationOptics.zoom,portraitStandard=stationDeepOpticalZoom(world);assert(portraitDeep<deep.zoom&&portraitDeep>512);assert.equal(portraitStandard.zoom,512);assert(portraitStandard.closed);assert.equal(toggleStationDeepOpticalView(world,epoch).zoom,512);frame();assert.equal(world._stationOptics.zoom,512);trueScale('neptune');
camera.aspect=960/540;camera.updateProjectionMatrix();world.stage.canvas.width=960;world.stage.canvas.height=540;frame();assert.equal(nepPixels(),standardPixels);
assert(toggleStationDeepOpticalView(world,epoch).deep);frame();assert(toggleStationOpticalView(world,epoch).closed);frame();assert(root.visible);assert.equal(camera.fov,62);assert.equal(stationDeepOpticalZoom(world),null);assert.equal(JSON.stringify(f),nepBefore);
console.log('PASS actual source Neptune standard→deep resolved pixels',standardPixels,'→',deepPixels,'explicit zoom',deep.zoom,'true diameter unchanged and exact restore');
assert.equal(frameStationSkyContact(world,'sol',epoch)?.target,'sol');frame();

const {createSpaceView}=await import('../src/space-view-v168.mjs'),gpuScene=new T.Scene(),gpu=createSpaceView({scene:gpuScene,camera,software:false,loadDefaults:false,streamingAssets:false,bodyIds:['mars','sol'],lookup:(id,ms)=>gameBodyCenter(f,id,ms)});
await gpu.setPlanetAssets({mars:{map},sol:{map:sunMap}});const orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(...heading(f))).invert().premultiply(root.quaternion);
gpu.update({observerKm:f.position,unixMs:epoch,orientation});
const gpuSun=gpu.group.children.find(x=>x.name==='Sun / real angular disk');assert(gpuSun.visible);assert.equal(gpuSun.material.uniforms.uMap.value,sunMap);assert(Math.abs(gpuSun.material.uniforms.uRadii.value.x-view('sol').sample.visualEquatorialRadiusKm/view('sol').sample.rangeKm)<1e-12);assert(gpuSun.material.uniforms.uRect.value.length()>0);gpu.dispose();
console.log('PASS actual GPU source uniforms carry same true Sun ratio, source texture and projected bounds (GPU framebuffer unavailable in environment).');
let fineDisposed=0;sunFine.addEventListener('dispose',()=>fineDisposed++);releaseStationWorld(world);assert.equal(fineDisposed,1);
