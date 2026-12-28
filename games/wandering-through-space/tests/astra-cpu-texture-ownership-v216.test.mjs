import '../qa/node-gltf-shim.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,ensureAstraSection} from '../src/astra-original-carrier-v116.mjs';
import cpu from '../assets/carrier/astra-cpu-materials-v116.mjs';
const fetch0=globalThis.fetch;globalThis.fetch=async u=>{const url=new URL(u);if(url.protocol!=='file:')return fetch0(u);return new Response(await readFile(url));};
globalThis.Image=class{};
const decoded=new Map(),requests=[];let blockHall=false,held=null;
T.TextureLoader.prototype.load=function(url,onLoad,_onProgress,onError){const texture=new T.Texture();requests.push(String(url));(async()=>{try{if(blockHall&&url===cpu['hall__1___Default'].map)await new Promise(resolve=>{held={resolve,texture};});let record=decoded.get(url);if(!record){const blob=String(url).startsWith('data:')?await(await fetch0(url)).blob():new Blob([await readFile(new URL(url))]);record=createImageBitmap(blob);decoded.set(url,record);}const image=await record;texture.image=image;texture.needsUpdate=true;onLoad(texture);}catch(e){onError?.(e);}})();return texture;};
const deck=await loadAstraCarrierDeck({software:true,dockedCraft:'both',replacementShell:true,deferCrewRooms:true}),s=deck.userData.astra;
const composite=[];
for(const [name,p]of s.materialCache){const m=await p;if(cpu[name]&&m.map){const n={name,m,texture:m.map,dispose:0,materialDispose:0,w:m.map.image.width,h:m.map.image.height,owned:[...s.textureCache.values()].length};m.map.addEventListener('dispose',()=>n.dispose++);m.addEventListener('dispose',()=>n.materialDispose++);composite.push(n);}}
console.log('actual native deck CPU composite source map count',composite.length,'registered textureCache',s.textureCache.size,'texture sizes',composite.map(x=>[x.name,x.w,x.h]));
assert.equal(composite.length,5);assert.equal(composite.reduce((n,x)=>n+x.w*x.h*4,0),2686976);
for(const [name,p]of s.materialCache){const m=await p;if(cpu[name]&&m.map)assert.equal(await s.textureCache.get('cpu:'+name+'|true'),m.map);}
const before=s.loaded.get('transit').userData.sourceCargoAtlas;assert.equal(before.sourceFaces,460);assert.equal(before.sourceVertexIds,562);
disposeAstraCarrierDeck(deck);await Promise.resolve();await Promise.resolve();
console.log('cargo',before,'CPU composite disposal',composite.map(x=>({name:x.name,map:x.dispose,material:x.materialDispose})));
assert(composite.length>1);assert(composite.every(x=>x.materialDispose===1));assert(composite.every(x=>x.dispose===1));
assert.equal(requests.filter(x=>x===cpu['hall__1___Default'].map).length,1);
const originalTextures=new Set(composite.map(x=>x.texture));
const again=await loadAstraCarrierDeck({software:true,dockedCraft:'both',replacementShell:true,deferCrewRooms:true}),repeat=again.userData.astra,repeatOwned=[];
for(const [name,p]of repeat.materialCache){const m=await p;if(!cpu[name]||!m.map)continue;assert(!originalTextures.has(m.map));assert.equal(await repeat.textureCache.get('cpu:'+name+'|true'),m.map);const r={map:m.map,count:0};m.map.addEventListener('dispose',()=>r.count++);repeatOwned.push(r);}
disposeAstraCarrierDeck(again);await Promise.resolve();assert.equal(repeatOwned.length,5);assert(repeatOwned.every(x=>x.count===1));assert(composite.every(x=>x.dispose===1));assert.equal(requests.filter(x=>x===cpu['hall__1___Default'].map).length,2);
console.log('repeat fresh native deck: distinct five source composites, old/new each disposed exactly once, one cargo image decode request each');

const partial=await loadAstraCarrierDeck({software:true,sections:[],replacementShell:true}),ps=partial.userData.astra;blockHall=true;
const pending=ensureAstraSection(partial,'transit');for(let i=0;i<200&&!held;i++)await new Promise(r=>setTimeout(r,2));assert(held);assert(ps.textureCache.has('cpu:hall__1___Default|true'));
let late=0;held.texture.addEventListener('dispose',()=>late++);disposeAstraCarrierDeck(partial);const release=held.resolve;held=null;blockHall=false;release();assert.equal(await pending,null);await Promise.resolve();assert.equal(late,1);assert(!ps.loaded.has('transit'));
const retired=await loadAstraCarrierDeck({software:true,sections:[],replacementShell:true}),rs=retired.userData.astra;const beforeRequests=requests.filter(x=>x===cpu['hall__1___Default'].map).length;const lateStart=ensureAstraSection(retired,'transit');disposeAstraCarrierDeck(retired);assert.equal(await lateStart,null);assert.equal(requests.filter(x=>x===cpu['hall__1___Default'].map).length,beforeRequests);assert(!rs.textureCache.has('cpu:hall__1___Default|true'));console.log('pending exact source map released once; already retired deck starts no new CPU atlas decode');
