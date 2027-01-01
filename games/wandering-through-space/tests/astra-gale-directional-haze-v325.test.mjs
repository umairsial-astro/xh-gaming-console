import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {loadAstraGaleHorizon,releaseAstraGaleHorizon} from '../src/astra-gale-horizon-v229.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {frameGaleSafeOrbit} from '../src/astra-gale-safe-orbit-v231.mjs';
import {ASTRA_INSPECTION_VIEWS} from '../src/astra-target-view-v190.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels,paintMarsSky} from '../src/mars-sky-raster-v135.mjs';
import {SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';
globalThis.fetch=fetchLocal;
const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const W=528,H=363,require=createRequire(import.meta.url);
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const rgbDistance=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
test('actual original port horizon haze converges to its sky without changing terrain, near hull, depth, or collision',async()=>{
 const ground=await loadAstraGaleGround({software:true,quality:'balanced',fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});
 const camera=new T.PerspectiveCamera(62,W/H,.00005,15),pilot=createAstraPilotVisual({_carrierView:{deck},software:true,camera}),root=pilot.root,view=pilot.space,scene=view.scene;
 try{
  const horizon=await loadAstraGaleHorizon(ground,{textureLoader}),material=horizon.mesh.material;assert(material.userData.galeDirectionalHaze);
  const pos=horizon.mesh.geometry.attributes.position.array.slice(),indices=horizon.mesh.geometry.index.array.slice(),collision=JSON.stringify(astraCollisionBoxes(deck));
  showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
  const originM=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]},raster=new SoftwareRaster();
  const draw=(active,enabled,sky,skyWithoutSun)=>{horizon.mesh.visible=active;scene.userData.sky.galeHaze=enabled;const data=sky.slice();scene.updateMatrixWorld(true);const start=performance.now();raster.draw(scene,camera,{data,width:W,height:H,skyWithoutSun},W,H);return {data,depth:raster.buffer.depth.slice(),receiver:raster.buffer.receivers.slice(),ms:performance.now()-start};};
  for(const id of ['port','starboard','forward-quarter']){
   const a=ASTRA_INSPECTION_VIEWS.find(v=>v.id===id);frameGaleSafeOrbit({root,camera,azimuth:a.yaw,elevation:a.elevation,quality:'balanced',record:ground,chapter,frame:frameAstraExteriorCamera});camera.updateMatrixWorld(true);
   assert(frameAstraGaleGround(ground,{view,camera,scale:.001,originM,elapsedSeconds:0}));
   const sky=renderMarsSkyPixels(camera,scene.userData.sky,W,H),without=draw(false,false,sky),old=draw(true,false,sky),next=draw(true,true,sky);
   assert.deepEqual(old.depth,next.depth);assert.deepEqual(old.receiver,next.receiver);
   let changed=0,near=0,opaqueSky=0,oldError=0,newError=0;
   for(let j=0;j<old.depth.length;j++){const k=j*4,d=rgbDistance(old.data,next.data,k);if(without.depth[j]||!next.depth[j]){near++;assert.equal(d,0,'no original hull/inner terrain or unoccluded sky change');}else if(d){changed++;if(next.depth[j]<.25){opaqueSky++;oldError+=rgbDistance(old.data,sky,k);newError+=rgbDistance(next.data,sky,k);}}}
   console.log({id,changed,near,opaqueSky,oldError,newError,oldMs:old.ms,nextMs:next.ms});
   assert(changed>0);assert(near>20000);
   if(id==='port'){
    assert(opaqueSky>1000);assert(newError<oldError*.4,'actual dense far haze visibly approaches its directional sky');
    // Inject a bright test disk only in one pixel known to be behind the
    // actual opaque measured horizon, and a second unobscured reference.
    const hidden=next.depth.findIndex((q,j)=>q>0&&q<.12&&!without.depth[j]),clear=next.depth.findIndex(q=>q===0);assert(hidden>=0&&clear>=0);
    const disk=sky.slice();for(const j of [hidden,clear])disk.set([255,255,255,255],j*4);
    const behind=draw(true,true,disk,sky);assert.equal(rgbDistance(behind.data,next.data,hidden*4),0);assert.equal(rgbDistance(behind.data,disk,clear*4),0);
    // Warm alternating original/current native frames report costs honestly.
    const timings=[[],[]];for(let i=0;i<10;i++)for(const revised of i%2?[true,false]:[false,true])timings[+revised].push(draw(true,revised,sky).ms);
    console.log('port warm alternating median ms',timings.map(a=>a.sort((a,b)=>a-b)[a.length>>1]));
   }
   if(process.env.WTS_QA){for(const [name,data] of [['sky',sky],['old',old.data],['next',next.data]]){const canvas=createCanvas(W,H);canvas.getContext('2d').putImageData(new ImageData(data,W,H),0,0);await require('node:fs/promises').writeFile(process.env.WTS_QA+'/'+id+'-'+name+'.png',canvas.toBuffer('image/png'));}}
  }
  assert.deepEqual(horizon.mesh.geometry.attributes.position.array,pos);assert.deepEqual(horizon.mesh.geometry.index.array,indices);assert.equal(JSON.stringify(astraCollisionBoxes(deck)),collision);
  // The hardware path retains original seam, fog distance and unmodified
  // sky inputs. It takes its current uniforms from this actual scene.
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader);horizon.mesh.onBeforeRender(null,scene);
  assert.equal(shader.uniforms.galeSkyEnabled.value,1);assert(shader.uniforms.galeZenith.value.equals(scene.userData.sky.zenith));assert(shader.uniforms.galeSun.value.equals(scene.userData.sky.direction));
  assert.match(shader.fragmentShader,/inverseTransformDirection\(-vViewPosition,viewMatrix\)/);assert.match(shader.fragmentShader,/linearToOutputTexel/);assert.match(shader.fragmentShader,/smoothstep\(\.2,\.95,fogFactor\)\*\(1\.-galeEdgeMix\)/);assert.match(shader.fragmentShader,/galeEdgeMix/);assert.match(shader.fragmentShader,/fogDensity \* fogDensity \* vFogDepth \* vFogDepth/);
  assert(frameAstraGaleGround(ground,{view,camera,scale:.001,originM,elapsedSeconds:(22-10.5)*SOLAR_DAY_SECONDS.mars/24}));horizon.mesh.onBeforeRender(null,scene);assert.equal(shader.uniforms.galeDay.value,0);assert(shader.uniforms.galeZenith.value.equals(scene.userData.sky.zenith));
  await scene.userData.catalogueSky?.pending;const nightSky=renderMarsSkyPixels(camera,scene.userData.sky,W,H),nightOff=draw(false,false,nightSky),nightOld=draw(true,false,nightSky),nightNext=draw(true,true,nightSky);
  assert.deepEqual(nightOld.depth,nightNext.depth);assert.deepEqual(nightOld.receiver,nightNext.receiver);
  for(let i=0;i<nightNext.depth.length;i++)if(nightOff.depth[i]||!nightNext.depth[i])assert.equal(rgbDistance(nightOld.data,nightNext.data,i*4),0);

  // Actual source sky through live Gale clock at same inspected camera.
  const priorDocument=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
  try{
   const retained=createCanvas(W,H).getContext('2d');
   for(const t of [300,301,302,303,304,305,306,307,308,309,310,311,(22-10.5)*SOLAR_DAY_SECONDS.mars/24,(22-10.5)*SOLAR_DAY_SECONDS.mars/24+1]){
    assert(frameAstraGaleGround(ground,{view,camera,scale:.001,originM,elapsedSeconds:t}));
    retained.clearRect(0,0,W,H);const fresh=createCanvas(W,H).getContext('2d');
    assert.deepEqual(paintMarsSky(retained,W,H,camera,scene.userData.sky),paintMarsSky(fresh,W,H,camera,scene.userData.sky));
    assert.deepEqual(retained.getImageData(0,0,W,H).data,fresh.getImageData(0,0,W,H).data);
   }
  }finally{globalThis.document=priorDocument;}
  scene.userData.sky.galeHaze=false;horizon.mesh.onBeforeRender(null,scene);assert.equal(shader.uniforms.galeSkyEnabled.value,0);
 }finally{releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);}
});
test('software sky capture excludes solar disk only for opted-in horizon; original sky appearance remains identical',()=>{
 const oldDocument=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{
  const camera=new T.PerspectiveCamera(62,W/H,.045,15000);camera.position.set(0,0,0);camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);
  const sky={day:1,direction:new T.Vector3(0,0,-1),zenith:new T.Color(0x755745),horizon:new T.Color(0xc7966b),ground:new T.Color(0x997c5f),marsOptics:{dust:.02,pressureVisual:1,twilight:0}};
  const a=createCanvas(W,H).getContext('2d'),b=createCanvas(W,H).getContext('2d');
  assert.equal(paintMarsSky(a,W,H,camera,sky),null);const noDisk=paintMarsSky(b,W,H,camera,{...sky,galeHaze:true});
  assert(noDisk instanceof Uint8ClampedArray);const full=b.getImageData(0,0,W,H).data;
  assert.deepEqual(full,a.getImageData(0,0,W,H).data);
  const k=(Math.floor(H/2)*W+Math.floor(W/2))*4;assert(rgbDistance(noDisk,full,k)>30);
  assert.equal(rgbDistance(noDisk,full,0),0);
 }finally{globalThis.document=oldDocument;}
});

test('retained exact Gale sky rays preserve fresh pixels across changing weather, sun, camera, and canvas',()=>{
 const oldDocument=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{
  const camera=new T.PerspectiveCamera(62,W/H,.045,15000);camera.position.set(0,0,0);camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);
  const sky={day:1,direction:new T.Vector3(0,0,-1),zenith:new T.Color(0x755745),horizon:new T.Color(0xc7966b),ground:new T.Color(0x997c5f),marsOptics:{dust:.02,pressureVisual:1,twilight:0},galeHaze:true};
  const canvas=createCanvas(W,H);let ctx=canvas.getContext('2d'),previous=null,changed=0,disk=0;
  const compare=(w,h)=>{
   ctx.clearRect(0,0,w,h);
   const fresh=createCanvas(w,h).getContext('2d'),a=paintMarsSky(ctx,w,h,camera,sky),b=paintMarsSky(fresh,w,h,camera,sky),pixels=ctx.getImageData(0,0,w,h).data;
   assert.deepEqual(a,b,'undisc sky');assert.deepEqual(pixels,fresh.getImageData(0,0,w,h).data,'full sky, including actual solar disk');
   if(a)disk++;
   if(previous?.length===pixels.length&&pixels.some((v,i)=>v!==previous[i]))changed++;previous=pixels;
  };
  for(let step=0;step<12;step++){sky.direction.set(.001*step,.0002*step,-1).normalize();sky.day=1-step*.014;sky.marsOptics.dust=.02+step*.017;sky.marsOptics.twilight=step*.01;sky.zenith.r=.2+step*.02;compare(W,H);}
  assert(changed>=10&&disk===12);
  // Translation must not invalidate sky rays; changing rotation/projection,
  // the existing coarse canvas dimensions, or ordinary mode must not reuse obsolete rays.
  camera.position.x=312;camera.updateMatrixWorld(true);compare(W,H);compare(W,H);
  camera.rotation.y=.21;camera.updateMatrixWorld(true);compare(W,H);compare(W,H);compare(W,H);
  camera.fov=80;camera.updateProjectionMatrix();compare(W,H);compare(W,H);compare(W,H);
  canvas.width=480;canvas.height=330;ctx=canvas.getContext('2d');camera.aspect=480/330;camera.updateProjectionMatrix();compare(480,330);compare(480,330);compare(480,330);
  sky.day=0;sky.direction.set(0,1,0);sky.marsOptics.twilight=.9;compare(480,330);compare(480,330);
  sky.galeHaze=false;compare(480,330);sky.galeHaze=true;compare(480,330);compare(480,330);compare(480,330);
 }finally{globalThis.document=oldDocument;}
});
