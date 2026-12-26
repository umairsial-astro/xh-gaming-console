import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {readFile} from 'node:fs/promises';
import {ENV,terrainHeight,ensureSurface,stepSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {GALE_SITE,measuredGaleHeight} from '../src/gale-measured-terrain-v118.mjs';
import {wideElevationAt,LOCAL_ALIGNMENT_M} from '../src/gale-wide-height-v126.mjs';
import {habTerrainGrade} from '../src/astra-habitat-v110.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function oldRaw(x,z){const d=Math.max(Math.abs(x),Math.abs(z)),local=measuredGaleHeight(x,z);let y=local;if(!(local!==null&&d<=608)){const broad=wideElevationAt(x,z);const relative=broad-GALE_SITE.datumElevationM+LOCAL_ALIGNMENT_M*(1-smooth((d-608)/2400));y=local!==null&&d<744?local+(relative-local)*smooth((d-608)/136):relative;}return habTerrainGrade({x:13,z:-12,r:3.8,name:'Habitat deployment site'},x,z,y);}
function oldTerrain(x,z){const L=11400,N=9600,DX=2*L/N,gx=clamp((x+L)/DX,0,N-1e-9),gz=clamp((z+L)/DX,0,N-1e-9),ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz,X=-L+ix*DX,Z=-L+iz*DX,a=oldRaw(X,Z),b=oldRaw(X+DX,Z),c=oldRaw(X,Z+DX),d=oldRaw(X+DX,Z+DX);return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}

import {galeCoordinates,galeLocalOffset} from '../src/gale-measured-terrain-v118.mjs';
import {continentalNativeSample,continentalElevationAt,CONTINENTAL,loadGlobalMarsReference,sourceTileKey} from '../src/mars-global-source-v129.mjs';
import {expandedGaleHeight,playableCoverageAt} from '../src/gale-wide-height-v126.mjs';
import {buildLandscape,regionTile} from '../src/surface-art-mars-rigid-v122.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {beginManualSpace,stepManualSpace,restoreManualSpace,manualStatus,manualMappedLocation,surveyorChapterBounds} from '../src/manual-space-state-v124.mjs';
import {manualPlanetFrame,makeContinuityGlobe} from '../src/mars-geo-continuity-v124.mjs';
import {setWaypoint,mapSpec,projectRadar,unprojectRadar,Radar} from '../src/radar-mars-v119.mjs';
import {geologyCacheStats} from '../src/astra-geology-layout-v127.mjs';
const file=await readFile(new URL('../assets/mars-regional-32ppd/mola32-height.bin',import.meta.url));for(let i=0;i<704;i+=13)for(let j=0;j<704;j+=11)assert.equal(continentalNativeSample(i,j),file.readInt16LE((i*704+j)*2));
assert.equal(ENV.extentM,3999880);assert.equal(2*ENV.extentM/ENV.terrainSegments,2.375);let maxError=0;
for(let x=-11400;x<=11400;x+=380)for(let z=-11400;z<=11400;z+=380){maxError=Math.max(maxError,Math.abs(terrainHeight(x,z)-oldTerrain(x,z)));}assert(maxError<1e-7);
for(let x=-500080;x<=500080;x+=50008)for(let z=-500080;z<=500080;z+=50008){assert(Number.isFinite(terrainHeight(x,z)));const p=galeCoordinates(x,z),q=galeLocalOffset(p.latitudeDeg,p.longitudeDeg);assert(Math.hypot(q[0]-x,q[1]-z)<.01);assert(continentalElevationAt(p.latitudeDeg,p.longitudeDeg)!==null);}
assert(Math.abs(expandedGaleHeight(11400.01,0)-expandedGaleHeight(11399.99,0))<.1);
assert.equal(playableCoverageAt(400000,0).nominalSpacingM,1852.3342976033193);
const global=await loadGlobalMarsReference({fetchImpl:async()=>({ok:true,arrayBuffer:async()=>await readFile(new URL('../assets/planets/Mars-height.png',import.meta.url))})});assert(global.width===1440&&Number.isFinite(global.sample(-70,15)));assert.deepEqual(sourceTileKey(0,179),{row:6,column:23,degrees:15});
const scene=new T.Scene(),l=buildLandscape(scene,'low',true);assert(l.tiles.size<250);const first=[...l.tiles.keys()];l.updateLOD(250000,-300000,100);assert(l.tiles.size<250&&!first.some(k=>l.tiles.has(k)));const near=[...l.tiles.values()].find(t=>t.chunkLocal&&t.res===16&&t.size===38);assert(near);
const attr=near.root.geometry.attributes.position;for(let i=0;i<attr.count;i++){assert(Math.abs(attr.getX(i))<=38.001&&Math.abs(attr.getZ(i))<=38.001);assert(Math.abs(attr.getY(i)-terrainHeight(attr.getX(i)+near.root.position.x,attr.getZ(i)+near.root.position.z))<.001);}
for(let i=0;i<10;i++)l.updateLOD(-300000+i*50000,100000-i*30000,100);assert(l.tiles.size<250);assert(geologyCacheStats().cells<=512);
const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
const fMission=ensureSurface(makeMission());Object.assign(fMission.surface.flight,{piloting:true,x:11380,z:100,heading:Math.PI/2,altitudeM:35,energyPercent:100});fMission.surface.travel={mode:'travel',blend:1,departureQueued:false};fMission.player.positionM=[11380,terrainHeight(11380,100)+35,100];
for(let i=0;i<2200;i++)stepSurface(fMission,{jump:true},1/60);
assert(fMission.surface.flight.x>16000);assert(!fMission.spaceTravel);assert(Math.abs(fMission.player.positionM[1]-terrainHeight(fMission.surface.flight.x,fMission.surface.flight.z)-35)<1e-7);
assert(saveSlot(storage,1,fMission,{overwrite:true}).ok);assert.equal(ensureSurface(loadSlot(storage,1).mission).surface.flight.x,fMission.surface.flight.x);
const waypoint=setWaypoint(fMission,488888,-450000),spec=mapSpec(fMission,true,'continent');assert.equal(waypoint.x,488888);assert.equal(spec.half,500080);const px=projectRadar(waypoint.x,waypoint.z,0,0,0,360/(spec.half*2),540,360);const inv=unprojectRadar(...px,0,0,0,360/(spec.half*2),540,360);assert(Math.hypot(inv[0]-waypoint.x,inv[1]-waypoint.z)<1e-8);
let raster,labels=[];const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:x=>raster=x,fillText:x=>labels.push(x),strokeText(){},setLineDash(){},drawImage(){}},{get:(o,k)=>k in o?o[k]:()=>{}});globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
new Radar().draw({width:540,height:360,getContext:()=>ctx},fMission,true,'continent');assert(raster.data.length===256*256*4);assert(labels.some(t=>t.includes('1,000.16 km')));
console.log('PASS actual continental source samples, prior 22.8km max error',maxError,'geodesic inverse and all 441 sampled points; bounded streamer',l.tiles.size,'geology cache',geologyCacheStats().cells,'flight across old boundary',fMission.surface.flight.x,'m; save and continent map');
const m=ensureSurface(makeMission());Object.assign(m.surface.flight,{piloting:true,x:11300,z:100,heading:Math.PI/2,altitudeM:170,climbMps:15,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[11300,terrainHeight(11300,100)+170,100];const opts={terrainHeight,extentM:ENV.extentM,ceilingM:170};assert(beginManualSpace(m,{...opts,accessStowed:true}).ok);
const dt=1/60;let iterations=0;while(manualStatus(m).groundClearanceM<20000&&iterations++<20000)stepManualSpace(m,{forward:1,sprint:true},dt,opts);assert(manualStatus(m).groundClearanceM>=20000);
const q=m.manualSpace;for(let i=0;i<2400;i++)stepManualSpace(m,{jump:true,sprint:true},dt,opts);
assert(q.positionM[0]>45000&&manualMappedLocation(m).x>56000);assert(saveSlot(storage,2,m,{overwrite:true}).ok);const oldX=q.positionM[0],oldY=q.positionM[1],oldZ=q.positionM[2];const restored=ensureSurface(loadSlot(storage,2).mission);restoreManualSpace(restored);assert.equal(restored.manualSpace.positionM[0],oldX);assert.equal(restored.manualSpace.positionM[1],oldY);assert.equal(restored.manualSpace.positionM[2],oldZ);
const frame=manualPlanetFrame(m,manualStatus(m));const rad=frame.point.clone().applyQuaternion(frame.quaternion);assert(Math.abs(rad.x)<1e-6&&Math.abs(rad.z)<1e-6);assert(rad.y>0);
for(let i=0;i<300&&!m.carrierVisit;i++)stepManualSpace(m,{},dt,opts);const pre=manualMappedLocation(m),heading=q.heading;iterations=0;let event;
while(m.manualSpace&&iterations++<20000){event=stepManualSpace(m,{forward:-1,sprint:true},dt,opts);}
assert.equal(event,'surface-returned');assert(!m.carrierVisit&&!m.planetExpedition);assert(m.surface.flight.x>56000);assert(Math.abs(m.surface.flight.x-pre.x)<1e-6);assert(Math.abs(m.surface.flight.heading-heading)<1e-7);assert(m.surface.flight.altitudeM<=170&&m.surface.flight.altitudeM>169);assert.equal(m.surface.travel.mode,'travel');assert(m.surface.flight.piloting);
console.log('PASS continuous actual manual lateral',pre.x,'m absolute; mapped reentry',m.surface.flight.x,m.surface.flight.z,'AGL',m.surface.flight.altitudeM,'heading',m.surface.flight.heading,'no forced route/anchor');
