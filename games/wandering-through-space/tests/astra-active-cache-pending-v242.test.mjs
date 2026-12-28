import '../qa/node-gltf-shim.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,ensureAstraSection,releaseAstraDetachedSourceCaches} from '../src/astra-original-carrier-v116.mjs';
import cpu from '../assets/carrier/astra-cpu-materials-v116.mjs';
const fetch0=globalThis.fetch;globalThis.fetch=async u=>{const url=new URL(u);if(url.protocol!=='file:')return fetch0(u);return new Response(await readFile(url));};
globalThis.Image=class{};
const decoded=new Map(),requests=[];let blockHall=false,held=null;
T.TextureLoader.prototype.load=function(url,onLoad,_onProgress,onError){const texture=new T.Texture();requests.push(String(url));(async()=>{try{if(blockHall&&url===cpu['hall__1___Default'].map)await new Promise(resolve=>{held={resolve,texture};});let record=decoded.get(url);if(!record){const blob=String(url).startsWith('data:')?await(await fetch0(url)).blob():new Blob([await readFile(new URL(url))]);record=createImageBitmap(blob);decoded.set(url,record);}const image=await record;texture.image=image;texture.needsUpdate=true;onLoad(texture);}catch(e){onError?.(e);}})();return texture;};

const {clearScene}=await import('../src/render-stage-v101.mjs');
const partial=await loadAstraCarrierDeck({software:true,sections:[],replacementShell:true}),ps=partial.userData.astra;blockHall=true;
const pending=ensureAstraSection(partial,'transit');for(let i=0;i<200&&!held;i++)await new Promise(r=>setTimeout(r,2));assert(held);assert(ps.textureCache.has('cpu:hall__1___Default|true'));
const cache=new Map();for(const p of ps.materialCache.values())Promise.resolve(p).then(m=>{if(!cache.has(m)){const r={count:0};cache.set(m,r);m.addEventListener('dispose',()=>r.count++);}});
let late=0;held.texture.addEventListener('dispose',()=>late++);assert(releaseAstraDetachedSourceCaches(partial));assert(!releaseAstraDetachedSourceCaches(partial));clearScene(partial);const release=held.resolve;held=null;blockHall=false;release();assert.equal(await pending,null);await new Promise(r=>setImmediate(r));assert.equal(late,1);assert(!ps.loaded.has('transit'));assert.equal(ps.textureCache.size,0);assert.equal(ps.materialCache.size,0);assert.equal(ps.originalMaterialCache.size,0);assert([...cache.values()].every(r=>r.count===1));console.log('PASS active native cache release during pending exact source decode, one disposal, no stale section, no duplicate release');
