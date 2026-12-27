import {readFile} from 'node:fs/promises';import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster as After,DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';import {markStationExteriorMetal} from '../src/station-design-v168.mjs';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';import {loadAstraBridgeConsole,updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';import {makeMission} from '../src/state-mars-v119.mjs';
// Standalone native QA only. No production API/test hook, browser injection,
// parallel baseline source file or external requests. The generic module is
// an in-process copy of the exact current source, with just frame dispatch
// pointed at its unchanged generic method. Import URLs are resolved relative
// to this checkout so the fixture works in any directory.
const moduleURL=new URL('../src/software-raster-source-occlusion-v149.mjs',import.meta.url);
const actual=await readFile(moduleURL,'utf8'),dispatch='const rasterTriangle=(buf.depthTilesEnabled?buf.cabinTriangle:buf.triangle).bind(buf);';assert(actual.includes(dispatch));
const oracle=actual.replace(dispatch,'const rasterTriangle=buf.triangle.bind(buf);').replace(/from '([^']+)'/g,(_,s)=>"from '"+new URL(s,moduleURL).href+"'");
const {SoftwareRaster:Before,DepthBuffer:Generic}=await import('data:text/javascript;base64,'+Buffer.from(oracle).toString('base64'));
assert.equal(DepthBuffer.prototype.triangle.toString(),Generic.prototype.triangle.toString());
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp');
globalThis.self=globalThis;globalThis.createImageBitmap=async(blob)=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return{data:new Uint8Array(data),width:info.width,height:info.height,close(){}};};
globalThis.ProgressEvent=class{constructor(n,v){Object.assign(this,v);this.type=n;}};
const originalFetch=globalThis.fetch;globalThis.fetch=async(url,opts)=>{const u=String(url);if(u.startsWith('file:'))return new Response(readFileSync(fileURLToPath(u)),{status:200});if(u.startsWith('data:')||u.startsWith('blob:'))return originalFetch(url,opts);throw Error('Native benchmark uses only local source fixtures: '+u);};
function sourceCanvas(w=1,h=1){const c=createCanvas(w,h);Object.defineProperty(c,'data',{value:undefined});const g=c.getContext('2d'),native=g.getContextAttributes.bind(g);g.getContextAttributes=()=>({...native(),colorSpace:'srgb'});return c;}
globalThis.document={createElement:()=>sourceCanvas()};
const fetchImpl=async url=>{const b=await readFile(new URL(url));return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
const scene=new T.Scene();
for(const f of ['station-shell-low.glb','station-interior-detail.glb']){const b=await readFile(new URL('../assets/station-v168/'+f,import.meta.url));const model=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;markStationExteriorMetal(model);scene.add(model);}
const deck=await loadAstraCarrierDeck({software:true,sections:['control','transit','crew','Hatch_2','Hatch_3'],dockedCraft:null});scene.add(deck);
const consoleRec=await loadAstraBridgeConsole({fetchImpl});deck.add(consoleRec.root);const bridge={userData:{bridgeConsole:consoleRec}},mission=makeMission('2026-12-27T00:00:00Z');updateAstraBridgeConsole(bridge,mission);
const W=480,H=330,cam=new T.PerspectiveCamera(69,W/H,.045,700);scene.userData.sunDirection=new T.Vector3(-.2,1,.4).normalize();
const views=[['cockpit',[11.2,1.64,-1.73],[18,1.64,-1.73],true],['transit',[-6.5,1.64,.1],[-14,1.64,.1],true],['crew',[-9.6,1.64,0],[-9.26,.45,-1.72],true],['garage',[-42,1.8,9.2],[-48,1.4,9.2],true],['exterior',[65,30,55],[0,0,0],false]];
const med=x=>x.slice().sort((a,b)=>a-b)[Math.floor(x.length/2)],pct=(x,p)=>x.slice().sort((a,b)=>a-b)[Math.floor(x.length*p)];const sums=[];
for(const [label,p,q,interior]of views)for(const moving of [false,true]){
 const before=new Before(),after=new After(),a={data:new Uint8ClampedArray(W*H*4)},b={data:new Uint8ClampedArray(W*H*4)},aa=[],bb=[];scene.userData.interiorActive=interior;
 function run(r,img){img.data.fill(0);const state=JSON.stringify(mission),begin=performance.now(),stats=r.draw(scene,cam,img,W,H);const ms=performance.now()-begin;assert.equal(JSON.stringify(mission),state);return {ms,stats};}
 let stat;
 for(let i=0;i<30;i++){
  cam.position.fromArray(p);if(moving)cam.position.x+=.018*Math.sin(i*.7);cam.lookAt(...q);cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  if(i%7===0){mission.player.healthPercent=100-i;updateAstraBridgeConsole(bridge,mission);}
  let x,y;if(i%2){y=run(after,b);x=run(before,a);}else{x=run(before,a);y=run(after,b);}
  assert.deepEqual(a.data,b.data,label+' pixels '+i);assert.deepEqual(before.buffer.depth,after.buffer.depth,label+' depth '+i);assert.deepEqual(before.buffer.receivers,after.buffer.receivers,label+' receiver '+i);assert.deepEqual(x.stats,y.stats,label+' stats '+i);stat=x.stats;
  if(i>=6){aa.push(x.ms);bb.push(y.ms);}
 }
 const result={label,moving,msBefore:med(aa),msAfter:med(bb),p90Before:pct(aa,.9),p90After:pct(bb,.9),...stat};console.log(JSON.stringify(result));sums.push(result);
}
console.log('source parity',sums.length*30,'frames, all exact byte/depth/receivers/counters');
