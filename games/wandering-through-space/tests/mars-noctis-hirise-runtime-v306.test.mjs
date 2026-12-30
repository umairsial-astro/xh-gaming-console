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
import {SurfaceWorld} from '../src/surface-world-mobile-controls-v149.mjs';
import {makeMission,DEFAULT_SETTINGS,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
let canvases=[],ids=new Map(),listeners=new Map();
function elem(id){if(!ids.has(id)){const ctx={paths:[],path:[],fillStyle:'',clearRect(){},beginPath(){this.path=[];},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){}};const o={id,ctx,style:{},dataset:{},attrs:new Map(),getAttribute(k){return this.attrs.get(k);},setAttribute(k,v){this.attrs.set(k,v);},removeAttribute(k){this.attrs.delete(k);},toggleAttribute(){},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:390,height:844}),getContext:k=>k==='2d'?ctx:null,children:[],append(...x){for(const n of x)this.appendChild(n)},appendChild(x){return this.insertBefore(x,null)},insertBefore(x,n){if(x.parentElement)x.parentElement.children=x.parentElement.children.filter(y=>y!==x);const i=n?this.children.indexOf(n):-1;this.children.splice(i<0?this.children.length:i,0,x);x.parentElement=this;return x;},remove(){},replaceChildren(){this.children=[]},focus(){},addEventListener(type,fn){listeners.set(id+':'+type,fn);},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id);}
globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(type,fn){listeners.set('document:'+type,fn);},hidden:false,documentElement:{dataset:{}}};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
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
const sourceRequests=[],ff=async url=>{sourceRequests.push(String(url));return new Response(await readFile(new URL(url)),{status:200});},lat=-9.439993595051755,lon=-96.73499776256097;
const W=withMola16SurfaceWorld(SurfaceWorld),settings={...DEFAULT_SETTINGS,camera:'third-person',quality:'low'},events={onPause(){},onNotice(x){console.log('notice',x)}};
const m=makeMission('2026-12-28T12:00:00Z');ensureSurface(m);m.phase='surface';
let f=m.surface.flight;Object.assign(f,{piloting:true,x:12,z:17,altitudeM:170,heading:.6,climbMps:0,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[12,terrainHeight(12,17)+170,17];assert(beginManualSpace(m,{terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true}).ok);const q=m.manualSpace;q.geodesic=chart(lat,lon);const a=m.spaceTravel.anchor,old=geodesicChartXY(q.geodesic),h=globalMolaElevation(lat,lon)-GALE_SITE.datumElevationM,base=a.sourceGroundM;q.positionM=[old[0]-a.x,h-base+30000,old[1]-a.z];m.spaceTravel.altitudeM=q.positionM[1];m.spaceTravel.phase='ascent';q.velocityGameMps=[0,0,0];syncVehicleOwner(m);assert((await prepareMola16Mission(m,{fetchImpl:ff})).ok);
let w=new W(elem('world'),m,settings,events);f=m.surface.flight;w.cameraFrame();for(let i=0;i<400&&m.mola16Source?.version!==1;i++){await new Promise(r=>setTimeout(r,10));if(i%5===0)w.cameraFrame();}assert.equal(m.mola16Source?.version,1);assert.equal(m.mola16Source.regional128,undefined);const keys=activeMola16Keys();console.log('keys',keys,'source',activeMola16Coverage(lat,lon));assert(keys.length);
const step=(world,input,n)=>{for(let i=0;i<n;i++)world.stepSimulation(input,1/60);};
let ticks=0;while(m.manualSpace&&ticks++<12000){w.stepSimulation({forward:-1,sprint:true},1/60);if(ticks%180===0)w.cameraFrame();}assert(!m.manualSpace);f=m.surface.flight;while(f.altitudeM>3&&ticks++<14000)w.stepSimulation({forward:-1,sprint:true},1/60);
console.log('after local descent',f.altitudeM,f.piloting,activeGroundCoordinates(f.x,f.z),currentTarget(m));
w.use();for(let i=0;i<1600&&f.piloting;i++)w.stepSimulation({},1/60);assert(!f.piloting);assert(m.surface.interior?.kind==='ship');w.cameraFrame();w.updateWaypoint();console.log('landed',m.surface.interior,activeGroundCoordinates(f.x,f.z),elevationTierAtGeo(activeGroundCoordinates(f.x,f.z)).id,'ground',terrainHeight(f.x,f.z));
const snap=(mission=m)=>({frame:mission.groundFrame,geo:activeGroundCoordinates(mission.surface.flight.x,mission.surface.flight.z),keys:activeMola16Keys(),height:terrainHeight(mission.surface.flight.x,mission.surface.flight.z),rover:JSON.stringify(mission.surface.rover)});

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
// Explicit local CTX survey after actual source-connected descent, touchdown,
 // source cabin doors, hatch and EVA. Native saved canonical approach is seeded
 // above (not a claimed full trajectory from Gale).
 const {ctxGroundOffer}=await import('../src/mars-olympus-ground-entry-v287.mjs');
 const {stepPlanetSurface,closePlanetSurface,surfaceMap}=await import('../src/planet-surface-v168.mjs');
 for(let i=0;i<8&&!ctxGroundOffer(w);i++){step(w,{forward:1},90);w.cameraFrame();w.updateHUD();}
 const offer=ctxGroundOffer(w);console.log('actual Noctis offer',offer,'grounded',m.surface.grounded,'owner',m.vehicleControl,'target',currentTarget(m));assert(offer);assert.equal(offer.siteId,'mars-noctis-hirise');assert(!ctxGroundOffer(w,{site:'mars-olympus-ctx'}));
 assert.match(elem('interaction-text').textContent,/Explore Noctis HiRISE/);assert(!sourceRequests.some(p=>p.includes('/noctis-hirise/')));
 const {surveyReferenceWaypointStatus,setSurveyReferenceWaypoint,clearSurveyReferenceWaypoint}=await import('../src/mars-map-observables-v138.mjs');const pinBefore=JSON.stringify(m);assert(surveyReferenceWaypointStatus(m,'mars-noctis-hirise'));assert.equal(JSON.stringify(m),pinBefore);const copied=structuredClone(m),markSource=JSON.stringify(copied.mola16Source);assert(setSurveyReferenceWaypoint(copied,'mars-noctis-hirise'));assert(surveyReferenceWaypointStatus(copied,'mars-noctis-hirise').chosen);assert.equal(JSON.stringify(copied.mola16Source),markSource);assert(clearSurveyReferenceWaypoint(copied,'mars-noctis-hirise'));
 const prior=JSON.stringify(m),origFetch=globalThis.fetch,origLoad=T.TextureLoader.prototype.load,requests=[];
 globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.href);if(u.protocol==='blob:'||u.protocol==='data:')return origFetch(url);requests.push(u.pathname);return new Response(await readFile(u));};
 T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.Texture();(url.startsWith('blob:')?origFetch(url).then(r=>r.arrayBuffer()).then(Buffer.from):readFile(new URL(url))).then(async b=>{const {data,info}=await require('sharp')(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.needsUpdate=true;ok(t);}).catch(fail);return t;};
 try{
 assert(await w.use());const v=w.planetSurface;assert(v?.active&&v.field.siteId==='mars-noctis-hirise');assert(v.measured);assert.equal(v.field.sourceSpacingM,1.0128547374902588);assert.equal(v.field.opticalPostingM,.2532137444284398);assert(!v.galeHorizonTask);assert.match(v.sourceLabel,/0.253 m projected historical RED optical/);assert.match(v.field.sourceNote,/1.05km difference/);assert(!requests.some(p=>p.includes('/mars-gale-')));assert.equal(v.anchor.x,offer.x);assert.equal(v.anchor.z,offer.z);assert.equal(v.position.y,v.field.heightAt(v.position.x,v.position.z));assert(v.weather.pressurePa>0&&v.weather.pressurePa<636);assert.equal(v.weather.windMps,0);
 assert.match(elem('weather-reading').textContent,/IDEALIZED PRESSURE/);assert.match(elem('coordinates').textContent,/NOCTIS LABYRINTHUS/);assert.match(elem('objective').textContent,/HIRISE SURVEY/);
 const {createCanvas}=require('@napi-rs/canvas'),{SoftwareRaster}=await import('../src/software-raster-source-occlusion-v149.mjs'),{writeFile}=await import('node:fs/promises');
 const chart=createCanvas(540,330);surfaceMap(w,chart);assert(chart.getContext('2d').getImageData(0,0,540,330).data.some(a=>a!==0));
 const raster=new SoftwareRaster(),rgba=new Uint8ClampedArray(480*300*4);w.camera.aspect=480/300;w.cameraFrame();raster.draw(v.scene,w.camera,{data:rgba,width:480,height:300},480,300);assert(raster.buffer.depth.some(d=>d>0));const times=[];for(let i=0;i<8;i++){const now=performance.now();raster.draw(v.scene,w.camera,{data:rgba,width:480,height:300},480,300);times.push(performance.now()-now);}console.log('Noctis actual compatibility raster 480x300 ms median',times.sort((a,b)=>a-b)[4]);
 if(process.env.NOCTIS_HIRISE_PREVIEW_DIR){const {RenderStage}=await import('../src/render-stage-continuity-v124.mjs'),c=createCanvas(480,300),sky=createCanvas(480,300),stage=Object.create(RenderStage.prototype);Object.assign(stage,{canvas:c,ctx:c.getContext('2d'),skyCanvas:sky,skyCtx:sky.getContext('2d'),host:{dataset:{}}});w.cameraFrame();v.scene.updateMatrixWorld(true);w.camera.updateMatrixWorld(true);stage.cpuDraw(v.scene,w.camera);await writeFile(process.env.NOCTIS_HIRISE_PREVIEW_DIR+'/actual-noctis-hirise-view.png',c.toBuffer('image/png'));await writeFile(process.env.NOCTIS_HIRISE_PREVIEW_DIR+'/actual-noctis-hirise-map.png',chart.toBuffer('image/png'));}
 

 if(process.env.NOCTIS_HIRISE_TIER_PROBE){
  const beforeTierRequests=requests.length;const {loadNoctisHiriseSurvey}=await import('../src/mars-noctis-hirise-source-v305.mjs'),{lookPlanetSurface}=await import('../src/planet-surface-v168.mjs'),{RenderStage}=await import('../src/render-stage-continuity-v124.mjs'),baseYaw=v.yaw,basePitch=v.pitch,oldRoot=v.root;
  // Same physical camera in every tier; use the actual game's drag-look handler.
  lookPlanetSurface(w,-320,110);w.cameraFrame();const cam=w.camera.position.clone(),rot=w.camera.quaternion.clone(),sheet=createCanvas(480*3,340),sheetCtx=sheet.getContext('2d');sheetCtx.fillStyle='#151719';sheetCtx.fillRect(0,0,1440,340);sheetCtx.fillStyle='white';sheetCtx.font='12px sans-serif';
  v.scene.remove(oldRoot);
  for(const [i,[quality,software]] of [['low',true],['balanced',false],['high',false]].entries()){
   const q=await loadNoctisHiriseSurvey({software,quality});v.scene.add(q.root);v.scene.updateMatrixWorld(true);w.camera.updateMatrixWorld(true);assert(w.camera.position.equals(cam));assert(w.camera.quaternion.equals(rot));const floorHere=q.field.heightAt(cam.x,cam.z);assert(cam.y-floorHere>.75);
   const cv=createCanvas(480,300),sky=createCanvas(480,300),stage=Object.create(RenderStage.prototype);Object.assign(stage,{canvas:cv,ctx:cv.getContext('2d'),skyCanvas:sky,skyCtx:sky.getContext('2d'),host:{dataset:{}}});
   stage.cpuDraw(v.scene,w.camera);const times=[];for(let j=0;j<12;j++){const t=performance.now();stage.cpuDraw(v.scene,w.camera);times.push(performance.now()-t);}times.sort((a,b)=>a-b);
   const tri=q.root.children[0].geometry.index.count/3;console.log('same actual camera full CPU tier',JSON.stringify({quality,software,triangles:tri,spacingM:q.field.displaySpacingM,medianMs:times[6],p95Ms:times[11],eyeAboveFloorM:cam.y-floorHere}));
   sheetCtx.fillText(quality+' exhibit '+q.field.displaySpacingM.toFixed(3)+'m mesh · '+times[6].toFixed(1)+'ms median CPU',i*480+8,22);sheetCtx.drawImage(cv,i*480,36);
   v.scene.remove(q.root);q.root.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
  }
  await writeFile(process.env.NOCTIS_HIRISE_PREVIEW_DIR+'/actual-noctis-hirise-tier-compare.png',sheet.toBuffer('image/png'));v.scene.add(oldRoot);v.yaw=baseYaw;v.pitch=basePitch;w.cameraFrame();requests.splice(beforeTierRequests);
 }
 const {surveySourceReading}=await import('../src/survey-observation-state-v306.mjs');const rr=surveySourceReading(v,m);assert(rr&&rr.siteId==='mars-noctis-hirise');assert.equal(rr.datum,'Mars areoid elevation');const pos=v.position.clone();for(let i=0;i<240;i++)w.stepSimulation({forward:1},1/60);assert(v.position.distanceTo(pos)>8);assert.equal(w.use(),false);for(let i=0;i<240;i++)w.stepSimulation({forward:-1},1/60);assert(w.use());assert(!w.planetSurface);assert.equal(JSON.stringify(m),prior);assert.equal(w.camera.parent,w.scene);assert.deepEqual(requests.filter(p=>p.includes('/noctis-hirise/')).map(p=>p.split('/').pop()).sort(),['height.bin','manifest.json','ortho.png'].sort());assert(!requests.some(p=>/count/.test(p)));assert(!requests.some(p=>p.endsWith('landscape.glb')));console.log('Actual Noctis source survey, E guard/return, exact parked state PASS');
 const good=globalThis.fetch;globalThis.fetch=async url=>String(url).endsWith('/ortho.png')?new Response('',{status:404}):good(url);assert.equal(await w.use(),false);assert(!w.planetSurface&&!w.overlay);assert.equal(JSON.stringify(m),prior);globalThis.fetch=good;globalThis.fetch=async url=>String(url).endsWith('/height.bin')?new Response(new Uint8Array(264196)):good(url);assert.equal(await w.use(),false);assert(!w.planetSurface&&!w.overlay);assert.equal(JSON.stringify(m),prior);globalThis.fetch=good;
 let held=false,unblock;globalThis.fetch=async url=>{if(String(url).endsWith('/ortho.png')){held=true;await new Promise(r=>unblock=r);}return good(url);};const pending=w.use();while(!held)await new Promise(r=>setTimeout(r,2));m.player.positionM[0]+=.1;unblock();assert.equal(await pending,false);assert(!w.planetSurface&&!w.overlay);m.player.positionM[0]=offer.anchor[0];assert.equal(JSON.stringify(m),prior);globalThis.fetch=good;
 assert(await w.use());const terrain=w.planetSurface,initial=terrain.position.clone();let heldAtEdge=false;
 for(let i=0;i<9000;i++){const z=terrain.position.z;w.stepSimulation({forward:1,sprint:true},1/60);if(i>30&&terrain.position.z===z&&terrain.position.z-terrain.field.bounds.min.z<.1){heldAtEdge=true;break;}}
 console.log('actual source walk northern edge',terrain.position.toArray(),terrain.field.bounds.min.z,heldAtEdge);assert(terrain.position.z>=terrain.field.bounds.min.z);assert(heldAtEdge);
 for(let i=0;i<9000&&Math.hypot(terrain.position.x-terrain.anchor.x,terrain.position.z-terrain.anchor.z)>3;i++)w.stepSimulation({forward:-1,sprint:true},1/60);
 assert(w.use());assert.equal(JSON.stringify(m),prior);console.log('Source corruption, stale async source authorization, exact retry/return PASS');
 
 }finally{globalThis.fetch=origFetch;T.TextureLoader.prototype.load=origLoad;}

assert(saveSlot(storage,2,m).ok);const saved=loadSlot(storage,2).mission,before=snap(),pos=saved.player.positionM.slice();w.destroy();assert.equal(activeMola16Keys().length,0);assert(!activeGroundFrame());const bytes=JSON.stringify(saved),stored=[...store],failed=[];const offline=await prepareMola16Mission(saved,{fetchImpl:async url=>{failed.push(String(url));throw Error('fixture offline')}});assert(!offline.ok);assert.deepEqual(saved.player.positionM,pos);assert.equal(JSON.stringify(saved),bytes);assert.deepEqual([...store],stored);assert.equal(activeMola16Keys().length,0);assert(failed.length>0&&failed.length<=keys.length+1);
assert((await prepareMola16Mission(saved,{fetchImpl:ff})).ok);let w2=new W(elem('world'),saved,settings,events);w2.cameraFrame();w2.updateWaypoint();assert.deepEqual(saved.groundFrame,before.frame);assert.deepEqual(activeMola16Keys(),keys);assert.deepEqual(saved.player.positionM,pos);assert.equal(terrainHeight(saved.surface.flight.x,saved.surface.flight.z),before.height);assert.equal(syncVehicleOwner(saved).owner,'crew');w2.destroy();activateGroundFrame(null);
console.log('PASS native landed Noctis source chapter, source-only explicit E, exact return/save cold restore');
