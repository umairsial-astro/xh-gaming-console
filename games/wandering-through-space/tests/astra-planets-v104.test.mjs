import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {PLANET_RESOURCES, planetResource, decodeHeightPNG, sampleElevation,geoOffset,createLocalElevationSampler,makePlanetGlobe,createPlanetResources,hrscReferenceURL} from '../src/astra-planets-v104.mjs';
const base=new URL('../assets/planets/',import.meta.url);
let grids={};
for(const key of ['mars','moon']){
 const b=PLANET_RESOURCES[key],grid=await decodeHeightPNG(await readFile(new URL(b.filePrefix+'-height.png',base)));grids[key]=grid;
 let min=Infinity,max=-Infinity;for(const z of grid.heights){min=Math.min(min,z);max=Math.max(max,z);}
 assert.deepEqual([min,max],b.extentM);
 for(const [x,y] of [[0,0],[720,360],[1439,719],[256,314],[100,500],[0,360]])assert.equal(sampleElevation(grid,90-(y+.5)/4,-180+(x+.5)/4),grid.heights[y*1440+x]);
 assert.equal(sampleElevation(grid,15,180),sampleElevation(grid,15,-180));
 assert.equal(sampleElevation(grid,15,359),sampleElevation(grid,15,-1));
 assert.throws(()=>sampleElevation(grid,91,0));
 const sample=createLocalElevationSampler(b,grid,22.3,-130.2);assert(Math.abs(sample.heightAt(0,0))<1e-8);
 const east=geoOffset(b,0,0,1000,0),north=geoOffset(b,0,0,0,1000);
 assert(east.lonDeg>0&&Math.abs(east.latDeg)<1e-9);assert(north.latDeg>0&&Math.abs(north.lonDeg)<1e-9);
 for(const quality of ['low','high']){
  const globe=makePlanetGlobe(b,grid,{quality,radius:10}),g=globe.geometry,positions=g.attributes.position,normals=g.attributes.normal,N=quality==='low'?72:288,mid=N/4*(N+1);
  assert.equal(g.index.count/3,2*N*(N/2-1));assert(positions.count<65536);
  for(let i=0;i<positions.count;i++)assert(Number.isFinite(positions.getX(i)+positions.getY(i)+positions.getZ(i)));
  const seam0=mid,seam1=mid+N;assert(Math.abs(positions.getZ(seam0)-positions.getZ(seam1))<1e-5);
  assert(Math.abs(normals.getX(seam0)-normals.getX(seam1))<1e-5);
  const eastFace=mid+N*3/4;assert(positions.getX(eastFace)>9);assert(normals.getX(eastFace)>.9);
  const primeFace=mid+N/2;assert(positions.getZ(primeFace)>9);assert(normals.getZ(primeFace)>.9);
  console.log(key,quality,'vertices',positions.count,'triangles',g.index.count/3,'bounding',g.boundingSphere.radius.toFixed(5));
  g.dispose();globe.material.dispose();
 }
}
let requests=[],textureDisposed=0;
const resource=createPlanetResources({base,fetchImpl:async u=>{requests.push(u);return new Response(await readFile(new URL(u)));},textureLoader:async u=>{requests.push(u);const t=new T.Texture();t.dispose=()=>textureDisposed++;return t;}});
assert.equal(await resource.load('unknown-world-01'),null);assert.deepEqual(requests,[]);
assert.equal(await resource.load('mars',{systemId:'unknown-system'}),null);assert.deepEqual(requests,[]);
const loaded=await resource.load('mars',{quality:'low'});assert(loaded);assert.deepEqual(requests.map(x=>x.split('/').at(-1)),['Mars-height.png','Mars-low.webp']);
let disposed=0;loaded.mesh.geometry.addEventListener('dispose',()=>disposed++);
requests=[];const moon=await resource.load('moon',{quality:'high'});assert(moon);assert.equal(disposed,1);assert.equal(textureDisposed,1);assert.deepEqual(requests.map(x=>x.split('/').at(-1)),['Moon-height.png','Moon-high.webp']);
resource.clear();assert.equal(resource.active,null);assert.equal(textureDisposed,2);
assert(hrscReferenceURL().endsWith('HRSC-perspective-low.webp'));assert.equal(planetResource('unknown-world-01'),null);
let release;const gate=new Promise(resolve=>release=resolve);let calls=0;
const racer=createPlanetResources({base,fetchImpl:async u=>{await gate;return new Response(await readFile(new URL(u)));},textureLoader:async()=>{calls++;return new T.Texture();}});
const stale=racer.load('mars');await racer.load('unknown-world-01');release();assert.equal(await stale,null);assert.equal(calls,0);
assert.rejects(()=>decodeHeightPNG(new Uint8Array(33)));
console.log('PASS: 16-bit source decoding, geodesic coordinates, mesh geometry, current-body-only fetching, disposal, stale load guard');
