import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';import {loadMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
const dir=new URL('../assets/',import.meta.url),hash=x=>createHash('sha256').update(x).digest('hex'),requests=[];
const fetchImpl=async u=>new Response(await readFile(new URL(u)));
async function textureLoader(u){requests.push(u);const p=await readFile(new URL(u)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:p,maxBuffer:16e6}),t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);t.flipY=true;t.needsUpdate=true;return t;}
const grey=t=>Uint8Array.from({length:t.image.width*t.image.height},(_,i)=>t.image.data[4*i]);
test('registered optical tiers preserve exact source footprint, DEM bytes, source pixels and collision',async()=>{
 const options={fetchImpl,textureLoader},lo=await loadMarsTile('local',options),hi=await loadMarsTile('local',{...options,opticalTier:'high'}),ctx=await loadMarsTile('context',options);
 assert.equal(lo.opticalPostingM,.5);assert.equal(hi.opticalPostingM,.25);assert.deepEqual(lo.meta.orthoBoundsRelativeM,[-128,-128,128,128]);assert.deepEqual(lo.meta.sourceOptical.sourceWindow,[71872,125488,1024,1024]);assert.deepEqual(lo.height,hi.height);
 for(const p of [lo,hi,ctx]){const d=p.meta.files[p.opticalFile],b=await readFile(new URL(p.opticalFile,new URL('mars-gale-'+(p===ctx?'context':'local')+'/',dir)));assert.equal(hash(b),d.sha256);if(d.decodedGreySHA256){const bytes=grey(p.texture);assert.equal(hash(bytes),d.decodedGreySHA256);assert(bytes.every(x=>x>0));assert.deepEqual([p.texture.image.width,p.texture.image.height],d.grid);}}
 const a=grey(lo.texture),b=grey(hi.texture);for(let j=0;j<512;j++)for(let i=0;i<512;i++)assert.equal(a[j*512+i],b[(2*j+1)*1024+2*i+1]);
 assert.equal(hash(await readFile(new URL('mars-gale-local/height.bin',dir))),'1b77348d5221403620c076c0d0b51e6b91143b1807152073e7cd2e7726ea2cbf');
 assert.equal(hash(await readFile(new URL('mars-gale-context/height.bin',dir))),'066955608effa08b2d1850f7486ad8fec9e0b45d70548b95f93dd02a6a22a4b3');
 const l=createGaleSurvey(lo,{software:true,quality:'low',context:ctx}),h=createGaleSurvey(hi,{software:true,quality:'low',context:ctx});
 for(let z=-700;z<=700;z+=17)for(let x=-700;x<=700;x+=17)assert.equal(l.field.heightAt(x,z),h.field.heightAt(x,z));
 assert.deepEqual(l.root.children[0].geometry.attributes.position.array,h.root.children[0].geometry.attributes.position.array);assert.deepEqual(l.root.children[1].geometry.attributes.position.array,h.root.children[1].geometry.attributes.position.array);
 assert(requests.some(p=>p.endsWith('/mars-gale-local/ortho-high.webp')));assert(!requests.some(p=>p.endsWith('/mars-gale-context/ortho-high.webp')));
});
