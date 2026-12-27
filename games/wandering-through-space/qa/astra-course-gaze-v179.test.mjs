// Real terminal bind/onCourse callback, isolated document and navigation module.
// Verify independent native seated view is not overwritten by the fictional
// route console; no game save, user browser state, route or owner mutation.
import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const BODIES=[{id:'saturn',name:'Saturn'}];
if(typeof vm.SourceTextModule!=='function')test('actual terminal course callback preserves independent look',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else test('actual terminal course callback preserves independent look',async()=>{
 const source=readFileSync(new URL('../src/astra-terminal-v160.mjs',import.meta.url),'utf8'),ctx=vm.createContext({console,document:{hidden:false,pointerLockElement:null},window:{}});
 let captured=null;const nav=new vm.SyntheticModule(['openNavigation'],function(){this.setExport('openNavigation',async opts=>{captured=opts;return ()=>{};});},{context:ctx});await nav.link(()=>{});await nav.evaluate();
 const mod=new vm.SourceTextModule(source,{context:ctx,identifier:'astra-terminal-v160',importModuleDynamically:async specifier=>{assert.equal(specifier,'./navigation-v160.mjs');return nav;}});
 await mod.link(dep=>{const names=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===dep)?.[1].split(',').map(x=>x.trim())||[];return new vm.SyntheticModule(names,function(){for(const x of names)this.setExport(x,x==='BODIES'?BODIES:()=>{});},{context:ctx,identifier:dep});});await mod.evaluate();
 for(const [lookYaw,lookPitch]of [[0,0],[.52,-.18],[-.62,.38]]){
  const f={position:[1,2,3],velocity:[4,5,6],target:'saturn',phase:'Cruise',coveredKm:7,route:{test:'game course'}},snapshot=structuredClone(f),owner={owner:'astra-pilot',bridgeAuthorized:true},q={active:true,lookYaw,lookPitch,cameraYaw:.7,cameraElevation:.9},calls=[];
  const w={m:{astraFlight:q,astraNavigation:f,vehicleControl:owner,carrierVisit:{mode:'carrier'}},root:{hidden:false},_carrierView:{deck:{}},_astraCourseClock:42,overlay:null,disposed:false,activeAstra:()=>true,release(){},audio:{update(){}},updateHUD(){calls.push('hud')},cameraFrame(){calls.push('frame')},onNotice(){},handlers:{signal:{addEventListener(){},removeEventListener(){}}},stage:{host:{focus(){}}},listen(){}};
  mod.namespace.bindTerminal(w);await w.openFlightDesk();assert.equal(w.overlay,'navigation');assert(captured?.onCourse);
  captured.onCourse(f);assert.equal(q.lookYaw,lookYaw);assert.equal(q.lookPitch,lookPitch);assert.equal(q.cameraYaw,-Math.PI/2);assert.equal(q.cameraElevation,.24);assert.deepEqual(f,snapshot);assert.equal(w.m.vehicleControl,owner);assert.equal(w._astraCourseClock,null);assert.equal(w.m.astraWorldPose.target,'saturn');assert.equal(w.m.astraWorldPose.autopilot,true);assert.deepEqual([...w.m.astraWorldPose.positionKm],f.position);assert(calls.includes('frame'));captured.onClose();assert.equal(w.overlay,null);
 }
});
