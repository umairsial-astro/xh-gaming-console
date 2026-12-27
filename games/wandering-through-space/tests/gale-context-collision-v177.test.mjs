import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
import {createGaleSurvey as baseline} from '../../wts-current-05511-camera/src/mars-gale-survey-v175.mjs';
async function source(kind){const base=new URL('../assets/mars-gale-'+kind+'/',import.meta.url),m=JSON.parse(await fs.readFile(new URL('manifest.json',base))),b=await fs.readFile(new URL('height.bin',base)),tile=decodeMarsTile(m,b);tile.texture=new T.Texture();return tile;}
const local=await source('local'),context=await source('context');
for(const software of [true,false])test('exact rendered context triangles '+(software?'low':'full'),()=>{
 const prior=baseline(local,{software,context}),{root,field}=createGaleSurvey(local,{software,context});
 const [a,b]=root.children,[oldA,oldB]=prior.root.children;
 for(const [now,old]of [[a,oldA],[b,oldB]]){assert.deepEqual(now.geometry.attributes.position.array,old.geometry.attributes.position.array);assert.deepEqual(now.geometry.index.array,old.geometry.index.array);assert.deepEqual(now.geometry.attributes.normal.array,old.geometry.attributes.normal.array);assert.deepEqual(now.geometry.attributes.uv.array,old.geometry.attributes.uv.array);}
 assert.equal(field.contextCollision.maxCandidateTriangles,18);const r=new T.Raycaster(),mesh=root.children[1],v=new T.Vector3(),d=new T.Vector3(0,-1,0),B=field.bounds,L=field.localBounds;let max=0,count=0;
 function check(x,z,expectedMesh=null){const y=field.heightAt(x,z);assert(Number.isFinite(y),'missing floor '+[x,z]);r.set(v.set(x,100,z),d);const hits=r.intersectObjects([a,b]);assert(hits.length,'missing render triangle '+[x,z]);if(expectedMesh)assert(hits.some(q=>q.object===expectedMesh));const e=Math.min(...hits.map(q=>Math.abs(q.point.y-y)));max=Math.max(max,e);assert(e<.0001,'ray disagreement '+e+' '+[x,z]);count++;}
 for(let i=0;i<550;i++){const x=B.min.x+(i*.61803398875%1)*field.size.x,z=B.min.z+(i*.41421356237%1)*field.size.z;check(x,z);}
 for(const z of [L.min.z,L.max.z])for(let i=0;i<=12;i++){const x=L.min.x+i/12*(L.max.x-L.min.x);check(x,z);check(x,z+(z===L.min.z?-1:1)*.0001);}
 for(const x of [L.min.x,L.max.x])for(let i=0;i<=12;i++){const z=L.min.z+i/12*(L.max.z-L.min.z);check(x,z);check(x+(x===L.min.x?-1:1)*.0001,z);}
 for(const [x,z]of [[B.min.x,B.min.z],[B.max.x,B.max.z],[B.min.x,B.max.z],[B.max.x,B.min.z],[0,B.min.z],[B.max.x,0]]){check(x,z);}
 assert(Number.isNaN(field.heightAt(B.max.x+.001,0)));assert(Number.isNaN(field.heightAt(0,B.min.z-.001)));
 assert(field.grid.every(Number.isFinite));const start=performance.now();let sum=0;for(let i=0;i<50000;i++){sum+=field.heightAt(B.min.x+(i*.61803398875%1)*field.size.x,B.min.z+(i*.41421356237%1)*field.size.z);}assert(Number.isFinite(sum));
 console.log({software,sourcePostsM:12,contextTriangles:field.contextCollision.triangles,maxRadialM:field.contextCollision.maxRadialSpacingM,maxTangentM:field.contextCollision.maxTangentialSpacingM,playableSizeM:field.contextPlayableExtentM,samples:count,maxRayDeltaM:max,lookup50kMs:performance.now()-start});
});
