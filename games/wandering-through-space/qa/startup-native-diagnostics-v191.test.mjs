import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startupModuleURLs,astraStartupURL,createSurfaceModuleLoader,startupDiagnostic,StartupError} from '../src/surface-module-readiness-v150.mjs';
import {captureMissionRecovery,readMissionRecovery,clearMissionRecovery} from '../src/mission-recovery-v150.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),map=html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1],doc={querySelector:()=>({textContent:map})},base=new URL('https://umairsial-astro.github.io/xh-gaming-console/games/wandering-through-space/src/surface-module-readiness-v150.mjs');
const urls=startupModuleURLs(base,doc),astraURL=astraStartupURL(base,doc),surface=urls[0].href,lifecycle=urls.at(-1).href,astra=astraURL.href;
const available={ok:true,headers:{get:()=> 'text/javascript'},arrayBuffer:async()=>new ArrayBuffer(0)};
const exportsFor=url=>url===surface?{SurfaceWorld:class{}}:url===lifecycle?{prepareMola16Mission(){}}:url===astra?{initializeAstraStart(){}}:null;
async function rejection(p){try{await p;assert.fail('must fail');}catch(e){assert(e instanceof StartupError);return e;}}
test('exact .55.25 active importmap roots; explicit native surface/lifecycle/initializer phase and original cause survives retry',async()=>{
 assert.equal(urls.length,10);const imports=JSON.parse(map).imports,root=new URL('../',base);assert.equal(surface,new URL(imports['./src/surface-world-mobile-controls-v149.mjs'],root).href);assert.equal(astra,new URL(imports['./src/new-astra-mission-v151.mjs'],root).href);
 for(const [entry,phase]of [[surface,'surface-runtime-import'],[lifecycle,'source-lifecycle-import'],[astra,'astra-initializer-import']]){
  let fetches=0,imports=0;
  const browserError=new TypeError('Failed to fetch dynamically imported module: https://game.example/src/station-world-v168.mjs?rev=0.10.55.25&private=must-not-log-token');
  const load=createSurfaceModuleLoader({urls,astraURL,fetchImpl:async()=>{fetches++;return available;},importImpl:async url=>{imports++;if(url===entry)throw browserError;return exportsFor(url);}});
  const e=await rejection(load({prepareAstra:true}));assert.equal(e.kind,'native-module');assert.equal(e.cause,browserError);assert.equal(e.diagnostic.phase,phase);
  const text=startupDiagnostic(e);assert.match(text,new RegExp(phase));assert.match(text,/TypeError.*Failed to fetch dynamically imported module/);assert.match(text,/station-world-v168\.mjs\?rev=0\.10\.55\.25/);assert(!text.includes('must-not-log-token'));assert(!text.includes('game.example'));
  const before=[fetches,imports];const again=await rejection(load({prepareAstra:true}));assert.equal(again,e);assert.equal(startupDiagnostic(again),text);assert.deepEqual([fetches,imports],before,'retry does not reattempt cached ESM rejection');
  if(entry===astra){assert.equal(typeof (await load({prepareAstra:false})).SurfaceWorld,'function','initializer failure must not poison original Mars story base');}
 }
});
test('preflight 503 remains retryable in same tab; successful probes then native imports execute once',async()=>{
 let unavailable=true,imports=0;
 const load=createSurfaceModuleLoader({urls,astraURL,fetchImpl:async url=>unavailable&&url===astra?{ok:false,status:503}:available,importImpl:async url=>{imports++;return exportsFor(url);}});
 const e=await rejection(load({prepareAstra:true}));assert.equal(e.kind,'module-fetch');assert.match(startupDiagnostic(e),/HTTP 503.*new-astra-mission-v151/);assert.equal(imports,0);
 unavailable=false;assert.equal(typeof (await load({prepareAstra:true})).initializeAstraStart,'function');assert.equal(imports,3);
 await load({prepareAstra:true});assert.equal(imports,3);
});
test('wrong source exports identify exact entry separately; native failures do not mutate pending mission/session-local recovery or saved slots',async()=>{
 const stored=new Map(),storage={getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 const m=makeMission('2026-12-27T00:00:00Z');m.phase='crash-site';m.pendingAstraStart=true;const before=JSON.stringify(m);const load=createSurfaceModuleLoader({urls,astraURL,fetchImpl:async()=>available,importImpl:async url=>url===lifecycle?{}:exportsFor(url)});
 const e=await rejection(load({prepareAstra:true}));assert.equal(e.diagnostic.phase,'source-lifecycle-exports');assert.match(startupDiagnostic(e),/prepareMola16Mission export unavailable/);assert.equal(JSON.stringify(m),before);
 assert(captureMissionRecovery(storage,m,false,100));const recovered=readMissionRecovery(storage,110);assert.equal(recovered.mission.pendingAstraStart,true);assert.equal(recovered.mission.elapsedSimulationSeconds,0);assert.equal(recovered.mission.id,m.id);assert.equal(recovered.mission.player.oxygenPercent,100);assert.equal(stored.size,1);clearMissionRecovery(storage);assert.equal(stored.size,0);
 const newLoad=createSurfaceModuleLoader({urls,astraURL,fetchImpl:async()=>available,importImpl:async url=>exportsFor(url)});
 assert.equal(typeof(await newLoad({prepareAstra:true})).initializeAstraStart,'function');
 const menu=readFileSync(new URL('../src/menu-v142.mjs',import.meta.url),'utf8');assert.match(menu,/console\.warn\('Mission startup paused:',kind,startupDiagnostic\(error\)\)/);assert.match(menu,/retry\.hidden=kind==='native-module'/);assert.match(menu,/captureMissionRecovery\(recoveryStorage,mission,startup\.resumeInMemory\)/);
});
