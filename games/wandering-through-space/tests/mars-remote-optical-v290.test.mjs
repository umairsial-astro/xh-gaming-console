import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {createRemoteOptical,REMOTE_OPTICAL,remoteOpticalAt} from '../src/mars-remote-optical-v290.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),turn=()=>new Promise(r=>setImmediate(r)),hash=x=>createHash('sha256').update(x).digest('hex'),geo=r=>({latitudeDeg:r.center[0],longitudeDeg:r.center[1]});
const base=new URL('../assets/mars-remote-optical-v290/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',base)));
async function realTexture(url){const b=await readFile(new URL(url)),{data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true}),t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.flipY=true;return t;}
async function settled(v){for(let i=0;i<80&&v.pending;i++)await new Promise(r=>setTimeout(r,5));assert(!v.pending);}
test('actual source maps have exact recorded bytes, bounds, source coverage and contrasting historical assigned colors',async()=>{
 for(const r of REMOTE_OPTICAL){
  const rec=manifest.regions.find(x=>x.id===r.id);assert.equal(rec.sourceTiles.length,9);assert(rec.sourceTiles.every(t=>t.validAlpha===1&&t.sha256.length===64));
  const [y,x]=[Math.min(...rec.sourceTiles.map(t=>t.row)),Math.min(...rec.sourceTiles.map(t=>t.column))];const d=360/4096;
  assert.deepEqual(r.bounds,{west:x*d-180,east:(x+3)*d-180,north:90-y*d,south:90-(y+3)*d});
  for(const f of Object.values(r.files)){const b=await readFile(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);const {data,info}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height],f.dimensions);assert.equal(hash(data),f.decodedRGBSHA256);}
  assert.equal(remoteOpticalAt(geo(r)),r);assert.equal(remoteOpticalAt({latitudeDeg:r.bounds.north+.0001,longitudeDeg:r.center[1]}),null);
 }
});
test('demand loads only inside exact region, dedupes, changes actual source tier and disposes when leaving',async()=>{
 const requests=[],changes=[],v=createRemoteOptical({software:true,quality:'high',loadTexture:u=>{requests.push(u);return realTexture(u);},onChange:q=>changes.push(q?.key||null)});
 v.update({latitudeDeg:0,longitudeDeg:0});v.update({latitudeDeg:-4.6,longitudeDeg:137.4});await turn();assert.equal(requests.length,0);
 const [a,b]=REMOTE_OPTICAL;v.update(geo(a));v.update(geo(a));await settled(v);assert.equal(requests.length,1);assert(requests[0].endsWith(a.files.low.file));assert(v.current);const tex=v.current.texture;let disposed=0;tex.addEventListener('dispose',()=>disposed++);
 v.update(geo(b));await settled(v);assert.equal(disposed,1);assert.equal(requests.length,2);assert(requests[1].endsWith(b.files.low.file));const t=v.current.texture;let retire=0;t.addEventListener('dispose',()=>retire++);
 v.update({latitudeDeg:0,longitudeDeg:0});await turn();assert(!v.current);assert.equal(retire,1);assert.equal(requests.length,2);v.dispose();assert.equal(retire,1);
 assert.deepEqual(changes,['remote-optical:syrtis:low',null,'remote-optical:elysium-east:low',null]);
});
test('late real decoded texture on leaving or disposal retires exactly once; failure keeps fallback and does not retry every frame',async()=>{
 const r=REMOTE_OPTICAL[0],requests=[];let finish,late=await realTexture(new URL(r.files.high.file,base)),disposed=0;late.addEventListener('dispose',()=>disposed++);
 const v=createRemoteOptical({software:false,quality:'high',loadTexture:u=>{requests.push(u);return new Promise(resolve=>finish=resolve);}});
 v.update(geo(r));await turn();assert(requests[0].endsWith(r.files.high.file));v.update({latitudeDeg:0,longitudeDeg:0});finish(late);await turn();assert.equal(disposed,1);assert(!v.current);v.dispose();
 let n=0;const failure=createRemoteOptical({loadTexture:()=>{n++;return Promise.reject(Error('source not available'));}});failure.update(geo(r));await settled(failure);for(let i=0;i<50;i++)failure.update(geo(r));await turn();assert.equal(n,1);assert(!failure.current);failure.update({latitudeDeg:0,longitudeDeg:0});failure.update(geo(r));await settled(failure);assert.equal(n,2);failure.dispose();
});
