// Exact active top class + actual current local game route engine. Native source
// model cameras are not replaced by this action; mock unrelated world rendering
// and DOM. Run with --experimental-vm-modules.
import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
import {startFlight,engage,step} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
class Node{constructor(id){this.id=id;this.children=[];this.attrs={};this.dataset={};this.hidden=false;this.disabled=false;this.textContent='';}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}appendChild(n){return this.insertBefore(n,null);}insertBefore(n,r){if(n.parentElement){n.parentElement.children=n.parentElement.children.filter(x=>x!==n);}n.parentElement=this;if(r)this.children.splice(this.children.indexOf(r),0,n);else this.children.push(n);return n;}querySelector(){return null;}}
const ids=Object.fromEntries(['mobile-command-rail','mobile-command-actions','mobile-view-control','mobile-cabin-light','flight-telemetry','astra-cruise-hold','world-controls','touch-controls'].map(id=>[id,new Node(id)])),get=id=>ids[id]||null;
const rail=get('mobile-command-rail'),view=get('mobile-view-control'),tele=get('flight-telemetry');
rail.appendChild(get('mobile-command-actions'));rail.appendChild(view);rail.appendChild(get('mobile-cabin-light'));tele.appendChild(get('astra-cruise-hold'));
const document={getElementById:get,documentElement:{dataset:{mobileLandscape:'false'}},hidden:false},events=new Map;
class Base{bind(){}activeAstra(){return this.seated;}listen(target,type,fn){const k=target===document?'document':target?.id;const a=events.get(k+type)||[];a.push(fn);events.set(k+type,a);}release(){throw Error('camera must never release controls');}}
const source=await readFile(new URL('../src/surface-world-mobile-controls-v149.mjs',import.meta.url),'utf8'),ctx=vm.createContext({document,console}),module=new vm.SourceTextModule(source,{context:ctx});
await module.link((specifier)=>{const match=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===specifier);const names=match[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]);return new vm.SyntheticModule(names,function(){for(const n of names)this.setExport(n,n==='SurfaceWorld'?Base:()=>false);},{context:ctx});});await module.evaluate();const W=module.namespace.SurfaceWorld;
const epoch=Date.now(),body=id=>BODIES.find(b=>b.id===id),loc=id=>positionKm(id,epoch),f=startFlight(body('mars'),loc('mars'));assert(engage(f,body('earth'),loc('earth'),{speed:1000,warp:1}));
const w=new W();w.m={astraNavigation:f,astraFlight:{active:true,positionM:[0,1,2],velocityGameMps:[0,0,0]},vehicleControl:{owner:'astra',bridgeAuthorized:true},spaceTravel:{anchor:{x:12,z:-18,altitudeM:123}},carrierVisit:{mode:'carrier'},surface:{flight:{},rover:{},pilotPanel:{}}};w.seated=true;w.root=new Node('world');w._carrierView={deck:{}};w.settings={camera:'first-person'};w.overlay=null;w.cameraFrame=()=>{w.cameraRendered=w.settings.camera;};w.updateHUD=()=>w.syncMobileCommands();w.onNotice=()=>{};
w.bind();w.syncMobileCommands();assert.equal(view.parentElement,tele);assert.match(view.textContent,/OUTER VIEW.*X/);
const click=()=>events.get('mobile-view-controlclick')[0]();const key=()=>{for(const fn of events.get('documentkeydown'))fn({code:'KeyX',preventDefault(){},stopImmediatePropagation(){},target:{matches(){return false}}});};
const owner=JSON.stringify(w.m.vehicleControl),anchor=JSON.stringify(w.m.spaceTravel),pilot=JSON.stringify(w.m.astraFlight);
for(let i=0;i<4;i++){const before=JSON.stringify(f),route=f.route;if(i===0||i===2)key();else click();assert.equal(w.settings.camera,i%2?'first-person':'third-person');assert.equal(w.cameraRendered,w.settings.camera);assert.equal(f.route,route);assert.equal(JSON.stringify(f),before);assert.equal(JSON.stringify(w.m.vehicleControl),owner);assert.equal(JSON.stringify(w.m.spaceTravel),anchor);assert.equal(JSON.stringify(w.m.astraFlight),pilot);const t=f.route.t,p=f.position.slice();step(f,.2,loc,new Set());assert(f.route.t>t);assert.notDeepEqual(f.position,p);}
document.documentElement.dataset.mobileLandscape='true';w.syncMobileCommands();assert.equal(view.parentElement,rail);assert.match(view.textContent,/OUTER VIEW/);click();assert.equal(w.settings.camera,'third-person');assert(f.route);
const before=JSON.stringify(f);w.overlay='map';key();click();assert.equal(w.settings.camera,'third-person');assert.equal(JSON.stringify(f),before);w.overlay=null;w.seated=false;document.documentElement.dataset.mobileLandscape='false';w.syncMobileCommands();key();assert.equal(view.parentElement,rail);assert.equal(w.settings.camera,'first-person');assert.equal(view.attrs['aria-keyshortcuts'],'X');assert.equal(JSON.stringify(f),before);
const localBase=structuredClone(w.m);
for(const setup of [
 m=>{m.surface.flight.piloting=true;},
 m=>{m.surface.rover.driving=true;},
 m=>{m.carrierVisit.mode='ship-cabin';m.carrierVisit.seated=true;},
 m=>{w.crewDeck={active:true};}
]){
 w.m=structuredClone(localBase);delete w.crewDeck;setup(w.m);const state=JSON.stringify(w.m);key();assert.equal(w.settings.camera,'third-person');key();assert.equal(w.settings.camera,'first-person');assert.equal(JSON.stringify(w.m),state);
}
w.m=structuredClone(localBase);delete w.crewDeck;
for(const [setup,reset]of [
 [()=>w.overlay='map',()=>w.overlay=null],
 [()=>document.hidden=true,()=>document.hidden=false],
 [()=>w._inputLoading=true,()=>w._inputLoading=false],
 [()=>w.planetSurface={active:true},()=>delete w.planetSurface],
 [()=>w.m.carrierVisit.mode='hover-flight',()=>w.m.carrierVisit.mode='carrier'],
 [()=>{w.m.roverCabinVisit={mode:'walk'};w.m.surface.rover.driving=true;},()=>{delete w.m.roverCabinVisit;delete w.m.surface.rover.driving;}],
 [()=>w._carrierView=null,()=>w._carrierView={deck:{}}]
]){setup();const state=JSON.stringify(w.m);key();assert.equal(w.settings.camera,'first-person');assert.equal(JSON.stringify(w.m),state);reset();}
for(const event of [{repeat:true},{ctrlKey:true},{altKey:true},{metaKey:true},{target:{isContentEditable:true,matches(){return false}}},{target:{matches(){return true}}}]){
 for(const fn of events.get('documentkeydown'))fn({code:'KeyX',preventDefault(){},stopImmediatePropagation(){},target:{matches(){return false}},...event});assert.equal(w.settings.camera,'first-person');
}
const original=w.requireDeferredHoverSource;w.requireDeferredHoverSource=()=>false;key();assert.equal(w.settings.camera,'first-person');w.requireDeferredHoverSource=original;
console.log('PASS exact active top X/listener and desktop/mobile shared button, actual in-game route advances across independent camera changes, no owner/anchor/pilot/route mutation, blocked unsupported/overlay modes, supported local camera and DOM restore.');
