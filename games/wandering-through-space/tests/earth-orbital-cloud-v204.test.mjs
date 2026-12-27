import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {positionKm} from '../src/cosmos-data-v160.mjs';
import {profile} from '../src/planetary/earth.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas'),W=480,H=330,epoch=Date.parse('2026-12-27T14:47:11.822Z');
const cloudFile=await fs.readFile(new URL(profile.cloudTextureUrl)),earthFile=await fs.readFile(new URL(profile.globeTextureUrl));
const hashGit=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(hashGit(cloudFile),'de6f2605e35320f599aa1b533773d97d96d6b336');assert.equal(hashGit(earthFile),'dab8b04626e3ca9de4f9aaac565a458c5a4103eb');
const cloudRaw=await sharp(cloudFile).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.equal(cloudRaw.info.width,2048);assert.equal(cloudRaw.info.height,1024);
let lo=255,hi=0;for(let i=0;i<cloudRaw.data.length;i+=4){assert.equal(cloudRaw.data[i],255);assert.equal(cloudRaw.data[i+1],255);assert.equal(cloudRaw.data[i+2],255);lo=Math.min(lo,cloudRaw.data[i+3]);hi=Math.max(hi,cloudRaw.data[i+3]);}assert.equal(lo,0);assert.equal(hi,253);
const sourceImages=new Map([[profile.cloudTextureUrl,await loadImage(cloudFile)],[profile.globeTextureUrl,await loadImage(earthFile)]]);
const spec={map:profile.globeTextureUrl,cloudMap:profile.cloudTextureUrl,profile,cloudOpacity:.65,cloudWindMps:12,source:profile.provenance||profile.sources};
function fixture(viewFactory=createSpaceView,Raster=SoftwareRaster,{streaming=true,software=true}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.00005,18000),loader={load(url,ok,progress,fail){const img=sourceImages.get(url);const t=new T.Texture(img);if(img)queueMicrotask(()=>ok(t));else queueMicrotask(()=>fail?.(Error('Source missing in test')));return t;}};
 const view=viewFactory({scene,camera,software,mobile:true,loadDefaults:false,streamingAssets:streaming,bodyIds:['earth'],textureLoader:loader,fetchImpl:async()=>new Response('',{status:404})});
 const disk=view.group.children.find(o=>o.name==='Earth / real angular disk'),globe=view.group.children.find(o=>o.name==='Earth / CPU orbital view')?.userData.globe;
 const raster=new Raster(),buffer=new Uint8ClampedArray(W*H*4);
 function update(t=epoch,range=18000,phase='full',assetNowMs=0){const center=new T.Vector3(...positionKm('earth',t)),sun=new T.Vector3(...positionKm('sol',t)).sub(center).normalize(),side=new T.Vector3(-sun.z,0,sun.x).normalize(),offset=phase==='full'?sun:phase==='night'?sun.multiplyScalar(-1):side;const observer=center.clone().addScaledVector(offset,range);camera.lookAt(center.clone().sub(observer));camera.updateMatrixWorld(true);const state=camera.quaternion.toArray();const samples=view.update({observerKm:observer.toArray(),unixMs:t,selectedBodyId:'earth',starVisibility:0,assetNowMs});assert.deepEqual(camera.quaternion.toArray(),state);scene.updateMatrixWorld(true);return samples[0];}
 async function ready(){await view.setPlanetAssets({earth:spec});for(let i=0;i<20;i++){update();await new Promise(x=>setImmediate(x));if(disk.material.uniforms.uHasClouds.value&&disk.material.uniforms.uHasMap.value)return;}assert.fail('source assets not ready');}
 function pixels(){buffer.fill(0);raster.draw(scene,camera,{data:buffer,width:W,height:H},W,H);return Uint8ClampedArray.from(buffer);}
 const png=async(name,pix)=>{if(process.env.WTS_CLOUD_QA_DIR)await sharp(Buffer.from(pix),{raw:{width:W,height:H,channels:4}}).png().toFile(process.env.WTS_CLOUD_QA_DIR+'/'+name+'.png');};
 return{scene,camera,view,disk,globe,raster,ready,update,pixels,png,dispose:()=>view.dispose()};
}
const changed=(a,b)=>{let count=0,mean=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<3;j++){const x=Math.abs(a[i+j]-b[i+j]);d+=x;mean+=x;max=Math.max(max,x);}if(d)count++;}return{count,mean:mean/(a.length/4*3),max};};
test('native compatibility Earth displays existing exact source alpha clouds with source phase, lifecycle and day/night geometry',async()=>{
 const doc=globalThis.document;globalThis.document={createElement:name=>{assert.equal(name,'canvas');return createCanvas(1,1);}};
 const q=fixture();try{await q.ready();const u=q.disk.material.uniforms,mat=q.globe.material,cloud=mat.userData.earthOrbitalCloud;
 assert(cloud&&cloud.map===u.uCloudMap.value);assert.equal(cloud.opacity,.65);
 const sample=q.update(),phase=cloud.phase;assert.equal(cloud.phase,u.uCloudPhase.value);
 const source=q.pixels(),mask=q.raster.earthCloudSources.get(cloud.map),cache=q.raster.earthCloudCache.get(cloud.map);assert.equal(mask.width,1024);assert.equal(mask.height,512);assert(mask.levels.reduce((n,l)=>n+l.data.byteLength,0)<700000);assert(cache.allocatedBytes<7000000);await q.png('earth-source-clouds',source);const depth=Array.from(q.raster.buffer.depth),geom=q.globe.geometry,observer=q.scene.userData.spaceObserverKm.slice();
 const snapshot=mat.userData.earthOrbitalCloud;delete mat.userData.earthOrbitalCloud;const noCloud=q.pixels();await q.png('earth-no-clouds',noCloud);assert.deepEqual(Array.from(q.raster.buffer.depth),depth);assert.equal(q.globe.geometry,geom);assert.deepEqual(q.scene.userData.spaceObserverKm,observer);mat.userData.earthOrbitalCloud=snapshot;
 const diff=changed(source,noCloud);assert(diff.count>9000&&diff.max>50);console.log('real source cloud blend native 480×330',diff, 'disk fraction', sample.illuminatedFraction);
 q.update(epoch+2*86400000);assert.notEqual(cloud.phase,phase);assert.equal(cloud.phase,u.uCloudPhase.value);
 const moving=q.pixels(),fresh=q.raster.earthCloudCache.get(cloud.map);assert.notEqual(fresh,cache);assert(changed(source,moving).count>5000);assert(Math.abs(fresh.phase-cloud.phase)<=.5/(2*mask.width)+1e-12);
 // Phase changes independently of body geometry/camera; an explicit test
 // override at this fixed frame is only for source-layer verification.
 const phaseNow=cloud.phase;cloud.phase=phase;const frozen=q.pixels();assert(changed(moving,frozen).count>4000);cloud.phase=phaseNow;const restored=q.pixels();assert.deepEqual(restored,moving);console.log('source cloud CPU cache bytes',mask.levels.reduce((n,l)=>n+l.data.byteLength,0),fresh.allocatedBytes);
 q.update(epoch,18000,'night');const night=q.pixels();await q.png('earth-night-clouds',night);assert(q.view.samples[0].illuminatedFraction<1e-8);assert(night.reduce((n,x,i)=>i%4===3?n:Math.max(n,x),0)<100);
 q.update(epoch,18000,'half');const half=q.pixels();await q.png('earth-half-clouds',half);assert(Math.abs(q.view.samples[0].illuminatedFraction-.5)<1e-8);
 // No duplicate geometry or source memory; normal explicit streaming eviction clears the marker.
 assert.equal(q.view.streamInventory().ownedTextureCount,2);q.view.releaseStreamTextures();assert.equal(mat.userData.earthOrbitalCloud,undefined);assert.equal(u.uHasClouds.value,0);assert.equal(mat.map,null);await new Promise(x=>setImmediate(x));assert.equal(q.view.streamInventory().ownedTextureCount,0);
 }finally{q.dispose();globalThis.document=doc;}
});
test('native WebGL path keeps the same cloud source contract and never allocates a CPU cloud layer',async()=>{
 const q=fixture(createSpaceView,SoftwareRaster,{streaming:false,software:false});try{await q.ready();const u=q.disk.material.uniforms;assert.equal(u.uHasClouds.value,1);assert.equal(u.uCloudOpacity.value,.65);assert.equal(u.uCloudMap.value.image,sourceImages.get(profile.cloudTextureUrl));assert(!q.globe);const a=q.update();assert(a.illuminatedFraction>.99);assert.match(q.disk.material.fragmentShader,/surface=mix\(surface,cloud.rgb,cloud.a\*uCloudOpacity\)/);
 }finally{q.dispose();}
});
