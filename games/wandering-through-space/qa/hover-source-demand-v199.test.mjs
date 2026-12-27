import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import * as state from '../src/carrier-state-v124-dock.mjs';
import * as owners from '../src/vehicle-control-owner-v127.mjs';
import * as pilotState from '../src/astra-pilot-state-v127.mjs';
import * as hoverModel from '../src/lionsharp-hovercar-v102.mjs';
import * as orbit from '../src/station-orbit-scene-v191.mjs';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {clearScene} from '../src/render-stage-v051.mjs';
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
test('actual game owner, E pilot and garage use methods hold source; no automatic transfer, next explicit E creates real first exterior clone',async()=>{
 const baseDeck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']}),m=fresh(),root=await nativeHover(),wait=deferred();let loads=0;
 const request=(v,o={})=>art.requestCarrierHovercar(v,{...o,load:()=>{loads++;return wait.promise;}});
 const Base=class{toggle(id){this.overlay=this.overlay===id?null:id;return this.overlay;}};
 const worldMod=await exact('surface-world-motion-carrier-mars-v125.mjs',{'./surface-world-machinery-mars-v125.mjs':{SurfaceWorld:Base},'./carrier-state-v124-dock.mjs':state,'./carrier-art-dock-clearance-v141.mjs':{requestCarrierHovercar:request},'./carrier-hover-source-demand-v199.mjs':{deferFreshBridgeHovercar},'./carrier-rest-v155.mjs':{cancelCarrierRest:()=>false}});
 const pilotMod=await exact('surface-world-astra-pilot-v127.mjs',{'./surface-world-ownership-v127.mjs':{SurfaceWorld:worldMod.SurfaceWorld},'./vehicle-control-owner-v127.mjs':owners,'./astra-pilot-state-v127.mjs':pilotState});
 const w=new pilotMod.SurfaceWorld();Object.assign(w,{m,settings:{...DEFAULT_SETTINGS},_carrierReady:true,_carrierView:makeView(baseDeck),notices:[],onNotice(s){this.notices.push(s);},release(){},cameraFrame(){},updateHUD(){},software:true,disposed:false});
 const before=JSON.stringify(m);assert.equal(w.activateBridge(),false);assert.equal(w.activateBridge(),false);assert.equal(loads,1);assert.equal(JSON.stringify(m),before);assert.equal(m.vehicleControl.owner,'astra-walk');assert(!m.astraFlight?.active);
 wait.resolve(root);await w._carrierView.hoverPending;await turn();assert.equal(JSON.stringify(m),before);assert.equal(m.vehicleControl.owner,'astra-walk');
 assert(w.activateBridge());assert.equal(m.astraFlight.active,true);assert.equal(owners.syncVehicleOwner(m).owner,'astra-pilot');
 const pilotArt=await exact('astra-pilot-art-v127.mjs',{'./station-orbit-scene-v191.mjs':orbit,'./astra-stern-visual-v154.mjs':{installAstraSternVisual:()=>null}});
 const first=pilotArt.createAstraPilotVisual(w),clone=first.groups.find(q=>q.id==='docked-hovercar')?.o;assert(clone);assert.equal(clone.children[0].geometry,root.children[0].geometry);assert.equal(clone.children[0].material,root.children[0].material);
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
