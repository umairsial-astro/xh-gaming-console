import test from 'node:test';import assert from 'node:assert/strict';
import {createSurfaceModuleLoader,startupModuleURLs,astraStartupURL} from '../src/surface-module-readiness-v150.mjs';
const base=new URL('https://fixture.invalid/game/src/surface-module-readiness-v150.mjs');
const doc={querySelector:()=>({textContent:JSON.stringify({imports:{'./src/new-astra-mission-v151.mjs':'./src/new-astra-mission-v151.mjs?rev=0.10.52.2'}})})};
const urls=startupModuleURLs(base,doc),astraURL=astraStartupURL(base,doc);
const response=(status=200,type='text/javascript')=>({ok:status===200,status,headers:{get:()=>type},arrayBuffer:async()=>new ArrayBuffer(0)});
const surface={SurfaceWorld:class{}},lifecycle={prepareMola16Mission(){}},init={initializeAstraStart(){}};
function fixture(){const fetched=[],imported=[];let bad=null,wrongMime=false,nativeBad=false;
 const load=createSurfaceModuleLoader({urls,astraURL,probe:true,fetchImpl:async u=>{fetched.push(u);return u.includes(bad||'never-match')?wrongMime?response(200,'text/plain'):response(503):response();},importImpl:async u=>{imported.push(u);if(u===astraURL.href&&nativeBad)throw TypeError('controlled transient native import failure');return u===astraURL.href?init:u===urls[0].href?surface:lifecycle;}});
 return {load,fetched,imported,fail:(v,m=false)=>{bad=v;wrongMime=m;},native:v=>nativeBad=v};
}
test('fresh Astra initializer preflight prevents cached native failure on transient 503/invalid MIME; explicit retry succeeds',async()=>{
 const f=fixture();assert(astraURL.href.endsWith('?rev=0.10.52.2'));f.fail('new-astra-mission');
 await assert.rejects(f.load({prepareAstra:true}),{kind:'module-fetch'});assert.equal(f.imported.length,0);assert(f.fetched.includes(astraURL.href));
 f.fail('new-astra-mission',true);await assert.rejects(f.load({prepareAstra:true}),{kind:'module-fetch'});assert.equal(f.imported.length,0);
 f.fail(null);const ready=await f.load({prepareAstra:true});assert.equal(ready.SurfaceWorld,surface.SurfaceWorld);assert.equal(ready.initializeAstraStart,init.initializeAstraStart);assert.equal(f.imported.length,3);
});
test('warm saved mission avoids initializer fetch until New Game, and initializer native failure does not strand saved gameplay',async()=>{
 const f=fixture(),saved=await f.load();assert.equal(saved.SurfaceWorld,surface.SurfaceWorld);assert(!f.fetched.includes(astraURL.href));assert.equal(f.imported.length,2);
 f.native(true);await assert.rejects(f.load({prepareAstra:true}),{kind:'native-module'});assert.equal(f.imported.length,3);
 const before=f.imported.length;await assert.rejects(f.load({prepareAstra:true}),{kind:'native-module'});assert.equal(f.imported.length,before);assert.equal(await f.load(),saved);
 const fresh=fixture();assert.equal((await fresh.load({prepareAstra:true})).initializeAstraStart,init.initializeAstraStart);
});
test('rotation cancellation during actual native pending imports retains one import graph, stale caller never initializes',async()=>{
 let resolve;const deferred=new Promise(r=>resolve=r),imports=[],fetches=[];
 const load=createSurfaceModuleLoader({urls,astraURL,probe:true,fetchImpl:async u=>{fetches.push(u);return response();},importImpl:async u=>{imports.push(u);if(u===urls[0].href){await deferred;return surface;}return u===astraURL.href?init:lifecycle;}});
 const controller=new AbortController(),first=load({signal:controller.signal,prepareAstra:true});const firstResult=assert.rejects(first,{kind:'cancelled'});
 while(imports.length<2)await new Promise(r=>setTimeout(r,0));controller.abort();const second=load({prepareAstra:true});resolve();await firstResult;
 assert.equal((await second).initializeAstraStart,init.initializeAstraStart);assert.equal(imports.filter(u=>u===urls[0].href).length,1);assert.equal(imports.filter(u=>u===urls.at(-1).href).length,1);assert.equal(imports.filter(u=>u===astraURL.href).length,1);
});

test('actual .161 import map and renderer preflight resolve the same revised exact source raster, with inherited source cue and high room pins',async()=>{
 const {readFile}=await import('node:fs/promises'),html=await readFile(new URL('../index.html',import.meta.url),'utf8'),raw=html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1],imports=JSON.parse(raw).imports,doc={querySelector:()=>({textContent:raw})};
 for(const name of ['software-raster-source-occlusion-v149.mjs','surface-world-map-observables-v138.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+(name.startsWith('software-raster-')?'?rev=0.10.55.229':'?rev=0.10.55.202'));
 for(const name of ['mars-map-observables-v138.mjs','mars-jezero-ctx-source-v295.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+(name==='mars-map-observables-v138.mjs'?'?rev=0.10.55.164':'?rev=0.10.55.154'));
 assert.equal(imports['./src/mars-geology-landmarks-v150.mjs'],'./src/mars-geology-landmarks-v150.mjs?rev=0.10.55.182');
 for(const name of ['noctis-reference-panel-v316.mjs','noctis-reference-profile-v316.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.182');
 assert.equal(imports['./src/mars-jezero-hirise-source-v296.mjs'],'./src/mars-jezero-hirise-source-v296.mjs?rev=0.10.55.155');
 for(const name of ['mars-ctx-ground-sites-v289.mjs','mars-olympus-ground-entry-v287.mjs','surface-world-mobile-controls-v149.mjs','mars-gale-hirise-source-v297.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+(name==='mars-ctx-ground-sites-v289.mjs'?'?rev=0.10.55.166':name==='surface-world-mobile-controls-v149.mjs'?'?rev=0.10.55.231':'?rev=0.10.55.157'));
 for(const name of ['mars-argyre-ctx-source-v298.mjs','mars-utopia-ctx-source-v299.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.159');
 assert.equal(imports['./assets/mars-regional-128ppd/index.mjs'],'./assets/mars-regional-128ppd/index.mjs?rev=0.10.55.166');
 for(const name of ['astra-sleep-chamber-v153.mjs','astra-sleep-room-pbr-v292.mjs','carrier-art-dock-clearance-v141.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.158');
 for(const name of ['manual-space-state-v124.mjs','manual-space-state-v127.mjs','surface-world-controls-v126.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.163');
 for(const name of ['inventory-ui-v138.mjs','state-mars-v119.mjs','astra-equipment-material-v117.mjs','survey-observation-state-v306.mjs','field-guide-machinery-v117.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.'+(name==='inventory-ui-v138.mjs'?'198':'164'));
 assert.equal(imports['./src/surface-world-machinery-mars-v125.mjs'],'./src/surface-world-machinery-mars-v125.mjs?rev=0.10.55.228');
 assert.equal(imports['./src/astra-display-inspect-v155.mjs'],'./src/astra-display-inspect-v155.mjs?rev=0.10.55.186');
 for(const name of ['survey-scanner-world-v306.mjs','survey-journal-export-v321.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.'+(name.startsWith('survey-journal')?'197':'195'));
 for(const name of ['survey-transect-v313.mjs','planet-surface-map-ui-v169.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.'+(name.startsWith('survey-transect')?'197':'202'));
 for(const name of ['survey-log-map-v314.mjs','planet-surface-v168.mjs','planet-survey-map-raster-v172.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.'+(name==='planet-surface-v168.mjs'?'201':'177'));
 for(const name of ['surface-physics-core-mars-v118.mjs','mars-context-map-v138.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.164');
 for(const name of ['mars-eberswalde-ctx-source-v301.mjs','flight-machinery-mars-v124.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.166');
 assert.equal(imports['./src/cinematic-v131.mjs'],'./src/cinematic-v131.mjs?rev=0.10.55.165');
 for(const name of ['astra-motion-input-v113.mjs','source-gait-cadence-v209.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.167');
 for(const name of ['surface-world-space-pilot-repair-v125.mjs','surface-world-motion-carrier-mars-v125.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.168');
 assert.equal(imports['./src/uranus-stis-guide-v308.mjs'],'./src/uranus-stis-guide-v308.mjs?rev=0.10.55.169');
 assert.equal(imports['./src/field-guide-controls-v137.mjs'],'./src/field-guide-controls-v137.mjs?rev=0.10.55.181');
 assert.equal(imports['./src/field-guide-phobos-hirise-v315.mjs'],'./src/field-guide-phobos-hirise-v315.mjs?rev=0.10.55.180');
 assert.equal(imports['./src/render-stage-continuity-v124.mjs'],'./src/render-stage-continuity-v124.mjs?rev=0.10.55.225');
 assert.equal(imports['./src/mars-sky-raster-v135.mjs'],'./src/mars-sky-raster-v135.mjs?rev=0.10.55.225');
 for(const name of ['astra-pilot-art-v127.mjs','astra-stern-visual-v154.mjs','astra-target-view-v190.mjs','astra-terminal-v160.mjs'])assert.equal(imports['./src/'+name],'./src/'+name+'?rev=0.10.55.'+(name==='astra-terminal-v160.mjs'?'172':name==='astra-stern-visual-v154.mjs'?'208':name==='astra-target-view-v190.mjs'?'227':'223'));
 assert.equal(imports['./src/flight-plan-v166.mjs'],'./src/flight-plan-v166.mjs?rev=0.10.55.183');
 assert.equal(imports['./src/astra-bridge-console-v143.mjs'],'./src/astra-bridge-console-v143.mjs?rev=0.10.55.207');
 assert.equal(imports['./src/astra-ground-chapter-v226.mjs'],'./src/astra-ground-chapter-v226.mjs?rev=0.10.55.211');
 assert.equal(imports['./src/navigation-v160.mjs'],'./src/navigation-v160.mjs?rev=0.10.55.230');
 const actual=startupModuleURLs(base,doc),renderer=actual.find(a=>a.pathname.endsWith('/software-raster-source-occlusion-v149.mjs'));assert.equal(renderer.href,'https://fixture.invalid/game/src/software-raster-source-occlusion-v149.mjs?rev=0.10.55.229');
 const fetched=[],load=createSurfaceModuleLoader({urls:actual,astraURL:astraStartupURL(base,doc),probe:true,fetchImpl:async u=>{fetched.push(u);return response();},importImpl:async u=>u===actual[0].href?surface:lifecycle});assert.equal((await load()).SurfaceWorld,surface.SurfaceWorld);assert.equal(fetched.filter(x=>x===renderer.href).length,1);
});
