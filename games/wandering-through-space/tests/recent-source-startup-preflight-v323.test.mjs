import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSurfaceModuleLoader,startupModuleURLs,astraStartupURL,startupDiagnostic} from '../src/surface-module-readiness-v150.mjs';
const recent=['surface-world-rover-v125.mjs','surface-world-hab-repair-v126.mjs','astra-hab-native-material-v117.mjs','survey-scanner-world-v306.mjs','survey-journal-export-v321.mjs','planet-surface-v168.mjs'];
const root=new URL('../',import.meta.url);
const base=new URL('https://fixture.invalid/game/src/surface-module-readiness-v150.mjs');
const html=await readFile(new URL('index.html',root),'utf8'),raw=html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1],map=JSON.parse(raw).imports,doc={querySelector:()=>({textContent:raw})};
const urls=startupModuleURLs(base,doc),astraURL=astraStartupURL(base,doc);
const surface={SurfaceWorld:class{}},lifecycle={prepareMola16Mission(){}},astra={initializeAstraStart(){}};
const response=(status=200,type='text/javascript',read=async()=>new ArrayBuffer(10))=>({ok:status===200,status,headers:{get:()=>type},arrayBuffer:read});

test('six real recently revised statically required module URLs use actual import map; no model or optional asset preload',async()=>{
 assert.equal(urls[0].pathname.endsWith('/surface-world-mobile-controls-v149.mjs'),true);assert.equal(urls.at(-1).pathname.endsWith('/mars-mola16-mission-v144.mjs'),true);
 assert.equal(new Set(urls.map(u=>u.href)).size,urls.length);assert(urls.every(x=>x.pathname.startsWith('/game/src/')&&x.pathname.endsWith('.mjs')));
 assert.equal(urls.length,16);
 let bytes=0;for(const name of recent){const expect=new URL(map['./src/'+name]||'./src/'+name,'https://fixture.invalid/game/');const match=urls.find(x=>x.href===expect.href);assert(match,'preflight exact revised '+name);bytes+=(await readFile(new URL('src/'+name,root))).byteLength;}
 assert(bytes<72000);assert.equal(map['./src/surface-module-readiness-v150.mjs'],'./src/surface-module-readiness-v150.mjs?rev=0.10.55.196');assert(!urls.some(x=>x.pathname.includes('assets/')));
 console.log('six actual revised mandatory code files',bytes,'uncompressed bytes, no selected habitat model, terrain or image IO');
});

test('new direct preflight rejects each observed failure before native graph is entered, explicit recovery preserves original imports',async()=>{
 for(const [i,name] of recent.entries()){
  const bad=urls.find(x=>x.pathname.endsWith('/'+name)),fetched=[],imported=[];let fail=true;
  const loader=createSurfaceModuleLoader({urls,astraURL,probe:true,fetchImpl:async u=>{
   fetched.push(u);if(fail&&u===bad.href){if(i%4===0)throw new TypeError('Temporary network failure');if(i%4===1)return response(503);if(i%4===2)return response(200,'text/html');return response(200,'text/javascript',async()=>{throw new TypeError('Interrupted response');});}return response();
  },importImpl:async u=>{imported.push(u);return u===astraURL.href?astra:u===urls[0].href?surface:lifecycle;}});
  await assert.rejects(loader({prepareAstra:i%2===0}),e=>{assert.equal(e.kind,'module-fetch');const diagnostic=startupDiagnostic(e);assert(diagnostic.includes(name));return true;});
  assert.equal(imported.length,0);assert(fetched.includes(bad.href));
  fail=false;const ready=await loader({prepareAstra:i%2===0});assert.equal(ready.SurfaceWorld,surface.SurfaceWorld);assert.equal(ready.sourceLifecycle,lifecycle);assert.equal(imported.filter(x=>x===urls[0].href).length,1);assert.equal(imported.filter(x=>x===urls.at(-1).href).length,1);
  const fetchCount=fetched.length,importCount=imported.length;await loader({prepareAstra:i%2===0});assert.equal(fetched.length,fetchCount);assert.equal(imported.length,importCount);
 }
});
