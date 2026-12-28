import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {materialPixels,texturedMaterial} from '../src/surface-art-v07.mjs';
const digest=a=>createHash('sha256').update(Buffer.from(a)).digest('hex');
const prior=materialPixels(256,'regolith'),colorHash=digest(prior.color),normalHash=digest(prior.normal);
test('five original fallback material byte arrays, texture properties and independent ownership',()=>{
 const mats=Array.from({length:5},()=>texturedMaterial('regolith',0xece6dc,prior));
 const old=texturedMaterial('regolith',0xece6dc),a=createHash('sha256');
 const ids=mats.flatMap(m=>[m.map,m.normalMap]);assert.equal(new Set(ids).size,10);assert.equal(new Set(ids.map(t=>t.source)).size,10);assert.equal(new Set(ids.map(t=>t.image.data)).size,10);
 for(const m of mats){
  a.update(Buffer.from(m.map.image.data));a.update(Buffer.from(m.normalMap.image.data));
  for(const field of ['map','normalMap'])for(const prop of ['wrapS','wrapT','magFilter','minFilter','generateMipmaps','colorSpace','anisotropy','flipY','format','type'])assert.equal(m[field][prop],old[field][prop]);
  for(const p of ['roughness','metalness'])assert.equal(m[p],old[p]);assert.equal(m.color.getHex(),old.color.getHex());assert.deepEqual(m.normalScale.toArray(),old.normalScale.toArray());
 }
 assert.equal(a.digest('hex'),'18b87aafc747c6e2bc7012e6da34907e154cacd55657bec77df6d8c9a3665b40');
 mats[0].map.image.data[0]^=1;assert.equal(digest(mats[1].map.image.data),colorHash);assert.equal(digest(prior.color),colorHash);
 let disposed=0;mats[0].map.addEventListener('dispose',()=>disposed++);mats[0].map.dispose();assert.equal(disposed,1);assert.equal(digest(mats[1].map.image.data),colorHash);
});
test('actual native landscape real source texture replacement retires five independent fallback maps in each renderer tier',async()=>{
 const load=T.TextureLoader.prototype.load,dispose=T.Texture.prototype.dispose,hadImage=globalThis.Image;
 const oldMaps=new Map(),oldNormals=new Map(),pending=new Set();
 globalThis.Image=class{};
 T.Texture.prototype.dispose=function(){if(this.isDataTexture&&this.image?.data&&this.image.width===256&&this.image.height===256){const h=digest(this.image.data),map=h===colorHash?oldMaps:h===normalHash?oldNormals:null;if(map)map.set(this,(map.get(this)||0)+1);}return dispose.call(this);};
 T.TextureLoader.prototype.load=function(url,onLoad,onProgress,onError){const t=new T.Texture();const p=(async()=>{try{const response=await fetchLocal(url);assert(response.ok);t.image=await createImageBitmap(await response.blob());t.needsUpdate=true;onLoad?.(t);}catch(e){onError?.(e);}})();pending.add(p);p.finally(()=>pending.delete(p));return t;};
 try{
  for(const software of [true,false]){
   oldMaps.clear();oldNormals.clear();const s=new T.Scene(),land=buildLandscape(s,software?'balanced':'high',software);
   const visible=new Set([...land.tiles.values()].map(x=>x.root.material));for(const mesh of land.horizon.group.children)visible.add(mesh.userData.sourceMaterial);
   assert(visible.size>=2);for(const m of visible){assert.equal(digest(m.map.image.data),colorHash);assert.equal(digest(m.normalMap.image.data),normalHash);}
   const until=Date.now()+15000;while((oldMaps.size<5||(!software&&oldNormals.size<5))&&Date.now()<until){await new Promise(r=>setTimeout(r,20));}
   assert.equal(oldMaps.size,5);assert.deepEqual([...oldMaps.values()],[1,1,1,1,1]);assert.equal(new Set([...oldMaps.keys()].map(x=>x.source)).size,5);assert.equal(new Set([...oldMaps.keys()].map(x=>x.image.data)).size,5);
   assert.equal(oldNormals.size,software?0:5);assert([...oldNormals.values()].every(n=>n===1));
   const atlas=new Set([...visible].map(m=>m.map));assert.equal(atlas.size,1);assert(![...atlas][0].isDataTexture);assert([...atlas][0].image.width>0);
   if(!software){assert.equal(new Set([...visible].map(m=>m.normalMap)).size,1);assert(![...visible][0].normalMap.isDataTexture);}
   // Existing landscape teardown semantics remain unchanged; remove roots and finish pending source requests.
   land.dispose();s.clear();await Promise.allSettled([...pending]);
  }
 }finally{T.TextureLoader.prototype.load=load;T.Texture.prototype.dispose=dispose;if(hadImage===undefined)delete globalThis.Image;else globalThis.Image=hadImage;}
});
