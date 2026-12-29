import test from 'node:test';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {createRequire} from 'node:module';import fs from 'node:fs';import {decodeSourceArray} from '../src/source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
const sharp=createRequire(import.meta.url)('sharp'),base=process.env.WTS_BASELINE_SRC||null;
const modulePaths=['jazoone-surveyor-v124.mjs','antropik-motion-v113.mjs','lezalit-rover-v099.mjs'];
const getModules=async prefix=>Promise.all(modulePaths.map(p=>import(prefix+p)));
const old=base?await getModules(base):null,fresh=await getModules('../src/');
const names=['loadJazooneShip','loadUserAstronaut','loadLezalitRover'];
const fileDir=new URL('../assets/models/',import.meta.url);
const assets=fs.readdirSync(fileDir).filter(x=>/^(antropik-astronaut-mesh|jazoone-ship-cut-|lezalit-rover-(high|low)-)/.test(x)&&x.endsWith('.mjs'));
const originals=[];for(const f of assets){const {default:d}=await import(new URL(f,fileDir));for(const part of d.parts||[d])for(const k of ['p','n','uv','i','j','w'])if(typeof part[k]==='string')originals.push(part[k]);}
test('Exact original mesh array bytes and bounded decoder allocations; real source base64 throughput',()=>{
 let bytes=0;for(const x of originals){const expect=Uint8Array.from(atob(x),c=>c.charCodeAt(0)),actual=decodeSourceArray(x,Uint8Array);assert.deepEqual(actual,expect);bytes+=actual.byteLength;}
 const run=fn=>{let count=0,t=performance.now();for(let i=0;i<4;i++)for(const s of originals)count+=fn(s).byteLength;return {ms:performance.now()-t,count};};
 const a=run(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),b=run(s=>decodeSourceArray(s,Uint8Array));assert.equal(a.count,b.count);console.log('Exact source decode benchmark',JSON.stringify({payloadBytes:bytes,fourRoundsBytes:a.count,oldMs:a.ms,newMs:b.ms}));
});
// Validate the only intentionally changed source-construction attributes:
// source-authored v289 landing support UVs. The historical full-source hash
// is still computed with each original constructor UV array, NOT an updated
// expected value or an exclusion of the source hull/other mesh attributes.
// All sixteen support meshes must exactly match their original primitive
// position/normal/index/other attributes, and use precisely the new fitted UVs.
function verifiedLandingUVs(models,requireArtwork){
 const ship=models[0],gear=ship.userData.gear,parts=gear?.children||[];assert.equal(gear.name,'Surface-anchored retractable fictional landing pads');assert.equal(parts.length,16);
 const originals=new Map(),counts={pad:0,mount:0,strut:0,brace:0},marked=[];
 for(const root of models)root.traverse(o=>{if(o.isMesh&&o.material?.userData?.surveyorLandingFinishV289)marked.push(o);});
 assert(marked.length===16||!requireArtwork&&marked.length===0,'only all sixteen original support pieces may carry the v289 marker');assert(marked.every(o=>parts.includes(o)),'no source hull, hatch, astronaut or rover marker');assert.equal(new Set(parts.map(o=>o.material)).size,marked.length?4:3,'only original pad/mount material split is new');
 for(const o of parts){
  assert(o.isMesh);const g=o.geometry,p=g.parameters,m=o.material;let role,legacy;
  if(g.type==='BoxGeometry'&&p.width===.76&&p.height===.20&&p.depth===.87)role='pad';
  else if(g.type==='BoxGeometry'&&p.width===.42&&p.height===.26&&p.depth===.47)role='mount';
  else if(g.type==='CylinderGeometry'&&p.radiusTop===.16&&p.radiusBottom===.16&&p.radialSegments===9)role='strut';
  else if(g.type==='CylinderGeometry'&&p.radiusTop===.065&&p.radiusBottom===.065&&p.radialSegments===9)role='brace';
  assert(role,'exact original game-authored support geometry');counts[role]++;
  legacy=g.type==='BoxGeometry'?new T.BoxGeometry(p.width,p.height,p.depth,p.widthSegments,p.heightSegments,p.depthSegments):new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,p.radialSegments,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength);
  assert.deepEqual(Object.keys(g.attributes).sort(),Object.keys(legacy.attributes).sort());
  assert.deepEqual(g.groups,legacy.groups);assert.deepEqual(g.index.array,legacy.index.array);
  for(const k of Object.keys(legacy.attributes)){assert.equal(g.attributes[k].itemSize,legacy.attributes[k].itemSize);assert.equal(g.attributes[k].normalized,legacy.attributes[k].normalized);if(k!=='uv')assert.deepEqual(g.attributes[k].array,legacy.attributes[k].array);}
  const u=legacy.attributes.uv,n=legacy.attributes.normal,expected=Float32Array.from(u.array);
  if(marked.length){assert.equal(m.userData.surveyorLandingFinishV289,role);for(let i=0;i<u.count;i++){const ny=n.getY(i),chart=role==='pad'?(ny>.5?0:ny<-.5?1:2):role==='mount'?3:Math.abs(ny)>.5?5:role==='strut'?4:6;expected[2*i]=(chart%4)*.25+.004+.242*u.getX(i);expected[2*i+1]=Math.floor(chart/4)*.5+.004+.492*(1-u.getY(i));}assert.notDeepEqual(expected,u.array);}
  assert.deepEqual(g.attributes.uv.array,expected,'exact v289 fitted support UVs, or untouched pre-v289 constructor UVs');
  const old=role==='pad'||role==='mount'?[0x303537,.74,.2]:role==='strut'?[0x7a7c7b,.60,.35]:[0xbfc4c2,.56,.38];
  assert(m.color.equals(new T.Color(old[0])));assert.equal(m.roughness,old[1]);assert.equal(m.metalness,old[2]);for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])assert.equal(m[k],null,'support artwork must not be preloaded at source construction');
  originals.set(o,u.array.slice());legacy.dispose();
 }
 assert.deepEqual(counts,{pad:4,mount:4,strut:4,brace:4});
 return originals;
}
function hashModels(models,{legacyUVs=null,omitSupports=false}={}){const h=crypto.createHash('sha256');for(const root of models){root.traverse(o=>{if(!o.isMesh||omitSupports&&legacyUVs?.has(o))return;h.update(o.name);for(const k of Object.keys(o.geometry.attributes).sort()){const a=k==='uv'&&legacyUVs?.has(o)?legacyUVs.get(o):o.geometry.attributes[k].array;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}if(o.geometry.index){const a=o.geometry.index.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}for(const m of Array.isArray(o.material)?o.material:[o.material]){h.update(JSON.stringify({color:m.color?.toArray(),metal:m.metalness,rough:m.roughness,name:m.name,emissive:m.emissive?.toArray(),intensity:m.emissiveIntensity}));for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(m[k]?.image?.data){const a=m[k].image.data;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}});}return h.digest('hex');}
test('Actual complete source hull/astronaut/rover geometry+material pixel bytes match, parallel texture decode phase',async()=>{
 const original=T.TextureLoader.prototype.load,Image=globalThis.Image;globalThis.Image=class{};let calls=[],pending=0,maxConcurrent=0;
 T.TextureLoader.prototype.load=function(url,ok,progress,fail){assert(String(url).startsWith('data:'),'no optional external artwork requested at source construction');calls.push(url.length);maxConcurrent=Math.max(maxConcurrent,++pending);const raw=Buffer.from(url.split(',')[1],'base64');(async()=>{const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});await new Promise(r=>setTimeout(r,40));const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;})().then(t=>{pending--;ok(t);},e=>{pending--;fail?.(e);});return new T.Texture();};
 const run=async(ms,software,requireArtwork)=>{calls=[];maxConcurrent=0;const t=performance.now();const models=await Promise.all([ms[0][names[0]](software),ms[1][names[1]]({software}),ms[2][names[2]]({software})]);const legacyUVs=verifiedLandingUVs(models,requireArtwork);return {ms:performance.now()-t,hash:hashModels(models),legacyHash:hashModels(models,{legacyUVs}),sourceHash:hashModels(models,{legacyUVs,omitSupports:true}),calls:calls.length,maxConcurrent};};
 try{for(const software of [true,false]){const expected=software?'f470b422d169512c9e9da6df95ea389d253b80c4b427acdbb294968c9e082576':'42d0790ca14ab8557ce16d2f8d3503bd0f146c3e4f2ae0830f112a426983b1c0';const before=old?await run(old,software,false):null,after=await run(fresh,software,true);assert.equal(after.legacyHash,expected,'unchanged exact legacy complete mesh/material bytes after restoring only verified support UVs for hashing');const expectedSource=software?'f02da6b2b1d4a70cf55ebce10f1808fa3175de5f303f7557cb83527f3f60950e':'1259c478d47993f40385f7ab6a1662a7be2027031d44b279b2ea9cb6830c96b6';const expectedFitted=software?'8a628f2e366378d4abf104b853699f24ec4d31d733b78ec328ef44f553ef0012':'10f8ffb0c294a38a6e5a6c9048e488fb15629c42aae217263ad3f4cd7166472b';assert.equal(after.sourceHash,expectedSource,'exact original supplied hull, astronaut, rover and all non-support mesh/material bytes');assert.equal(after.hash,expectedFitted,'exact new complete mesh/material bytes, only independently validated fitted support UVs differ');assert.notEqual(expectedFitted,expected);if(before){assert.equal(before.legacyHash,expected);assert.equal(before.sourceHash,expectedSource);assert.equal(after.calls,before.calls,'same actual baseline images');}assert.equal(after.calls,software?8:17,'same pinned original source image count');assert(after.maxConcurrent<=8,'bounded concurrent image decode');console.log('Actual '+(software?'software':'GPU')+' source loaders (40ms per image fixture, not network)',JSON.stringify({before,after}));}}finally{T.TextureLoader.prototype.load=original;globalThis.Image=Image;}
});
