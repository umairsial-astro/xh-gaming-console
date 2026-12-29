import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {REGIONAL128,prepareRegional128,sampleRegional128,commitRegional128,regional128Coverage,activeRegional128Sample,regional128RegionAt,activeRegional128ID,decodeRegional128,regional128URL} from '../src/mars-regional-128-v286.mjs';
import {activateGroundFrame,activeGroundCoordinates,groundFrameRevision} from '../src/mars-ground-frame-v134.mjs';
import {radialFromGeo} from '../src/mars-geodesic-flight-v133.mjs';
import {terrainHeight,rawTerrain} from '../src/surface-physics-core-mars-v118.mjs';
import {GALE_SITE} from '../src/gale-measured-terrain-v118.mjs';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {elevationTierAtGeo} from '../src/mars-coverage-v143.mjs';
import {orbitalElevation,makeContinuityGlobe} from '../src/mars-geo-continuity-v124.mjs';
import {createMola16Store} from '../src/mars-mola16-v144.mjs';
const ff=async url=>new Response(await readFile(new URL(url)),{status:200});
const near=(a,b,e)=>assert(Math.abs(a-b)<e,JSON.stringify({a,b,e}));
test('exact historical native source pixels, extent, no-data boundary, safe commit and actual rendered floor in seven distinct regions',async()=>{
 const store=createMola16Store({fetchImpl:ff});let checks=0;try{
 for(const [id,meta] of Object.entries(REGIONAL128.regions)){
  const [lat,lon]=meta.centerLatLon,before=groundFrameRevision(),base=await store.prepareAround(lat,lon,0);assert(base.ok);assert(store.commit(base,{terrainInactive:true}).ok);
  const p=await prepareRegional128(id,ff);assert(p.ok);assert.equal(regional128RegionAt(lat,lon),id);assert.equal(p.tile.data.length,meta.validCount);let raw=sampleRegional128(p.tile,lat,lon);assert.equal(commitRegional128(p.tile),false);assert.equal(activeRegional128ID(),null);
  for(const [v,location] of [[meta.rangeM[0],meta.minSourcePixelLatLon],[meta.rangeM[1],meta.maxSourcePixelLatLon]])near(sampleRegional128(p.tile,...location),v,.00001);
  const [w,s,e,n]=meta.boundsDeg;assert.equal(sampleRegional128(p.tile,lat,w-.001),null);assert(commitRegional128(p.tile,{terrainInactive:true}));assert(groundFrameRevision()>before);assert.equal(regional128Coverage(lat,lon).weight,1);assert.equal(activeRegional128Sample(lat,w,17),17);assert.equal(activeRegional128Sample(lat,w-.001,17),17);assert.equal(regional128Coverage(lat,w+.12).weight>.49,true);
  assert.equal(elevationTierAtGeo({latitudeDeg:lat,longitudeDeg:lon}).id,'mola128-regional');assert.equal(elevationTierAtGeo({latitudeDeg:-4.6,longitudeDeg:137.4}).id,'gale-local');near(orbitalElevation(null,lat,lon),raw,.00001);
  const radial=radialFromGeo(lat,lon),east=radialFromGeo(lat,lon+.001).sub(radialFromGeo(lat,lon-.001));east.addScaledVector(radial,-east.dot(radial)).normalize();activateGroundFrame({version:1,origin:radial.toArray(),east:east.toArray()});near(rawTerrain(0,0)+GALE_SITE.datumElevationM,raw,.0001);
  const scene=new T.Scene();scene.fog=new T.FogExp2(0xb48b69,.00032);const land=buildLandscape(scene,'low',true,{deferUntilGround:true});const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);let maxError=0;
  try{for(const [x,z,alt] of [[0,0,170],[38.01,152.01,69],[5000,5000,110]]){land.updateLOD(x,z,alt);const cam=new T.PerspectiveCamera(69,480/330,.08,52000);cam.position.set(x,terrainHeight(x,z)+alt+1.6,z);cam.lookAt(x+100,cam.position.y-10,z);land.updateView(cam);scene.updateMatrixWorld(true);const meshes=[...land.tiles.values()].map(t=>t.root);for(let dx=-9;dx<=9;dx+=3)for(let dz=-9;dz<=9;dz+=3){const xx=x+dx+.371,zz=z+dz+.319,y=terrainHeight(xx,zz);ray.set(new T.Vector3(xx,y+300,zz),down);const h=ray.intersectObjects(meshes,false)[0];assert(h);maxError=Math.max(maxError,Math.abs(h.point.y-y));checks++;}}assert(maxError<.002);console.log(id,'source center',raw,'range',meta.rangeM,'physical-game floor ray max error m',maxError);}
  finally{land.dispose();activateGroundFrame(null);}
  const globe=makeContinuityGlobe(null,{software:true,remoteFocus:{latitudeDeg:lat,longitudeDeg:lon}});assert.equal(globe.userData.focusSourcePostingM,meta.nativeProjectedPostingM??REGIONAL128.nativeProjectedPostingM);assert(globe.index.count/3<60000);globe.dispose();assert(commitRegional128(null,{terrainInactive:true}));
  const corrupt=new Uint8Array(await readFile(new URL(regional128URL(id))));corrupt[100]^=1;await assert.rejects(decodeRegional128(id,corrupt),/checksum/);
 }
 assert.equal(checks,1029);
 }finally{commitRegional128(null,{terrainInactive:true});store.dispose({terrainInactive:true});activateGroundFrame(null);}
});
