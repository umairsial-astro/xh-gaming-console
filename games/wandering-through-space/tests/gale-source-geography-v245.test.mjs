import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {makeGroundFrame,activateGroundFrame,activeGroundCoordinates,groundOffset,groundFrameRevision} from '../src/mars-ground-frame-v134.mjs';
import {beginGeodesic} from '../src/mars-geodesic-flight-v133.mjs';
import {terrainHeight} from '../src/surface-physics-core-mars-v118.mjs';
import {galeCoordinates} from '../src/gale-measured-terrain-v118.mjs';
import {playableCoverageAt} from '../src/gale-wide-height-v126.mjs';
import {buildLandscape,selectMappedTerrainSource,regionTile} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {galeOpticalXY,galeOpticalEdge,galeCTXUV,galeCTXWeight,galeAtlasWeight} from '../src/mars-gale-optical-frame-v245.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),mapped=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
for(const f of ['mars-gale-optical-frame-v245.mjs','surface-art-mars-hysteresis-v150.mjs','mars-horizon-relief-v150.mjs'])assert.equal(mapped['./src/'+f],'./src/'+f+(f==='surface-art-mars-hysteresis-v150.mjs'?'?rev=0.10.55.148':'?rev=0.10.55.87'));

const site=[-1064,2000],geo=galeCoordinates(...site),frameAt=(x,z)=>makeGroundFrame(beginGeodesic(x,z));
const path=name=>new URL('../assets/mars-continuity/'+name,import.meta.url),manifest=JSON.parse(readFileSync(path('ctx-manifest.json'))),[west,south,east,north]=manifest.boundsWestSouthEastNorth;
const sourceUV=g=>[(g.longitudeDeg-west)/(east-west),(g.latitudeDeg-south)/(north-south)],epsilon=1e-6;
const near=(a,b,t=epsilon)=>Math.abs(a-b)<t;
const attrs=['position','normal','uv','color'];
function exactGeometry(a,b){assert.deepEqual(a.index.array,b.index.array);for(const k of attrs)assert.deepEqual(a.attributes[k].array,b.attributes[k].array,k+' must remain byte-identical');}
test('exact live home and rebased landing share registered CTX optical; source posts/collision remain unchanged',async()=>{
 try{
  const bytes=readFileSync(path('gale-ctx-regional.webp'));assert.equal(createHash('sha256').update(bytes).digest('hex'),'3e5a1bed454ad4c735718c053c9dbcab83dcf46f893141e969c0002644b3658d');assert.equal(manifest.sourceTiles.length,25);
  const {info,data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,1280);assert.equal(info.height,1280);const [u,v]=sourceUV(geo),ix=Math.floor(u*info.width),iy=Math.floor((1-v)*info.height);assert.deepEqual([ix,iy],[538,696]);assert.deepEqual([...data.subarray((iy*info.width+ix)*4,(iy*info.width+ix)*4+4)],[151,119,93,255]);
  activateGroundFrame(null);assert.equal(playableCoverageAt(...site).nominalSpacingM,463.08357440082983);let b=[-1064,1976,-1026,2014];assert.equal(selectMappedTerrainSource(b),'ctx');
  const exact=regionTile(-28,52,16,{mapped:'ctx',chunkLocal:true});assert([...exact.attributes.terrainMix.array].every(w=>near(w,.78)));const homeUV=galeCTXUV(site);assert(homeUV.every((x,i)=>near(x,sourceUV(geo)[i])));
  // Current .86 exact home frame proof: compare old and new source attributes.
  if(process.env.WTS_PREVIOUS){const b0=await import(process.env.WTS_PREVIOUS+'/src/surface-art-mars-hysteresis-v150.mjs');const old=b0.regionTile(-28,52,16,{mapped:'ctx',chunkLocal:true});exactGeometry(old,exact);for(const k of ['terrainCliffUV','terrainMix'])assert.deepEqual(old.attributes[k].array,exact.attributes[k].array);}
  activateGroundFrame(frameAt(...site));assert.equal(selectMappedTerrainSource([0,0,38,38]),'ctx');
  const g=activeGroundCoordinates(0,0);assert(near(g.latitudeDeg,geo.latitudeDeg,1e-10));assert(near(g.longitudeDeg,geo.longitudeDeg,1e-10));const remoteUV=galeCTXUV(galeOpticalXY(0,0,g,true));assert(remoteUV.every((a,i)=>near(a,homeUV[i],1e-10)));
  for(const lod of [4,8,16]){const before=regionTile(0,0,lod,{mapped:'atlas',chunkLocal:true}),after=regionTile(0,0,lod,{mapped:'ctx',chunkLocal:true});exactGeometry(before,after);
   const p=after.attributes.position,uv=after.attributes.terrainCliffUV,w=after.attributes.terrainMix;for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),q=activeGroundCoordinates(x,z),expected=sourceUV(q);assert(near(uv.getX(i),expected[0]));assert(near(uv.getY(i),expected[1]));assert(near(w.getX(i),.78));if(lod===16)assert(near(p.getY(i),terrainHeight(x,z),1e-4));
   }before.dispose();after.dispose();}
  exact.dispose();
  // Same geo after rotated chart rebase, whole mapped tile still correctly registered.
  const f=frameAt(...site),rot={...f,east:new T.Vector3(...f.east).applyAxisAngle(new T.Vector3(...f.origin),.9).toArray()};activateGroundFrame(rot);assert.equal(selectMappedTerrainSource([-38,-38,38,38]),'ctx');
  const rotated=regionTile(-1,-1,16,{mapped:'ctx',chunkLocal:true}),p=rotated.attributes.position,vv=rotated.attributes.terrainCliffUV;for(let i=0;i<p.count;i++){const q=activeGroundCoordinates(p.getX(i)-38,p.getZ(i)-38),e=sourceUV(q);assert(near(vv.getX(i),e[0]));assert(near(vv.getY(i),e[1]));}rotated.dispose();
 }finally{activateGroundFrame(null);}
});
test('conservative whole-tile CTX guard, remote atlas restores geographic weight, global and home unchanged',()=>{
 try{
  activateGroundFrame(null);assert.equal(selectMappedTerrainSource([-38,-38,38,38]),false);assert.equal(selectMappedTerrainSource([11780,-100,11818,0]),'ctx');assert.equal(selectMappedTerrainSource([11820,-100,11890,0]),'atlas');
  const remote=frameAt(11840,0);activateGroundFrame(remote);assert.equal(selectMappedTerrainSource([-38,-38,-10,0]),'ctx');assert.equal(selectMappedTerrainSource([-10,-38,38,0]),'atlas');
  activateGroundFrame(frameAt(20000,-22000));assert.equal(selectMappedTerrainSource([0,0,38,38]),'atlas');const g=regionTile(0,0,16,{mapped:'atlas',chunkLocal:true});assert([...g.attributes.terrainMix.array].every(w=>near(w,.82)));g.dispose();
  activateGroundFrame(frameAt(12000,0));const seam=regionTile(0,0,16,{mapped:'atlas',chunkLocal:true});assert(seam.attributes.terrainMix.array.some(w=>w>0&&w<.82));seam.dispose();
  activateGroundFrame(frameAt(7000000,3000000));assert.equal(selectMappedTerrainSource([0,0,38,38]),'global');const globe=regionTile(0,0,16,{mapped:'global',chunkLocal:true});assert([...globe.attributes.terrainMix.array].every(w=>near(w,.82)));globe.dispose();
 }finally{activateGroundFrame(null);}
});
const key=(x,z)=>x.toFixed(3)+':'+z.toFixed(3);
function checkSeam(land){
 const b=land.horizon.innerBounds,edge=(x,z)=>[Math.abs(x-b[0]),Math.abs(x-b[2]),Math.abs(z-b[1]),Math.abs(z-b[3])].some(v=>v<.001),tiles=new Map();
 for(const t of land.tiles.values()){const g=t.root.geometry,p=g.attributes.position,v=g.attributes.terrainCliffUV,w=g.attributes.terrainMix;for(let i=0;i<p.count;i++){const x=p.getX(i)+t.root.position.x,z=p.getZ(i)+t.root.position.z;if(!edge(x,z))continue;const k=key(x,z),r=tiles.get(k)||[];r.push({mapped:t.mapped,y:p.getY(i)+t.root.position.y,u:v.getX(i),v:v.getY(i),w:w.getX(i)});tiles.set(k,r);}}
 const found=new Set();let n=0;for(const mesh of land.horizon.group.children.filter(m=>m.userData.horizonBand===0)){const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.terrainCliffUV,w=g.attributes.terrainMix;for(let i=0;i<p.count;i++){const x=p.getX(i)+mesh.position.x,z=p.getZ(i)+mesh.position.z;if(!edge(x,z))continue;const k=key(x,z),r=tiles.get(k)?.find(a=>a.mapped===mesh.userData.sourceMapped);assert(r,k+' missing exact source seam');found.add(k);assert(near(p.getY(i)+mesh.position.y,r.y,1e-4));assert(near(uv.getX(i),r.u));assert(near(uv.getY(i),r.v));assert(near(w.getX(i),r.w));n++;}}
 assert.equal(found.size,tiles.size);return n;
}
test('actual streamed terrain/horizon exact source UV, collision Y and blend across rebased CTX and atlas seam',()=>{
 try{const results=[];
  for(const [x,z,a] of [[-1064,2000,0],[-1064,2000,160],[11640,0,0],[11840,0,0],[20000,-22000,0]]){
   activateGroundFrame(frameAt(x,z));const scene=new T.Scene();scene.fog=new T.FogExp2(0xb48b69,.00032);const land=buildLandscape(scene,'low',true);land.updateLOD(0,0,a);results.push([x,z,a,checkSeam(land)]);land.dispose();
  }console.log('exact rebased first-ring UV/weights/height vertices',JSON.stringify(results));
 }finally{activateGroundFrame(null);}
});
test('actual registered texture is loaded only when deferred ground materializes, once per landscape and shared with source horizon',async()=>{
 const oldImage=globalThis.Image,oldLoader=T.TextureLoader.prototype.load,pending=new Set(),requests=[];
 try{globalThis.Image=class{};T.TextureLoader.prototype.load=function(url,ok,_progress,fail){const t=new T.Texture();requests.push(String(url));const task=Promise.resolve().then(async()=>{if(!String(url).startsWith('file:'))throw Error('fixture skips unrelated source asset decode');const bytes=readFileSync(new URL(url));const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.needsUpdate=true;ok?.(t);}).catch(e=>fail?.(e)).finally(()=>pending.delete(task));pending.add(task);return t;};
  activateGroundFrame(frameAt(...site));const scene=new T.Scene(),ground=new T.Group();scene.add(ground);const land=buildLandscape(scene,'low',true,{deferUntilGround:true,sourceGround:ground});assert.equal(land.tiles.size,0);assert(!requests.some(x=>x.endsWith('/gale-ctx-regional.webp')));
  land.updateLOD(0,0,5);for(let n=0;n<12;n++){await Promise.allSettled([...pending]);await new Promise(r=>setImmediate(r));if(!pending.size)break;}assert(land.tiles.size>0);const t=[...land.tiles.values()].find(t=>t.mapped==='ctx');assert(t);const tex=t.root.material.terrainCliffMap;assert(tex);assert.equal(tex.image.width,1280);assert.equal(tex.image.height,1280);assert.match(scene.userData.regionOptical,/20m\/pixel/);
  land.updateLOD(40,40,5);assert.equal(requests.filter(x=>x.endsWith('/gale-ctx-regional.webp')).length,1);assert(requests.every(x=>!x.startsWith('https://')),'bundled verified source only');assert([...land.tiles.values()].filter(t=>t.mapped==='ctx').every(t=>t.root.material.terrainCliffMap===tex));
  const horizon=land.horizon.group.children.find(m=>m.userData.sourceMapped==='ctx');assert(horizon);assert.equal(horizon.userData.sourceMaterial.terrainCliffMap,tex);land.dispose();
 }finally{globalThis.Image=oldImage;T.TextureLoader.prototype.load=oldLoader;activateGroundFrame(null);}
});
