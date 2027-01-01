import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import test from 'node:test';import assert from 'node:assert/strict';
import {createSpaceView,planetRingRows} from '../src/space-view-v168.mjs';
import {profile} from '../src/planetary/saturn.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {heading} from '../src/navigation-flight-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {InspectionSourceAA,RenderStage} from '../src/render-stage-continuity-v124.mjs';
import {stationaryAstraExterior,stationarySaturnOpticalAA} from '../src/astra-pilot-art-v127.mjs';
import {frameStationSkyContact,toggleStationOpticalView,frameStationOpticalView,clearStationOpticalView} from '../src/astra-target-view-v190.mjs';
test('actual historical Saturn source at recorded optical range: exact quarter-sample resolution improves ring and limb without geometry or flight changes',async()=>{
const sharp=createRequire(import.meta.url)('sharp');
const epoch=Date.parse('2027-01-01T16:11:23.460Z'),m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));
const f=stationFlight(m),observer=f.position.slice();
const decode=async url=>{let {data,info}=await sharp(fileURLToPath(url)).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height);t.flipY=true;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const map=await decode(profile.globeTextureUrl),ringMap=await decode(profile.ringTextureUrl);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(Math.tan(31*Math.PI/180)/512)*180/Math.PI,1363/936,.00005,18000);scene.add(camera);
const view=createSpaceView({scene,camera,software:true,bodyIds:['saturn'],loadDefaults:false,lookup:(id,ms)=>gameBodyCenter(f,id,ms),fetchImpl:async()=>{throw Error('isolated');}});
await view.setPlanetAssets({saturn:{map,ringMap,profile}});camera.lookAt(new T.Vector3(...gameBodyCenter(f,'saturn',epoch)).sub(new T.Vector3(...observer)));camera.updateMatrixWorld(true);
view.update({observerKm:observer,unixMs:epoch,starVisibility:0,opticalBodyId:'saturn',assetViewport:{width:760,height:522}});scene.updateMatrixWorld(true);
const body=view.group.children.find(o=>o.name==='Saturn / CPU orbital view'),g=body.userData.globe;assert(Math.abs(view.samples[0].rangeKm-1527249215.613618)<.01);assert.equal(map.image.width,2048);assert.equal(ringMap.image.width,4096);assert.equal(body.children.length-1,planetRingRows(profile).length);assert.equal(g.material.map,map);for(const o of body.children.slice(1))assert.equal(o.material.map,ringMap);
const draw=(r,W,H,sample=null)=>{const a=new Uint8ClampedArray(W*H*4);for(let i=3;i<a.length;i+=4)a[i]=255;r.draw(scene,camera,{data:a,width:W,height:H},W,H,sample);return a;};
const down=(a,W,H,N)=>{const b=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++){let s=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++)s+=a[((y*N+j)*W*N+x*N+i)*4+c];b[(y*W+x)*4+c]=s/N**2;}return b;};
const err=(a,b)=>{let n=0,E=0,miss=0,extra=0;for(let i=0;i<a.length;i+=4){let v=a[i]+a[i+1]+a[i+2],w=b[i]+b[i+1]+b[i+2];if(v||w){n++;E+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(v<3&&w>12)miss++;if(v>12&&w<3)extra++;}}return {n,E:Math.round(E/n/3*100)/100,miss,extra};};
const actualGeometries=body.children.map(o=>[o.geometry,o.material,o.material.map]),aa=new InspectionSourceAA();
const root=new T.Group(),deck=new T.Group(),world={m,settings:{camera:'third-person'},software:true,camera,stage:{canvas:{width:760,height:522},host:{dataset:{stationViewContact:'saturn'}}},activeAstra:()=>true,_carrierView:{deck},_astraPilotVisual:{root},_stationSkyViews:new Map([[scene,view]]),activeScene:()=>scene};
const nav=JSON.stringify(f),owner=JSON.stringify(m.vehicleControl),lighting={mode:'normal'};
assert(frameStationSkyContact(world,'saturn',epoch));assert.equal(toggleStationOpticalView(world,epoch)?.zoom,512);assert(frameStationOpticalView(world,root,camera,{},epoch));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
scene.userData.stationaryAstraExterior=stationaryAstraExterior(world,true,false,{});
assert(scene.userData.stationaryAstraExterior);
assert.equal(view.sourceReadiness('saturn').state,'ready');
// Apply the exact station-world attitude to the real optical camera.
const orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(...heading(f)).normalize()).invert().premultiply(root.quaternion);
view.update({observerKm:observer,unixMs:epoch,orientation,starVisibility:0,opticalBodyId:'saturn',assetViewport:{width:760,height:522}});scene.updateMatrixWorld(true);
assert(stationarySaturnOpticalAA(world,scene,camera,true,lighting));
assert(!stationarySaturnOpticalAA(world,scene,camera,false,lighting));
assert(!stationarySaturnOpticalAA(world,scene,camera,true,{mode:'emergency'}));
world.settings.reducedMotion=true;assert(!stationarySaturnOpticalAA(world,scene,camera,true,lighting));world.settings.reducedMotion=false;
world.stage.canvas.height=30;assert(!stationarySaturnOpticalAA(world,scene,camera,true,lighting));world.stage.canvas.height=522;
const originalReadiness=view.sourceReadiness;view.sourceReadiness=()=>({state:'partial'});assert(!stationarySaturnOpticalAA(world,scene,camera,true,lighting));view.sourceReadiness=originalReadiness;
const oldOptics=world._stationOptics;world._stationOptics={...oldOptics,id:'jupiter'};assert(!stationarySaturnOpticalAA(world,scene,camera,true,lighting));world._stationOptics=oldOptics;
for(const [W,H] of [[480,330],[760,522],[880,604]]){
 const r=new SoftwareRaster(),center=draw(r,W,H),ref2=down(draw(new SoftwareRaster(),W*2,H*2),W,H,2),ref4=down(draw(new SoftwareRaster(),W*4,H*4),W,H,4);
 let now=0,q;aa.clear();assert.equal(aa.begin(scene,camera,W,H,true,15,now),null);
 for(let i=0;i<4;i++){const sample=aa.begin(scene,camera,W,H,true,15,now+=33);assert(sample);const image={data:draw(r,W,H,sample)};assert.equal(aa.resolve(image,sample),i+1);q=image.data;}
 const before=err(center,ref4),after=err(q,ref4),twice=err(q,ref2);
 console.log(W,H,'center→quarter vs actual spatial4×',before,after,'vs spatial2×',twice);
 assert(before.miss>=30);assert(after.miss<before.miss*.55);assert(after.E<before.E*.5);assert(after.extra===0);assert(twice.E<.5);
 assert.equal(aa.begin(scene,camera,W,H,false,15,now+=33),null);assert.equal(aa.count,0);
 assert.deepEqual(draw(r,W,H),center,'ordinary center pixels unchanged after sampling');

}
// Actual production stage, not merely the isolated jitter renderer:
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'),canvas=createCanvas(760,522),priorDocument=globalThis.document;
globalThis.document={createElement:()=>createCanvas(1,1)};
scene.userData.sky={vacuum:true};scene.userData.stationaryAstraSaturnOpticsAA=true;
const stage={canvas,ctx:canvas.getContext('2d'),host:{dataset:{}},drawMs:15};
try{
 const fresh=new SoftwareRaster(),reference=down(draw(fresh,1520,1044),760,522,2);
 for(let i=0;i<5;i++)RenderStage.prototype.cpuDraw.call(stage,scene,camera);
 assert.equal(stage.host.dataset.cpuOpticalSamples,'4');assert.equal(stage.host.dataset.cpuInspectionSamples,undefined);
 const frame=stage.ctx.getImageData(0,0,760,522).data;assert(err(frame,reference).E<.5);
 scene.userData.stationaryAstraSaturnOpticsAA=false;RenderStage.prototype.cpuDraw.call(stage,scene,camera);
 assert.equal(stage.host.dataset.cpuOpticalSamples,undefined);assert.equal(stage.inspectionAA.sum,null);
 assert.deepEqual(stage.ctx.getImageData(0,0,760,522).data,draw(fresh,760,522));
 scene.userData.stationaryAstraSaturnOpticsAA=true;stage.drawMs=35;RenderStage.prototype.cpuDraw.call(stage,scene,camera);
 assert.equal(stage.host.dataset.cpuOpticalSamples,undefined);assert.equal(stage.inspectionAA.sum,null);
}finally{globalThis.document=priorDocument;}
for(let i=0;i<body.children.length;i++){const o=body.children[i];assert.equal(o.geometry,actualGeometries[i][0]);assert.equal(o.material,actualGeometries[i][1]);assert.equal(o.material.map,actualGeometries[i][2]);}
const move={right:1};scene.userData.stationaryAstraExterior=stationaryAstraExterior(world,true,false,move);assert(!scene.userData.stationaryAstraExterior);
assert.equal(frameStationOpticalView(world,root,camera,move,epoch),false);assert.equal(world._stationOptics,undefined);assert(!stationarySaturnOpticalAA(world,scene,camera,false,lighting));
assert.equal(JSON.stringify(f),nav);assert.equal(JSON.stringify(m.vehicleControl),owner);clearStationOpticalView(world);view.dispose();
});
