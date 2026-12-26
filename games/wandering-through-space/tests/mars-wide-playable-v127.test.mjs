import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {ENV,ensureSurface,terrainHeight,stepSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {measuredGaleHeight} from '../src/gale-measured-terrain-v118.mjs';
import {habTerrainGrade} from '../src/astra-habitat-v110.mjs';
const oldRaw=(x,z)=>habTerrainGrade({x:13,z:-12,r:3.8,name:'Habitat deployment site'},x,z,measuredGaleHeight(x,z));
function oldTerrain(x,z){const L=608,N=512,DX=2*L/N,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),gx=clamp((x+L)/DX,0,N-1e-9),gz=clamp((z+L)/DX,0,N-1e-9),ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz,X=-L+ix*DX,Z=-L+iz*DX,a=oldRaw(X,Z),b=oldRaw(X+DX,Z),c=oldRaw(X,Z+DX),d=oldRaw(X+DX,Z+DX);return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}

import {wideElevationAt,expandedGaleHeight,playableCoverageAt,REGION_PLAYABLE} from '../src/gale-wide-height-v126.mjs';
import {buildLandscape,regionTile} from '../src/surface-art-mars-rigid-v122.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {setWaypoint,mapSpec,projectRadar,unprojectRadar,Radar} from '../src/radar-mars-v119.mjs';
assert.equal(ENV.extentM,3999880);assert.equal(2*ENV.extentM/ENV.terrainSegments,2.375);let error=0;
for(let x=-608;x<=608;x+=19)for(let z=-608;z<=608;z+=19){const a=terrainHeight(x,z),b=oldTerrain(x,z);error=Math.max(error,Math.abs(a-b));assert(Math.abs(a-b)<1e-8);}
for(let x=-11400;x<=11400;x+=760)for(let z=-11400;z<=11400;z+=760)assert(Number.isFinite(terrainHeight(x,z)));
assert.equal(playableCoverageAt(7000,0).nominalSpacingM,463.08357440082983);assert(playableCoverageAt(11401,0).playable&&playableCoverageAt(500081,0).playable&&!playableCoverageAt(3999881,0).playable);
assert(Math.abs(expandedGaleHeight(608.01,0)-expandedGaleHeight(607.99,0))<.1);
const m=ensureSurface(makeMission());Object.assign(m.surface.rover,{x:600,z:0,yawRad:-Math.PI/2,driving:true,speedMps:0,chargePercent:100,cabinReserveSeconds:21600});m.player.positionM=[600,terrainHeight(600,0),0];
for(let i=0;i<1800;i++)stepSurface(m,{forward:1},1/60);
assert(m.surface.rover.x>670);assert.equal(m.player.healthPercent,100);assert(Math.abs(m.player.positionM[1]-terrainHeight(m.surface.rover.x,m.surface.rover.z))<1e-8);assert(m.surface.rover.tracks.some(q=>q.x>608));const moved=m.surface.rover.x;
const wp=setWaypoint(m,7000,-4500);assert.equal(wp.x,7000);assert.equal(wp.z,-4500);const spec=mapSpec(m,true,'region');assert.equal(spec.half,11400);const point=projectRadar(wp.x,wp.z,0,0,0,360/22800,540,360),back=unprojectRadar(...point,0,0,0,360/22800,540,360);assert(Math.abs(back[0]-wp.x)<1e-8&&Math.abs(back[1]-wp.z)<1e-8);
const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};assert(saveSlot(storage,1,m,{overwrite:true}).ok);const loaded=loadSlot(storage,1);assert(loaded.ok);const restored=ensureSurface(loaded.mission);assert.equal(restored.surface.rover.x,moved);assert(restored.player.positionM[0]>608);assert.equal(restored.markers[0].x,7000);
const scene=new T.Scene(),land=buildLandscape(scene,'low',true);assert(land.tiles.size<250);land.updateLOD(1400,2200,100);assert(land.tiles.size<250);assert([...land.tiles.values()].some(t=>t.size===152));assert([...land.tiles.values()].some(t=>t.size===38&&t.res===16));const start=[...land.tiles.keys()];land.updateLOD(9000,-7000,0);assert(land.tiles.size<250);assert(!start.some(k=>land.tiles.has(k)));
const fine=regionTile(40,40,16,{mapped:true}),coarse=regionTile(10,10,8,{size:152,edgeSegments:64,mapped:true});
for(const g of [fine,coarse]){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);assert(Number.isFinite(y));if(g===fine||x===1520||z===1520||x===1672||z===1672)assert(Math.abs(y-terrainHeight(x,z))<.01);}}
const edge=(g,z)=>{const p=g.attributes.position,a=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-z)<.0001)a.push([p.getX(i),p.getY(i)]);return a.sort((a,b)=>a[0]-b[0]);};
const coarseEdge=edge(coarse,1520).filter(v=>v[0]<=1558),fineEdge=edge(fine,1520);assert.equal(coarseEdge.length,17);assert.deepEqual(coarseEdge,fineEdge);
console.log('PASS expanded terrain',ENV.extentM*2,'m; old height error',error,'rover X',moved,'save&map exact; bounded chunks',land.tiles.size,'edge vertices',coarseEdge.length);
const flight=ensureSurface(makeMission());Object.assign(flight.surface.flight,{piloting:true,x:590,z:100,heading:Math.PI/2,altitudeM:35,energyPercent:100});flight.surface.travel={mode:'travel',blend:1,departureQueued:false};flight.player.positionM=[590,terrainHeight(590,100)+35,100];
for(let i=0;i<720;i++)stepSurface(flight,{jump:true},1/60);
assert(flight.surface.flight.x>2200);assert(!flight.spaceTravel);assert(Math.abs(flight.player.positionM[1]-terrainHeight(flight.surface.flight.x,flight.surface.flight.z)-35)<.001);
assert(saveSlot(storage,2,flight,{overwrite:true}).ok);const f2=ensureSurface(loadSlot(storage,2).mission);assert.equal(f2.surface.flight.x,flight.surface.flight.x);
let rasterImage,labels=[];
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:a=>{rasterImage=a;},fillText:t=>labels.push(t),strokeText(){},setLineDash(){},drawImage(){}},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
new Radar().draw({width:540,height:360,getContext:()=>ctx},flight,true,'region');
assert(labels.some(t=>t.includes('22.8 km')));assert(rasterImage?.data.length===256*256*4);let lo=255,hi=0;for(let i=0;i<rasterImage.data.length;i+=4){lo=Math.min(lo,rasterImage.data[i]);hi=Math.max(hi,rasterImage.data[i]);}assert(hi-lo>70);
console.log('PASS flight travel beyond prior boundary to',flight.surface.flight.x,'m, ground height, save, map geographic scale/image contrast',lo,hi);
