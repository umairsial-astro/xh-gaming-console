import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {stationFlight,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';import {BODIES} from '../src/cosmos-data-v160.mjs';import {engage,validFlight,heading} from '../src/navigation-flight-v160.mjs';import {advanceCourse} from '../src/astra-terminal-v160.mjs';import {gameBodyCenter,gameCelestialSource} from '../src/game-celestial-reference-v177.mjs';import {authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';import {beginAstraPilot,isAstraPilot} from '../src/astra-pilot-state-v127.mjs';import {createSpaceView} from '../src/space-view-v168.mjs';import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';import {callistoSourceToGame,callistoModelET,CALLISTO_ORIENTATION_SOURCE} from '../src/callisto-orbit-orientation-v262.mjs';import {callistoOuterMapURL} from '../src/callisto-orbital-v262.mjs';import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),W=480,H=330,epoch=Date.parse('2026-12-28T12:00:00Z'),hash=x=>createHash('sha256').update(x).digest('hex'),json=x=>JSON.stringify(x),find=id=>BODIES.find(b=>b.id===id);
function setup(){const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const f=stationFlight(m),w={m,activeAstra:()=>isAstraPilot(m),root:{hidden:false},onNotice(){}};const get=id=>gameBodyCenter(f,id,epoch),far=f.position.slice(),anchor=json(m.spaceTravel),owner=json(m.vehicleControl);assert(engage(f,find('callisto'),get('callisto'),{speed:100000,warp:100000000,mode:'demo'}));let n=0;for(;f.route&&n<20000;n++){advanceCourse(w,{},.05);assert(validFlight(f,find));}assert.equal(f.lock,'callisto');assert.equal(f.phase,'Station keeping');assert.equal(json(m.spaceTravel),anchor);assert.equal(json(m.vehicleControl),owner);assert.equal(gameCelestialSource(f,'callisto').bodySource,'dated-horizons');assert.equal(f.celestialReference.epochMs,epoch);return{m,f,w,get,far,near:f.position.slice(),n};}
function render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const data=new Uint8ClampedArray(W*H*4),r=new SoftwareRaster();r.draw(scene,camera,{data,width:W,height:H},W,H);return {data,depth:r.buffer.depth.slice()};}
const tick=()=>new Promise(r=>setTimeout(r,10)),requests=[],closes=[];const texture=async u=>{requests.push(u);const {data,info}=await sharp(readFileSync(new URL(u))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height);t.flipY=true;t.addEventListener('dispose',()=>closes.push(u));return t;};
function make(a,{software=true,mobile=true,bodyIds=['callisto'],loader=texture,lookup=a.get}={}){const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.045,700),v=createSpaceView({scene,camera,software,mobile,bodyIds,lookup,loadDefaults:false,streamingAssets:true,callistoTextureLoader:loader,fetchImpl:fetchLocal});return{scene,camera,v};}
function aim(c,p,o){c.lookAt(new T.Vector3(...o).sub(new T.Vector3(...p)));c.updateMatrixWorld(true);}
function update(f,p,t=1000,e=epoch,selected='callisto'){return f.v.update({observerKm:p,unixMs:epoch+t,ioEpochMs:e,starVisibility:0,selectedBodyId:selected,assetNowMs:t}).find(s=>s.id==='callisto');}
async function ready(v){for(let i=0;i<200;i++){await tick();if(v.visualSource('callisto').ready)return;}assert.fail('Callisto source not ready '+json(v.streamInventory()));}
const manifest=JSON.parse(readFileSync(new URL('../assets/planetary/callisto/PROVENANCE-callisto-v262.json',import.meta.url)));

// Geographic inspection directions derived independently from the held CSPICE
// matrix, not from runtime orientation code. Unlit render is a test-only
// isolation of the source optical mapping; original game phase is unchanged.
test('actual projected Callisto source landmarks use the published west/east and north axes without flip or longitude offset',async()=>{
 const reference=JSON.parse(readFileSync(new URL('callisto-pck-cspice-v262.json',import.meta.url))).samples.find(s=>s.epochMs===epoch);assert(reference);
 const matrix=new T.Matrix3().set(...reference.matrixRowMajor),old=Date.now;Date.now=()=>epoch;const a=setup(),snapshot=json(a.m),f=make(a),ray=new T.Raycaster(),records=[];
 const R=Math.PI/180,landmarks=[['Valhalla',14.70,-56],['Asgard',32.2,-139.9]],average=(image,u,v,mode)=>{
  if(mode==='mirror')u=1-u;if(mode==='vertical')v=1-v;if(mode==='offset')u=(u+.5)%1;
  const x=Math.floor(u*image.width),y=Math.floor((1-v)*image.height);let sum=0,n=0;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const xx=(x+dx+image.width)%image.width,yy=Math.max(0,Math.min(image.height-1,y+dy));sum+=image.data[(yy*image.width+xx)*4];n++;}return sum/n;
 };
 try{
  for(const [name,lat,lon] of landmarks){
   const direction=new T.Vector3(Math.cos(lat*R)*Math.cos(lon*R),Math.sin(lat*R),-Math.cos(lat*R)*Math.sin(lon*R)).applyMatrix3(matrix).normalize(),centre=new T.Vector3(...a.get('callisto')),observer=centre.clone().addScaledVector(direction,9159.14).toArray();
   aim(f.camera,observer,centre.toArray());update(f,observer,1000+records.length*100);await ready(f.v);update(f,observer,1001+records.length*100);
   const group=f.scene.getObjectByName('Callisto / CPU orbital view'),globe=group.userData.globe;assert(group.visible);assert(globe.material.map);f.scene.updateMatrixWorld(true);f.camera.updateMatrixWorld(true);
   ray.setFromCamera(new T.Vector2(0,0),f.camera);const centreHit=ray.intersectObject(globe,false)[0];assert(centreHit?.uv);
   const uv=centreHit.uv.toArray(),expected=[(lon+180)/360,(lat+90)/180];assert(Math.abs(uv[0]-expected[0])<.0025&&Math.abs(uv[1]-expected[1])<.0025,'actual globe centre projects named source coordinates: '+JSON.stringify({name,uv,expected}));
   const image=globe.material.map.image,original=globe.material.vertexColors;globe.material.vertexColors=false;const native=render(f.scene,f.camera);globe.material.vertexColors=original;
   const errors={correct:0,mirror:0,vertical:0,offset:0};let samples=0;
   for(let py=H/2-30;py<=H/2+30;py+=5)for(let px=W/2-30;px<=W/2+30;px+=5){
    ray.setFromCamera(new T.Vector2((px+.5)/W*2-1,1-(py+.5)/H*2),f.camera);const h=ray.intersectObject(globe,false)[0];if(!h?.uv)continue;
    const actual=native.data[(py*W+px)*4];for(const k of Object.keys(errors))errors[k]+=Math.abs(actual-average(image,h.uv.x,h.uv.y,k));samples++;
   }
   for(const k of Object.keys(errors))errors[k]/=samples;assert(samples>100);assert(errors.correct<errors.mirror*.80&&errors.correct<errors.vertical*.80&&errors.correct<errors.offset*.80,'actual source projection must agree with correct source coordinates rather than mirrored/offset: '+JSON.stringify({name,errors}));
   records.push({name,uv,expected,samples,meanAbsError:errors});
  }
  assert.equal(json(a.m),snapshot);console.log('actual native Callisto projected geographic landmarks with independent held CSPICE pose',JSON.stringify(records));
 }finally{f.v.dispose();Date.now=old;}
});
