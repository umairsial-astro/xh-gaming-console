import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraBridgeConsole,updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {drawTrajectory,flightPlan} from '../src/flight-plan-v166.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');

test('physical chart uses original source coordinates, stronger grid/strokes only; ordinary navigation chart unchanged',()=>{
 const ctx=()=>{const c={canvas:{width:480,height:90},calls:[],strokes:[],save(){},restore(){},clearRect(){},beginPath(){},moveTo(...v){this.calls.push(v)},lineTo(...v){this.calls.push(v)},arc(...v){this.calls.push(v)},setLineDash(v){this.calls.push(v)},fill(){},stroke(){this.strokes.push([this.strokeStyle,this.lineWidth])}};return c};
 const plan={track:[[0,0,0],[8,1,0]],position:[8,1,0],via:[11,3,0],end:[25,1,0]},original=structuredClone(plan),a=ctx(),b=ctx();
 drawTrajectory(a,plan);drawTrajectory(b,plan,{physicalDisplay:true});
 assert.deepEqual(a.calls,b.calls);assert.deepEqual(plan,original);
 assert.deepEqual(a.strokes,[['#29435a',1],['#77d6ff',1.944],['#ffdb7b',1.944],['#ffdb7b',1.944]]);
 assert.deepEqual(b.strokes,[['#39566b',2.5],['#77d6ff',3],['#ffdb7b',3],['#ffdb7b',3]]);
});

test('actual loaded bridge MAIN canvas and physical source plane preserve depth and reduce missing grid samples at low compatibility resolutions',async()=>{
 const doc=globalThis.document;globalThis.document={createElement:()=>{const c=createCanvas(1,1);Object.defineProperty(c,'data',{value:undefined});return c;}};
 try{
  const rec=await loadAstraBridgeConsole({fetchImpl:fetchLocal}),deck={userData:{bridgeConsole:rec}};
  const m=initializeAstraStart({...makeMission('2026-12-27T18:12:52.417Z'),pendingAstraStart:true}),f=stationFlight(m),body=BODIES.find(b=>b.id==='mars');
  const state=JSON.stringify(m);assert(updateAstraBridgeConsole(deck,m));assert.equal(JSON.stringify(m),state);
  const main=rec.screens.MAIN,ctx=main.ctx,source=ctx.getImageData(0,0,512,256),plan=flightPlan(f,body,gameBodyCenter(f,body.id)),oldPlot=createCanvas(480,90);
  drawTrajectory(oldPlot.getContext('2d'),plan);
  const old=createCanvas(512,256),oldCtx=old.getContext('2d');oldCtx.putImageData(source,0,0);oldCtx.fillStyle='#151719';oldCtx.fillRect(16,70,480,90);oldCtx.drawImage(oldPlot,16,70);
  // Real mounted geometry and transform from Astra's authored GLB; camera only.
  const scene=new T.Scene();scene.add(rec.root);scene.updateMatrixWorld(true);
  const mesh=main.mesh,p=mesh.getWorldPosition(new T.Vector3()),q=mesh.getWorldQuaternion(new T.Quaternion()),normal=new T.Vector3(0,0,1).applyQuaternion(q),up=new T.Vector3(0,1,0).applyQuaternion(q);
  const counts=[];
  const render=(W,H,oldVersion,shift)=>{
   ctx.putImageData(oldVersion?oldCtx.getImageData(0,0,512,256):source,0,0);main.map.needsUpdate=true;
   const cam=new T.PerspectiveCamera(36,W/H,.001,100);cam.position.copy(p).addScaledVector(normal,.405/(Math.tan(Math.PI/10)*1.0)).addScaledVector(up,shift);cam.up.copy(up);cam.lookAt(p.clone().addScaledVector(up,shift));scene.add(cam);scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
   const canvas=createCanvas(W,H),cx=canvas.getContext('2d'),im=cx.getImageData(0,0,W,H),raster=new SoftwareRaster(),stats=raster.draw(scene,cam,im,W,H);cx.putImageData(im,0,0);assert(stats.visible>2);
   // Check only real grid line positions outside the center mark, so route
   // colors/coordinates do not inflate the count. Project source UVs into image.
   let n=0,total=0;
   for(const yy of [92.5,115,137.5])for(let x=34;x<180;x+=2){
    if([76,136].some(v=>Math.abs(v-x)<3))continue;
    const v=new T.Vector3((x/512-.5)*.91,(.5-yy/256)*.405,0).applyMatrix4(mesh.matrixWorld).project(cam),px=Math.floor((v.x+1)*W/2),py=Math.floor((1-v.y)*H/2);let blue=false;
    for(let k=-1;k<=1;k++){const i=((py+k)*W+px)*4;if(im.data[i+2]-im.data[i]>24)blue=true;}
    total++;if(blue)n++;
   }
   scene.remove(cam);
   if(process.env.WTS_CHART_QA_DIR&&W===480&&shift===0)writeFileSync(process.env.WTS_CHART_QA_DIR+'/bridge-chart-'+(oldVersion?'before':'after')+'.png',canvas.toBuffer('image/png'));
   return {n,total,depth:raster.buffer.depth.slice(),receivers:raster.buffer.receivers.slice(),fragments:stats.fragments};
  };
  for(const [W,H] of [[480,330],[576,396],[624,429]])for(const shift of [0,.0006,.0012]){
   const a=render(W,H,true,shift),b=render(W,H,false,shift);
   assert.deepEqual(b.depth,a.depth);assert.deepEqual(b.receivers,a.receivers);assert.equal(b.fragments,a.fragments);
   counts.push([W,shift,a.n,b.n,a.total]);assert(b.n>=a.n,'physical line coverage must not regress');assert.equal(b.n,b.total,'all three grid rows retained at each sampled physical projection');
  }
  assert(counts.some(([, ,a,b])=>b>a),'at least one real projection improves grid coverage');
  console.log('actual projected source grid samples before/after/total',counts);
 }finally{globalThis.document=doc;}
});
