import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {NOCTIS_GROUND_REFERENCE,noctisGroundOffset,noctisOpticalUV,loadNoctisSurvey,createNoctisSurvey} from '../src/mars-noctis-ground-v304.mjs';
import {loadMola64Pilot,sampleMola64Pilot} from '../src/mars-mola64-tile-pilot-v303.mjs';
import {releaseSurveyModel} from '../src/planetary-assets-v168.mjs';
import {marsGroundSurveySite,MARS_CTX_GROUND_SITES} from '../src/mars-ctx-ground-sites-v289.mjs';
const dir=new URL('../assets/mars-mola64-noctis-pilot/',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex'),read=async u=>new Response(await readFile(new URL(u))),require=createRequire(import.meta.url),sharp=require('sharp');
const tex=async bytes=>{const {data,info}=await sharp(Buffer.from(bytes)).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.Texture({data:new Uint8Array(data),width:info.width,height:info.height});return t;};
const geo={latitudeDeg:NOCTIS_GROUND_REFERENCE.lat,longitudeDeg:NOCTIS_GROUND_REFERENCE.lonEast};
test('Noctis exact bounded historical source survey physical displayed floor, seam and authentic optical source',async()=>{
 assert.equal(MARS_CTX_GROUND_SITES.length,10);assert.equal(marsGroundSurveySite(NOCTIS_GROUND_REFERENCE.siteId),NOCTIS_GROUND_REFERENCE);
 assert(noctisGroundOffset(geo));assert(noctisGroundOffset({latitudeDeg:-7.5,longitudeDeg:260}));assert(!noctisGroundOffset({latitudeDeg:-9.9,longitudeDeg:260}));assert(!noctisGroundOffset({latitudeDeg:-5.1,longitudeDeg:260}));assert(!noctisGroundOffset({latitudeDeg:-7.5,longitudeDeg:255.1}));assert(!noctisGroundOffset({latitudeDeg:-7.5,longitudeDeg:264.9}));assert(!noctisGroundOffset({latitudeDeg:0,longitudeDeg:0}));
 const meta=JSON.parse(await readFile(new URL('mdim21-context.json',dir),'utf8')),image=await readFile(new URL('mdim21-context.png',dir)),global=await readFile(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url));assert.equal(hash(global),meta.sourceSHA256);assert.equal(hash(image),meta.sha256);
 const [x,y,e,n]=meta.pixelBounds,original=await sharp(global).extract({left:x,top:y,width:e-x,height:n-y}).removeAlpha().raw().toBuffer(),crop=await sharp(image).removeAlpha().raw().toBuffer();assert.deepEqual(crop,original);
 const source=await loadMola64Pilot({fetchImpl:read});assert.equal(source.tiles.size,2);
 for(const software of [true,false])for(const quality of ['low','balanced','high']){
  const requests=[],q=await loadNoctisSurvey({geo,software,quality,fetchImpl:async u=>{requests.push(u);return read(u);},textureLoader:tex}),f=q.field,mesh=q.root.children[0],p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
  assert.equal(requests.length,4);assert(!requests.some(u=>u.includes('count')));assert.equal(f.sourceScannerSupported,false);assert(f.measuredSourceValidated&&f.geographicSourceValidated);assert.equal(f.resolution,software||quality!=='high'?65:129);assert.equal(mesh.geometry.index.count/3,2*(f.resolution-1)**2);assert.equal(f.start.y,f.heightAt(f.start.x,f.start.z));
  const start=f.geoAt(f.start.x,f.start.z);assert(Math.abs(start.latitudeDeg-geo.latitudeDeg)<1e-8&&Math.abs(start.longitudeDeg-geo.longitudeDeg)<1e-8);
  const off=noctisGroundOffset(geo),[la,lo]=off.centerDeg,datum=sampleMola64Pilot(source.tiles,la,lo),stride=128/(f.resolution-1);
  for(let j=0;j<f.resolution;j++)for(let i=0;i<f.resolution;i++){const k=j*f.resolution+i,a=la-(j-(f.resolution-1)/2)*stride/64,b=lo+(i-(f.resolution-1)/2)*stride/64,expected=sampleMola64Pilot(source.tiles,a,b)-datum;assert.equal(p.getY(k),expected);const guv=noctisOpticalUV(a,b);assert(Math.abs(guv[0]-uv.getX(k))<2e-7);assert(Math.abs(guv[1]-uv.getY(k))<2e-7);}
  const ray=new T.Raycaster();let max=0;for(let i=0;i<120;i++){const x=f.bounds.min.x+f.size.x*(.001+.998*((i*.61803398875)%1)),z=f.bounds.min.z+f.size.z*(.001+.998*((i*.31830988618)%1));ray.set(new T.Vector3(x,10000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(mesh)[0];assert(hit);max=Math.max(max,Math.abs(hit.point.y-f.heightAt(x,z)));assert(max<1e-7);}
  for(let i=0;i<f.resolution;i++)for(const j of [0,f.resolution-1]){const k=j*f.resolution+i;assert(Math.abs(f.heightAt(p.getX(k),p.getZ(k))-f.grid[k])<1e-6);}assert(Number.isNaN(f.heightAt(f.bounds.max.x+.001,0)));assert.equal(f.geoAt(0,f.bounds.min.z-.001),null);
  let disposed=0;mesh.material.map.addEventListener('dispose',()=>disposed++);releaseSurveyModel(q.root);assert.equal(disposed,1);console.log({software,quality,triangles:mesh.geometry.index.count/3,maxRayErrorM:max,size:[f.size.x,f.size.z],displaySpacingM:f.displaySpacingM});
 }
 let count=0;await assert.rejects(loadNoctisSurvey({geo:{latitudeDeg:-9.95,longitudeDeg:260},fetchImpl:async u=>{count++;return read(u);}}),/window unavailable/);assert.equal(count,0);
 await assert.rejects(loadNoctisSurvey({geo,fetchImpl:async u=>String(u).endsWith('mdim21-context.png')?new Response(new Uint8Array(5207)):read(u),textureLoader:tex}),/integrity/);
 const steep=await loadNoctisSurvey({geo:{latitudeDeg:-6.5703125,longitudeDeg:258.0078125},software:true,fetchImpl:read,textureLoader:tex}),f=steep.field;let max=0;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const x=f.start.x+a,z=f.start.z+b;max=Math.max(max,Math.abs(f.heightAt(x,z)-f.heightAt(x+1,z)),Math.abs(f.heightAt(x,z)-f.heightAt(x,z+1)));}assert(max>.26);console.log('actual rejected steep source metre-step rise',max);releaseSurveyModel(steep.root);
});
