import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {MOLA16,createMola16Store,mola16TileAt,mola16KeysAround,decodeMola16Tile,sampleMola16Raw,sampleMola16Blended,activeMola16Elevation,activeMola16Keys,mola16SourceRevision} from '../src/mars-mola16-v144.mjs';
const fromFile=async url=>new Response(await readFile(new URL(url)),{status:200});
const exact=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,JSON.stringify({actual,expected}));
test('real PDS source tiles reproduce named topography and global extrema at official geocoordinates',async()=>{
 const s=createMola16Store({fetchImpl:fromFile});
 for(const [lat,lon,h] of [[18.65,226.2,20037.84],[18.65,220,-1855.15],[-13.74,301.41,-5144.2228],[-3,301.41,2573.86],[-42.66,70,-6631.12],[-4.6,137.4,-4480],[18.44463,77.45088,-2563.075449856],[17.34375,226.96875,21171],[-32.84375,62.21875,-8177]]){
  const t=await s.prepareAround(lat,lon,0);assert(t.ok,t.reason);exact(sampleMola16Raw(t.tiles,lat,lon),h);
 }
 assert.equal(s.stats().active,0);assert(s.stats().maxObserved<=18);assert(s.dispose({terrainInactive:true}));
});
test('overlap halos guarantee dateline / tile seams and pole ring mean; source checksum rejects mutation',async()=>{
 const s=createMola16Store({fetchImpl:fromFile});let t=await s.prepareAround(0,179.9,1);assert(t.ok);exact(sampleMola16Raw(t.tiles,0,180),-2533);exact(sampleMola16Raw(t.tiles,0,-180),-2533);assert(Math.abs(sampleMola16Raw(t.tiles,0,179.999999)-sampleMola16Raw(t.tiles,0,-179.999999))<.01);assert(Math.abs(sampleMola16Raw(t.tiles,-.000001,179.99)-sampleMola16Raw(t.tiles,.000001,179.99))<.01);
 t=await s.prepareAround(89.99,179.99,1);assert(t.ok);exact(sampleMola16Raw(t.tiles,90,180),MOLA16.poleRingMeansM.north);exact(sampleMola16Blended(t.tiles,90,0,-1900),MOLA16.poleRingMeansM.north);exact(sampleMola16Blended(t.tiles,90,179.99,-1900),MOLA16.poleRingMeansM.north);
 t=await s.prepareAround(-89.99,0,1);assert(t.ok);exact(sampleMola16Blended(t.tiles,-90,180,3500),MOLA16.poleRingMeansM.south);
 const k=mola16TileAt(0,0).key,b=new Uint8Array(await readFile(new URL('../assets/mars-global-16ppd/'+MOLA16.tiles[k].file,import.meta.url)));b[b.length-1]^=1;await assert.rejects(()=>decodeMola16Tile(k,b),/checksum/);assert(s.dispose({terrainInactive:true}));
});
test('bounded asynchronous source load and protected-guard atomic commit, stable fallback on failure',async()=>{
 let concurrent=0,peak=0,fail=false;const s=createMola16Store({fetchImpl:async u=>{concurrent++;peak=Math.max(peak,concurrent);try{if(fail)throw Error('network unavailable');return await fromFile(u);}finally{concurrent--;}}});
 const a=await s.prepareAround(10,12);assert(a.ok);assert.equal(a.tiles.size,9);assert(peak<=3);assert(!s.commit(a,{protectedGeo:{latitudeDeg:10,longitudeDeg:12}}).ok);
 const rev=mola16SourceRevision();assert(s.commit(a,{terrainInactive:true}).ok);assert.equal(mola16SourceRevision(),rev+1);assert.equal(activeMola16Keys().length,9);
 const geo={latitudeDeg:10,longitudeDeg:14.95},h=activeMola16Elevation(geo.latitudeDeg,geo.longitudeDeg,0);const b=await s.prepareAround(10,16);assert(b.ok);assert(s.commit(b,{protectedGeo:geo}).ok);exact(activeMola16Elevation(geo.latitudeDeg,geo.longitudeDeg,0),h);assert(s.stats().maxObserved<=18);
 const c=await s.prepareAround(-35,-100);assert(c.ok);assert(!s.commit(c,{protectedGeo:geo}).ok);exact(activeMola16Elevation(geo.latitudeDeg,geo.longitudeDeg,0),h);
 fail=true;const d=await s.prepareAround(65,80);assert(!d.ok);exact(activeMola16Elevation(geo.latitudeDeg,geo.longitudeDeg,0),h);assert(!s.dispose());assert(s.dispose({terrainInactive:true}));assert.equal(activeMola16Elevation(0,0,123),123);
});
