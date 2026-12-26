import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {worldPreviewPaths,loadWorldPreview} from '../assets/atmosphere/options-preview-v125.mjs';
import {attachAtmosphereGuide} from '../src/atmosphere-guide-bridge-v125.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../assets/atmosphere/'+p,import.meta.url)));
const {worlds}=read('presets.json'),manifest=read('manifest.json'),all=new Set(manifest.assets.map(x=>x.path)),find=id=>worlds.find(w=>w.id===id);
test('all 97 original textures reachable via appropriate world, tier, context; no unrelated sky requests',()=>{
 let union=new Set();for(const w of worlds)for(let tier of ['mobile','desktop'])for(let observer of ['low','high']){
  const q=worldPreviewPaths(w,tier,observer);assert.equal(q.paths.length,new Set(q.paths).size);
  for(let p of q.paths){assert(all.has(p),p);union.add(p);}
  for(const p of q.paths.filter(x=>x.startsWith('panoramas/')))assert(p.includes('synthetic-stars')||p.includes('airless')||p.includes(w.id+'-'));
 }assert.equal(union.size,97);assert.deepEqual([...all].filter(p=>!union.has(p)),[]);
});
test('airless constraints, low Venus/Titan star occlusion, no solid surface on giant planets',()=>{
 for(const id of ['mercury','moon']){let p=worldPreviewPaths(find(id),'mobile','low').paths;assert(p.includes('particles/ballistic-grain-density.webp'));assert(!p.some(x=>x.startsWith('layers/')||/dust-soft|storm-wisp|scattering-phase/.test(x)));}
 for(const id of ['venus','titan']){assert.equal(worldPreviewPaths(find(id),'mobile','low').stars,null);assert(worldPreviewPaths(find(id),'mobile','high').stars);}
 for(const id of ['jupiter','saturn','uranus','neptune'])assert.equal(find(id).walkable_ground,false);
});
test('selected-world only requests, manifest dimensions, deterministic release',async()=>{
 let fetched=[],closed=[];const fetcher=async u=>{let p=u.pathname.split('/assets/atmosphere/')[1];fetched.push(p);return{ok:true,blob:async()=>p}};
 const decoder=async p=>{let a=manifest.assets.find(x=>x.path===p);return {width:a.width,height:a.height,close(){closed.push(p);}}};
 const w=find('mars'),selection=worldPreviewPaths(w,'mobile','low');
 const v=await loadWorldPreview(w,'mobile','low',manifest,{fetcher,decoder});assert.deepEqual(fetched.sort(),selection.paths.sort());assert.equal(v.textures.size,selection.paths.length);assert(v.bytes<manifest.total_asset_bytes/2);v.dispose();assert.equal(v.textures.size,0);assert.equal(closed.length,fetched.length);
});
test('cancelled world request releases late decoded assets',async()=>{
 let close=0;const controller=new AbortController(),gates=[];
 const fetcher=async u=>({ok:true,blob:async()=>u.pathname.split('/assets/atmosphere/')[1]});
 const decoder=async p=>{const a=manifest.assets.find(x=>x.path===p);return await new Promise(resolve=>gates.push(()=>resolve({width:a.width,height:a.height,close(){close++;}})));};
 const pending=loadWorldPreview(find('earth'),'mobile','high',manifest,{fetcher,decoder,signal:controller.signal});await new Promise(resolve=>setImmediate(resolve));assert(gates.length);controller.abort();gates.forEach(fn=>fn());await assert.rejects(pending,/Cancelled/);assert.equal(close,gates.length);
});
test('guide bridge creates no frame until click and removes it on close or exit',()=>{
 let made=0,opened=0,restored=0,removed=0,handler;const archive={hidden:false},root={querySelector:()=>archive,ownerDocument:{createElement(tag){assert.equal(tag,'iframe');made++;return{style:{},remove(){removed++;}}}}};
 const button={textContent:'Atmosphere library',setAttribute(){},addEventListener(k,f){handler=f},removeEventListener(){handler=null}},slot={hidden:false,append(f){assert(f.src.includes('embedded=1'));}};
 const b=attachAtmosphereGuide({root,button,slot,onOpen:()=>opened++,onClose:()=>restored++});assert.equal(made,0);assert(slot.hidden);handler();assert.equal(made,1);assert(archive.hidden);handler();assert.equal(removed,1);assert.equal(restored,1);assert(!archive.hidden);handler();b.destroy();assert.equal(removed,2);assert.equal(restored,1);assert.equal(handler,null);
});
