import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import crypto from 'node:crypto';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';import {loadGaleHiriseSurvey,GALE_HIRISE} from '../src/mars-gale-hirise-source-v297.mjs';
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const data=name=>new URL('../assets/planetary/mars/gale-hirise/'+name,import.meta.url),meta=JSON.parse(await readFile(data('manifest.json'),'utf8'));
for(const [name,m] of Object.entries(meta.files)){const b=await readFile(data(name));assert.equal(b.length,m.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);}
const dem=await readFile(data('dem-areoid.f32le')),raw=await readFile(data('height.bin'));
const opt=Buffer.concat(await Promise.all(Object.keys(meta.files).filter(k=>k.startsWith('optical-dn-part')).sort().map(async k=>gunzipSync(await readFile(data(k))))));
const [oh,ow]=meta.opticalShape,uv=meta.opticalUVBounds,original=await loadImage(await readFile(data('ortho.png'))),canvas=createCanvas(ow,oh),ctx=canvas.getContext('2d');ctx.drawImage(original,0,0);const pixels=ctx.getImageData(0,0,ow,oh).data,[s0,s1]=meta.opticalOriginalDNStretchPercentiles;
for(let i=0;i<257**2;i++){assert.equal(raw.readFloatLE(i*4),Math.fround(dem.readFloatLE(i*4)-meta.datumElevationM));}
for(let i=0;i<ow*oh;i++){assert(opt.readUInt16LE(i*2)>0);const display=Math.min(255,Math.max(0,Math.round((opt.readUInt16LE(i*2)-s0)/(s1-s0)*255)));assert(Math.abs(pixels[i*4]-display)<=1);assert.equal(pixels[i*4],pixels[i*4+1]);assert.equal(pixels[i*4],pixels[i*4+2]);}
const read=async url=>new Response(await readFile(new URL(url))),texture=async b=>new T.Texture(await loadImage(Buffer.from(b)));
for(const [software,quality] of [[true,'low'],[false,'balanced'],[false,'high']]){
 const t=performance.now(),{root,field:f,measured}=await loadGaleHiriseSurvey({software,quality,fetchImpl:read,textureLoader:texture}),mesh=root.children[0],g=mesh.geometry,stride=software?8:quality==='high'?1:4,n=256/stride+1;assert(measured&&f.measuredSourceValidated&&f.geographicSourceValidated);
 assert.equal(g.index.count/3,2*(n-1)**2);assert.equal(f.resolution,n);assert.equal(f.start.y,0);assert.equal(f.geoAt(0,0).elevationM,meta.datumElevationM);assert(Math.abs(f.geoAt(0,0).latitudeDeg-GALE_HIRISE.latitudeDeg)<1e-9);assert(Math.abs(f.geoAt(0,0).longitudeDeg-GALE_HIRISE.longitudeDeg)<1e-9);assert(mesh.material.map.userData.sourceTopUV);assert.equal(mesh.material.map.flipY,false);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;assert.equal(g.attributes.position.getY(k),raw.readFloatLE(4*(j*stride*257+i*stride)));assert.equal(g.attributes.uv.getX(k),Math.fround(uv[0]+(uv[2]-uv[0])*i*stride/256));assert.equal(g.attributes.uv.getY(k),Math.fround(uv[1]+(uv[3]-uv[1])*j*stride/256));assert.equal(f.grid[k],g.attributes.position.getY(k));}
 const ray=new T.Raycaster();let max=0;for(let i=0;i<240;i++){const x=f.bounds.min.x+f.size.x*(.001+.998*((i*.61803398875)%1)),z=f.bounds.min.z+f.size.z*(.001+.998*((i*.31830988618)%1));ray.set(new T.Vector3(x,1000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(mesh)[0];assert(hit);const y=f.heightAt(x,z);max=Math.max(max,Math.abs(y-hit.point.y));assert(Math.abs(y-hit.point.y)<1e-7);}
 // Exact source tile boundaries and interior shared triangle seams, not fabricated continuation.
 for(let j=0;j<n;j++){for(const i of [0,n-1]){const k=j*n+i,x=g.attributes.position.getX(k),z=g.attributes.position.getZ(k);assert(Math.abs(f.heightAt(x,z)-f.grid[k])<1e-6);}}
 for(let i=0;i<n;i++){for(const j of [0,n-1]){const k=j*n+i,x=g.attributes.position.getX(k),z=g.attributes.position.getZ(k);assert(Math.abs(f.heightAt(x,z)-f.grid[k])<1e-6);}}
 for(let i=1;i<n-1;i+=Math.max(1,Math.floor(n/16))){const k=i*n+i,x=g.attributes.position.getX(k),z=g.attributes.position.getZ(k),y=f.heightAt(x,z);for(const sign of [-1,1])assert(Math.abs(f.heightAt(x+sign*1e-5,z)-y)<1e-4);}
 // Site genuinely overlaps the existing game Gale source reference, not disjoint.
 for(const x of [f.bounds.min.x,f.bounds.max.x])for(const z of [f.bounds.min.z,f.bounds.max.z]){const q=f.geoAt(x,z);assert(Math.abs(q.latitudeDeg+4.6)<.003&&Math.abs(q.longitudeDeg-137.4)<.003);}
 assert(meta.storyMosaicComparison.samples===64);
 assert(Number.isNaN(f.heightAt(f.bounds.max.x+.01,0)));assert.equal(f.geoAt(0,f.bounds.max.z+.01),null);
 let x=0,z=2.3;const y0=f.heightAt(x,z);for(let i=0;i<240;i++){const q=f.heightAt(x,z-2.2/60);assert(Number.isFinite(q)&&Math.abs(q-f.heightAt(x,z))<.32);z-=2.2/60;}assert(Math.abs(z-2.3)>8);for(let i=0;i<240;i++){const q=f.heightAt(x,z+2.2/60);assert(Number.isFinite(q)&&Math.abs(q-f.heightAt(x,z))<.32);z+=2.2/60;}assert(Math.abs(z-2.3)<1e-10);assert(Math.abs(f.heightAt(x,z)-y0)<1e-8);
 console.log(quality,{triangles:g.index.count/3,maxRayErrorM:max,sourceBuildAnd240RaysMs:performance.now()-t,sourceExtentM:[f.size.x,f.size.z]});g.dispose();mesh.material.map.dispose();mesh.material.dispose();
}
let decoded=0;await assert.rejects(loadGaleHiriseSurvey({fetchImpl:async u=>u.endsWith('height.bin')?new Response(new Uint8Array(raw.length)):read(u),textureLoader:async()=>{decoded++;return texture();}}),/integrity/);assert.equal(decoded,0);
await assert.rejects(loadGaleHiriseSurvey({fetchImpl:async u=>u.endsWith('ortho.png')?new Response(null,{status:503}):read(u),textureLoader:async()=>{decoded++;return texture();}}),/unavailable/);assert.equal(decoded,0);
let disposed=0;await assert.rejects(loadGaleHiriseSurvey({fetchImpl:read,textureLoader:async()=>{const t=new T.Texture({width:1,height:1});t.addEventListener('dispose',()=>disposed++);return t;}}),/size mismatch/);assert.equal(disposed,1);
console.log('PASS exact HiRISE source height/optical pixels/QA (FOM unavailable), 720 native Three ray floor checks (3 tiers), walking source-return footing, source failures/cleanup; not carrier/public gameplay.');
