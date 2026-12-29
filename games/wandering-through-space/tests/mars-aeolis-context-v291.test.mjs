import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {REGIONAL128,prepareRegional128,regional128Coverage,regional128RegionAt,commitRegional128,activeRegional128Sample,sampleRegional128} from '../src/mars-regional-128-v286.mjs';
import {createMola16Store} from '../src/mars-mola16-v144.mjs';
import {expandedGaleHeight} from '../src/gale-wide-height-v126.mjs';
import {galeLocalOffset,GALE_SITE} from '../src/gale-measured-terrain-v118.mjs';
import {continentalElevationAt} from '../src/mars-global-source-v129.mjs';
import {orbitalElevation} from '../src/mars-geo-continuity-v124.mjs';
import {activateGroundFrame,remoteSourceHeight} from '../src/mars-ground-frame-v134.mjs';
import {radialFromGeo} from '../src/mars-geodesic-flight-v133.mjs';
import {rawTerrain} from '../src/surface-physics-core-mars-v118.mjs';
import {elevationTierAtGeo} from '../src/mars-coverage-v143.mjs';
import {ctxGroundSite,ctxProjectedOffset} from '../src/mars-ctx-ground-sites-v289.mjs';
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e,JSON.stringify({a,b,e})),ff=async url=>new Response(await readFile(new URL(url)),{status:200});
test('exact Aeolis context bytes, CTX registration, existing Gale source invariant and one shared continental feather across legacy, remote and orbit',async()=>{
 const id='aeolis-upper',meta=REGIONAL128.regions[id],[lat,lon]=meta.centerLatLon,[w,s,e,n]=meta.boundsDeg,[W,H]=meta.grid,source=await readFile(new URL('../assets/planetary/mars/aeolis-ctx/mola128-reference.i16le',import.meta.url));
 assert.equal(source.length,W*H*2);assert.equal(regional128RegionAt(lat,lon),id);assert.equal(regional128RegionAt(lat,w+.01),null);
 const store=createMola16Store({fetchImpl:ff}),base=await store.prepareAround(lat,lon,0);assert(base.ok);assert(store.commit(base,{terrainInactive:true}).ok);
 try{
 const worlds=[];for(let x=-16000;x<=16000;x+=500)for(let z=-16000;z<=16000;z+=500){if(Math.max(Math.abs(x),Math.abs(z))<=15400)worlds.push([x,z,expandedGaleHeight(x,z),rawTerrain(x,z)]);}
 assert(worlds.length>3000);
 const q=await prepareRegional128(id,ff);assert(q.ok);for(let i=0;i<W*H;i++){const y=Math.floor(i/W),x=i%W,la=n-(y+.5)*(n-s)/H,lo=w+(x+.5)*(e-w)/W;assert.equal(q.tile.data[i],source.readInt16LE(2*i));near(sampleRegional128(q.tile,la,lo),source.readInt16LE(2*i),1e-5);}
 assert(commitRegional128(q.tile,{terrainInactive:true}));
 for(const [x,z,h,r]of worlds){assert.equal(expandedGaleHeight(x,z),h);assert.equal(rawTerrain(x,z),r);}
 const pts=[[lat,lon],[lat,w],[lat,w+.001],[lat,w+.01],[lat,w+.0175],[lat,w+.0349],[lat,w+.0351],[s+.016,lon],[n-.016,lon],[lat,e-.02]];
 let partial=0;
 for(const [a,b]of pts){const [x,z]=galeLocalOffset(a,b),fallback=continentalElevationAt(a,b);assert(Number.isFinite(fallback));const coverage=regional128Coverage(a,b),expected=activeRegional128Sample(a,b,fallback)-GALE_SITE.datumElevationM;
 near(expandedGaleHeight(x,z),expected,.0001);near(orbitalElevation(null,a,b),GALE_SITE.datumElevationM+expected,.0001);
 if(coverage.weight>0&&coverage.weight<.999){partial++;assert.equal(elevationTierAtGeo({latitudeDeg:a,longitudeDeg:b}).id,'mola128-regional-seam');}
 if(coverage.weight>=.999)assert.equal(elevationTierAtGeo({latitudeDeg:a,longitudeDeg:b}).id,'mola128-regional');
 const radial=radialFromGeo(a,b),east=radialFromGeo(a,b+.001).sub(radialFromGeo(a,b-.001));east.addScaledVector(radial,-east.dot(radial)).normalize();const frame={version:1,origin:radial.toArray(),east:east.toArray()};activateGroundFrame(frame);near(remoteSourceHeight(frame,0,0,expandedGaleHeight),expected,.0001);activateGroundFrame(null);
 }
 assert(partial>=5);const aeolis=ctxGroundSite('mars-aeolis-ctx');assert(ctxProjectedOffset({latitudeDeg:lat,longitudeDeg:lon},aeolis));
 // Full explicit source footprint inset is strictly inside the exact fully-weighted context, not just a loaded tile ID.
 for(const a of [lat-.043,lat+.043])for(const b of [lon-.043,lon+.043])assert.equal(regional128Coverage(a,b).weight,1);
 console.log('verified exact native MOLA context 1024 posts, untouched prior Gale raw and source samples',worlds.length,'shared continental boundaries',pts.length,'partially weighted',partial);
 }finally{commitRegional128(null,{terrainInactive:true});store.dispose({terrainInactive:true});activateGroundFrame(null);}
});
