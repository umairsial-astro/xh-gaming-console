import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {stationMapContext,stationMapDetail} from '../src/astra-context-map-v189.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {startFlight} from '../src/navigation-flight-v160.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {createSpaceView} from '../src/space-view-v168.mjs';import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {MARS_MDIM,marsMdimAsset,marsVisualRotation,marsMdimBodyUV,applyMdimFallbackUV} from '../src/mars-mdim-render-v198.mjs';import {marsStationMapPoint,marsStationMapText} from '../src/mars-station-map-v198.mjs';
import {makeContinuityGlobe,eastUpSouth} from '../src/mars-geo-continuity-v124.mjs';import {geoFromRadial,radialFromGeo} from '../src/mars-geodesic-flight-v133.mjs';
const body=BODIES.find(b=>b.id==='mars'),epoch=Date.parse('2026-12-27T14:47:11.822Z'),RAD=Math.PI/180;
const radial=(lat,lon)=>new T.Vector3(Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD));
const wrap=n=>((n%1)+1)%1;const diff=(a,b)=>Math.min(Math.abs(a-b),1-Math.abs(a-b));
const sha={high:'3bb70781e6d9c5d0f6ebdb8fe84309ce98d518b1a62020a2e336e676d8c43a3e',low:'2445e3984b14f9ad6f4764ab3bdbdfcae029cca14cf4ba67752ee7f87554e2a0'};
function decode(k){const file=readFileSync(new URL('../assets/mars-globe/Mars-MDIM21-'+k+'.webp',import.meta.url));assert.equal(createHash('sha256').update(file).digest('hex'),sha[k]);const rgba=execFileSync('python',['-c','import sys,io,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:file,maxBuffer:16e6});const w=rgba.readUInt32LE(0),h=rgba.readUInt32LE(4),bytes=new Uint8Array(rgba.subarray(8));return {w,h,bytes,texture:()=>{const m=new T.DataTexture(bytes,w,h);m.flipY=true;m.needsUpdate=true;return m;}};}
function readRGB(image,u,v){let i=(Math.min(image.h-1,Math.max(0,Math.floor((1-v)*image.h)))*image.w+Math.floor(wrap(u)*image.w))*4;return Array.from(image.bytes.subarray(i,i+3));}
test('same source longitude/latitude in CPU UV, GPU expression, and original Surveyor optical globe, source registration exact',()=>{
 const standard=new T.SphereGeometry(1,24,16),mesh=new T.Mesh(standard);const original=Array.from(standard.attributes.uv.array);applyMdimFallbackUV(mesh,true);const p=standard.attributes.position,uv=standard.attributes.uv,scale=MARS_MDIM.radialAxesKm[1]/MARS_MDIM.radialAxesKm[0];let err=0;
 for(let i=0;i<p.count;i++){const v=new T.Vector3(p.getX(i),p.getY(i)*scale,p.getZ(i)),m=marsMdimBodyUV(v);if(m.longitudeDeg!==null)err=Math.max(err,diff(wrap(uv.getX(i)),m.u));err=Math.max(err,Math.abs(uv.getY(i)-m.v));}
 assert(err<1e-6);applyMdimFallbackUV(mesh,false);assert.deepEqual(Array.from(standard.attributes.uv.array),original);
 const g=makeContinuityGlobe(null,{software:true,radius:100}),geo=g.attributes.position,guv=g.attributes.uv;let same=0,max=0;
 for(let i=0;i<geo.count;i+=3){const v=new T.Vector3().fromBufferAttribute(geo,i).normalize(),ll=geoFromRadial(v);const m=marsMdimBodyUV(radial(ll.latitudeDeg,ll.longitudeDeg));if(Math.abs(ll.latitudeDeg)<89.999){max=Math.max(max,diff(wrap(guv.getX(i)),m.u),Math.abs(guv.getY(i)-m.v));same++;}}
 assert(same>100);assert(max<1e-5);console.log('actual CPU ellipsoid vertex UV maximum error',err,'original Surveyor globe registered UV max',max,'checked',same);
});
test('actual illustrative station datum maps to known source coverage without position mutation, poles/date line safe',()=>{
 const centre=[1e8,0,-2e8],rot=marsVisualRotation(body,epoch);
 for(const [lat,lon,expect] of [[-4.6,137.4,'USGS local Gale'],[0,179.9,'MOLA'],[89.999,-45,'MOLA'],[-89.999,120,'MOLA']]){const p=radial(lat,lon).applyQuaternion(rot).multiplyScalar(3530).add(new T.Vector3(...centre)).toArray(),before=JSON.stringify(p),q=marsStationMapPoint(body,p,centre,epoch);assert(q.illustrative&&!q.dispatchLinked);assert(Math.abs(q.latitudeDeg-lat)<1e-8);assert(Math.abs(q.longitudeDeg-lon)<1e-4);assert(q.sourceCoverage.includes(expect));assert(Math.abs(q.rangeKm-3530)<1e-8);assert.equal(JSON.stringify(p),before);assert.match(marsStationMapText(q),/not measured current position.*separate/);console.log(lat,lon,q.sourceCoverage);}
 const pole=radial(90,0).applyQuaternion(rot).multiplyScalar(3530).toArray();assert.equal(marsStationMapPoint(body,pole,[0,0,0],epoch).longitudeDeg,null);assert.equal(marsStationMapPoint(body,[1e6,0,0],[0,0,0],epoch),null);
});
test('actual shared source CPU image and GPU shader body transform use same map, lazy source lifecycle and no camera/observer writes',async()=>{
 const images={high:decode('high'),low:decode('low')};assert.deepEqual([images.high.w,images.high.h],MARS_MDIM.high);assert.deepEqual([images.low.w,images.low.h],MARS_MDIM.low);
 const cases=[[-4.6,137.4],[35,-105],[-45,60]];
 for(const [tier,software] of [['high',true],['low',false]]){
  const scene=new T.Scene(),W=480,H=330,camera=new T.PerspectiveCamera(62,W/H,.01,1000),asset=marsMdimAsset(tier==='low'?'low':'high'),image=images[tier],texture=image.texture(),requests=[];
  let sun=[1,0,0];const lookup=id=>id==='mars'?[0,0,0]:sun;
  const loader={load(url,ok){requests.push(url);queueMicrotask(()=>ok(texture));return texture;}};
  const view=createSpaceView({scene,camera,software,loadDefaults:false,streamingAssets:true,mobile:tier==='low',bodyIds:['mars'],lookup,textureLoader:loader,fetchImpl:async()=>new Response('',{status:404})});
  await view.setPlanetAssets({mars:asset});assert.equal(requests.length,0);assert(!view.visualSource('mars').ready);
  for(const [lat,lon] of cases){const v=radial(lat,lon),ob=v.clone().applyQuaternion(marsVisualRotation(body,epoch)).multiplyScalar(3530);sun=ob.clone().multiplyScalar(1e5).toArray();const observer=ob.toArray(),before=JSON.stringify(observer);camera.position.set(0,0,0);camera.lookAt(ob.clone().negate());camera.updateMatrixWorld(true);const cameraQ=camera.quaternion.toArray();view.update({observerKm:observer,unixMs:epoch,selectedBodyId:'mars'});await new Promise(r=>setImmediate(r));view.update({observerKm:observer,unixMs:epoch,selectedBodyId:'mars'});assert.equal(JSON.stringify(observer),before);assert.deepEqual(camera.quaternion.toArray(),cameraQ);assert(view.visualSource('mars').ready);
   const shader=view.group.children.find(o=>o.name==='Mars / real angular disk'),u=shader.material.uniforms;assert.equal(u.uMarsMdimSourceUV.value,1);assert.equal(u.uMap.value,texture);assert.match(shader.material.fragmentShader,/atan\(c.x,c.z\).*TAU\+\.5/);assert.match(shader.material.fragmentShader,/uv.y=1.0-uv.y/);const local=ob.clone().normalize().applyMatrix3(u.uBodyFromScene.value),uv=marsMdimBodyUV(local);assert(Math.abs(uv.latitudeDeg-lat)<1e-8);assert(Math.abs(uv.longitudeDeg-lon)<1e-8);
   if(software){const fallback=view.group.children.find(o=>o.name==='Mars / CPU orbital view');assert.equal(fallback.userData.globe.material.map,texture);assert(fallback.visible);scene.updateMatrixWorld(true);const im=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,camera,{data:im,width:W,height:H},W,H);const c=(Math.floor(H/2)*W+Math.floor(W/2))*4,pixel=Array.from(im.subarray(c,c+3)),rgb=readRGB(image,uv.u,uv.v);assert(pixel.some(x=>x>30));assert(pixel[0]>=pixel[2]);assert(pixel.every((x,i)=>Math.abs(x-rgb[i])<12));console.log('actual CPU source center',lat,lon,'true source pixel',rgb,'rendered RGB',pixel);const out=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)out.set(im.subarray(i*4,i*4+3),i*3);writeFileSync(new URL('../qa/mdim-'+lat+'-'+lon+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),out]));}
   else{assert(shader.visible);console.log('GPU shader exact bound body/map UV',lat,lon,uv.u,uv.v,'(uniform/source geometry verified; not hardware pixel test)');}
  }assert.equal(requests.length,1);view.releaseStreamTextures();await new Promise(r=>setImmediate(r));assert(!view.visualSource('mars').ready);assert.equal(view.streamInventory().ownedDecodedBytes,0);view.dispose();
 }
});

test('actual existing Astra map displays nearby source reference while far solar chart and mission remain unchanged',()=>{
 const f=startFlight(body,gameBodyCenter({},'mars',epoch));const m={astraNavigation:f};const world={m,activeAstra:()=>true},p=JSON.stringify(m);
 const model=stationMapContext(world,epoch);assert(model.marsReference?.illustrative);assert.match(stationMapDetail(model),/Mars game-map centre-line point.*illustrative spin.*chapters are still separate/);assert.equal(JSON.stringify(m),p);
 f.position=[1e12,0,0];const far=stationMapContext(world,epoch);assert.equal(far.marsReference,null);assert.doesNotMatch(stationMapDetail(far),/Mars game-map centre-line point/);
});
