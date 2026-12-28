import '../qa/node-gltf-shim.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as L from '../src/astra-original-carrier-v116.mjs';
import {neutralStationMaterial} from '../src/station-design-v168.mjs';
import {loadAstraSleepChamber} from '../src/astra-sleep-chamber-v153.mjs';
import {loadAstraDressingRoom} from '../src/astra-dressing-room-v154.mjs';
const native=globalThis.fetch,requests=[];
globalThis.fetch=async u=>{const v=new URL(u);if(v.protocol!=='file:')return native(u);const b=await readFile(v);requests.push([v.pathname.split('/').at(-1),b.length]);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
const opts={software:true,sections:['crew'],dockedCraft:'both'},deferred=()=>L.loadAstraCarrierDeck({...opts,deferCrewRooms:true});
function sig(room){const result=[];room.traverse(o=>{if(o.isMesh){const h=createHash('sha256');for(const a of [...Object.values(o.geometry.attributes),o.geometry.index].filter(Boolean))h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));const m=(Array.isArray(o.material)?o.material:[o.material]).map(m=>[m.name,m.color?.toArray(),m.roughness,m.metalness,m.emissive?.toArray(),m.emissiveIntensity,m.opacity,m.transparent,m.side,m.userData]);result.push([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.castShadow,o.receiveShadow,h.digest('hex'),m]);}});return result;}
test('fresh deferred native room data absent, one atomic demand, same actual source/material/collision as eager',async()=>{
 const d=await deferred(),s=d.userData.astra,initial=s.triangles,boxes=L.astraCollisionBoxes(d);
 assert(!s.sleepChamber&&!s.dressingRoom);
 assert.equal(requests.filter(x=>/astra-(sleep-chamber|dressing-room)-low/.test(x[0])).length,0);
 d.userData.stationV168={};const p=L.requestAstraCrewRooms(d);assert.equal(L.requestAstraCrewRooms(d),p);assert(await p);
 assert.equal(s.triangles-initial,11748);assert.deepEqual(requests.filter(x=>/astra-(sleep-chamber|dressing-room)-low/.test(x[0])).sort(),[['astra-dressing-room-low.glb',436688],['astra-sleep-chamber-low.glb',406792]]);
 const e=await L.loadAstraCarrierDeck(opts),old=e.userData.astra;
 for(const room of [old.sleepChamber,old.dressingRoom]){const map=new Map();room.traverse(o=>{if(!o.isMesh)return;const convert=m=>{if(!map.has(m))map.set(m,neutralStationMaterial(m,{hallSourceDetail:false}));return map.get(m);};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});}
 assert.equal(old.triangles,s.triangles);assert.deepEqual(sig(s.sleepChamber),sig(old.sleepChamber));assert.deepEqual(sig(s.dressingRoom),sig(old.dressingRoom));
 assert.deepEqual(boxes,L.astraCollisionBoxes(d));assert.deepEqual(boxes,L.astraCollisionBoxes(e));delete d.userData.stationV168;L.disposeAstraCarrierDeck(d);L.disposeAstraCarrierDeck(e);
});
test('one failed original room never attaches partial geometry; retry and disposal-safe late load',async()=>{
 let d=await deferred(),s=d.userData.astra,orphan,disposed=0;
 assert(!await L.requestAstraCrewRooms(d,{force:true,loadSleep:async o=>{orphan=await loadAstraSleepChamber(o);orphan.traverse(x=>x.geometry?.addEventListener('dispose',()=>disposed++));return orphan;},loadDressing:async()=>{throw Error('fixture source failed');}}));
 assert(!s.sleepChamber&&!s.dressingRoom&&!orphan.parent);assert(disposed>0);assert.match(s.crewRoomsError,/fixture source failed/);assert(await L.requestAstraCrewRooms(d,{force:true}));assert(s.sleepChamber&&s.dressingRoom);L.disposeAstraCarrierDeck(d);
 d=await deferred();s=d.userData.astra;let release;
 const p=L.requestAstraCrewRooms(d,{force:true,loadSleep:o=>new Promise(r=>{release=async()=>r(await loadAstraSleepChamber(o));}),loadDressing:loadAstraDressingRoom});await Promise.resolve();await Promise.resolve();L.disposeAstraCarrierDeck(d);await release();assert(!await p);assert(!s.sleepChamber&&!s.dressingRoom);
});
test('source-required saved/open crew path remains eager',async()=>{const e=await L.loadAstraCarrierDeck({...opts,deferCrewRooms:true,crewServicesRequired:true});const s=e.userData.astra;assert(s.sleepChamber&&s.dressingRoom&&s.crewServices&&!s.deferCrewRooms);L.disposeAstraCarrierDeck(e);});
