import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';
const base=new URL(process.env.WTS_BASE||'../',import.meta.url);const {createCanvas,ImageData}=createRequire(new URL('package.json',base))('@napi-rs/canvas');
const load=p=>import(new URL(p,base));
const T=await load('vendor/three/three.module.min.js'),{fetchLocal}=await load('tests/node-gltf-shim.mjs'),{loadAstraOriginalCarrier,disposeAstraCarrierDeck}=await load('src/astra-original-carrier-v116.mjs'),{loadAstraGaleGround,releaseAstraGaleGround,frameAstraGaleGround}=await load('src/astra-gale-ground-v226.mjs'),{frameAstraExteriorCamera}=await load('src/astra-stern-visual-v154.mjs'),{installAstraLandingArt,setAstraLandingArt}=await load('src/astra-landing-art-v226.mjs'),{makeStationOrbitScene}=await load('src/station-orbit-scene-v191.mjs'),{SoftwareRaster}=await load('src/software-raster-source-occlusion-v149.mjs'),{renderMarsSkyPixels}=await load('src/mars-sky-raster-v135.mjs');
import {frameGaleSafeOrbit,galeOrbitClearanceM} from '../src/astra-gale-safe-orbit-v231.mjs';
globalThis.fetch=fetchLocal;
const textureLoader=async url=>{const response=await fetchLocal(url);assert(response.ok);const t=new T.Texture(await createImageBitmap(await response.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
for(const software of [true,false]){
 const quality=software?'low':'high',rec=await loadAstraGaleGround({software,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraOriginalCarrier({software,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true}),root=new T.Group();root.scale.setScalar(.001);root.add(deck);installAstraLandingArt(root);setAstraLandingArt(root,{progress:1,contacts:rec.park.contacts});
 const camera=new T.PerspectiveCamera(62,1.455,.00005,18000),baseline=camera.clone();
 let count=0,invalid=0,safe=0,retry=0,clearMin=Infinity,nativeMs=0,safeMs=0,sourceEdgeMin=Infinity;
 const chapter={offsetXZ:[0,0],liftM:0,heading:0};
 const pass=(az,el)=>frameGaleSafeOrbit({root,camera,azimuth:az,elevation:el,quality,record:rec,chapter,frame:frameAstraExteriorCamera});
 for(const aspect of [.65,1.455,2.16]){camera.aspect=baseline.aspect=aspect;camera.updateProjectionMatrix();baseline.updateProjectionMatrix();for(const lift of [0,10,40])for(const offset of [[0,0],[40,0],[-40,0],[0,40],[0,-40]])for(let az=-3.1;az<=3.1;az+=.4)for(const el of [-1.4,-.8,-.35,-.1,0,.2,1.4]){
  chapter.offsetXZ=offset;chapter.liftM=lift;chapter.heading=az*.5;root.rotation.y=chapter.heading;const old=JSON.stringify(chapter),t=performance.now();
  frameAstraExteriorCamera(root,baseline,az,el,quality);nativeMs+=performance.now()-t;const clearance=galeOrbitClearanceM(baseline,rec,chapter),t1=performance.now(),r=pass(az,el);safeMs+=performance.now()-t1;
  assert(Number.isFinite(clearance)&&Number.isFinite(r.clearanceM));assert(r.clearanceM>=1.5);assert(r.passes<=4);assert.equal(JSON.stringify(chapter),old);assert.equal(root.rotation.y,chapter.heading);
  const cx=rec.park.x+offset[0]+camera.position.x/.001,cz=rec.park.z+offset[1]+camera.position.z/.001;
  sourceEdgeMin=Math.min(sourceEdgeMin,cx-rec.field.bounds.min.x,rec.field.bounds.max.x-cx,cz-rec.field.bounds.min.z,rec.field.bounds.max.z-cz);
  if(clearance>=1.5){assert.equal(r.passes,1);assert.deepEqual(camera.position.toArray(),baseline.position.toArray());assert.deepEqual(camera.quaternion.toArray(),baseline.quaternion.toArray());safe++;}
  else{assert(r.elevation>=el);assert.equal(r.passes>=2,true);invalid++;if(r.passes===4)retry++;}
  clearMin=Math.min(clearMin,r.clearanceM);count++;
 }}
 assert.equal(count,5040);assert(sourceEdgeMin>300);assert(invalid>1000&&safe>1000);
 chapter.offsetXZ=[0,0];chapter.liftM=0;chapter.heading=0;root.rotation.y=0;camera.aspect=1.455;camera.updateProjectionMatrix();
 // Same requested safe angle returns to exact original pose after extreme
 // repeated drags; there is no persistent maximum or modified drag state.
 const start=pass(1.2,.22),pose=[camera.position.toArray(),camera.quaternion.toArray()];for(let i=0;i<20;i++){pass(1.2,-1.4);assert(galeOrbitClearanceM(camera,rec,chapter)>=1.5);pass(1.2,.22);assert.deepEqual([camera.position.toArray(),camera.quaternion.toArray()],pose);}
 // The native render sees actual source land and hull at the lower bound,
 // rather than the original below-surface terrain fragments.
 if(software){const view=makeStationOrbitScene();view.scene.add(root,camera);camera.near=.00005;camera.far=1.5;camera.updateProjectionMatrix();
 const render=(clamp)=>{if(clamp)pass(0,-1.2);else frameAstraExteriorCamera(root,camera,0,-1.2,quality);camera.updateMatrixWorld(true);assert(frameAstraGaleGround(rec,{view,camera,scale:.001}));view.scene.updateMatrixWorld(true);const W=480,H=330,data=renderMarsSkyPixels(camera,view.scene.userData.sky,W,H),r=new SoftwareRaster();r.draw(view.scene,camera,{data,width:W,height:H},W,H);const full=r.buffer.depth.slice();if(process.env.WTS_QA){const c=createCanvas(W,H);c.getContext('2d').putImageData(new ImageData(data,W,H),0,0);writeFile(new URL(clamp?'corrected.png':'original.png',new URL(process.env.WTS_QA)),c.toBuffer('image/png')).catch(e=>{throw e;});}
 root.visible=false;const bg=renderMarsSkyPixels(camera,view.scene.userData.sky,W,H);r.draw(view.scene,camera,{data:bg,width:W,height:H},W,H);const land=r.buffer.depth.slice();root.visible=true;let groundPixels=0,hullPixels=0;for(let i=0;i<full.length;i++){if(land[i]>0)groundPixels++;if(full[i]>0&&Math.abs(full[i]-land[i])>1e-7)hullPixels++;}return{groundPixels,hullPixels,clearance:galeOrbitClearanceM(camera,rec,chapter)};};
 const broken=render(false),fixed=render(true);assert(broken.clearance<0);assert(fixed.clearance>=1.5);assert(fixed.groundPixels>5000&&fixed.hullPixels>2000);assert(fixed.groundPixels>broken.groundPixels*4);console.log('actual native raster',broken,fixed);
 }
 console.log({software,count,invalid,safe,retry,clearMin,sourceEdgeMin,baselineMs:nativeMs/count,correctedMs:safeMs/count});releaseAstraGaleGround(rec);disposeAstraCarrierDeck(deck);
}
