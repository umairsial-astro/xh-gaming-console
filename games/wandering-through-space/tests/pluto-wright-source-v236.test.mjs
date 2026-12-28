import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {WRIGHT,loadWrightSurveyTerrain} from '../src/pluto-wright-survey-v236.mjs';
const read=async u=>new Response(await readFile(new URL(u)));
const tex=async()=>new T.Texture({width:129,height:129});
const reference=process.env.WRIGHT_SOURCE_REFERENCE;
for(const [software,quality] of [[true,'low'],[false,'balanced'],[false,'high']]){
 const {root,field:f,measured}=await loadWrightSurveyTerrain({software,quality,fetchImpl:read,textureLoader:tex}),mesh=root.children[0],g=mesh.geometry,p=g.attributes.position;
 assert(measured&&f.measuredSourceValidated&&f.geographicSourceValidated);assert.equal(f.grid.length,129**2);assert(f.grid.some(Number.isNaN));assert(f.grid.some(Number.isFinite));assert.equal(mesh.material.map.flipY,false);assert(mesh.material.map.userData.sourceTopUV);
 const stride=software?4:quality==='high'?1:2,n=128/stride+1;assert.equal(p.count,n*n);assert.equal(g.index.count/3,2*(n-1)**2);
 if(reference&&quality==='high'){const b=await readFile(reference),d=new DataView(b.buffer,b.byteOffset,b.byteLength);let max=0;for(let i=0;i<p.array.length;i++)max=Math.max(max,Math.abs(p.array[i]-d.getFloat32(4*i,true)));assert(max<.001);console.log('Independent Python mesh coordinate max difference m',max);}
 const ray=new T.Raycaster();let max=0,hitCount=0,miss=0;
 for(let i=0;i<350;i++){const x=f.bounds.min.x+f.size.x*((i*.61803398875)%1),z=f.bounds.min.z+f.size.z*((i*.31830988618)%1);ray.set(new T.Vector3(x,10000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(mesh)[0],y=f.heightAt(x,z);if(!hit){assert(Number.isNaN(y));assert.equal(f.geoAt(x,z),null);miss++;continue;}assert(Number.isFinite(y));max=Math.max(max,Math.abs(hit.point.y-y));assert(Math.abs(hit.point.y-y)<1e-7);hitCount++;}
 assert(hitCount>320&&miss>0);assert(Math.abs(f.geoAt(f.start.x,f.start.z).latitudeDeg-WRIGHT.latitudeDeg)<1e-8);assert(Math.abs(f.geoAt(f.start.x,f.start.z).elevationM-WRIGHT.datumElevationM)<1e-6);
 for(let j=0;j<129;j++)for(let i=0;i<129;i++){const v=f.heightAt(f.bounds.min.x+f.size.x*i/128,f.bounds.min.z+f.size.z*j/128);assert(Object.is(f.grid[j*129+i],Math.fround(v)));}
 assert(Number.isNaN(f.heightAt(f.bounds.max.x+1,f.start.z)));console.log(quality,'triangles',g.index.count/3,'ray',hitCount,'outside',miss,'max m',max,'map void',f.grid.filter(Number.isNaN).length,'start',f.start);
 g.dispose();mesh.material.dispose();mesh.material.map.dispose();
}
let decodes=0;
await assert.rejects(loadWrightSurveyTerrain({fetchImpl:async u=>u.endsWith('dem-wright.f32le')?new Response(new Uint8Array(66564)):read(u),textureLoader:async()=>{decodes++;return tex();}}),/integrity/);
assert.equal(decodes,0);
await assert.rejects(loadWrightSurveyTerrain({fetchImpl:async u=>u.endsWith('optical-display.png')?new Response(null,{status:503}):read(u),textureLoader:async()=>{decodes++;return tex();}}),/unavailable/);
assert.equal(decodes,0);
let disposed=0;await assert.rejects(loadWrightSurveyTerrain({fetchImpl:read,textureLoader:async()=>{const t=new T.Texture({width:128,height:129});t.addEventListener('dispose',()=>disposed++);return t;}}),/invalid/);assert.equal(disposed,1);
console.log('PASS source hash / LOD / exact triangle collision and map no-data / failure and disposal');
