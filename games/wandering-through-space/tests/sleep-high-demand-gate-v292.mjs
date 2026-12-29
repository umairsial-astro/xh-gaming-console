import assert from 'node:assert/strict';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraSleepChamber,disposeAstraSleepChamber} from '../src/astra-sleep-chamber-v153.mjs';
import {syncAstraSleepRoomPBR,astraSleepRoomPBRPending,releaseAstraSleepDeckPBR} from '../src/astra-sleep-room-pbr-v292.mjs';
globalThis.fetch=fetchLocal;
const urls=[],textures=[];
const load=async u=>{urls.push(u);const t=new T.Texture(await createImageBitmap(await(await fetchLocal(u)).blob()));textures.push(t);t.addEventListener('dispose',()=>t.userData.disposals=(t.userData.disposals||0)+1);return t;};
function snapshot(room){const a=[];room.traverse(o=>{if(o.isMesh)a.push({o,m:o.material,geometry:o.geometry,attributes:{...o.geometry.attributes},index:o.geometry.index,color:o.material.color.toArray(),metal:o.material.metalness,rough:o.material.roughness});});return a;}
function exact(a){for(const e of a){assert.equal(e.o.material,e.m);assert.equal(e.o.geometry,e.geometry);assert.equal(e.o.geometry.index,e.index);assert.deepEqual(e.o.geometry.attributes,e.attributes);assert.deepEqual(e.o.material.color.toArray(),e.color);assert.equal(e.o.material.metalness,e.metal);assert.equal(e.o.material.roughness,e.rough);assert(!e.o.userData.sleepRoomPBRV292);}}
function changed(a){const chosen=a.filter(e=>e.o.userData.sleepRoomPBRV292===true),maps=new Set();assert.equal(chosen.length,74);for(const e of a){assert.equal(e.o.geometry,e.geometry);assert.equal(e.o.geometry.index,e.index);for(const[k,v]of Object.entries(e.attributes))assert.equal(e.o.geometry.attributes[k],v);assert.deepEqual(e.o.material.color.toArray(),e.color);assert.equal(e.o.material.metalness,e.metal);assert.equal(e.o.material.roughness,e.rough);if(!chosen.includes(e)){assert.equal(e.o.material,e.m);assert(!e.o.geometry.attributes.uv1);continue;}assert.notEqual(e.o.material,e.m);assert(!e.m.map);const uv=e.o.geometry.attributes.uv1,ind=e.index;assert.equal(uv.count,e.attributes.uv.count);for(let j=0;j<ind.count;j+=3){const x=ind.getX(j),y=ind.getX(j+1),z=ind.getX(j+2),d=(uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))-(uv.getY(y)-uv.getY(x))*(uv.getX(z)-uv.getX(x));assert(Math.abs(d)>1e-12);}const mat=e.o.material;assert.equal(mat.roughnessMap,mat.metalnessMap);for(const t of[mat.map,mat.normalMap,mat.roughnessMap]){assert.equal(t.channel,1);assert.equal(t.flipY,false);assert.deepEqual([t.image.width,t.image.height],[2048,1024]);maps.add(t);}assert.equal(mat.map.colorSpace,T.SRGBColorSpace);assert.equal(mat.normalMap.colorSpace,T.NoColorSpace);assert.equal(mat.roughnessMap.colorSpace,T.NoColorSpace);}assert.equal(maps.size,3);return [...maps];}
for(const software of[true,false]){
 const room=await loadAstraSleepChamber({software}),deck=new T.Group();deck.add(room);deck.userData.astra={sleepChamber:room};
 const w={software,settings:{quality:'high'},m:{vehicleControl:{owner:'astra-walk'},carrierVisit:{mode:'carrier',x:-13.975,z:-1.4}},stage:{lastDrawAt:1,mode:software?'software':'webgl2'},overlay:false,_carrierView:{deck}};
 const a=snapshot(room),n=urls.length,call=(more={})=>syncAstraSleepRoomPBR(w,deck,{load,...more});
 if(software){assert(!call());assert.equal(urls.length,n);exact(a);disposeAstraSleepChamber(room);continue;}
 for(const q of ['low','balanced']){w.settings.quality=q;assert(!call());exact(a);}
 w.settings.quality='high';for(const [obj,k,bad]of [[w.stage,'mode','software'],[w.m.vehicleControl,'owner','astra-pilot'],[w.m.carrierVisit,'mode','ship-cabin'],[w.m.carrierVisit,'x',11],[w,'overlay','map'],[w.stage,'lastDrawAt',0],[w,'disposed',true]]){const prior=obj[k];obj[k]=bad;assert(!call());obj[k]=prior;}
 assert.equal(urls.length,n);exact(a);
 assert(call());assert(!call());assert(await astraSleepRoomPBRPending(room));assert.equal(urls.length,n+3);const first=changed(a);
 // actual room departure and quality change are reversible, not just a map flag.
 w.m.carrierVisit.x=-7;assert(!call());exact(a);assert(first.every(t=>t.userData.disposals===1));
 w.m.carrierVisit.x=-13.975;assert(call());assert(await astraSleepRoomPBRPending(room));const second=changed(a);
 w.settings.quality='balanced';assert(!call());exact(a);assert(second.every(t=>t.userData.disposals===1));w.settings.quality='high';
 // Pending original bytes may finish after a valid room is left. They never apply.
 let ready;const hold=new Promise(ok=>ready=ok),tag=textures.length;assert(call({load:async u=>{const t=await load(u);await hold;return t;}}));await new Promise(r=>setTimeout(r,20));w.overlay='map';assert(!call());ready();assert.equal(await astraSleepRoomPBRPending(room),false);exact(a);assert(textures.slice(tag).every(t=>t.userData.disposals===1));w.overlay=false;
 // Changed source while native real maps await, reject rather than overwrite.
 const source=a.find(e=>e.o.material.name==='Dark graphite structural coating'),old=source.o.material;
 let finish;const delayed=new Promise(ok=>finish=ok);assert(call({load:async u=>{const t=await load(u);await delayed;return t;}}));await new Promise(r=>setTimeout(r,10));old.roughness=.271;finish();assert.equal(await astraSleepRoomPBRPending(room),false);assert.equal(source.o.material,old);assert.equal(old.roughness,.271);old.roughness=a.find(e=>e.o===source.o).rough;exact(a);
 // Ten-second retry throttled; explicit native fixture clock proves a valid retry.
 assert(!call());const failedFrom=textures.length;assert(call({clock:performance.now()+11000,load:u=>u.includes('normal-')?Promise.reject(Error('Intentional native texture 404')):load(u)}));assert.equal(await astraSleepRoomPBRPending(room),false);exact(a);assert.equal(textures.length-failedFrom,2);assert(textures.slice(failedFrom).every(t=>t.userData.disposals===1));
 assert(!call());assert(call({clock:performance.now()+11000}));assert(await astraSleepRoomPBRPending(room));const last=changed(a);
 // Source replacement restores old exact room before any later request.
 deck.userData.astra.sleepChamber=null;assert(!call());exact(a);assert(last.every(t=>t.userData.disposals===1));
 deck.userData.astra.sleepChamber=room;assert(!call());releaseAstraSleepDeckPBR(deck);
 disposeAstraSleepChamber(room);exact(a);assert(last.every(t=>t.userData.disposals===1));assert(!call());
}
const room=await loadAstraSleepChamber({software:false}),deck=new T.Group();deck.add(room);deck.userData.astra={sleepChamber:room};const w={software:false,settings:{quality:'high'},m:{vehicleControl:{owner:'astra-walk'},carrierVisit:{mode:'carrier',x:-13.975,z:-1.4}},stage:{lastDrawAt:1,mode:'webgl2'},overlay:false,_carrierView:{deck}};
let release;const wait=new Promise(ok=>release=ok),a=snapshot(room),offset=textures.length;
assert(syncAstraSleepRoomPBR(w,deck,{load:async u=>{const t=await load(u);await wait;return t;}}));await new Promise(r=>setTimeout(r,50));releaseAstraSleepDeckPBR(deck);disposeAstraSleepChamber(room);release();assert.equal(await astraSleepRoomPBRPending(room),false);exact(a);assert(textures.slice(offset).every(t=>t.userData.disposals===1));
console.log('Actual high room source gate and exact UV/material lifecycle, low/compatibility no demand, stale and retry PASS; no physical GPU.');
