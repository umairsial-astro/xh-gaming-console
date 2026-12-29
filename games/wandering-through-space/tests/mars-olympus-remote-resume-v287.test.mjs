// Native actual source-world regression. All mission/slots/assets are disposable local fixtures.
// A canonical remote starting state represents a valid prior save, not a trajectory from Gale.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {globalMolaElevation} from '../src/mars-global-mola4-v132.mjs';
import {radialFromGeo,geodesicChartXY} from '../src/mars-geodesic-flight-v133.mjs';
import {GALE_SITE} from '../src/gale-measured-terrain-v118.mjs';
import {beginManualSpace} from '../src/manual-space-state-v124.mjs';
import {activateGroundFrame,activeGroundFrame,activeGroundCoordinates} from '../src/mars-ground-frame-v134.mjs';
import {currentTarget} from '../src/surface-physics-machinery-mars-v124.mjs';
import {accessReady,accessStowed} from '../src/ship-access-v100.mjs';
import {terrainHeight,ENV} from '../src/surface-physics-core-mars-v118.mjs';
import {SurfaceWorld} from '../src/surface-world-moon-cabin-v142.mjs';
import {makeMission,DEFAULT_SETTINGS,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
let canvases=[],ids=new Map(),listeners=new Map();
function elem(id){if(!ids.has(id)){const ctx={paths:[],path:[],fillStyle:'',clearRect(){},beginPath(){this.path=[];},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){}};const o={id,ctx,style:{},dataset:{},attrs:new Map(),setAttribute(k,v){this.attrs.set(k,v);},toggleAttribute(){},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:390,height:844}),getContext:k=>k==='2d'?ctx:null,children:[],append(...x){this.children.push(...x)},appendChild(x){this.children.push(x);return x;},remove(){},replaceChildren(){this.children=[]},focus(){},addEventListener(type,fn){listeners.set(id+':'+type,fn);},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id);}
globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(type,fn){listeners.set('document:'+type,fn);},hidden:false};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
const chart=(lat,lon)=>{const p=radialFromGeo(lat,lon);let e=radialFromGeo(Math.max(-89.999,Math.min(89.999,lat)),lon+.01).sub(radialFromGeo(Math.max(-89.999,Math.min(89.999,lat)),lon-.01));e.addScaledVector(p,-e.dot(p)).normalize();return{version:1,radial:p.toArray(),east:e.toArray()};};

import {readFile} from 'node:fs/promises';
import {prepareMola16Mission,withMola16SurfaceWorld} from '../src/mars-mola16-mission-v144.mjs';
import {activeMola16Keys,activeMola16Coverage} from '../src/mars-mola16-v144.mjs';
import {elevationTierAtGeo,opticalAtCurrentTile} from '../src/mars-coverage-v143.mjs';
import {syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {ensureSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {mapGeoForMission as mapGeo} from '../src/mars-map-observables-v138.mjs';
import {walkingHeight} from '../src/surface-physics-core-mars-v118.mjs';

import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {initializeEnvironment} from '../src/environment-mars-v119.mjs';
const require=createRequire(new URL('../src/surface-art-mars-hysteresis-v150.mjs',import.meta.url));
const ff=async url=>new Response(await readFile(new URL(url)),{status:200}),lat=18.49609375,lon=-133.40234375;
const W=withMola16SurfaceWorld(SurfaceWorld),settings={...DEFAULT_SETTINGS,camera:'third-person',quality:'low'},events={onPause(){},onNotice(x){console.log('notice',x)}};
const m=makeMission('2026-12-28T12:00:00Z');ensureSurface(m);m.phase='surface';
let f=m.surface.flight;Object.assign(f,{piloting:true,x:12,z:17,altitudeM:170,heading:.6,climbMps:0,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[12,terrainHeight(12,17)+170,17];assert(beginManualSpace(m,{terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true}).ok);const q=m.manualSpace;q.geodesic=chart(lat,lon);const a=m.spaceTravel.anchor,old=geodesicChartXY(q.geodesic),h=globalMolaElevation(lat,lon)-GALE_SITE.datumElevationM,base=a.sourceGroundM;q.positionM=[old[0]-a.x,h-base+30000,old[1]-a.z];m.spaceTravel.altitudeM=q.positionM[1];m.spaceTravel.phase='ascent';q.velocityGameMps=[0,0,0];syncVehicleOwner(m);assert((await prepareMola16Mission(m,{fetchImpl:ff})).ok);
let w=new W(elem('world'),m,settings,events);f=m.surface.flight;w.cameraFrame();for(let i=0;i<400&&m.mola16Source?.version!==2;i++){await new Promise(r=>setTimeout(r,10));if(i%5===0)w.cameraFrame();}assert.equal(m.mola16Source?.version,2);assert.equal(m.mola16Source.regional128,'olympus-summit');const keys=activeMola16Keys();console.log('keys',keys,'source',activeMola16Coverage(lat,lon));assert(keys.length);
const step=(world,input,n)=>{for(let i=0;i<n;i++)world.stepSimulation(input,1/60);};
let ticks=0;while(m.manualSpace&&ticks++<12000){w.stepSimulation({forward:-1,sprint:true},1/60);if(ticks%180===0)w.cameraFrame();}assert(!m.manualSpace);f=m.surface.flight;while(f.altitudeM>3&&ticks++<14000)w.stepSimulation({forward:-1,sprint:true},1/60);
console.log('after local descent',f.altitudeM,f.piloting,activeGroundCoordinates(f.x,f.z),currentTarget(m));
w.use();for(let i=0;i<1600&&f.piloting;i++)w.stepSimulation({},1/60);assert(!f.piloting);assert(m.surface.interior?.kind==='ship');w.cameraFrame();w.updateWaypoint();console.log('landed',m.surface.interior,activeGroundCoordinates(f.x,f.z),elevationTierAtGeo(activeGroundCoordinates(f.x,f.z)).id,'ground',terrainHeight(f.x,f.z));
const snap=(mission=m)=>({frame:mission.groundFrame,geo:activeGroundCoordinates(mission.surface.flight.x,mission.surface.flight.z),keys:activeMola16Keys(),height:terrainHeight(mission.surface.flight.x,mission.surface.flight.z),rover:JSON.stringify(mission.surface.rover)});

async function actualOptical(x,z){
 const sharp=require('sharp'),pending=new Set(),urls=[];
 const oldLoader=T.TextureLoader.prototype.load,oldImage=globalThis.Image;
 globalThis.Image=class{};T.TextureLoader.prototype.load=function(url,ok,progress,fail){urls.push(String(url));const t=new T.Texture();const job=Promise.resolve().then(async()=>{const b=String(url).startsWith('data:')?Buffer.from(String(url).split(',')[1],'base64'):await readFile(new URL(url));const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.flipY=true;t.needsUpdate=true;ok(t);}).catch(e=>fail?.(e)).finally(()=>pending.delete(job));pending.add(job);return t;};
 const scene=new T.Scene();initializeEnvironment(scene,null);const land=buildLandscape(scene,'low',true,{deferUntilGround:true});
 try{land.updateLOD(x,z,0);for(let i=0;i<30;i++){await Promise.allSettled([...pending]);await new Promise(r=>setImmediate(r));if(!pending.size)break;}const geo=activeGroundCoordinates(x,z),cue=opticalAtCurrentTile(land,x,z,geo);assert.equal(cue.id,'viking-global');const tile=[...land.tiles.values()].find(t=>x>=t.ix*t.size&&x<(t.ix+1)*t.size&&z>=t.iz*t.size&&z<(t.iz+1)*t.size);assert(tile);const tex=tile.root.material.terrainCliffMap;assert(tex?.image?.data);const hash=b=>createHash('sha256').update(b).digest('hex');const result={source:cue,texture:hash(tex.image.data),uv:hash(Buffer.from(tile.root.geometry.attributes.terrainCliffUV.array.buffer)),files:urls.filter(u=>u.startsWith('file:')).map(u=>u.split('/assets/').pop()).sort()};console.log('actual optional source optical',result);assert(result.files.includes('mars-globe/Mars-MDIM21-low.webp'));assert(!result.files.some(f=>f.includes('Gale-orbit-atlas')||f.includes('gale-ctx-regional')));return result;}finally{land.dispose();globalThis.Image=oldImage;T.TextureLoader.prototype.load=oldLoader;}
}
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
assert(saveSlot(storage,1,m).ok);const landed=snap();console.log('landed snapshot',landed);
// Native cabin movement from actual landed pilot-aisle to hatch.
const mv=(x,z)=>{
 const c=m.surface.interior,dx=x-c.x,dz=z-c.z;
 m.player.yawRad=Math.atan2(-dx,-dz);
 const n=Math.ceil(Math.hypot(dx,dz)/1.10*60);step(w,{forward:1},n);
 console.log('walked cabin toward',x,z,m.surface.interior,currentTarget(m));
};
mv(0,-2.15);w.use();step(w,{},40);mv(0,.25);w.use();step(w,{},40);mv(0,1.45);mv(-1.12,1.45);
assert.equal(currentTarget(m),'cabin-access-open');w.use();step(w,{},100);assert(accessReady(m.surface));assert.equal(currentTarget(m),'cabin-exit');w.use();assert(!m.surface.interior);assert.equal(syncVehicleOwner(m).owner,'crew');w.cameraFrame();w.updateWaypoint();
const start=m.player.positionM.slice();step(w,{forward:1},220);w.cameraFrame();w.updateWaypoint();console.log('EVA',start,m.player.positionM,'actual floor',walkingHeight(m,m.player.positionM[0],m.player.positionM[2]), 'target',currentTarget(m),'source',elevationTierAtGeo(mapGeo(m)).id,'rover visible',w.rover.visible);
assert(Math.hypot(m.player.positionM[0]-start[0],m.player.positionM[2]-start[2])>1);assert(Math.abs(m.player.positionM[1]-walkingHeight(m,m.player.positionM[0],m.player.positionM[2]))<.03);
const optical=await actualOptical(m.player.positionM[0],m.player.positionM[2]);assert(saveSlot(storage,2,m).ok);const saved=loadSlot(storage,2).mission,before=snap(),pos=saved.player.positionM.slice();w.destroy();assert.equal(activeMola16Keys().length,0);assert(!activeGroundFrame());const bytes=JSON.stringify(saved),stored=[...store],failed=[];const offline=await prepareMola16Mission(saved,{fetchImpl:async url=>{failed.push(String(url));throw Error('fixture offline')}});assert(!offline.ok);assert.deepEqual(saved.player.positionM,pos);assert.equal(JSON.stringify(saved),bytes);assert.deepEqual([...store],stored);assert.equal(activeMola16Keys().length,0);assert(failed.length>0&&failed.length<=keys.length+1);console.log('failed source restore requested only',failed.map(x=>x.split('/assets/').pop()));
const failRegion=await prepareMola16Mission(saved,{fetchImpl:async url=>String(url).includes('/mars-regional-128ppd/')?new Response('',{status:404}):ff(url)});assert(!failRegion.ok);assert.equal(JSON.stringify(saved),bytes);assert.equal(activeMola16Keys().length,0);
assert((await prepareMola16Mission(saved,{fetchImpl:ff})).ok);let w2=new W(elem('world'),saved,settings,events);w2.cameraFrame();w2.updateWaypoint();assert.deepEqual(saved.groundFrame,before.frame);assert.deepEqual(activeMola16Keys(),keys);assert.deepEqual(saved.player.positionM,pos);assert.equal(terrainHeight(saved.surface.flight.x,saved.surface.flight.z),before.height);assert.equal(syncVehicleOwner(saved).owner,'crew');console.log('source save restored exact',activeMola16Keys(),activeGroundCoordinates(saved.player.positionM[0],saved.player.positionM[2]),saved.player.positionM,'rover',w2.rover.visible,'map source',elevationTierAtGeo(mapGeo(saved)).id);

assert.deepEqual(await actualOptical(saved.player.positionM[0],saved.player.positionM[2]),optical);const cueHost={insertBefore(){}};elem('waypoint-label').parentElement=cueHost;w2.updateMapSourceCue(false,true);console.log('actual map source cue:',w2._mapSourceCue.textContent);assert.match(w2._mapSourceCue.textContent,/MOLA128/);delete elem('waypoint-label').parentElement;
step(w2,{forward:-1},220);console.log('reapproach',saved.player.positionM,saved.surface.interior,currentTarget(saved));if(!saved.surface.interior&&currentTarget(saved)==='ship-enter')w2.use();assert.equal(saved.surface.interior?.kind,'ship');
function back(x,z){const c=saved.surface.interior,dx=x-c.x,dz=z-c.z;saved.player.yawRad=Math.atan2(-dx,-dz);step(w2,{forward:1},Math.ceil(Math.hypot(dx,dz)/1.1*60));console.log('returned cabin',saved.surface.interior,currentTarget(saved));}
back(0,1.45);back(0,-2.44);assert.equal(currentTarget(saved),'pilot');w2.use();step(w2,{},600);console.log('native pilot seat ready',saved.surface.flight.prepTime,saved.surface.travel.mode);assert(saved.surface.flight.piloting);assert.equal(syncVehicleOwner(saved).owner,'surveyor');assert(accessStowed(saved.surface));step(w2,{forward:1,jump:true},160);w2.cameraFrame();assert(saved.surface.flight.altitudeM>1);const flight=structuredClone(saved.surface.flight);assert(saveSlot(storage,3,saved).ok);const third=loadSlot(storage,3).mission;const flightPos=saved.player.positionM.slice();w2.destroy();assert((await prepareMola16Mission(third,{fetchImpl:ff})).ok);const w3=new W(elem('world'),third,settings,events);w3.cameraFrame();assert.equal(syncVehicleOwner(third).owner,'surveyor');assert.deepEqual(activeMola16Keys(),keys);assert.deepEqual(third.groundFrame,landed.frame);assert.deepEqual(third.player.positionM,flightPos);assert.equal(third.surface.flight.altitudeM,flight.altitudeM);console.log('ascent resume exact',third.player.positionM,third.surface.flight.altitudeM,activeMola16Keys());w3.destroy();activateGroundFrame(null);
