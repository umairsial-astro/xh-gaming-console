import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {deferFreshBridgeHovercar} from '../src/carrier-hover-source-demand-v199.mjs';import * as state from '../src/carrier-state-v124-dock.mjs';import * as owner from '../src/vehicle-control-owner-v127.mjs';
import {restoreLocalSpace,isLocalSpace} from '../src/local-space-state-v105.mjs';import {normalizeTravel} from '../src/travel-mode-v110.mjs';import * as physics from '../src/surface-physics-machinery-mars-v124.mjs';
import {loadSEV,poseSEV} from '../src/lezalit-rover-v099.mjs';import {installRoverCabin} from '../src/rover-cabin-art-v118.mjs';import {loadRoverCabinArt} from '../src/rover-cabin-demand-v239.mjs';import {emptyModelAnchor} from '../src/source-model-readiness-v134.mjs';import {clearScene} from '../src/render-stage-v051.mjs';import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';import {frameLocalGroundHandoff,releaseLocalGroundHandoff} from '../src/mars-local-handoff-v124.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const sharp=createRequire(import.meta.url)('sharp'),turn=()=>new Promise(r=>setImmediate(r)),deferred=()=>{let resolve,reject;const p=new Promise((a,b)=>{resolve=a;reject=b;});return{p,resolve,reject};};
function fresh(){const m=makeMission('2026-12-27T00:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);physics.ensureSurface(m);restoreLocalSpace(m,{terrainHeight:physics.terrainHeight,extentM:physics.ENV.extentM,ceilingM:170});normalizeTravel(m);return m;}
const ctx=vm.createContext({console,performance,document:{getElementById:()=>null}});
async function exact(file,overrides={}){
 const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx,identifier:file});await mod.link(dep=>{
  const found=[...source.matchAll(/import\s*(?:\{([^}]+)\}|([\w$]+))\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[3]===dep);
  const symbols=dep.includes('/three.')?Object.keys(T):found?.[1]?found[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean):['default'];
  const values=dep.includes('/three.')?T:(overrides[dep]||{});return new vm.SyntheticModule(symbols,function(){for(const k of symbols)this.setExport(k,values[k]??(()=>{}));},{context:ctx,identifier:dep});
 });await mod.evaluate();return mod.namespace;
}
async function nativeRover(textured=true){
 const old=T.TextureLoader.prototype.load,oldImage=globalThis.Image;
 if(textured){globalThis.Image=class{};T.TextureLoader.prototype.load=function(url,ok,_progress,fail){const bytes=Buffer.from(url.split(',')[1],'base64');sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true}).then(({data,info})=>ok(new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat)),fail);return new T.Texture();};}else delete globalThis.Image;
 try{return await loadSEV({software:true});}finally{T.TextureLoader.prototype.load=old;globalThis.Image=oldImage;}
}
async function world(load,m=fresh(),artLoad=loadRoverCabinArt){
 const core=await exact('surface-world-core-mars-v125.mjs',{'./lezalit-rover-v099.mjs':{loadSEV:load,poseSEV},'./rover-cabin-demand-v239.mjs':{loadRoverCabinArt:artLoad},'./surface-physics-machinery-mars-v124.mjs':physics,'./source-model-readiness-v134.mjs':{emptyModelAnchor},'./render-stage-continuity-v124.mjs':{clearScene}});
 class Base{loadCurrentMarsRover(){return core.SurfaceWorld.prototype.loadCurrentMarsRover.call(this);}activeScene(){return this.scene;}stepSimulation(){return null;}}
 const mod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./local-space-state-v105.mjs':{isLocalSpace},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const w=new mod.SurfaceWorld();const scene=new T.Scene(),rover=poseSEV(emptyModelAnchor(T,'Lezalit rover'),physics.roverState(m),physics.terrainHeight);scene.add(rover);
 Object.assign(w,{m,scene,rover,software:true,disposed:false,_deferredMarsRover:true,_marsRoverReady:false,_marsRoverPending:null,_carrierReady:true,_carrierView:{scene:new T.Scene(),deck:new T.Group(),hover:{}},stage:{host:{dataset:{}}},onNotice(msg){this.notices.push(msg);},notices:[],release(){},cameraFrame(){if(this.rover?.userData?.lezalit)assert(this.rover.userData.roverCabin,'native gate installed cabin before drawing');},updateHUD(){},releaseCarrier(){this._carrierView=null;}});
 return w;
}
test('actual initialized & normalized fresh gate only; saved, resume, cockpit walk, original Mars and changed view remain eager; scanner follows same narrow deferred gate',()=>{
 const m=fresh(),before=JSON.stringify(m);assert(deferFreshBridgeHovercar(m,DEFAULT_SETTINGS));assert.equal(JSON.stringify(m),before);
 for(const [q,c] of [[{...m,savedAt:'2026-12-27T10:00:00Z'},{}],[{...m,startMode:'original-story'},{}],[m,{resumeInMemory:true}],[{...m,carrierVisit:{...m.carrierVisit,mode:'ship-cabin'}},{}]])assert(!deferFreshBridgeHovercar(q,DEFAULT_SETTINGS,c));
 assert(!deferFreshBridgeHovercar(m,{...DEFAULT_SETTINGS,camera:'third-person'}));
 const source=readFileSync(new URL('../src/surface-world-core-mars-v125.mjs',import.meta.url),'utf8');assert.match(source,/_deferredMarsRover=browser&&this.software&&deferFreshBridgeHovercar\(this.m,settings,\{resumeInMemory:this._resumeInMemory\}\)/);assert.match(source,/if\(browser&&!this._deferredMarsRover\)required.push\(this.loadCurrentMarsRover\(\)\)/);assert.match(source,/this._deferredMarsScanner=this._deferredMarsRover/);assert.match(source,/const scanner=this._deferredMarsScanner\?null:this.loadScanner\(\)/);assert.match(source,/if\(scanner\)required.push\(scanner\);this.sourceModelsReady=startWithSourceModels/);
 const manual=readFileSync(new URL('../src/surface-world-manual-continuity-v124.mjs',import.meta.url),'utf8');assert.match(manual,/isManualSpace\(this.m\)&&!isCarrierVisit\(this.m\).*?frameManualSpace.*?\[this.rover/);
});
test('original model parked on Mars separate actual carrier scene; prefetch only when opening Surveyor; E/R undock waits and next explicit E transits actual state',async()=>{
 let calls=0,wait=deferred();const w=await world(()=>{calls++;return wait.p;}),m=w.m;
 assert.equal(calls,0);assert(!w.rover.userData.sev);assert.equal(w.activeScene(),w._carrierView.scene);
 // No actual rover geometry ever placed in the carrier scene. This source
 // native bridge remains exact whether the independent Mars root loads or not.
 const deck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']});w._carrierView.scene.add(deck);const carrier=w.activeScene();carrier.userData.interiorActive=true;carrier.userData.sunDirection=new T.Vector3(-.2,1,.4).normalize();
 const cam=new T.PerspectiveCamera(69,480/330,.045,700);cam.position.set(11.2,1.65,-1.73);cam.lookAt(18,1.65,-1.73);
 function frame(){const raster=new SoftwareRaster(),image={data:new Uint8ClampedArray(480*330*4)};carrier.updateMatrixWorld(true);cam.updateMatrixWorld(true);raster.draw(carrier,cam,image,480,330);return {data:image.data,depth:raster.buffer.depth.slice()};}
 const original=frame();
 m.carrierVisit.x=state.CARRIER_TRAVEL.stairX;m.carrierVisit.z=4.2;assert.equal(state.carrierTarget(m),'open-surveyor');w.use();assert.equal(calls,1);assert(m.carrierVisit.hatchTarget);
 // Fixture sets actual cabin target after physical entry; source is still
 // pending to deliberately exercise the immediate undock gate.
 Object.assign(m.carrierVisit,{mode:'ship-cabin',seated:false,cabinX:0,cabinZ:-2.85});assert.equal(state.carrierTarget(m),'undock');const before=JSON.stringify(m);w.use();w.use();assert.equal(calls,1);assert.equal(JSON.stringify(m),before);assert.equal(w.activeScene(),carrier);assert(!w._marsRoverReady);
 w.spaceCommand();assert.equal(calls,1);assert.equal(JSON.stringify(m),before);
 const root=await nativeRover();assert.equal(root.userData.sev.material,'Lezalit original source albedo + PBR textures');wait.resolve(root);assert(await w._marsRoverPending);await turn();assert(w._marsRoverReady);assert.equal(w.rover,root);assert.equal(root.parent,w.scene);assert(root.userData.roverCabin);assert.equal(root.userData.roverCabin.glassFaces,20);assert.equal(JSON.stringify(m),before);
 const next=frame();assert.deepEqual(next.data,original.data);assert.deepEqual(next.depth,original.depth);assert.equal(w._carrierView.scene.getObjectByName(root.name),undefined);
 const control=structuredClone(m);assert(state.carrierAction(control,'undock').ok);w.use();assert.equal(m.carrierVisit.mode,'securing');assert.equal(JSON.stringify(m),JSON.stringify(control));
 let event=null,ticks=0;for(;ticks<1800&&state.isCarrierVisit(m);ticks++){event=w.stepSimulation({forward:0,right:0},1/60);state.stepCarrierVisit(control,{forward:0,right:0},1/60);}
 assert.equal(event,'astra-undocked');assert(!state.isCarrierVisit(m));assert.equal(JSON.stringify(m),JSON.stringify(control));assert(w._marsRoverReady);assert.equal(w.rover.parent,w.scene);assert.equal(owner.syncVehicleOwner(m).owner,'surveyor');
 console.log('native carrier frames exact and undock steps',ticks,'fit glass',root.userData.roverCabin.glassFaces);
 // Actual local terrain handoff at first visible approach borrows the
 // now-ready full rover geometry and original decoded albedo, never placeholder.
 const land=buildLandscape(w.scene,'balanced',true,{deferUntilGround:true});const rx=root.position.x,rz=root.position.z;land.updateLOD(rx,rz,650);
 const near={scene:new T.Scene()},rec={};frameLocalGroundHandoff(near,rec,land.ground,new T.Vector3(),300,{x:rx,y:root.position.y+300,z:rz,rotationY:0},[root]);
 const borrowed=rec.handoff.assetCopies.get(root);assert(borrowed);const sourceMesh=root.children.find(x=>x.isMesh&&x.name==='body'),clone=borrowed.copy.children.find(x=>x.name==='body');assert.equal(clone.geometry,sourceMesh.geometry);assert.equal(clone.material.map,sourceMesh.material.map);
 let disposeCount=0;sourceMesh.geometry.addEventListener('dispose',()=>disposeCount++);releaseLocalGroundHandoff(rec);assert.equal(disposeCount,0);land.dispose();
 clearScene(w.scene);clearScene(carrier);
});
test('no preload for remote blocked dispatch; failure/partial source retry, dedupe and stale disposed root cleanup without automatic transfer',async()=>{
 let n=0,first=deferred();const w=await world(()=>{n++;return first.p;});
 Object.assign(w.m.carrierVisit,{mode:'ship-cabin',seated:false,cabinX:0,cabinZ:-2.85});w.m.astraNavigation={position:[1,2,3],lock:'jupiter'};const remote=JSON.stringify(w.m);w.use();assert.equal(n,0);assert.equal(JSON.stringify(w.m),remote);
 delete w.m.astraNavigation;const before=JSON.stringify(w.m);w.use();assert.equal(n,1);const failed=w._marsRoverPending;first.reject(Error('source unavailable'));await assert.rejects(failed);await turn();assert.equal(JSON.stringify(w.m),before);assert.equal(w.stage.host.dataset.roverSource,'failed');assert.equal(w._marsRoverPending,null);
 first=deferred();w.use();w.use();assert.equal(n,2);const partial=w._marsRoverPending,model=await nativeRover(false);let disposed=0;model.children[0].geometry.addEventListener('dispose',()=>disposed++);first.resolve(model);await assert.rejects(partial);assert(disposed>0);assert(!w._marsRoverReady);assert.equal(JSON.stringify(w.m),before);
 first=deferred();w.use();assert.equal(n,3);const late=w._marsRoverPending,original=await nativeRover();disposed=0;original.children[0].geometry.addEventListener('dispose',()=>disposed++);w.disposed=true;first.resolve(original);assert.equal(await late,false);await turn();assert(disposed>0);assert(!w._marsRoverReady);assert.notEqual(w.rover,original);assert.equal(JSON.stringify(w.m),before);
});

test('mandatory fitted cabin gate is independent, deduplicated, no bare body, failure cleanup and disposed completion',async()=>{
 let calls=0,arts=0,body=deferred(),art=deferred();const w=await world(()=>{calls++;return body.p;},fresh(),()=>{arts++;return art.p;});const before=JSON.stringify(w.m),anchor=w.rover;
 assert.equal(calls,0);assert.equal(arts,0);const first=w.loadCurrentMarsRover();assert.equal(w.loadCurrentMarsRover(),first);assert.equal(calls,1);assert.equal(arts,1);
 let model=await nativeRover(),disposed=0;model.children[0].geometry.addEventListener('dispose',()=>disposed++);body.resolve(model);await turn();assert.equal(w.rover,anchor);assert(!model.parent);assert(!w._marsRoverReady);assert.equal(JSON.stringify(w.m),before);
 art.reject(Error('controlled source cabin import unavailable'));await assert.rejects(first,/cabin import unavailable/);assert.equal(disposed,1);assert.equal(w.rover,anchor);assert(!w._marsRoverReady);assert.equal(w._marsRoverPending,null);assert.equal(w.stage.host.dataset.roverSource,'failed');
 body=deferred();art=deferred();const late=w.loadCurrentMarsRover();model=await nativeRover();disposed=0;model.children[0].geometry.addEventListener('dispose',()=>disposed++);body.resolve(model);await turn();w.disposed=true;art.resolve(await loadRoverCabinArt());assert.equal(await late,false);assert.equal(disposed,1);assert.equal(w.rover,anchor);assert(!w._marsRoverReady);assert.equal(JSON.stringify(w.m),before);
});
