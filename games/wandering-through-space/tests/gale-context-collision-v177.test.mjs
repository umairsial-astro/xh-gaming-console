import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
import {createHash} from 'node:crypto';import {endianness} from 'node:os';
// Baseline: independently executed actual public .55.11 source commit
// 39616305efb1c452640cc18cd089a676ad83da82, source blob
// ec1da10d5cf7f4363b35e3696369279ce6619380. Both original measured height
// inputs and all eight supporting source blobs matched this checkout:
// gale-context-collision-v177 efe5e7d3bcab025c14f7093fb6b48da820fd990b
// mars-source-terrain-v119 8cdc520c24d25a5af733c63f42a9ef8543a59df6
// moon-regolith-material-v140 09a69b29db079d9f87f797ba164e6dda24187d10
// local manifest b9376ce041c0aac3eadaf4ef3837f38202aa29c8
// context manifest 31d85ef18c962839805a1c4ad24fe4466fcf7e6b
// local height 52b0bcf165103d5cc190aa68be4c19f06b8d8798
// context height db4434702cf72bd85c42e5e8b7367a809b660a2d
// vendor Three 20d3c112761a519c7780a5ccc9f72a40937fa83b
// Immutable exact little-endian typed-array lengths and SHA-256 fingerprints
// replace the historical external scratch checkout; no runtime test fake.
const BASELINE={low:[[[12288,'e0068ef94000311a2c3a4830270780ee32f709ac02d16b94f7802f7e9505c3c8'],[12288,'1e3b8c0de5e8204a90c2bcbbfd704dac1994f5d0120258ce031a089d6427a9ed'],[8192,'499f7b01788aa8472fba9d1b33e425b72d3b15716866903b601ab8709b9ba454'],[23814,'49b32a71e34f75427da54eda6cb256734665459d958f17b1140f4301afacbdfd']],[[15876,'c3c065b2ad3ab55f52d063477fda52f632588ee209641808b1e385dd206128d8'],[15876,'3dd65bf4b495822c0eea118a2c13e0731e37635aadc96106bdc2e614245fcce6'],[10584,'e8764dc5c77a3869b9862e05d6b4b44cafd1e5b9e660aab1feb7c09f41ad2d95'],[30240,'b824fa8ffc5497962079d7423cec342652b104a4d3cfbabd7d9aad6372f5525b']]],full:[[[48387,'b4eaa9dd1a0d27f47c53b1fd236b619e6f02c2ca02df5806bb67ee65bfa4a294'],[48387,'11e59bebd33d36662bc55e8bcd9ad4f2d67077e6f9e493d9861c8d6b4b88164e'],[32258,'36bb3e5b985c6e955913930647a592c378c871f7c29caeeb6d851ab89d068297'],[95256,'e6272f7cd99bd1992746c5c9ed81654e2f48c3ded691c5cd3efe76a95bb5673e']],[[61992,'249eb3b5a36ec14a730693081b0cb453bba409be3e388f13e0cef37ec3747e8b'],[61992,'b079f0f2b26a191c049d1919ce9e27666e3a935bb4a75b902ee0bc22495485cf'],[41328,'f45173a2afdd3ef4bda01208807222d8ec7d9a22f25e49526bbb1beaa99211dd'],[120960,'e112f354d30229ca1454d4a52f7e02203270f81256c024faf93dccb1355d2541']]]};

async function source(kind){const base=new URL('../assets/mars-gale-'+kind+'/',import.meta.url),m=JSON.parse(await fs.readFile(new URL('manifest.json',base))),b=await fs.readFile(new URL('height.bin',base)),tile=decodeMarsTile(m,b);tile.texture=new T.Texture();return tile;}
const local=await source('local'),context=await source('context');
for(const software of [true,false])test('exact rendered context triangles '+(software?'low':'full'),()=>{
 const {root,field}=createGaleSurvey(local,{software,context});const [a,b]=root.children;assert.equal(root.children.length,2);
 for(const [i,mesh] of [a,b].entries()){const g=mesh.geometry,arrays=[g.attributes.position.array,g.attributes.normal.array,g.attributes.uv.array,g.index.array];for(const [k,arr] of arrays.entries()){assert(arr instanceof (k===3?Uint32Array:Float32Array));const bytes=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);const le=endianness()==='LE'?bytes:Buffer.from(bytes).swap32();assert.deepEqual([arr.length,createHash('sha256').update(le).digest('hex')],BASELINE[software?'low':'full'][i][k]);}}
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
