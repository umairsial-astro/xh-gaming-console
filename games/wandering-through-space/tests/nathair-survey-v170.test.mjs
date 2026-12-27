import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {profile,loadSurveyTerrain,sampleWeather} from '../src/planetary/mercury.mjs';
const nativeFetch=globalThis.fetch;
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>({width:241,height:241,close(){},size:blob.size}); // geometry-only fixture; actual source texture verified in Blender asset QA
const requested=[];
globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.url||url.href);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);assert.equal(u.protocol,'file:');requested.push(u.pathname);const bytes=await readFile(u);return new Response(bytes);};
const loadModel=async url=>new GLTFLoader().parseAsync(await(await fetch(url)).arrayBuffer(), '').then(g=>g.scene);
const releaseModel=root=>root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
assert(profile.globeUrl.endsWith('/globe.glb'));assert(profile.unregisteredTerrainUrl.endsWith('/terrain.glb'));
for(const [software,quality,lod] of [[true,'high','low'],[false,'high','high']]){
 requested.length=0;const resource=await loadSurveyTerrain({software,quality,loadModel,releaseModel}),{root,field}=resource;
 assert(resource.measured&&field.measuredSourceValidated);assert.equal(requested.length,2);assert(requested[0].endsWith('source-grid.f32'));assert(requested[1].endsWith('terrain-'+lod+'.glb'));
 assert.equal(field.resolution,lod==='low'?121:241);assert(field.maxCoordinateDeltaM<.001);
 assert(field.size.x>14400&&field.size.x<14500);assert(field.size.z>14400&&field.size.z<14500);
 const center=field.geoAt(0,0);assert(Math.abs(center.latitudeDeg-35.86)<.00001);assert(Math.abs(center.longitudeDeg-63.93)<.00001);assert(Math.abs(center.elevationM+3480.755859)<.001);
 const start=field.start;assert(Number.isFinite(start.y));assert(Math.abs(field.heightAt(start.x,start.z+2.3)-start.y)<.5);assert(!Number.isFinite(field.heightAt(field.bounds.max.x+1,start.z)));
 const ray=new T.Raycaster();let maxDiff=0;for(let i=0;i<100;i++){const x=Math.sin(i*1.73)*6900,z=Math.cos(i*2.87)*6900,y=field.heightAt(x,z);if(!Number.isFinite(y))continue;ray.set(new T.Vector3(x,10000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(root,true)[0];assert(hit);maxDiff=Math.max(maxDiff,Math.abs(hit.point.y-y));}
 assert(maxDiff<.001,'collision exact visible GLB floor: '+maxDiff);
 const q=sampleWeather({latitudeDeg:center.latitudeDeg,longitudeDeg:center.longitudeDeg});assert.equal(q.windMps,0);assert.equal(q.cloudCover,0);assert.equal(q.pressurePa,0);assert.equal(q.precipitation,'none');
 console.log(lod,field.sourceLabel,'beacon',start,field.coordinateText(start.x,start.z),'exact raycast max delta',maxDiff,'m, source max',field.maxCoordinateDeltaM);
 releaseModel(root);
}
console.log('PASS genuine native GLB source, LOD lazy load, geographic frame, exact visible-triangle collision, stable spawn, no wind/air/precipitation');
