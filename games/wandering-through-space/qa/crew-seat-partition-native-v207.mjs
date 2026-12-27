import {readFile} from 'node:fs/promises';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster as After,DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';import {closedCrewSeatSubmission} from '../src/astra-crew-seat-occlusion-v207.mjs';import {markStationExteriorMetal} from '../src/station-design-v168.mjs';
import {loadAstraCarrierDeck,setAstraDoor} from '../src/astra-original-carrier-v116.mjs';import {loadAstraBridgeConsole,updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';import cpu from '../assets/carrier/astra-cpu-materials-v116.mjs';import {restoreAstraCargoMaterial} from '../src/astra-source-cargo-material-v198.mjs';
import {applyServiceDoors,syncServiceFurnitureVisibility} from '../src/astra-crew-services-v196.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
// Standalone native QA only. No production API/test hook, browser injection,
// parallel baseline source file or external requests. The generic module is
// an in-process copy of the exact current source, with just frame dispatch
// pointed at its unchanged generic method. Import URLs are resolved relative
// to this checkout so the fixture works in any directory.
const moduleURL=new URL('../src/software-raster-source-occlusion-v149.mjs',import.meta.url);
const actual=await readFile(moduleURL,'utf8');assert(actual.includes('hiddenCrewSeats=closedCrewSeatSubmission(scene,camera)')); 
const oracle=actual.replace('hiddenCrewSeats=closedCrewSeatSubmission(scene,camera)', 'hiddenCrewSeats=null').replace(/from '([^']+)'/g,(_,s)=>"from '"+new URL(s,moduleURL).href+"'");const {SoftwareRaster:Before,DepthBuffer:Generic}=await import('data:text/javascript;base64,'+Buffer.from(oracle).toString('base64'));for(const n of ['triangle','cabinTriangle','plainCabinTriangle'])assert.equal(DepthBuffer.prototype[n].toString(),Generic.prototype[n].toString());
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp');
globalThis.self=globalThis;globalThis.createImageBitmap=async(blob)=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return{data:new Uint8Array(data),width:info.width,height:info.height,close(){}};};
globalThis.ProgressEvent=class{constructor(n,v){Object.assign(this,v);this.type=n;}};
const originalFetch=globalThis.fetch;globalThis.fetch=async(url,opts)=>{const u=String(url);if(u.startsWith('file:'))return new Response(readFileSync(fileURLToPath(u)),{status:200});if(u.startsWith('data:')||u.startsWith('blob:'))return originalFetch(url,opts);throw Error('Native benchmark uses only local source fixtures: '+u);};
function sourceCanvas(w=1,h=1){const c=createCanvas(w,h);Object.defineProperty(c,'data',{value:undefined});const g=c.getContext('2d'),native=g.getContextAttributes.bind(g);g.getContextAttributes=()=>({...native(),colorSpace:'srgb'});return c;}
globalThis.document={createElement:()=>sourceCanvas()};
const fetchImpl=async url=>{const b=await readFile(new URL(url));return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
const scene=new T.Scene();
for(const f of ['station-shell-low.glb','station-interior-detail.glb']){const b=await readFile(new URL('../assets/station-v168/'+f,import.meta.url));const model=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;markStationExteriorMetal(model);scene.add(model);}
const deck=await loadAstraCarrierDeck({software:true,sections:['control','transit','crew','Hatch_2','Hatch_3'],dockedCraft:null,crewServicesRequired:true});scene.add(deck);const transit=deck.userData.astra.loaded.get('transit'),hall=transit.children.find(o=>o.material?.name==='hall__1___Default'),prior=hall.material;const img=await createImageBitmap(new Blob([Buffer.from(cpu['hall__1___Default'].map.split(',')[1],'base64')],{type:'image/jpeg'}));const map=new T.DataTexture(img.data,img.width,img.height,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;hall.material=prior.clone();hall.material.map=map;hall.material.color.set(0xffffff);hall.material.emissive.set(0);assert(restoreAstraCargoMaterial(transit,{software:true}));hall.material=prior;setAstraDoor(deck,'Hatch_2',1);setAstraDoor(deck,'Hatch_3',1);
const consoleRec=await loadAstraBridgeConsole({fetchImpl});deck.add(consoleRec.root);const bridge={userData:{bridgeConsole:consoleRec}},mission=makeMission('2026-12-27T00:00:00Z');updateAstraBridgeConsole(bridge,mission);

const W=480,H=330,cam=new T.PerspectiveCamera(69,W/H,.045,700);scene.userData.sunDirection=new T.Vector3(-.2,1,.4).normalize();scene.add(cam);scene.userData.interiorActive=true;const descriptor=scene.userData.astraCrewFurnitureVisibility={deck,root:deck.userData.astra.crewServices,mode:'carrier',firstPerson:true};
const seat=deck.userData.astra.loaded.get('control').children.filter(o=>o.name.startsWith('control / seat_'));const door=deck.userData.astra.loaded.get('Hatch_2').children.find(o=>o.name==='Hatch_2 / Aluminium');
const a={data:new Uint8ClampedArray(W*H*4)},b={data:new Uint8ClampedArray(W*H*4)},before=new Before(),after=new After();let exact=0,eligible=0,fallback=0;
function draw(r,img){img.data.fill(0);const t=performance.now(),stats=r.draw(scene,cam,img,W,H);return{stats,ms:performance.now()-t};}
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
function check(label,wantOmit,j=0){
 cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const omit=closedCrewSeatSubmission(scene,cam);assert.equal(omit?.size??0,wantOmit?25:0,label+' eligible');
 const states=seat.map(o=>[o.visible,o.parent,o.geometry]);let x,y;if(j%2){y=draw(after,b);x=draw(before,a);}else{x=draw(before,a);y=draw(after,b);}
 assert.deepEqual(a.data,b.data,label+' RGBA');assert.deepEqual(before.buffer.depth,after.buffer.depth,label+' depth');assert.deepEqual(before.buffer.receivers,after.buffer.receivers,label+' receivers');
 assert.deepEqual(seat.map(o=>[o.visible,o.parent,o.geometry]),states,label+' no scene mutation');if(!wantOmit)assert.deepEqual(x.stats,y.stats,label+' fallback counters');exact++;if(wantOmit)eligible++;else fallback++;return[x,y];
}
function pose(x,y,z,tx,ty,tz){cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);}
setAstraDoor(deck,'Hatch_2',0);setAstraDoor(deck,'Hatch_3',1);const progress={tools:0,galley:0};applyServiceDoors(deck.userData.astra.crewServices,progress);
const old=[],next=[],scannedOld=[],scannedNext=[];for(const x of [-13,-11,-9,-7.9])for(const y of [.25,1.05,1.8])for(const z of [-.25,0,.25])for(const t of [[12,.9,-1.3],[12,2.6,0],[-15,1.0,2],[-8,.5,-3]]){
 pose(x,y,z,...t);syncServiceFurnitureVisibility(deck.userData.astra.crewServices,progress,cam,{mode:'carrier',firstPerson:true,scene});const [r,s]=check('closed corners '+[x,y,z,...t],true,eligible);if(t[0]>0){old.push(r.ms);next.push(s.ms);scannedOld.push(r.stats.scanned);scannedNext.push(s.stats.scanned);}
}
// Actual closed material and geometry state. All source positions/restored
// visibility are untouched; transition/open and actual fallback paths submit all.
for(const p of [.001,.15,.5,1]){setAstraDoor(deck,'Hatch_2',p);pose(-9,1.65,0,12,.9,-1.3);check('door '+p,false);}
setAstraDoor(deck,'Hatch_2',0);for(const a of [[-13.0001,1,0],[-7.8999,1,0],[-9,.2499,0],[-9,1.8001,0],[-9,1,.2501],[-9,1,-.2501]]){pose(...a,12,.95,-1.3);check('out of proof '+a,false);}
pose(-9,1.6,0,12,.9,-1.3);descriptor.firstPerson=false;check('TPP',false);descriptor.firstPerson=true;descriptor.mode='ship-cabin';check('other mode',false);descriptor.mode='carrier';scene.userData.interiorActive=false;check('outside',false);scene.userData.interiorActive=true;
deck.userData.astra.disposed=true;check('disposed',false);deck.userData.astra.disposed=false;
door.material.opacity=.9;check('changed slab opacity',false);door.material.opacity=1;
door.position.z+=.001;check('changed slab transform',false);door.position.z-=.001;
const original=door.geometry;door.geometry=original.clone();check('changed slab source object',false);door.geometry.dispose();door.geometry=original;
const q=seat[0];q.position.z+=.1;check('changed seat transform',false);q.position.z-=.1;
const seatGeom=q.geometry;q.geometry=seatGeom.clone();check('changed seat source',false);q.geometry.dispose();q.geometry=seatGeom;
check('restored exact source',true);
// Independent actual opaque face proof rays from every cell corner to
// every source seat enclosing-box corner; the original source mesh itself
// must hit, not collision or a hypothetical rectangle.
const ray=new T.Raycaster();let rays=0;for(const x of [-13,-7.9])for(const y of [.25,1.8])for(const z of [-.25,.25])for(const X of [11.65,13.7])for(const Y of [-.03,1.65])for(const Z of [-2.62,-.8]){
 const o=new T.Vector3(x,y,z),d=new T.Vector3(X,Y,Z).sub(o);ray.set(o,d.clone().normalize());ray.far=d.length();assert(ray.intersectObject(door,false).length,'actual source slab ray');rays++;}
console.log(JSON.stringify({exact,eligible,fallback,rays,medianOldMs:med(old),medianNewMs:med(next),scannedBefore:scannedOld.reduce((a,b)=>a+b,0),scannedAfter:scannedNext.reduce((a,b)=>a+b,0)}));
