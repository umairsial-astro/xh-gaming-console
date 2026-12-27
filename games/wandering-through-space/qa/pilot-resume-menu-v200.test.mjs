import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const wait=async()=>{for(let n=0;n<6;n++)await new Promise(r=>setImmediate(r));};
async function fixture({extension=false,failSource=false}={}){
 const source=readFileSync(new URL('../src/menu-v142.mjs',import.meta.url),'utf8');
 const nodes=new Map(),worlds=[],saveCalls=[],settingsWrites=[],sourceCalls=[];let failExtension=failSource;const EXT='horizons-snapshot-v207-jan-extension';
 class El{constructor(id){this.id=id;this.hidden=false;this.dataset={};this.style={};this.events={};this.value='';this.checked=false;this.classList={toggle(){}};this.children=[];}
  getContext(){return null;}addEventListener(k,v){this.events[k]=v;}querySelector(){return new El('heading');}focus(){}setAttribute(){}removeAttribute(){}replaceChildren(){}append(){} }
 const get=id=>{if(!nodes.has(id))nodes.set(id,new El(id));return nodes.get(id);};const doc={getElementById:get,body:new El('body'),addEventListener(){},hidden:false};
 const cfg={quality:'balanced',camera:'first-person',sound:false,masterVolume:0,sensitivity:1,mobileControls:'auto',reducedMotion:false};
 const storage={getItem(){return null;},setItem(k,v){settingsWrites.push([k,v]);},removeItem(){}};
 const window={localStorage:storage,sessionStorage:storage,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},scrollTo(){},parent:{}};
 let nextMission=0;const mk=()=>({id:++nextMission,phase:'crash-site',chapter:1,storyTimeMs:0,...(extension?{celestialReference:{mode:EXT,epochMs:Date.parse('2027-01-03T12:00:00Z')}}:{})});
 const hint={width:480,viewportW:1363,viewportH:936};
 class NativeWorld{
  constructor(root,m,settings,options){this.m=m;this.settings=settings;this.opts=options;this._vehicleOwnerInitialized=true;this.active=false;this.sourceModelsReady=Promise.resolve(true);this.stage={captureCompatibilityResume:()=>hint};worlds.push(this);}
  destroy(){this.disposed=true;}activeAstra(){return this.active;}
 }
 const surface={SurfaceWorld:NativeWorld,sourceLifecycle:{withMola16SurfaceWorld:Base=>Base,prepareMola16Mission:async()=>({ok:true,store:{}}),releaseMola16Mission(){}},initializeAstraStart:m=>{m.pendingAstraStart=false;}};
 const modules={
  './game-celestial-reference-mode-v177.mjs':{DATED_EXTENSION_SNAPSHOT:EXT},
  './surface-module-readiness-v150.mjs':{loadSurfaceModules:async()=>surface,startupDiagnostic:e=>String(e)},
  './mission-recovery-v150.mjs':{captureMissionRecovery:()=>true,readMissionRecovery:()=>null,clearMissionRecovery(){}},
  './mobile-landscape-v139.mjs':{LandscapeSession:class{start(fn){fn();}leave(){}},mobileViewport:()=>false},
  './state-mars-v119.mjs':{VERSION:'qa',DEFAULT_SETTINGS:cfg,STORY:[{},{}],normalizeSettings:v=>({...cfg,...v}),readSettings:()=>({...cfg}),saveSettings:(s,v)=>({ok:true,value:v}),makeMission:mk,listSlots:()=>[],loadSlot:()=>({ok:false}),saveSlot:(...args)=>{saveCalls.push(args);return{ok:false};}}
 };
 const c=vm.createContext({document:doc,window,console,location:{origin:'https://game.example'},AbortController,setTimeout,clearTimeout,innerWidth:1363,innerHeight:936,devicePixelRatio:1});
 const mod=new vm.SourceTextModule(source+'\nexport {newMission,pause,resume,openOptions,commitOptions,retryStartup};',{identifier:'exact-menu-v142-with-test-export',context:c,importModuleDynamically:async spec=>{const x=spec==='./horizons-extension-mission-v207.mjs'?new vm.SyntheticModule(['prepareMissionExtension'],function(){this.setExport('prepareMissionExtension',async(m,{stillCurrent})=>{sourceCalls.push({m,stillCurrent:stillCurrent()});if(failExtension)throw Error('source failed');return true;});},{context:c}):new vm.SyntheticModule(['default'],function(){this.setExport('default','data:image/png;base64,');},{context:c});await x.link(()=>{});await x.evaluate();return x;}});
 await mod.link(dep=>{let m=modules[dep];assert(m,'unexpected import '+dep);return new vm.SyntheticModule(Object.keys(m),function(){for(const k in m)this.setExport(k,m[k]);},{context:c});});await mod.evaluate();return {menu:mod.namespace,worlds,get,hint,saveCalls,settingsWrites,sourceCalls,allowExtension:()=>{failExtension=false;}};
}
if(typeof vm.SourceTextModule!=='function')test('actual menu lifecycle VM',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else test('actual menu starts/resumes fresh and same mission only; changed camera, High setting, nonpilot, and new mission never inherit hint',async()=>{
 const f=await fixture(),{menu,worlds,hint,get}=f;
 menu.newMission();await wait();assert.equal(worlds.length,1);assert.equal(worlds[0].opts.compatibilityResume,null);assert.equal(worlds[0].opts.resumeInMemory,false);
 worlds[0].active=true;menu.pause({capture:false});assert(worlds[0].disposed);menu.resume();await wait();assert.equal(worlds.length,2);assert.equal(worlds[1].m,worlds[0].m);assert.deepEqual(worlds[1].opts.compatibilityResume,hint);assert.equal(worlds[1].opts.resumeInMemory,true);
 // Nonpilot does not store a hint; prior hint has already been consumed.
 menu.pause({capture:false});menu.resume();await wait();assert.equal(worlds.length,3);assert.equal(worlds[2].opts.compatibilityResume,null);
 // Active pilot pause plus explicit settings change invalidates the hint.
 worlds[2].active=true;menu.pause({capture:false});menu.openOptions('pause-menu');get('camera').value='third-person';menu.commitOptions();menu.resume();await wait();assert.equal(worlds.length,4);assert.equal(worlds[3].opts.compatibilityResume,null);assert.equal(worlds[3].settings.camera,'third-person');
 worlds[3].active=true;menu.pause({capture:false});menu.openOptions('pause-menu');get('quality').value='high';menu.commitOptions();menu.resume();await wait();assert.equal(worlds.length,5);assert.equal(worlds[4].opts.compatibilityResume,null);assert.equal(worlds[4].settings.quality,'high');
 worlds[4].active=true;menu.pause({capture:false});menu.newMission();await wait();assert.equal(worlds.length,6);assert.notEqual(worlds[5].m,worlds[4].m);assert.equal(worlds[5].opts.compatibilityResume,null);assert.equal(worlds[5].opts.resumeInMemory,false);
 assert.equal(f.saveCalls.length,0);assert.equal(f.settingsWrites.length,0);assert.equal(f.sourceCalls.length,0);
});

if(typeof vm.SourceTextModule==='function')test('future source mission preflight pauses on failure, retries before scene construction without altering mission or saves',async()=>{const f=await fixture({extension:true,failSource:true});f.menu.newMission();await wait();assert.equal(f.worlds.length,0);assert.equal(f.sourceCalls.length,1);assert.equal(f.get('world-error-title').textContent,'Dated celestial source unavailable');assert.equal(f.get('world-error').hidden,false);const m=f.sourceCalls[0].m;f.allowExtension();f.menu.retryStartup();await wait();assert.equal(f.sourceCalls.length,2);assert.equal(f.sourceCalls[1].m,m);assert.equal(f.worlds.length,1);assert.equal(f.worlds[0].m,m);assert.equal(f.saveCalls.length,0);assert.equal(f.settingsWrites.length,0);});
test('actual entry script uses same current menu revision as import map',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const moduleRev=html.match(/"\.\/src\/menu-v142\.mjs":\s*"\.\/src\/menu-v142\.mjs\?rev=([^"]+)"/)?.[1];
 assert(moduleRev);assert(html.includes('src="src/menu-v142.mjs?rev='+moduleRev+'"'));
});
