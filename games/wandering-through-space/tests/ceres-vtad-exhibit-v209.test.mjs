import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mountCeresAtlasDisclosure} from '../src/astro-atlas-v109.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {smallBodyCenterKm} from '../src/small-body-atlas-v183.mjs';
import {createCeresVtadView,loadCeresVtadExhibit,CERES_VTAD_SOURCE} from '../src/ceres-vtad-exhibit-v209.mjs';
const nativeFetch=globalThis.fetch;globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const b=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:Buffer.from(await blob.arrayBuffer()),maxBuffer:40e6});return {width:b.readUInt32LE(0),height:b.readUInt32LE(4),data:new Uint8Array(b.subarray(8)),close(){}};};
const requests=[];globalThis.fetch=async u=>{const x=new URL(typeof u==='string'?u:u.url||u.href);if(x.protocol==='blob:'||x.protocol==='data:')return nativeFetch(u);requests.push(x.pathname);return new Response(await readFile(x));};
const raw=await readFile(new URL('../assets/astronomy/ceres-vtad/ceres-vtad-educational.glb',import.meta.url)),jsonBytes=raw.readUInt32LE(12),offset=28+jsonBytes;
assert.equal(createHash('sha256').update(raw).digest('hex'),CERES_VTAD_SOURCE.sha256);
assert.equal(createHash('sha256').update(raw.subarray(offset,offset+462344)).digest('hex'),'24e29fd961aeaece7914aa1829c1c5c971347f27c312473897ea2883469d89e5');
assert(!BODIES.some(o=>o.id==='ceres'));const ref=smallBodyCenterKm('ceres',Date.parse('2026-12-27T12:00:00Z'));
const b=await loadCeresVtadExhibit();assert.equal(requests.length,1);assert.equal(b.mesh.geometry.attributes.position.count,10603);assert.equal(b.mesh.geometry.index.count/3,20508);
const hashes=[];for(const [yaw,pitch] of [[0,0],[1.6,0],[3.14,.45],[-2.4,-.55]]){
 const rgba=b.render({yaw,pitch});let n=0;for(let k=0;k<rgba.length;k+=4)if(rgba[k]+rgba[k+1]+rgba[k+2]>0)n++;assert(n>20000&&n<27000);
 hashes.push(createHash('sha256').update(rgba).digest('hex'));
}
assert.equal(new Set(hashes).size,4);b.dispose();b.dispose();assert.throws(()=>b.render(),/closed/);
await assert.rejects(loadCeresVtadExhibit({fetchImpl:async()=>new Response(new Uint8Array(CERES_VTAD_SOURCE.bytes))}),/integrity/);
const controller=new AbortController();controller.abort();await assert.rejects(loadCeresVtadExhibit({signal:controller.signal}),/cancelled/);
// Explicit lazy Atlas disclosure lifecycle, no selection / route dependency.
class Element{constructor(){this.children=[];this.handlers={};this.attrs={};}append(...a){for(const e of a)if(typeof e==='object'){e.parent=this;this.children.push(e);}}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.handlers[k]=f;}replaceChildren(){this.children=[];}remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this);}}
globalThis.document={createElement:()=>new Element()};const host=new Element();let openCalls=0,mountCalls=0,disposeCalls=0,resolve;
const wait=()=>new Promise(r=>resolve=r),close=mountCeresAtlasDisclosure(host,{load:()=>{openCalls++;return wait();}});
const button=host.children[0].children[1];
assert.equal(openCalls,0);assert.equal(button.attrs['aria-expanded'],'false');
const first=button.handlers.click();assert.equal(openCalls,1);await button.handlers.click();resolve({mountCeresVtadExhibit:()=>{mountCalls++;return ()=>disposeCalls++;}});await first;assert.equal(mountCalls,0);
const second=button.handlers.click();resolve({mountCeresVtadExhibit:()=>{mountCalls++;return ()=>disposeCalls++;}});await second;assert.equal(mountCalls,1);await button.handlers.click();assert.equal(disposeCalls,1);
const third=button.handlers.click();resolve({mountCeresVtadExhibit:()=>{mountCalls++;return ()=>disposeCalls++;}});await third;close();close();assert.equal(mountCalls,2);assert.equal(disposeCalls,2);assert.equal(host.children.length,0);
const another=new Element();const stop=mountCeresAtlasDisclosure(another,{load:wait});const pending=another.children[0].children[1].handlers.click();stop();resolve({mountCeresVtadExhibit:()=>{mountCalls++;return ()=>disposeCalls++;}});await pending;assert.equal(mountCalls,2);
assert.deepEqual(smallBodyCenterKm('ceres',Date.parse('2026-12-27T12:00:00Z')),ref);assert(!BODIES.some(o=>o.id==='ceres'));
console.log('PASS pinned original native geometry/index/normals/UV bytes, bounded source views, integrity/cancel, explicit Atlas lazy open/close/reselect/destroy and unchanged Ceres locator/flight catalogue');
