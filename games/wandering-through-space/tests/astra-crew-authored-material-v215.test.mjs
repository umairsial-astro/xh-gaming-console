import '../qa/node-gltf-shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,requestAstraCrewRooms,disposeAstraCarrierDeck,astraCollisionBoxes,canWalkAstra} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraSleepChamber,disposeAstraSleepChamber} from '../src/astra-sleep-chamber-v153.mjs';
import {loadAstraDressingRoom,disposeAstraDressingRoom} from '../src/astra-dressing-room-v154.mjs';
import {neutralStationMaterial} from '../src/station-design-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const fetch0=globalThis.fetch;globalThis.fetch=async u=>{const url=new URL(u);if(url.protocol!=='file:')return fetch0(u);return new Response(await readFile(url));};
const unique=room=>{const m=new Set();room.traverse(o=>{if(o.isMesh)for(const x of Array.isArray(o.material)?o.material:[o.material])m.add(x);});return [...m];};
const props=m=>({name:m.name,color:m.color?.toArray(),metalness:m.metalness,roughness:m.roughness,opacity:m.opacity,transparent:m.transparent,emissive:m.emissive?.toArray(),emissiveIntensity:m.emissiveIntensity,side:m.side,alphaTest:m.alphaTest,vertexColors:m.vertexColors,map:!!m.map,userData:m.userData});
const palette=r=>unique(r).map(props).sort((a,b)=>a.name.localeCompare(b.name));
function geometry(r){const out=[];r.traverse(o=>{if(!o.isMesh)return;const h=createHash('sha256');for(const a of [...Object.values(o.geometry.attributes),o.geometry.index].filter(Boolean))h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));out.push([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),h.digest('hex')]);});return out;}
const W=480,H=330;
const views=[
 ['sleep-door',[-13.975,1.65,-.28],[-13.975,1.40,-2.4]],
 ['sleep-berth',[-13.75,1.65,-1.34],[-15.25,.95,-2.28]],
 ['sleep-reading',[-14.05,1.65,-1.19],[-15.15,1.55,-2.50]],
 ['dress-door',[-11.675,1.65,.32],[-12.1,1.40,2.35]],
 ['dress-bench',[-12.05,1.65,1.45],[-15.4,1.0,2.43]],
 ['dress-mirror',[-14.0,1.65,1.4],[-16.50,1.5,1.48]],
 ['closed-bridge',[11.2,1.65,-1.73],[7.6,1.52,0]],
 ['closed-bridge-side',[11.2,1.65,-1.73],[10.0,1.4,1.5]],
];
function render(scene,cam,raster,view){cam.position.set(...view[1]);cam.lookAt(new T.Vector3(...view[2]));cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);const im={data:new Uint8ClampedArray(W*H*4)};raster.draw(scene,cam,im,W,H);return {data:im.data,depth:raster.buffer.depth.slice()};}
async function save(name,r){if(!process.env.WTS_QA_DIR)return;const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++){rgb[i*3]=r.data[i*4];rgb[i*3+1]=r.data[i*4+1];rgb[i*3+2]=r.data[i*4+2];}await writeFile(process.env.WTS_QA_DIR+'/'+name+'.ppm',Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));}
function diff(a,b){let pixels=0,depth=0,warmA=0,warmB=0;for(let i=0;i<a.depth.length;i++){let j=i*4;if(a.data[j]!==b.data[j]||a.data[j+1]!==b.data[j+1]||a.data[j+2]!==b.data[j+2])pixels++;if(a.depth[i]!==b.depth[i])depth++;if(a.data[j]>a.data[j+2]*1.2&&a.data[j]>100)warmA++;if(b.data[j]>b.data[j+2]*1.2&&b.data[j]>100)warmB++;}return {pixels,depth,warmA,warmB};}
for(const software of [true,false])test((software?'low':'high')+' exact authored original PBR, both real loading paths, native paired views and disposal',async()=>{
 const tier=software?'low':'high',opts={software,sections:['crew','Hatch_2','transit','Hatch_3','control','shell'],dockedCraft:'both',replacementShell:true};
 const original=await Promise.all([loadAstraSleepChamber({software}),loadAstraDressingRoom({software})]);
 const expected=original.map(palette);assert.equal(expected[0].length,14);assert.equal(expected[1].length,13);for(const m of expected.flat())assert(!m.map);
 const direct=await loadAstraCarrierDeck(opts),state=direct.userData.astra,rooms=[state.sleepChamber,state.dressingRoom];assert(direct.userData.stationV168);
 const oldGeom=original.map(geometry);assert.deepEqual(rooms.map(geometry),oldGeom);assert.deepEqual(rooms.map(palette),expected);
 const deferred=await loadAstraCarrierDeck({...opts,deferCrewRooms:true}),d=deferred.userData.astra;assert(!d.sleepChamber&&!d.dressingRoom);const collisionBefore=astraCollisionBoxes(deferred);assert(await requestAstraCrewRooms(deferred));
 assert.deepEqual([d.sleepChamber,d.dressingRoom].map(palette),expected);assert.deepEqual([d.sleepChamber,d.dressingRoom].map(geometry),oldGeom);assert.deepEqual(astraCollisionBoxes(deferred),collisionBefore);assert.deepEqual(astraCollisionBoxes(direct),collisionBefore);
 // Every source material managed by its own room, never station clone list.
 const owned=new Set(direct.userData.stationV168.materials),all=rooms.flatMap(unique);
 for(const m of all)assert(!owned.has(m));
 for(const m of all){assert(!m.userData.xhNeutral);assert(!m.map);}
 const sourceByName=new Map(all.map(m=>[m.name,m]));assert(sourceByName.get('Brushed titanium').metalness>.9);assert.equal(sourceByName.get('Soft slate woven textile').metalness,0);assert(sourceByName.get('Soft slate woven textile').roughness>.85);assert.equal(sourceByName.get('Screen glass black').opacity,1);assert(!sourceByName.get('Screen glass black').transparent);assert(sourceByName.get('Warm reading luminaire').emissiveIntensity>1.8);assert(sourceByName.get('Warm reading luminaire').emissive.r>sourceByName.get('Warm reading luminaire').emissive.b*2);
 disposeAstraSleepChamber(original[0]);disposeAstraDressingRoom(original[1]);disposeAstraCarrierDeck(deferred);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(69,W/H,.045,700),raster=new SoftwareRaster();scene.add(direct,cam);scene.userData.interiorActive=true;scene.userData.sky={day:1};scene.userData.sunDirection=new T.Vector3(-.4,1,.45).normalize();
 // Recreate the exact historical neutral conversion on the same source
 // meshes, unchanged source geometry and lighting. Restore original refs.
 const mapping=new Map(),old=new Map();for(const room of rooms)room.traverse(o=>{if(!o.isMesh)return;old.set(o,o.material);const conv=m=>{if(!mapping.has(m))mapping.set(m,neutralStationMaterial(m));return mapping.get(m);};o.material=Array.isArray(o.material)?o.material.map(conv):conv(o.material);});
 const A=views.map(v=>render(scene,cam,raster,v)),beforeWalk=views.map(v=>canWalkAstra(direct,v[1][0],v[1][2]));
 for(const [o,m]of old)o.material=m;
 const B=views.map(v=>render(scene,cam,raster,v));assert.deepEqual(views.map(v=>canWalkAstra(direct,v[1][0],v[1][2])),beforeWalk);
 const changes=views.map((v,i)=>{const r=diff(A[i],B[i]);if(v[0].startsWith('closed-bridge')){assert.deepEqual(A[i],B[i]);}else assert(r.pixels>20);return [v[0],r];});console.log(tier,'paired',JSON.stringify(changes),'walkable camera points',beforeWalk);
 for(let i=0;i<views.length;i++)if(!views[i][0].startsWith('closed-bridge')){await save(tier+'-'+views[i][0]+'-before',A[i]);await save(tier+'-'+views[i][0]+'-after',B[i]);}
 // Same source render path, warm measurements; report native CPU time, not FPS.
 const times={before:[],after:[]};for(let rep=0;rep<12;rep++)for(const before of rep%2?[false,true]:[true,false]){
  for(const [o,m]of old)o.material=before?(Array.isArray(m)?m.map(x=>mapping.get(x)):mapping.get(m)):m;
  const t=performance.now();render(scene,cam,raster,views[1+rep%2*3]);times[before?'before':'after'].push(performance.now()-t);
 }
 const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];console.log(tier,'native paired warm render ms',med(times.before).toFixed(2),med(times.after).toFixed(2));
 for(const [o,m]of old)o.material=m;for(const m of mapping.values())m.dispose();
 const disposed=new Map(all.map(m=>[m,0]));for(const m of all)m.addEventListener('dispose',()=>disposed.set(m,disposed.get(m)+1));disposeAstraCarrierDeck(direct);assert([...disposed.values()].every(n=>n===1));
});
