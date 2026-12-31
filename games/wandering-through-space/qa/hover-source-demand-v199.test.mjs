import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import * as state from '../src/carrier-state-v124-dock.mjs';
import * as owners from '../src/vehicle-control-owner-v127.mjs';
import * as pilotState from '../src/astra-pilot-state-v127.mjs';
import * as hoverModel from '../src/lionsharp-hovercar-v102.mjs';
import * as orbit from '../src/station-orbit-scene-v191.mjs';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {clearScene} from '../src/render-stage-v051.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {faceStationTarget,frameNearbyStationBody} from '../src/astra-target-view-v190.mjs';
import {frameCeresReference,readCeresReference} from '../src/ceres-contact-v199.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {deferFreshBridgeHovercar} from '../src/carrier-hover-source-demand-v199.mjs';
const sharp=createRequire(import.meta.url)('sharp'),turn=()=>new Promise(r=>setImmediate(r));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
function fresh(){const m=makeMission('2026-12-27T00:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);return m;}
const ctx=vm.createContext({console,performance,document:{getElementById:()=>null}});
async function exact(file,overrides={}){
 const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx,identifier:file});
 await mod.link(dep=>{
  const symbols=dep.includes('/three.')?Object.keys(T):[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===dep)?.[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean)||[];
  const values=dep.includes('/three.')?T:(overrides[dep]||{});
  return new vm.SyntheticModule(symbols,function(){for(const key of symbols)this.setExport(key,values[key]??(()=>{}));},{context:ctx,identifier:dep});
 });await mod.evaluate();return mod.namespace;
}
async function nativeHover(){
 const old=T.TextureLoader.prototype.load,oldImage=globalThis.Image;globalThis.Image=class{};
 T.TextureLoader.prototype.load=function(url,ok,_progress,fail){const bytes=Buffer.from(url.split(',')[1],'base64');sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true}).then(({data,info})=>ok(new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat)),fail);return new T.Texture();};
 try{const root=await hoverModel.loadLionsharpHovercar({software:true});assert(root.userData.hovercar.textured);assert.equal(root.userData.hovercar.triangles,39389);return root;}finally{T.TextureLoader.prototype.load=old;globalThis.Image=oldImage;}
}
const makeView=deck=>({deck,hover:null,hoverDeferred:true,hoverSoftware:true,hoverAttempts:0,hoverPending:null,hoverRetryAt:0,disposed:false});
const art=await exact('carrier-art-dock-clearance-v141.mjs',{'./lionsharp-hovercar-v102.mjs':hoverModel,'./render-stage-v101.mjs':{clearScene},'./station-orbit-scene-v191.mjs':orbit});
test('actual initialized fresh bridge only; saved/restore/pilot/garage/open doors remain eager',()=>{
 const m=fresh(),before=JSON.stringify(m);assert(deferFreshBridgeHovercar(m,DEFAULT_SETTINGS));assert.equal(JSON.stringify(m),before);
 const variants=[
  [x=>x.savedAt='2026-12-27T12:00:00Z',DEFAULT_SETTINGS,{}],
  [x=>x.startMode='original-story',DEFAULT_SETTINGS,{}],
  [x=>x.vehicleControl.owner='astra-pilot',DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.mode='hover-flight',DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.x=-26,DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.doors.Garage_Hatch=true,DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.doorProgress.Hatch_3=.1,DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.outerDoorProgress.garage=.1,DEFAULT_SETTINGS,{}],
  [x=>x.carrierVisit.hover.x=-31,DEFAULT_SETTINGS,{}],
  [x=>{}, {...DEFAULT_SETTINGS,camera:'third-person'},{}],
  [x=>{},DEFAULT_SETTINGS,{resumeInMemory:true}]
 ];for(const [change,settings,opts]of variants){const q=structuredClone(m);change(q);assert.equal(deferFreshBridgeHovercar(q,settings,opts),false);}
 const source=readFileSync(new URL('../src/carrier-art-dock-clearance-v141.mjs',import.meta.url),'utf8');
 assert.match(source,/if\(!deferHovercar\)await requestCarrierHovercar\(view\);return view/);
 assert.match(source,/w\.stage\.lastDrawAt>0&&w\.stage\.host\.dataset\.sourceModels==='ready'\)scheduleDeferredCarrierHovercar/);
});
test('exact native hover demand and idle are deduplicated; actual source textures/geometry retained, canceled/disposed load never attaches',async()=>{
 const deck=new T.Group(),view=makeView(deck),wait=deferred();let loads=0,canceled=0,callback;
 const load=()=>{loads++;return wait.promise;};
 assert(art.scheduleDeferredCarrierHovercar(view,{schedule:fn=>(callback=fn,8),cancel:n=>{assert.equal(n,8);canceled++;},load}));
 assert.equal(loads,0);assert.equal(art.scheduleDeferredCarrierHovercar(view),false);assert.equal(deck.children.length,0);
 const p=art.requestCarrierHovercar(view,{force:true,load});assert.equal(canceled,1);assert.equal(loads,1);callback();assert.equal(loads,1);
 assert.equal(art.requestCarrierHovercar(view,{load}),p);assert.equal(view.hover,null);
 const root=await nativeHover();wait.resolve(root);assert(await p);assert.equal(view.hover,root);assert.equal(root.parent,deck);assert.deepEqual(root.position.toArray(),[-30.2,0,9.2]);assert.equal(view.hoverStatus,'ready');
 const other=makeView(new T.Group()),late=deferred();let disposed=0;
 const pending=art.requestCarrierHovercar(other,{force:true,load:()=>late.promise});other.disposed=true;const loaded=await nativeHover();loaded.children[0].geometry.addEventListener('dispose',()=>disposed++);late.resolve(loaded);assert.equal(await pending,false);assert.equal(other.hover,null);assert.equal(other.deck.children.length,0);assert(disposed>0);
 const idle=makeView(new T.Group());let idleCalls=0,lateIdle;
 assert(art.scheduleDeferredCarrierHovercar(idle,{schedule:fn=>(lateIdle=fn,99),cancel:()=>{},load:()=>{idleCalls++;return Promise.resolve(null);}}));idle.disposed=true;art.cancelDeferredCarrierHovercar(idle);lateIdle();assert.equal(idleCalls,0);
 const idleReady=makeView(new T.Group());let readyCb,readyLoads=0;const readyRoot=await nativeHover();
 assert(art.scheduleDeferredCarrierHovercar(idleReady,{schedule:fn=>(readyCb=fn,101),cancel:()=>{},load:()=>{readyLoads++;return Promise.resolve(readyRoot);}}));
 assert.equal(readyLoads,0);readyCb();assert.equal(readyLoads,1);assert(await idleReady.hoverPending);assert.equal(idleReady.hover,readyRoot);assert.equal(idleReady.hover.parent,idleReady.deck);
 const retry=makeView(new T.Group()),retryRoot=await nativeHover();let attempts=0;
 const retryLoad=()=>++attempts===1?Promise.reject(Error('source unavailable')):Promise.resolve(retryRoot);
 assert.equal(await art.requestCarrierHovercar(retry,{load:retryLoad,force:true}),false);assert.equal(retry.hoverStatus,'unavailable');assert.equal(retry.hover,null);
 assert(await art.requestCarrierHovercar(retry,{load:retryLoad,force:true}));assert.equal(attempts,2);assert.equal(retry.hover,retryRoot);
 clearScene(deck);clearScene(idleReady.deck);clearScene(retry.deck);
});
test('FPP E pilots immediately without hovercar; exact late exterior clone; other E guards retain atomic demand',async()=>{
 const baseDeck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']}),m=fresh(),root=await nativeHover(),wait=deferred();let loads=0;
 const request=(v,o={})=>art.requestCarrierHovercar(v,{...o,load:()=>{loads++;return wait.promise;}});
 const Base=class{toggle(id){this.overlay=this.overlay===id?null:id;return this.overlay;}};
 const worldMod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./carrier-art-dock-clearance-v141.mjs':{requestCarrierHovercar:request},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const pilotMod=await exact('surface-world-astra-pilot-v127.mjs',{'./surface-world-ownership-v127.mjs':{SurfaceWorld:worldMod.SurfaceWorld},'./vehicle-control-owner-v127.mjs':owners,'./astra-pilot-state-v127.mjs':pilotState});
 const w=new pilotMod.SurfaceWorld();Object.assign(w,{m,settings:{...DEFAULT_SETTINGS},_carrierReady:true,_carrierView:makeView(baseDeck),notices:[],onNotice(s){this.notices.push(s);},release(){},cameraFrame(){},updateHUD(){},software:true,disposed:false});
 const before=JSON.stringify(m);assert(w.activateBridge());assert.equal(loads,0);assert.equal(m.astraFlight.active,true);assert.equal(owners.syncVehicleOwner(m).owner,'astra-pilot');
 const pilotArt=await exact('astra-pilot-art-v127.mjs',{'./station-orbit-scene-v191.mjs':orbit,'./astra-stern-visual-v154.mjs':{installAstraSternVisual:()=>null}});
 const first=pilotArt.createAstraPilotVisual(w);pilotArt.showPilotSections(first,false);assert(!first.groups.some(q=>q.id==='docked-hovercar'));assert.deepEqual(first.root.children.map(q=>q.name),Array.from(first.groups.filter(x=>['control','Hatch_3'].includes(x.id)),x=>x.o.name));
 // Compare actual native FPP source rendered without versus with deferred craft
 // now resident but detached by the same production section selection.
 const W=480,H=330,cam=new T.PerspectiveCamera(85,W/H,.000016,18000);
 first.space.scene.add(cam);cam.position.set(.0127,.00148,-.00172);cam.lookAt(.0127,.00065,-.00035);
 const draw=()=>{first.space.scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const raster=new SoftwareRaster(),image={data:new Uint8ClampedArray(W*H*4),width:W,height:H};raster.draw(first.space.scene,cam,image,W,H);return{pixels:image.data,depth:raster.buffer.depth.slice()};};
 const cold=draw();assert(cold.depth.some(x=>x>0),'actual opaque source visible');
 const mobile=await exact('surface-world-mobile-controls-v149.mjs',{'./surface-world-deck-audio-v145.mjs':{SurfaceWorld:Base}});w.activeAstra=()=>true;w._astraPilotVisual=first;w.activeScene=()=>first.space.scene;w._stationSkyViews=new Map([[first.space.scene,{samples:[{id:'mars',angularRadiusRad:.25,visualInside:false}]}]]);const navigation=stationFlight(m),epoch=Date.parse(m.createdAt||'2026-12-27T00:00:00Z'),ref=await readCeresReference(navigation);assert(ref);
 const views=[()=>mobile.toggleAstraView(w),()=>faceStationTarget(w,epoch,'mars'),()=>frameNearbyStationBody(w,epoch),()=>frameCeresReference(w,ref)],pilotBefore=JSON.stringify(m);
 for(let i=0;i<10;i++)for(const action of views){assert(!action());assert.equal(w.settings.camera,'first-person');assert.equal(JSON.stringify(m),pilotBefore);}
 assert.equal(loads,1);assert(!first.groups.some(g=>g.id==='docked-hovercar'));
 wait.resolve(root);await w._carrierView.hoverPending;await turn();assert.equal(JSON.stringify(m),pilotBefore);assert.equal(w.settings.camera,'first-person');
 const navBefore=JSON.stringify(navigation);let clone=null;
 // Each direct camera route actually enters the same late-loaded source
 // scene once; repeated calls cannot create ghost children or alter navigation.
 for(let i=0;i<4;i++)for(const action of views){assert(action());assert.equal(w.settings.camera,'third-person');
  const added=pilotArt.syncPilotHoverSource(first,w._carrierView);assert.equal(added,!clone);clone=first.groups.find(q=>q.id==='docked-hovercar')?.o;assert(clone);assert.equal(clone.children[0].geometry,root.children[0].geometry);assert.equal(clone.children[0].material,root.children[0].material);
  pilotArt.showPilotSections(first,true);assert.equal(clone.parent,first.root);assert(clone.visible);assert.equal(first.groups.filter(g=>g.id==='docked-hovercar').length,1);assert(!pilotArt.syncPilotHoverSource(first,w._carrierView));assert(mobile.toggleAstraView(w));assert.equal(w.settings.camera,'first-person');pilotArt.showPilotSections(first,false);assert.equal(clone.parent,null);assert(!clone.visible);assert.equal(JSON.stringify(navigation),navBefore);
 }
 const warm=draw();assert.deepEqual(warm.pixels,cold.pixels);assert.deepEqual(warm.depth,cold.depth);assert.equal(loads,1);
 // Third-person/direct pilot entry must still wait if source is missing.
 const tm=fresh(),twait=deferred(),tv=makeView(baseDeck);let tloads=0;
 const tw=new pilotMod.SurfaceWorld();Object.assign(tw,{...w,m:tm,settings:{...DEFAULT_SETTINGS,camera:'third-person'},_carrierView:tv,requireDeferredHoverSource(){tloads++;return false;}});
 const tb=JSON.stringify(tm);assert(!tw.activateBridge());assert.equal(tloads,1);assert.equal(JSON.stringify(tm),tb);assert.equal(tm.vehicleControl.owner,'astra-walk');
 // Separate actual garage demand before opening the physically sealed hatch.
 const g=fresh(),v=makeView(new T.Group()),load2=deferred();let garageLoads=0;
 g.carrierVisit.x=-29.3;g.carrierVisit.z=5.3;assert.equal(state.carrierTarget(g),'Garage_Hatch');
 const req2=(v,o={})=>art.requestCarrierHovercar(v,{...o,load:()=>{garageLoads++;return load2.promise;}});
 const gm=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./carrier-art-dock-clearance-v141.mjs':{requestCarrierHovercar:req2},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const gw=new gm.SurfaceWorld();Object.assign(gw,{m:g,_carrierReady:true,_carrierView:v,settings:{...DEFAULT_SETTINGS},onNotice(){},release(){},cameraFrame(){},updateHUD(){},disposed:false});
 const old=JSON.stringify(g);gw.use();gw.use();assert.equal(garageLoads,1);assert.equal(JSON.stringify(g),old);assert(!g.carrierVisit.doors.Garage_Hatch);assert(!state.canWalkCarrier(g.carrierVisit,-29.3,6.02));
 const model=await nativeHover();load2.resolve(model);await v.hoverPending;await turn();assert.equal(JSON.stringify(g),old);gw.use();assert(g.carrierVisit.doors.Garage_Hatch);for(let i=0;i<120;i++)state.stepCarrierVisit(g,{forward:0,right:0},1/60);assert(g.carrierVisit.doorProgress.Garage_Hatch>.99);assert(state.canWalkCarrier(g.carrierVisit,-29.3,6.02));
 g.carrierVisit.z=7.25;assert.equal(state.carrierTarget(g),'board-hovercar');gw.use();assert.equal(g.carrierVisit.mode,'hover-launch');assert.equal(v.hover,model);
 // Opening the actual map requests the same native asset without claiming
 // its visual is ready, and refreshes only the still-open map on completion.
 const mapMission=fresh(),mapView=makeView(new T.Group()),mapWait=deferred();let mapLoads=0,mapRefresh=0;
 const mapReq=(v,o={})=>art.requestCarrierHovercar(v,{...o,load:()=>{mapLoads++;return mapWait.promise;}});
 const mapMod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./carrier-art-dock-clearance-v141.mjs':{requestCarrierHovercar:mapReq},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const mw=new mapMod.SurfaceWorld();Object.assign(mw,{m:mapMission,_carrierReady:true,_carrierView:mapView,settings:{...DEFAULT_SETTINGS},map(){mapRefresh++;},disposed:false,overlay:null});
 const mapBefore=JSON.stringify(mapMission);mw.toggle('map');assert.equal(mw.overlay,'map');assert.equal(mapLoads,1);assert.equal(mapView.hover,null);assert.equal(JSON.stringify(mapMission),mapBefore);
 const mapRoot=await nativeHover();mapWait.resolve(mapRoot);await mapView.hoverPending;await turn();assert.equal(mapRefresh,1);assert.equal(mapView.hover,mapRoot);assert.equal(JSON.stringify(mapMission),mapBefore);
});

test('actual pending source survives disposal as an abandoned view only; active mission resumes eagerly and attaches only its own native craft',async()=>{
 const prior=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']}),m=fresh(),wait=deferred(),nextWait=deferred();
 const staleRoot=await nativeHover(),nextRoot=await nativeHover();let staleLoads=0,nextLoads=0,staleDisposals=0;
 const staleGeometry=staleRoot.children[0].geometry;staleGeometry.addEventListener('dispose',()=>staleDisposals++);
 function physicalView(deck){const v=makeView(deck),bg=orbit.makeStationOrbitScene(),survey=new T.Group(),shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.Texture()}));bg.scene.add(deck,survey,shadow);return Object.assign(v,{bg,scene:bg.scene,survey,shadow,lights:[]});}
 const beforeView=physicalView(prior),afterDeck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']}),afterView=physicalView(afterDeck);
 const request=(v,o={})=>art.requestCarrierHovercar(v,{...o,load:()=>{if(v===beforeView){staleLoads++;return wait.promise;}nextLoads++;return nextWait.promise;}});
 const Base=class{destroy(){this.disposed=true;}};
 const wm=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./carrier-art-dock-clearance-v141.mjs':{requestCarrierHovercar:request,releaseCarrierView:art.releaseCarrierView,makeCarrierView:async(opts)=>{assert.equal(opts.deferHovercar,false);afterView.hoverDeferred=false;await request(afterView);return afterView;}},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const pa=await exact('astra-pilot-art-v127.mjs',{'./station-orbit-scene-v191.mjs':orbit,'./astra-stern-visual-v154.mjs':{installAstraSternVisual:()=>null}});
 const pm=await exact('surface-world-astra-pilot-v127.mjs',{'./surface-world-ownership-v127.mjs':{SurfaceWorld:wm.SurfaceWorld},'./vehicle-control-owner-v127.mjs':owners,'./astra-pilot-state-v127.mjs':pilotState,'./astra-pilot-art-v127.mjs':pa});
 const settings={...DEFAULT_SETTINGS};const init=(w,v)=>Object.assign(w,{m,settings,_carrierReady:true,_carrierView:v,software:true,disposed:false,scene:new T.Scene(),camera:new T.PerspectiveCamera(),player:new T.Group(),stage:{host:{dataset:{}}},notices:[],onNotice(s){this.notices.push(s);},release(){},cameraFrame(){},updateHUD(){}});
 const old=init(new pm.SurfaceWorld(),beforeView);assert(old.activateBridge());assert.equal(staleLoads,0);let oldVisual=old._astraPilotVisual=pa.createAstraPilotVisual(old);pa.showPilotSections(oldVisual,false);assert(!oldVisual.groups.some(g=>g.id==='docked-hovercar'));
 const snapshot=JSON.stringify(m);assert(!old.requireDeferredHoverSource('navigation camera view'));assert(!old.requireDeferredHoverSource('exterior view'));assert.equal(staleLoads,1);const stalePending=beforeView.hoverPending,notices=old.notices.length;
 // Actual source release/destroy while decode still pending (as menu pause does).
 old.destroy();assert(old.disposed&&beforeView.disposed);assert.equal(oldVisual.root.children.length,0);assert.equal(old._astraPilotVisual,null);assert.equal(old._carrierView,null);assert.equal(JSON.stringify(m),snapshot);
 const next=init(new pm.SurfaceWorld(),null);next._resumeInMemory=true;assert(!deferFreshBridgeHovercar(m,settings,{resumeInMemory:true}));const pending=next.loadCarrier();assert.equal(nextLoads,1);assert(!next._carrierView);assert.equal(JSON.stringify(m),snapshot);
 // New mission identity is retained, new source can resolve before old request.
 nextWait.resolve(nextRoot);assert.equal(await pending,afterView);assert.equal(afterView.hover,nextRoot);assert.equal(afterView.hover.parent,afterDeck);assert.equal(JSON.stringify(m),snapshot);
 wait.resolve(staleRoot);assert.equal(await stalePending,false);await turn();assert(staleDisposals>0);assert.equal(beforeView.hover,null);assert.equal(staleRoot.parent,null);assert.equal(old.notices.length,notices);assert.equal(next._carrierView,afterView);assert.equal(afterView.hover,nextRoot);assert.equal(JSON.stringify(m),snapshot);
 const rec=next._astraPilotVisual=pa.createAstraPilotVisual(next);pa.showPilotSections(rec,false);assert.equal(rec.groups.filter(g=>g.id==='docked-hovercar').length,1);const clone=rec.groups.find(g=>g.id==='docked-hovercar').o;assert.equal(clone.parent,null);assert.equal(clone.children[0].geometry,nextRoot.children[0].geometry);assert.notEqual(clone.children[0].geometry,staleGeometry);
 for(let i=0;i<12;i++){assert(!pa.syncPilotHoverSource(rec,afterView));pa.showPilotSections(rec,true);assert.equal(clone.parent,rec.root);assert.equal(rec.groups.filter(g=>g.id==='docked-hovercar').length,1);pa.showPilotSections(rec,false);assert.equal(clone.parent,null);}
 assert.equal(JSON.stringify(m),snapshot);assert.equal(owners.syncVehicleOwner(m).owner,'astra-pilot');assert.equal(m.savedAt,null);assert.equal(settings.camera,'first-person');assert.equal(nextLoads,1);
 next.destroy();assert(afterView.disposed);assert.equal(rec.root.children.length,0);assert.equal(next._carrierView,null);
});

test('fresh deferred original rooms guard physical bridge hatch and walking X, but not actual FPP pilot E/X',async()=>{
 const m=fresh(),deck=new T.Group(),s=deck.userData.astra={deferCrewRooms:true},v=makeView(deck),wait=deferred();let requests=0;
 m.carrierVisit.x=8.15;m.carrierVisit.z=0;assert.equal(state.carrierTarget(m),'Hatch_3');
 const Base=class{},req=()=>{if(!s.pending){requests++;s.pending=wait.promise.then(ok=>{if(ok){s.sleepChamber={};s.dressingRoom={};}return ok;});}return s.pending;};
 const mod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./astra-original-carrier-v116.mjs':{requestAstraCrewRooms:req},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar}});
 const w=new mod.SurfaceWorld();Object.assign(w,{m,_carrierReady:true,_carrierView:v,settings:{...DEFAULT_SETTINGS},onNotice(){},release(){},cameraFrame(){},updateHUD(){},disposed:false,activeAstra:()=>false,requireDeferredHoverSource:()=>true});
 const before=JSON.stringify(m);w.use();w.use();assert.equal(requests,1);assert.equal(JSON.stringify(m),before);assert(!m.carrierVisit.doors.Hatch_3);
 const mobile=await exact('surface-world-mobile-controls-v149.mjs',{'./surface-world-deck-audio-v145.mjs':{SurfaceWorld:Base}});
 assert(!mobile.toggleGameView(w));assert.equal(w.settings.camera,'first-person');assert.equal(requests,1);assert.equal(JSON.stringify(m),before);
 wait.resolve(true);await s.pending;await turn();assert.equal(JSON.stringify(m),before);assert.equal(w.settings.camera,'first-person');
 assert(mobile.toggleGameView(w));assert.equal(w.settings.camera,'third-person');assert(mobile.toggleGameView(w));w.use();assert(m.carrierVisit.doors.Hatch_3);
 const p=fresh(),pdeck=new T.Group();pdeck.userData.astra={deferCrewRooms:true};const pv=makeView(pdeck);
 const pm=await exact('surface-world-astra-pilot-v127.mjs',{'./surface-world-ownership-v127.mjs':{SurfaceWorld:mod.SurfaceWorld},'./vehicle-control-owner-v127.mjs':owners,'./astra-pilot-state-v127.mjs':pilotState});
 const pw=new pm.SurfaceWorld();Object.assign(pw,{m:p,_carrierReady:true,_carrierView:pv,settings:{...DEFAULT_SETTINGS},onNotice(){},release(){},cameraFrame(){},updateHUD(){},disposed:false,requireDeferredCrewRoomsSource(){throw Error('hidden room must not block FPP pilot');}});
 assert(pw.activateBridge());assert.equal(owners.syncVehicleOwner(p).owner,'astra-pilot');assert.equal(requests,1);
 pw.activeAstra=()=>true;pw.requireDeferredHoverSource=()=>true;assert(mobile.toggleAstraView(pw));assert.equal(pw.settings.camera,'third-person');assert.equal(requests,1);
});

test('explicit pilot VIEW waits once for the original source, completes camera only; cancellation and changed context never act',async()=>{
 const Base=class{},mobile=await exact('surface-world-mobile-controls-v149.mjs',{'./surface-world-deck-audio-v145.mjs':{SurfaceWorld:Base}});
 const deck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']}),root=await nativeHover(),m=fresh();
 assert(owners.authorizeBridgePilot(m));assert(pilotState.beginAstraPilot(m));assert.equal(owners.syncVehicleOwner(m).owner,'astra-pilot');
 const v=makeView(deck),defer=deferred(),log=[];let loads=0,frames=0,huds=0,controls=0;
 const w={m,settings:{...DEFAULT_SETTINGS,camera:'first-person'},root:{hidden:false},_carrierView:v,activeAstra:()=>true,requireDeferredHoverSource:()=>!!v.hover,cameraFrame(){frames++;},updateHUD(){huds++;},onNotice:n=>log.push(n),release(){controls++;}};
 const before=JSON.stringify(m),request=(view,opts)=>art.requestCarrierHovercar(view,{...opts,load:()=>{loads++;return defer.promise;}});
 assert(!mobile.requestGameView(w,{request}));assert.equal(w.settings.camera,'first-person');assert(w._astraExteriorIntent);assert.equal(loads,1);assert.equal(frames,0);assert.match(log.at(-1),/X \/ VIEW cancels/);
 defer.resolve(root);assert(await v.hoverPending);await turn();assert.equal(w.settings.camera,'third-person');assert(!w._astraExteriorIntent);assert.equal(frames,1);assert.equal(controls,0);assert.equal(JSON.stringify(m),before);assert.equal(v.hover,root);assert.equal(root.parent,deck);
 // The original native clone's source geometry/materials remain identical.
 const pilotArt=await exact('astra-pilot-art-v127.mjs',{'./station-orbit-scene-v191.mjs':orbit,'./astra-stern-visual-v154.mjs':{installAstraSternVisual:()=>null}});
 w.software=true;const pilot=pilotArt.createAstraPilotVisual(w);pilotArt.showPilotSections(pilot,true);const clone=pilot.groups.find(x=>x.id==='docked-hovercar').o;assert.equal(clone.children[0].geometry,root.children[0].geometry);assert.equal(clone.children[0].material,root.children[0].material);assert.equal(clone.parent,pilot.root);assert(mobile.requestGameView(w,{request}));assert.equal(w.settings.camera,'first-person');assert.equal(loads,1);assert.equal(JSON.stringify(m),before);pilotArt.releaseAstraPilotVisual(pilot);
 // Test one result after a series of distinct explicit user/context cancellations.
 // Native loading continues, but camera intent never carries across contexts.
 for(const variant of ['cancel','pause-release','overlay','hidden','changed-view','mission','owner','disposal','focus','rejected']){
  const pending=deferred(),v2=makeView(new T.Group()),mission=fresh(),notices=[];let draws=0,updated=0,active=true,requests=0;
  const x={m:mission,settings:{camera:'first-person'},root:{hidden:false},_carrierView:v2,activeAstra:()=>active,requireDeferredHoverSource:()=>!!v2.hover,cameraFrame(){draws++;},updateHUD(){updated++;},onNotice:n=>notices.push(n)};
  const ask=()=>{requests++;return pending.promise;};
  assert(!mobile.requestGameView(x,{request:ask}));assert.equal(requests,1);assert(x._astraExteriorIntent);
  if(variant==='cancel'){assert(!mobile.requestGameView(x,{request:ask}));assert.equal(requests,1);assert.match(notices.at(-1),/cancelled/);}
  if(variant==='pause-release')mobile.cancelAstraExteriorIntent(x);
  if(variant==='overlay')x.overlay='map';
  if(variant==='hidden')ctx.document.hidden=true;
  if(variant==='changed-view')x._carrierView=makeView(new T.Group());
  if(variant==='mission')x.m=fresh();
  if(variant==='owner')active=false;
  if(variant==='disposal')x.disposed=true;
  if(variant==='focus')x._astraDisplayFocus='MAIN';
  if(variant==='rejected')pending.reject(Error('fixture controlled source load rejection'));else{v2.hover={userData:{hovercar:{triangles:1}},parent:v2.deck};pending.resolve(true);}
  await turn();ctx.document.hidden=false;
  assert.equal(x.settings.camera,'first-person',variant);assert.equal(draws,0,variant);assert(!x._astraExteriorIntent,variant);
  if(variant==='rejected')assert.match(notices.at(-1),/unavailable/);
 }
 clearScene(deck);
});
