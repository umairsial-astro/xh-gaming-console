// Run with Node --experimental-vm-modules --test (or regular --test wrapper).
import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {showSourceGate,startWithSourceModels,prepareInitialCarrierSource,dismissSourceGate} from '../src/source-model-readiness-v134.mjs';
class Element{
 constructor(){this.children=[];this.attrs={};this.style={};this.dataset={};this.textContent='';this.events={};}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,cb){this.events[k]=cb;}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
 focus(){this.focused=true;}
}
globalThis.document={createElement:()=>new Element};
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return{promise,resolve,reject};};
const turn=()=>new Promise(r=>setImmediate(r));
const makeView=()=>{const scene={},deck={parent:scene,userData:{astra:{triangles:1234,loaded:new Map([['control',{}],['transit',{}]])}}},survey={userData:{isActual:true}};return{scene,deck,survey};};
async function actualCarrierModule(){
 const source=readFileSync(new URL('../src/surface-world-motion-carrier-mars-v125.mjs',import.meta.url),'utf8'),ctx=vm.createContext({document:globalThis.document,console});
 const calls={loads:0,release:0,next:null};
 const mod=new vm.SourceTextModule(source,{identifier:'surface-world-motion-carrier-mars-v125.mjs',context:ctx});
 await mod.link(dep=>{
  const raw=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===dep)?.[1]||'';
  const names=raw.split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean);
  return new vm.SyntheticModule(names,function(){for(const name of names){const fn=name==='SurfaceWorld'?class{}:name==='prepareInitialCarrierSource'?prepareInitialCarrierSource:name==='restoreCarrierVisit'?()=>{}:name==='isCarrierVisit'?m=>!!m.carrierVisit:name==='isPlanetExpedition'?m=>!!m.planetExpedition:name==='makeCarrierView'?()=>{calls.loads++;return calls.next.promise;}:name==='releaseCarrierView'?()=>{calls.release++;}:()=>{};this.setExport(name,fn);}},{context:ctx,identifier:dep});
 });await mod.evaluate();return {World:mod.namespace.SurfaceWorld,calls};
}
function build(World,m){const w=new World();Object.assign(w,{root:new Element,stage:{host:new Element},m,ship:{},settings:{quality:'low'},software:true,disposed:false,onRetry(){this.retries=(this.retries||0)+1;},onPause(){this.pauses=(this.pauses||0)+1;}});return w;}
if(typeof vm.SourceTextModule!=='function')test('VM exact-source startup tests',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else{
test('exact core/menu active gate wiring; real carrier class awaits current bridge after base sources, first frame only after native source',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),menu=readFileSync(new URL('../src/menu-v142.mjs',import.meta.url),'utf8'),core=readFileSync(new URL('../src/surface-world-core-mars-v125.mjs',import.meta.url),'utf8');
 assert.match(html,/<script type="module" src="src\/menu-v142\.mjs(?:\?rev=0\.10\.55\.\d+)?"/);assert.match(menu,/created.sourceModelsReady/);assert.match(core,/this.sourceModelsReady=startWithSourceModels\(this,gate,required,start\)/);
 const {World,calls}=await actualCarrierModule(),w=build(World,{carrierVisit:{mode:'carrier'},owner:'astra-walk',anchor:[1,2,3]});
 const before=JSON.stringify(w.m),base=deferred(),carrier=deferred();calls.next=carrier;
 const gate=showSourceGate(w);let frames=0;const startup=startWithSourceModels(w,gate,[base.promise],()=>{assert(w._carrierView.deck.userData.astra.loaded.has('control'));assert.equal(w.overlay,null);frames++;return true;});
 assert.equal(w.root.children.length,1);assert.equal(w.overlay,'source-loading');await turn();assert.equal(calls.loads,0);assert.equal(frames,0);
 base.resolve();await turn();assert.equal(calls.loads,1);assert.equal(frames,0);assert.equal(w.root.children.length,1);assert.match(gate.heading.textContent,/native bridge/);assert.equal(w.stage.host.dataset.sourceModels,'loading');
 // Existing class dedupe is still used, even if another reader requests same source.
 const second=w.loadCarrier();assert.equal(calls.loads,1);carrier.resolve(makeView());assert(await second);assert.equal(await startup,true);assert.equal(frames,1);assert.equal(w.root.children.length,0);assert.equal(w.stage.host.dataset.sourceModels,'ready');assert.equal(JSON.stringify(w.m),before);
});
test('carrier load failure / invalid view fail closed with actual retry/menu gate, no frame or mission mutation',async()=>{
 const {World,calls}=await actualCarrierModule();
 for(const invalid of [false,true]){
  const w=build(World,{carrierVisit:{mode:'carrier'},anchor:[8,9,10]});const before=JSON.stringify(w.m),gate=showSourceGate(w),pending=deferred();calls.next=pending;
  let frames=0;const start=startWithSourceModels(w,gate,[Promise.resolve()],()=>{frames++;return true;});await turn();
  if(invalid){const view=makeView();view.deck.userData.astra.loaded.delete('control');pending.resolve(view);}else pending.reject(Error('source fetch failed'));
  assert.equal(await start,false);assert.equal(frames,0);assert.equal(w.overlay,'source-loading');assert.equal(w.stage.host.dataset.sourceModels,'failed');assert.equal(w.root.children.length,1);assert.match(gate.caption.textContent,/Retry/);assert.equal(JSON.stringify(w.m),before);
  const retry=gate.card.children.find(n=>n.textContent==='Retry current models'),menu=gate.card.children.find(n=>n.textContent==='Mission menu');assert(retry&&menu);retry.events.click();assert.equal(w.retries,1);menu.events.click();assert.equal(w.pauses,1);assert.equal(w.root.children.length,0);
 }
});
test('disposed source load releases actual returned view via existing carrier class; normal surface and alternate expedition skip carrier request',async()=>{
 const {World,calls}=await actualCarrierModule();
 const w=build(World,{carrierVisit:{mode:'carrier'},anchor:[0,0,0]}),gate=showSourceGate(w),pending=deferred();calls.next=pending;
 let frames=0;const start=startWithSourceModels(w,gate,[Promise.resolve()],()=>{frames++;return true;});await turn();assert.equal(calls.loads,1);w.disposed=true;dismissSourceGate(w);pending.resolve(makeView());assert.equal(await start,false);assert.equal(calls.release,1);assert.equal(frames,0);assert.equal(w.root.children.length,0);
 for(const m of [{surface:{}},{carrierVisit:{mode:'carrier'},planetExpedition:{phase:'observation'}}]){const other=build(World,m),g=showSourceGate(other);assert.equal(await startWithSourceModels(other,g,[Promise.resolve()],()=>true),true);assert.equal(calls.loads,1);assert.equal(other.stage.host.dataset.sourceModels,'ready');}
});
}
