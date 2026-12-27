import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {createSpaceView} from '../src/space-view-v168.mjs';import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {PLUTO_MVIC,plutoMvicAsset,plutoSourceUV} from '../src/pluto-mvic-render-v203.mjs';
const b=BODIES.find(x=>x.id==='pluto'),RAD=Math.PI/180,epoch=Date.parse('2026-12-27T17:15:00Z');
const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),(b.tiltDeg||0)*RAD).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),((epoch%(Math.abs(b.siderealHours||24)*3600000))/(Math.abs(b.siderealHours||24)*3600000))*Math.PI*2*Math.sign(b.siderealHours||1)));
const radial=(lat,lon)=>new T.Vector3(-Math.cos(lat*RAD)*Math.cos(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.sin(lon*RAD));
const source=name=>new URL('../assets/planetary/pluto/pia11707/'+name,import.meta.url),meta=JSON.parse(readFileSync(source('manifest.json')));
function decode(path){const f=readFileSync(path),r=execFileSync('python',['-c','import sys,io,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:f,maxBuffer:20e6});const w=r.readUInt32LE(0),h=r.readUInt32LE(4),data=new Uint8Array(r.subarray(8));return{w,h,data,texture(){const t=new T.DataTexture(data,w,h);t.flipY=true;t.needsUpdate=true;return t;},sha:createHash('sha256').update(f).digest('hex')};}
const low=decode(source('pluto-mvic-low.webp')),high=decode(source('pluto-mvic-high.webp')),maskLow=decode(source('coverage-low.png')),maskHigh=decode(source('coverage-high.png'));
const color=(image,u,v)=>{const k=(Math.min(image.h-1,Math.max(0,Math.floor((1-v)*image.h)))*image.w+Math.min(image.w-1,Math.floor(u*image.w)))*4;return Array.from(image.data.subarray(k,k+3));};
const luminance=a=>a.reduce((x,y)=>x+y,0)/3;
test('source registration exact body-coordinate convention, conservative no-data map and source asset hashes',()=>{
 const globe=new T.SphereGeometry(1,40,24),p=globe.attributes.position,uv=globe.attributes.uv;
 for(let i=0;i<p.count;i++){const q=plutoSourceUV([p.getX(i),p.getY(i),p.getZ(i)]);if(q.longitudeDeg!==null){const d=Math.abs(q.u-uv.getX(i));assert(Math.min(d,1-d)<1e-6);}assert(Math.abs(q.v-uv.getY(i))<1e-6);}
 assert.equal(low.sha,meta.files.low.sha256);assert.equal(high.sha,meta.files.high.sha256);assert.equal(maskLow.sha,meta.files.low.maskSHA256);assert.equal(maskHigh.sha,meta.files.high.maskSHA256);
 for(const [img,mask,tier] of [[low,maskLow,'low'],[high,maskHigh,'high']]){let known=0,sphere=0,total=0;for(let j=0;j<img.h;j++){const w=Math.cos((.5-(j+.5)/img.h)*Math.PI);for(let i=0;i<img.w;i++){const k=(j*img.w+i)*4,m=mask.data[k];assert(m===0||m===255);total+=w;if(m){known++;sphere+=w;}else{assert(img.data[k]===35&&img.data[k+1]===39&&img.data[k+2]===43);}}}assert(Math.abs(known/(img.w*img.h)-meta.files[tier].estimatedCoverage.raster)<1e-8);assert(Math.abs(sphere/total-meta.files[tier].estimatedCoverage.sphereArea)<1e-8);assert(sphere/total>.78&&sphere/total<.79);}
 const s=plutoSourceUV(radial(19.51,178.69).toArray()),o=plutoSourceUV(radial(7.86,92.05).toArray()),e=plutoSourceUV(radial(6.86,109.42).toArray());assert(luminance(color(high,s.u,s.v))>145);assert(luminance(color(high,o.u,o.v))<90);assert(luminance(color(high,e.u,e.v))<120);
});
test('actual source lazy CPU and GPU globe path, physical angular scale/owner unaffected, no-data and distinct local colours',async()=>{
 for(const [software,quality,img,tier] of [[true,'balanced',low,'low'],[false,'high',high,'high']]){
  const scene=new T.Scene(),W=480,H=330,camera=new T.PerspectiveCamera(62,W/H,.01,700),asset=plutoMvicAsset(software,quality),lookups={sun:[1,0,0]},calls=[],textures=[],disposed=[];
  const loader={load(url,ok){calls.push(url);const t=img.texture();textures.push(t);t.addEventListener('dispose',()=>disposed.push(t));queueMicrotask(()=>ok(t));return t;}};
  const lookup=id=>id==='pluto'?[0,0,0]:lookups.sun;
  const view=createSpaceView({scene,camera,software,streamingAssets:true,loadDefaults:false,mobile:software,bodyIds:['pluto'],lookup,textureLoader:loader,fetchImpl:async()=>new Response('',{status:404})});
  const tick=()=>new Promise(r=>setImmediate(r));
  await view.setPlanetAssets({pluto:asset});assert.equal(calls.length,0);assert(!view.visualSource('pluto').ready);
  // Far offscreen/unselected source does not load.
  camera.position.set(0,0,0);camera.lookAt(1,0,0);view.update({observerKm:[1e8,0,0],unixMs:epoch,selectedBodyId:'mars',starVisibility:0});await tick();assert.equal(calls.length,0);
  for(const [lat,lon,label] of [[19.51,178.69,'sputnik'],[10,20,'other-hemisphere'],[-65,180,'unobserved-south']]){
   const ob=radial(lat,lon).applyQuaternion(rotation).multiplyScalar(4200);lookups.sun=ob.clone().multiplyScalar(1e5).toArray();const obs=ob.toArray(),before=JSON.stringify(obs);
   camera.position.set(0,0,0);camera.lookAt(ob.clone().negate());camera.updateMatrixWorld(true);const q=camera.quaternion.toArray();
   let samples=view.update({observerKm:obs,unixMs:epoch,selectedBodyId:'pluto',starVisibility:0});await tick();samples=view.update({observerKm:obs,unixMs:epoch,selectedBodyId:'pluto',starVisibility:0});
   const s=samples[0];assert.equal(JSON.stringify(obs),before);assert.deepEqual(camera.quaternion.toArray(),q);assert.equal(s.id,'pluto');assert(Math.abs(s.rangeKm-4200)<1e-8);assert(Math.abs(s.angularRadiusRad-Math.asin(b.radiusKm/4200))<1e-8);
   assert(view.visualSource('pluto').ready);assert.match(view.visualSource('pluto').label,/PIA11707.*processed colour.*charcoal source gaps are no-data/);
   const disk=view.group.children.find(o=>o.name==='Pluto / real angular disk'),u=disk.material.uniforms;assert.equal(u.uHasMap.value,1);assert.equal(u.uMap.value.image.width,img.w);assert.equal(u.uMap.value.image.height,img.h);
   const local=ob.clone().normalize().applyMatrix3(u.uBodyFromScene.value),st=plutoSourceUV(local.toArray());assert(Math.abs(st.longitudeDeg-lon)<1e-8);assert(Math.abs(st.latitudeDeg-lat)<1e-8);assert.equal(u.uOffset.value,0);
   const expected=color(img,st.u,st.v);
   if(software){const mesh=view.group.children.find(o=>o.name==='Pluto / CPU orbital view');assert(mesh.visible);assert.equal(mesh.userData.globe.material.map,u.uMap.value);assert(u.uMap.value.userData.orbitalBilinear);scene.updateMatrixWorld(true);const r=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4),t=performance.now();r.draw(scene,camera,{data,width:W,height:H},W,H);const elapsed=performance.now()-t,c=(Math.floor(H/2)*W+Math.floor(W/2))*4,actual=Array.from(data.subarray(c,c+3));assert(actual.every((n,i)=>Math.abs(n-expected[i])<18),JSON.stringify({label,expected,actual}));const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(data.subarray(i*4,i*4+3),i*3);writeFileSync(new URL('../qa/'+tier+'-'+label+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));console.log(tier,label,'expected source',expected,'actual disk',actual,'native frame',elapsed.toFixed(2),'ms');}
   else{assert(disk.visible);assert.match(disk.material.fragmentShader,/atan\(n.z,-n.x\)/);console.log(tier,label,'exact source UV',st.u,st.v,'GPU uniform binding, not hardware pixels');}
   if(label==='unobserved-south')assert.deepEqual(expected,[35,39,43]);if(label==='other-hemisphere')assert.notDeepEqual(expected,[35,39,43]);
  }
  assert.equal(calls.length,1);assert(view.streamInventory().ownedDecodedBytes===img.w*img.h*4);view.releaseStreamTextures();await tick();assert(!view.visualSource('pluto').ready);assert.equal(view.streamInventory().ownedDecodedBytes,0);assert.equal(disposed.length,1);view.dispose();
 }
});
test('source dimension mismatch falls back without fake credits, retries only at existing stream cadence, pending dispose safe',async()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,480/330,.01,700);camera.lookAt(-1,0,0);const pending=[],calls=[],disposes=[];let first=true;
 const loader={load(url,ok){calls.push(url);const t=first?new T.Texture({width:42,height:21}):low.texture();first=false;t.addEventListener('dispose',()=>disposes.push(t));pending.push(()=>ok(t));return t;}};
 const lookup=id=>id==='pluto'?[0,0,0]:[1e5,0,0],view=createSpaceView({scene,camera,software:true,mobile:true,streamingAssets:true,loadDefaults:false,bodyIds:['pluto'],lookup,textureLoader:loader,fetchImpl:async()=>new Response('',{status:404})});
 const advance=async t=>{view.update({observerKm:[4200,0,0],unixMs:epoch,assetNowMs:t,selectedBodyId:'pluto',starVisibility:0});while(pending.length)pending.shift()();await new Promise(r=>setImmediate(r));};
 await view.setPlanetAssets({pluto:plutoMvicAsset(true)});await advance(0);assert(!view.visualSource('pluto').ready);assert.match(view.visualSource('pluto').label,/not resident/);assert(view.streamInventory().retry.includes('pluto'));assert.equal(disposes.length,1);
 await advance(1000);assert.equal(calls.length,1);await advance(16000);assert.equal(calls.length,2);assert(view.visualSource('pluto').ready);view.releaseStreamTextures();await new Promise(r=>setImmediate(r));assert.equal(disposes.length,2);assert(!view.visualSource('pluto').ready);
 view.update({observerKm:[4200,0,0],unixMs:epoch,assetNowMs:17000,selectedBodyId:'pluto',starVisibility:0});assert.equal(calls.length,3);view.dispose();while(pending.length)pending.shift()();await new Promise(r=>setImmediate(r));assert.equal(disposes.length,3);
});
