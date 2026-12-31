import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
globalThis.devicePixelRatio=1;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {RenderStage,stationaryExteriorSample,compatibilityBudget} from '../src/render-stage-continuity-v124.mjs';
import {stationaryAstraExterior,createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from './source-shell-v275.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const load=async url=>{const {data,info}=await sharp(await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
function stage(quality='balanced',viewport=[1363,936]){
 const host={dataset:{},getBoundingClientRect(){return {width:viewport[0],height:viewport[1]}}},canvas={width:1,height:1};let pixels;
 const ctx={clearRect(){pixels=new Uint8ClampedArray(canvas.width*canvas.height*4)},fillRect(){for(let i=3;i<pixels.length;i+=4)pixels[i]=255;},getImageData(){return {data:pixels.slice(),width:canvas.width,height:canvas.height}},putImageData(im){pixels=im.data.slice()}};
 const w=Object.create(RenderStage.prototype);Object.assign(w,{host,canvas,ctx,quality,renderer:null,mode:'software',width:0,height:0,disposed:false,last:0,lastDrawAt:0,drawMs:0,drawFps:0,mapCache:new WeakMap()});w.resize();return {w,viewport,read:()=>pixels};
}
const arm=(w,s,c,now)=>{const d=w.syncStationaryExterior(s,c,now);assert(d);for(let i=0;i<11;i++)stationaryExteriorSample(d,19,now+i*100);assert(!d.active);stationaryExteriorSample(d,19,now+1100);assert(d.active);return d;};
test('source-eligible station keeping only; 12 measured fast frames, slow drop/cooldown, immediate current motion and viewport/GPU exclusion',()=>{
 const world={software:true,_carrierView:{deck:{}},m:{astraFlight:{active:true,velocityGameMps:[0,0,0],yawRate:0,bank:0,cruiseHold:false,boost:false},astraNavigation:{route:null,velocity:[0,0,0]}}};
 const baseline=JSON.stringify(world.m),q=world.m.astraFlight;
 assert(stationaryAstraExterior(world,true,null,{}));assert.equal(JSON.stringify(world.m),baseline);
 for(const input of [{forward:1},{right:.01},{jump:true},{down:true},{sprint:true}])assert(!stationaryAstraExterior(world,true,null,input));
 assert(!stationaryAstraExterior(world,false,null,{}));assert(!stationaryAstraExterior(world,true,{},{}));
 for(const [key,value]of [['yawRate',.1],['bank',.03],['velocityGameMps',[.1,0,0]],['cruiseHold',true],['boost',true],['active',false]]){const old=q[key];q[key]=value;assert(!stationaryAstraExterior(world,true,null,{}));q[key]=old;}
 world.m.astraNavigation.route={};assert(!stationaryAstraExterior(world,true,null,{}));world.m.astraNavigation.route=null;world.m.astraNavigation.velocity=[.1,0,0];assert(!stationaryAstraExterior(world,true,null,{}));world.m.astraNavigation.velocity=[0,0,0];world.software=false;assert(!stationaryAstraExterior(world,true,null,{}));
 const {w,viewport}=stage(),s=new T.Scene(),c=new T.PerspectiveCamera(62,1363/936,.00005,18000);s.userData.stationaryAstraExterior=true;s.userData.sky={vacuum:true};c.position.set(.1,.04,.05);
 const initial=w.syncStationaryExterior(s,c,100);for(let i=0;i<12;i++)stationaryExteriorSample(initial,15,100+i*30);assert(!initial.active);assert.equal(initial.fast,12);initial.fast=0;const d=arm(w,s,c,100);w.resize();assert.deepEqual([w.canvas.width,w.canvas.height],[880,604]);assert.equal(w.cpuWidth,760);assert.equal(w.quality,'balanced');
 stationaryExteriorSample(d,43,600);assert(!d.active);assert.equal(d.blockedUntil,5600);for(let i=0;i<25;i++)stationaryExteriorSample(d,15,800+i*30);assert(!d.active);assert.equal(d.fast,0);w.resize();assert.deepEqual([w.canvas.width,w.canvas.height],[760,522]);
 for(let i=0;i<12;i++)stationaryExteriorSample(d,19,5600+i*35);assert(d.active);
 c.position.x+=.001;assert(!w.syncStationaryExterior(s,c,6200).active);w.resize();assert.equal(w.canvas.width,760);
 arm(w,s,c,6300);c.rotateY(.005);assert(!w.syncStationaryExterior(s,c,6800).active);w.resize();assert.equal(w.canvas.width,760);
 arm(w,s,c,6900);s.userData.stationaryAstraExterior=false;assert.equal(w.syncStationaryExterior(s,c,7400),null);w.resize();assert.equal(w.canvas.width,760);assert.equal(w.cpuWidth,760);
 s.userData.stationaryAstraExterior=true;for(const [quality,size]of [['high',[1363,936]],['low',[1363,936]],['balanced',[844,390]],['balanced',[1100,1400]]])assert.equal(stage(quality,size).w.syncStationaryExterior(s,c,100),null);
 arm(w,s,c,7500);viewport[0]=844;viewport[1]=390;assert.equal(w.syncStationaryExterior(s,c,8000),null);w.resize();assert.equal(w.canvas.width,760);
 const sustained={active:true,fast:12,slow:0,blockedUntil:0,readyAfter:0};stationaryExteriorSample(sustained,31,500);stationaryExteriorSample(sustained,32,535);assert(sustained.active);stationaryExteriorSample(sustained,31,570);assert(!sustained.active);assert.equal(sustained.blockedUntil,5570);
 const gpu=stage().w;gpu.renderer={};assert.equal(gpu.syncStationaryExterior(s,c,100),null);
 const cool=stage().w;cool.cpuExteriorDetailBlockedUntil=9000;const blocked=cool.syncStationaryExterior(s,c,8500);assert(blocked);for(let i=0;i<12;i++)stationaryExteriorSample(blocked,1,8500+i*20);assert(!blocked.active);
 s.userData.stationaryAstraExterior=false;assert.equal(cool.syncStationaryExterior(s,c,8800),null);s.userData.stationaryAstraExterior=true;
 const again=cool.syncStationaryExterior(s,c,8900);assert.equal(again.blockedUntil,9000);stationaryExteriorSample(again,1,8910);assert.equal(again.fast,0);
 assert.equal(compatibilityBudget(760,'balanced',60),669);
});
test('fine stationary tier requires measured 880px headroom, large viewport, and independent cooling; ordinary budget stays unchanged',()=>{
 const {w,viewport}=stage(),s=new T.Scene(),c=new T.PerspectiveCamera(62,1363/936,.00005,18000);s.userData.stationaryAstraExterior=true;s.userData.sky={vacuum:true};
 const d=arm(w,s,c,100);assert(d.fineEligible);for(let i=0;i<23;i++)stationaryExteriorSample(d,16,2800+i*35);assert(!d.fine);stationaryExteriorSample(d,19,3650);assert.equal(d.fineFast,0);
 for(let i=0;i<24;i++)stationaryExteriorSample(d,16,3700+i*35);assert(d.fine);w.resize();assert.deepEqual([w.canvas.width,w.canvas.height],[1040,714]);assert.equal(w.cpuWidth,760);
 stationaryExteriorSample(d,28,5000);stationaryExteriorSample(d,28,5035);assert(d.fine);stationaryExteriorSample(d,28,5070);assert(!d.fine);assert(d.active);assert.equal(d.fineBlockedUntil,17070);w.resize();assert.deepEqual([w.canvas.width,w.canvas.height],[880,604]);
 for(let i=0;i<40;i++)stationaryExteriorSample(d,10,6000+i*35);assert(!d.fine);assert.equal(d.fineFast,0);
 for(let i=0;i<24;i++)stationaryExteriorSample(d,16,17070+i*35);assert(d.fine);
 stationaryExteriorSample(d,39,18500);assert(!d.fine);assert(d.active);assert.equal(d.fineBlockedUntil,30500);
 stationaryExteriorSample(d,43,18535);assert(!d.active);w.resize();assert.deepEqual([w.canvas.width,w.canvas.height],[760,522]);
 const small=stage('balanced',[1150,760]).w,ds=arm(small,s,c,200);assert(!ds.fineEligible);for(let i=0;i<40;i++)stationaryExteriorSample(ds,10,3000+i*35);assert(!ds.fine);small.resize();assert.equal(small.canvas.width,880);
 w.cpuExteriorFineBlockedUntil=d.fineBlockedUntil;c.position.x+=.001;const fresh=arm(w,s,c,25000);assert.equal(fresh.fineBlockedUntil,30500);for(let i=0;i<24;i++)stationaryExteriorSample(fresh,16,28000+i*35);assert(!fresh.fine);
 for(let i=0;i<24;i++)stationaryExteriorSample(fresh,16,30600+i*35);assert(fresh.fine);
 viewport[0]=1150;viewport[1]=760;assert(!w.syncStationaryExterior(s,c,32000).fine);w.resize();assert.equal(w.canvas.width,760);
});
test('actual original assembled low Astra exterior gains native samples at rest, immediate motion returns exact original 760 image and depth',async()=>{
 const deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});const hull=deck.userData.stationV168.hull;await sourceArt(hull,load);assert(await requestBodyPBR(deck,{load}));const boxes=astraCollisionBoxes(deck);
 const c=new T.PerspectiveCamera(62,1363/936,.00005,18000),rec=createAstraPilotVisual({_carrierView:{deck},software:true,camera:c});assert(rec);showPilotSections(rec,true);const s=rec.space.scene;s.add(c);s.userData.stationaryAstraExterior=true;
 const w=stage(),control=stage();frameAstraExteriorCamera(rec.root,c,.8,.35,'balanced');s.updateMatrixWorld(true);c.updateMatrixWorld(true);
 w.w.draw(s,c,100);assert.equal(w.w.canvas.width,760);const first=w.read();const n=w.w.host.dataset.rasterFragments;
 // Exercise the exact measured-sample controller separately from variable
 // host timing: 12 known qualifying samples, then actual next source draw.
 w.w.cpuExteriorDetail.fast=0;for(let i=0;i<12;i++)stationaryExteriorSample(w.w.cpuExteriorDetail,18,200+i*100);assert(w.w.cpuExteriorDetail.active);
 w.w.draw(s,c,1400);assert.deepEqual([w.w.canvas.width,w.w.canvas.height],[880,604]);assert.equal(w.read().length,880*604*4);assert(Number(w.w.host.dataset.rasterFragments)>Number(n));assert.equal(first.length,760*522*4);
 const detailFragments=Number(w.w.host.dataset.rasterFragments),d=w.w.cpuExteriorDetail;
 // Explicit controlled qualification independent of host timing, then sample
 // the real original source geometry and mapped materials at the fine tier.
 d.active=true;d.slow=0;d.fineFast=0;d.fineReadyAfter=1700;
 for(let i=0;i<24;i++)stationaryExteriorSample(d,16,1700+i*50);assert(d.fine);
 w.w.draw(s,c,3000);assert.deepEqual([w.w.canvas.width,w.w.canvas.height],[1040,714]);assert.equal(w.read().length,1040*714*4);assert(Number(w.w.host.dataset.rasterFragments)>detailFragments);
 // A manual input/turn marker invalidates detail *before* the next actual
 // rasterization, not one frame after. Compare same new camera to original base.
 s.userData.stationaryAstraExterior=false;frameAstraExteriorCamera(rec.root,c,.94,.35,'balanced');s.updateMatrixWorld(true);c.updateMatrixWorld(true);
 w.w.draw(s,c,3035);control.w.draw(s,c.clone(),3035);assert.equal(w.w.canvas.width,760);assert.equal(w.w.host.dataset.cpuExteriorDetail,undefined);assert.equal(Buffer.compare(Buffer.from(w.read()),Buffer.from(control.read())),0);assert.deepEqual(w.w.raster.buffer.depth,control.w.raster.buffer.depth);assert.deepEqual(w.w.raster.buffer.receivers,control.w.raster.buffer.receivers);assert.deepEqual(astraCollisionBoxes(deck),boxes);
 releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(deck);
});
