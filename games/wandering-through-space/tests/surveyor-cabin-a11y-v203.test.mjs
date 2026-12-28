import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
// Run directly in a complete checkout. A partial local stage may point at
// its unchanged native source dependency tree; the candidate HUD + HTML are
// always read relative to this test. No browser, external fetch or save tool.
const own=new URL('../',import.meta.url),depRoot=process.env.WTS_SOURCE_ROOT?pathToFileURL(process.env.WTS_SOURCE_ROOT.replace(/\/$/,'')+'/'):own;
const read=(name,root=own)=>readFileSync(new URL(name,root),'utf8');
if(typeof vm.SourceTextModule!=='function')test('Astra native crew HUD contract',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8',env:process.env});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else{
const C=await import(new URL('src/carrier-state-v124-dock.mjs',depRoot)),L=await import(new URL('src/astra-original-carrier-v116.mjs',depRoot)),R=await import(new URL('src/carrier-rest-v155.mjs',depRoot)),S=await import(new URL('src/state-mars-v119.mjs',depRoot));
const html=read('index.html'),ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));
const idsNeeded=['world-host','world-interact','interaction-text','coordinates','objective','objective-distance','world-controls','world-map','flight-telemetry','local-space-button'];for(const id of idsNeeded)assert(ids.has(id),'native HTML id '+id);
const docElements=Object.fromEntries([...ids].map(id=>[id,{textContent:'',hidden:false,disabled:false,attrs:{},dataset:{},setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},removeAttribute(k){delete this.attrs[k]},querySelector(){return null}}]));
const $=id=>docElements[id],ctx=vm.createContext({document:{getElementById:$},console});
const synth=(name,values)=>new vm.SyntheticModule(Object.keys(values),function(){for(const [k,v]of Object.entries(values))this.setExport(k,v);},{context:ctx,identifier:name});
const parse=(source,path)=>{const p=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===path);assert(p,'listed dependency '+path);return p[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]);};
// Exact source geometry and carrier state drive guidance. Only the unrelated
// wider expedition ownership graph is substituted for initial bridge fixture;
// all physical positions/door action/hover state are the real native modules.
const ownerSource=read('src/vehicle-control-owner-v127.mjs',depRoot),start=ownerSource.match(/export function bridgePilotAt\(m\)\{[^\n]+\}/)?.[0];assert(start);const pilot=L.ASTRA_LAYOUT.boxes.find(b=>b.id==='Pilot');
const bridgePilotAt=vm.runInNewContext('('+start.replace('export ','')+')',{pilot,canWalkCarrier:C.canWalkCarrier,expeditionAtBridge:m=>C.isCarrierVisit(m)&&m.carrierVisit.mode==='carrier'&&L.astraZone(m.carrierVisit.x,m.carrierVisit.z)==='control'});
const guideSrc=read('src/carrier-walk-guidance-v143.mjs',depRoot),guideMod=new vm.SourceTextModule(guideSrc,{context:ctx});
await guideMod.link(dep=>synth(dep,dep.includes('carrier-rest')?R:dep.includes('astra-original')?L:dep.includes('carrier-state')?C:dep.includes('vehicle-control')?{bridgePilotAt}:{}));await guideMod.evaluate();const guide=guideMod.namespace.carrierWalkGuidance;
class Base{updateHUD(){ $('world-host').setAttribute('aria-label','Fictional local-space view; drag to look; R or E to return; Escape to pause');$('world-interact').setAttribute('aria-label','Inherited generic action');$('flight-telemetry').hidden=false;}}
const source=read('src/surface-world-motion-carrier-mars-v125.mjs'),mod=new vm.SourceTextModule(source,{context:ctx});
await mod.link(dep=>{const exports=parse(source,dep),values={...Object.fromEntries(exports.map(k=>[k,()=>{}])),...(dep.includes('carrier-state')?C:dep.includes('carrier-rest')?R:dep.includes('astra-original')?L:dep.includes('carrier-walk')?{carrierWalkGuidance:guide}:dep.includes('surface-world-machinery')?{SurfaceWorld:Base}:dep.includes('local-space-state')?{isLocalSpace:m=>m.spaceTravel?.version===1&&['orbit','ascent','descent'].includes(m.spaceTravel.phase)}:{})};return synth(dep,values);});await mod.evaluate();
const w=new mod.namespace.SurfaceWorld();w.m=S.makeMission();Object.assign(w.m,{spaceTravel:{version:1,phase:'orbit',anchor:{x:2,z:3,altitudeM:170,heading:.2}},surface:{flight:{energyPercent:100}},vehicleControl:{owner:'astra-walk',docked:true,bridgeAuthorized:false}});assert(C.beginCarrierDock(w.m).ok);const s=w.m.carrierVisit;s.mode='carrier';s.seated=false;w._carrierReady=true;w._carrierView={deck:{},hover:{}};w._carrierVertSpeed=0;w.stage={host:$('world-host')};w.root={querySelector(){return null}};w.settings={camera:'first-person'};w.map=()=>{};

test('docked Surveyor actual hatch entry, on-foot and seated accessibility, then source stairs return',()=>{
 Object.assign(s,{mode:'carrier',x:C.CARRIER_TRAVEL.stairX,z:4.2,seated:false,hatchTarget:false,hatch:0,stairs:0});
 assert.equal(C.carrierTarget(w.m),'open-surveyor');assert(C.carrierAction(w.m).ok);for(let i=0;i<130;i++)C.stepCarrierVisit(w.m,{},1/60);
 assert(s.stairs>.99);Object.assign(s,{x:C.CARRIER_TRAVEL.stairX,z:1.61});
 assert(C.canWalkCarrier(s,s.x,s.z));assert.equal(C.carrierTarget(w.m),'enter-surveyor');assert(C.carrierAction(w.m).ok);assert.equal(s.mode,'ship-cabin');assert(!s.seated);assert.equal(C.carrierTarget(w.m),'leave-surveyor');
 let before=JSON.stringify(w.m);w.updateHUD();assert.equal(JSON.stringify(w.m),before);
 assert.equal($('world-host').attrs['aria-label'],'Walkable docked Surveyor · Airlock / service passage; WASD or joystick moves, drag to look, E for nearby doors and hatch, M opens Surveyor cabin plan.');
 assert.equal($('world-interact').attrs['aria-label'],'Cross hatch to stair landing');assert.equal($('world-map').attrs['aria-label'],'Expand Surveyor cabin floor plan');assert.match($('world-controls').textContent,/WASD walk/);
 const cabin={x:s.cabinX,z:s.cabinZ};s.seated=true;before=JSON.stringify(w.m);w.updateHUD();assert.equal(JSON.stringify(w.m),before);assert.equal($('world-host').attrs['aria-label'],'Docked Surveyor · Pilot seat; E or movement leaves the seat, drag to look, Escape pauses.');assert.match($('world-controls').textContent,/E leave pilot seat/);
 s.seated=false;s.cabinX=cabin.x;s.cabinZ=cabin.z;assert(C.carrierAction(w.m,'leave-surveyor').ok);assert.equal(s.mode,'carrier');before=JSON.stringify(w.m);w.updateHUD();assert.equal(JSON.stringify(w.m),before);assert.match($('world-host').attrs['aria-label'],/^Walkable Astra · Surveyor staircase/);assert.equal($('world-interact').attrs['aria-label'],'Enter Surveyor cabin');assert.equal($('world-map').attrs['aria-label'],'Expand Astra carrier floor plan');
});
}
