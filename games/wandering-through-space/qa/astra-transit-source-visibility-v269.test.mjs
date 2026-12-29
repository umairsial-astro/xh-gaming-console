// Source-demand guard: a forward-looking cold bridge is not proof that the
// original transit can be skipped. Retain the actual rear pressure-wall art.
// Native low/high source software raster only; no claims about GPU or devices.
import './node-gltf-shim.mjs';
import {fetchLocal} from './node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,setAstraDoor,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {bindPassage} from '../src/bridge-passage-v166.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {shortenCarrierCamera} from '../src/carrier-art-dock-clearance-v141.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {STANCES} from '../src/stance-v096.mjs';

const W=320,H=220;
const direction=(yaw,pitch)=>new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
function diff(a,b){let rgb=0,depth=0;for(let i=0;i<a.a.length;i+=4)if(a.a[i]!==b.a[i]||a.a[i+1]!==b.a[i+1]||a.a[i+2]!==b.a[i+2])rgb++;for(let i=0;i<a.depth.length;i++)if(a.depth[i]!==b.depth[i])depth++;return {rgb,depth};}

for(const software of [true,false])test((software?'Low':'High')+' original transit is already visible from a legal closed bridge eye; retain source at startup',async()=>{
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,hallSourceDetail:!software,deferCrewRooms:software});
 try{
  const scene=new T.Scene();scene.add(deck);scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.4,1,.45).normalize();scene.add(new T.AmbientLight(0xdfe5e8,.68));
  const m=initializeAstraStart({...makeMission(),pendingAstraStart:true}),w={m,_carrierView:{deck}};bindPassage(w);assert(w.ensureCrewPassage());
  const transit=deck.userData.astra.loaded.get('transit');assert(transit?.parent===deck&&transit.userData.crewDoorCut===true,'default source loader and exact crew passage cut retained');
  const boxes=astraCollisionBoxes(deck),cam=new T.PerspectiveCamera(69,W/H,.045,700),r1=new SoftwareRaster(),r2=new SoftwareRaster();
  const draw=r=>{scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=new Uint8ClampedArray(W*H*4);r.draw(scene,cam,{data:a,width:W,height:H},W,H);return {a,depth:r.buffer.depth.slice()};};
  function pair(x,z,yaw,tpp=false){
   assert(canWalkCarrier(m.carrierVisit,x,z),'legal original bridge pose');
   const p=STANCES.stand,d=direction(yaw,0);let reach=tpp?3.1:0;transit.visible=true;
   if(tpp)for(let s=.2;s<=3.1;s+=.2){if(!canWalkCarrier(m.carrierVisit,x-d.x*s,z-d.z*s)){reach=Math.max(0,s-.25);break;}}
   if(tpp&&reach>=1.25){const anchor=new T.Vector3(x,p.centreM,z),desired=new T.Vector3(x-d.x*reach,Math.min(2.03,p.centreM+1.32),z-d.z*reach);const clipped=shortenCarrierCamera([deck],anchor,desired,.31);reach=Math.min(reach,Math.hypot(clipped.x-x,clipped.z-z));if(reach>=1.25){cam.position.copy(clipped);cam.lookAt(x,p.centreM,z);}}
   if(reach<1.25){cam.position.set(x,p.eyeM,z);cam.lookAt(cam.position.clone().add(d));}
   const a=draw(r1);transit.visible=false;const b=draw(r2);transit.visible=true;return diff(a,b);
  }
  const forward=pair(11.2,-1.73,-Math.PI/2),aft=pair(11.2,-1.73,Math.PI/2),lateral=pair(7.85,-1.73,Math.PI/2),tpp=pair(7.85,-1.73,Math.PI/2,true);
  assert.deepEqual(forward,{rgb:0,depth:0},'forward-only sample is not a sufficient visibility proof');
  for(const r of [aft,lateral,tpp])assert(r.rgb>1000&&r.depth>1000,'omitting transit would erase visible original pressure-wall art');
  m.carrierVisit.doors.Hatch_3=true;m.carrierVisit.doorProgress.Hatch_3=1;setAstraDoor(deck,'Hatch_3',1);
  const opened=pair(8.1,0,Math.PI/2),inside=pair(5.8,0,Math.PI/2);
  assert(opened.rgb>1000&&inside.rgb>1000);assert.deepEqual(boxes.filter(x=>x.id!=='Hatch_3'),astraCollisionBoxes(deck).filter(x=>x.id!=='Hatch_3'));
  console.log(software?'low':'high','original source transit pixel/depth proof',JSON.stringify({forward,aft,lateral,tpp,opened,inside}));
 }finally{disposeAstraCarrierDeck(deck);}
});
