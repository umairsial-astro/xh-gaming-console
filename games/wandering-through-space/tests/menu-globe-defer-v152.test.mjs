import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import vm from 'node:vm';
const root=new URL('../',import.meta.url),source=await readFile(new URL('src/menu-v142.mjs',root),'utf8'),css=await readFile(new URL('styles-menu-v100.css',root),'utf8');
test('Hidden menu globe is deferred without deleting original image or disturbing other screens',async()=>{
 assert.match(css,/body:is\(\[data-screen="menu"\],\[data-screen="pause-menu"\]\) #menu-globe\s*\{\s*display:none/);
 const s=source.match(/let legacyGlobePending=null;function ensureLegacyMenuGlobe\(id\).*?;\}\);\}/s)?.[0];assert(s,'isolated loader');
 const calls=[],img={},ctx=vm.createContext({$:()=>img,load:async url=>{calls.push(url);return{default:'original'};}});
 vm.runInContext(s.replace('import(', 'load(')+';globalThis.run=ensureLegacyMenuGlobe;',ctx);
 ctx.run('menu');ctx.run('pause-menu');assert.equal(calls.length,0);ctx.run('settings');ctx.run('story');await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(img.src,'original');ctx.run('crash');assert.equal(calls.length,1);
 assert.match(source,/document\.body\.dataset\.screen=id;ensureLegacyMenuGlobe\(id\);/);
});
