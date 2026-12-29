import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {deferFreshBridgeHovercar} from '../src/carrier-hover-source-demand-v199.mjs';import * as state from '../src/carrier-state-v124-dock.mjs';import * as owner from '../src/vehicle-control-owner-v127.mjs';
import {restoreLocalSpace,isLocalSpace} from '../src/local-space-state-v105.mjs';import {normalizeTravel} from '../src/travel-mode-v110.mjs';import * as physics from '../src/surface-physics-machinery-mars-v124.mjs';
import {loadSEV,poseSEV} from '../src/lezalit-rover-v099.mjs';import {installRoverCabin} from '../src/rover-cabin-art-v118.mjs';import {loadRoverCabinArt} from '../src/rover-cabin-demand-v239.mjs';import {emptyModelAnchor} from '../src/source-model-readiness-v134.mjs';import {clearScene} from '../src/render-stage-v051.mjs';import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';import {frameLocalGroundHandoff,releaseLocalGroundHandoff} from '../src/mars-local-handoff-v124.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const sharp=createRequire(import.meta.url)('sharp'),turn=()=>new Promise(r=>setImmediate(r)),deferred=()=>{let resolve,reject;const p=new Promise((a,b)=>{resolve=a;reject=b;});return{p,resolve,reject};};
function fresh(){const m=makeMission('2026-12-27T00:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);physics.ensureSurface(m);restoreLocalSpace(m,{terrainHeight:physics.terrainHeight,extentM:physics.ENV.extentM,ceilingM:170});normalizeTravel(m);return m;}
const ctx=vm.createContext({console,performance,document:{getElementById:()=>null},Image:class{}});
async function exact(file,overrides={}){
 const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx,identifier:file});await mod.link(dep=>{
  const found=[...source.matchAll(/import\s*(?:\{([^}]+)\}|([\w$]+))\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[3]===dep);
  const symbols=dep.includes('/three.')?Object.keys(T):found?.[1]?found[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean):['default'];
  const values=dep.includes('/three.')?T:(overrides[dep]||{});return new vm.SyntheticModule(symbols,function(){for(const k of symbols)this.setExport(k,values[k]??(()=>{}));},{context:ctx,identifier:dep});
 });await mod.evaluate();return mod.namespace;
}

import * as equipment from '../src/astra-equipment-material-v117.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(512,440)};
const nativeScanner=()=>equipment.loadEquipment('scanner',{T,software:true,quality:'low'});
function track(root){let count=0;const g=root.getObjectByProperty('isMesh',true).geometry;g.addEventListener('dispose',()=>count++);return()=>count;}
async function scannerWorld(load){
 const core=await exact('surface-world-core-mars-v125.mjs',{'./astra-equipment-material-v117.mjs':{...equipment,loadEquipment:load},'./source-model-readiness-v134.mjs':{emptyModelAnchor},'./render-stage-continuity-v124.mjs':{clearScene}});
 class Base{loadScanner(){return core.SurfaceWorld.prototype.loadScanner.call(this);}loadCurrentMarsRover(){return Promise.resolve(true);}activeScene(){return this.scene;}stepSimulation(){return null;}}
 const mod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./local-space-state-v105.mjs':{isLocalSpace},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const w=new mod.SurfaceWorld(),m=fresh(),camera=new T.PerspectiveCamera(),hand=emptyModelAnchor(T,'Astra scanner');hand.visible=false;camera.add(hand);
 Object.assign(w,{camera,hand,m,settings:{quality:'low'},scene:new T.Scene(),software:true,disposed:false,_deferredMarsScanner:true,_marsScannerReady:false,_deferredMarsRover:true,_marsRoverReady:true,_carrierReady:true,_carrierView:{scene:new T.Scene(),deck:new T.Group(),hover:{}},stage:{host:{dataset:{}}},onNotice(msg){this.notices.push(msg);},notices:[],release(){},cameraFrame(){},updateHUD(){},releaseCarrier(){this._carrierView=null;}});
 return w;
}
test('partial sibling failure cleans actual source and retries without camera or mission movement',async()=>{
 let a=deferred(),b=deferred(),n=0;const w=await scannerWorld(()=>n++%2===0?a.p:b.p),m=JSON.stringify(w.m),old=w.hand;
 const first=w.loadScanner();assert.equal(w.loadScanner(),first);assert.equal(n,2);
 const fp=await nativeScanner(),d=track(fp);a.resolve(fp);b.reject(Error('controlled scanner sibling failure'));
 await assert.rejects(first,/sibling failure/);assert.equal(d(),1);assert.equal(w.hand,old);assert.equal(w._marsScannerPending,null);assert.equal(JSON.stringify(w.m),m);
 a=deferred();b=deferred();const next=w.loadScanner(),f=await nativeScanner(),t=await nativeScanner();a.resolve(f);b.resolve(t);assert(await next);assert.equal(w.nativeScanner,f);assert.equal(w.tpScanner,t);assert.equal(w.hand.visible,false);assert.equal(w._marsScannerReady,true);assert.equal(JSON.stringify(w.m),m);assert(await w.loadScanner());assert.equal(n,4);
 clearScene(w.camera);clearScene(t);
});
test('late two-root source completion after world disposal leaves no attachment or readiness',async()=>{
 const a=deferred(),b=deferred();let n=0;const w=await scannerWorld(()=>n++===0?a.p:b.p),old=w.hand,first=w.loadScanner(),f=await nativeScanner(),t=await nativeScanner(),df=track(f),dt=track(t);
 w.disposed=true;a.resolve(f);b.resolve(t);assert.equal(await first,false);assert.equal(df(),1);assert.equal(dt(),1);assert.equal(w.hand,old);assert(!w._marsScannerReady);assert.equal(w._marsScannerPending,null);
});
test('only legal local Surveyor dispatch demands scanner; source-ready gate still requires explicit E and exact owner transfer',async()=>{
 let a=deferred(),b=deferred(),n=0;const w=await scannerWorld(()=>n++%2===0?a.p:b.p),m=w.m;
 Object.assign(m.carrierVisit,{mode:'ship-cabin',seated:false,cabinX:0,cabinZ:-2.85});assert.equal(state.carrierTarget(m),'undock');m.astraNavigation={position:[1,2,3],lock:'jupiter'};let before=JSON.stringify(m);w.use();assert.equal(n,0);assert.equal(JSON.stringify(m),before);
 delete m.astraNavigation;before=JSON.stringify(m);w.use();w.use();w.spaceCommand();assert.equal(n,2);assert.equal(JSON.stringify(m),before);assert(!w._marsScannerReady);
 const p=w._marsLocalSourcePending;a.resolve(await nativeScanner());b.resolve(await nativeScanner());assert(await p);await turn();assert.equal(JSON.stringify(m),before);assert.equal(m.carrierVisit.mode,'ship-cabin');
 const control=structuredClone(m);assert(state.carrierAction(control,'undock').ok);w.use();assert.equal(m.carrierVisit.mode,'securing');assert.equal(JSON.stringify(m),JSON.stringify(control));
 let event=null,ticks=0;for(;ticks<1800&&state.isCarrierVisit(m);ticks++){event=w.stepSimulation({forward:0,right:0},1/60);state.stepCarrierVisit(control,{forward:0,right:0},1/60);}
 assert.equal(event,'astra-undocked');assert.equal(JSON.stringify(m),JSON.stringify(control));assert.equal(owner.syncVehicleOwner(m).owner,'surveyor');console.log('actual accepted undock ticks',ticks);clearScene(w.camera);clearScene(w.tpScanner);
});
