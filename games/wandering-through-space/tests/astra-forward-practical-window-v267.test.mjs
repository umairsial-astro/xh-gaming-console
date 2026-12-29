import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {updateAstraNativeFixtures} from '../src/astra-station-lighting-v225.mjs';

const W=480,H=330;
const changedRGB=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;return count;};

// Actual production exterior clone and its shared original window/practical source.
// These are software raster checks in two source tiers, not physical GPU benchmarks.
for(const software of [true,false])test((software?'Low':'High')+' source window shows actual practicals and emergency recovery from outside',async()=>{
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','transit','dock']});
 const cam=new T.PerspectiveCamera(45,W/H,.00005,100);
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true}),rec=createAstraPilotVisual({_carrierView:{deck},software,camera:cam});
 try{
  showPilotSections(rec,true);
  const shell=rec.groups.find(g=>g.id==='shell')?.o,front=rec.groups.find(g=>g.id==='front-viewport')?.o,practical=rec.groups.find(g=>g.id==='front-practicals')?.o;
  const source=deck.userData.astra.loaded.get('control');
  const ice=source.children.find(o=>o.isMesh&&o.material?.name==='Ice'),viewport=source.children.find(o=>o.isMesh&&o.material?.name==='Viewport');
  assert(shell&&front&&practical&&ice&&viewport);
  assert.equal(practical.material,ice.material);assert.equal(practical.geometry,ice.geometry);assert.equal(front.material,viewport.material);
  practical.updateMatrix();const geometry=[ice.geometry,viewport.geometry,front.geometry],pose=practical.matrix.clone();
  const scene=new T.Scene();scene.background=new T.Color(0);scene.add(rec.root);scene.userData.sky={day:1};scene.userData.sunDirection=new T.Vector3(.7,1,-.4).normalize();scene.add(new T.HemisphereLight(0xffffff,0x333333,.7));
  const draw=()=>{scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,cam,{data:a,width:W,height:H},W,H);return a;};
  for(const [label,p,look,minLit,minEmergency] of [['front',[.024,.0015,0],[.016,.0015,0],100,100],['quarter',[.027,.004,.006],[.015,.002,0],30,30],['full',[.08,.014,.02],[0,0,0],1,1]]){
   cam.position.set(...p);cam.lookAt(...look);
   m.player.oxygenPercent=100;const before=JSON.stringify(m);assert.equal(updateAstraNativeFixtures(deck,m).mode,'normal');
   practical.visible=true;const lit=draw();practical.visible=false;const unlit=draw();practical.visible=true;
   assert.equal(JSON.stringify(m),before);m.player.oxygenPercent=0;const depleted=JSON.stringify(m);assert.equal(updateAstraNativeFixtures(deck,m).mode,'emergency');const emergency=draw();assert.equal(JSON.stringify(m),depleted);
   m.player.oxygenPercent=100;assert.equal(updateAstraNativeFixtures(deck,m).mode,'normal');const restored=draw();
   assert(changedRGB(lit,unlit)>=minLit,label+': actual visible source practical pixels missing');
   assert(changedRGB(lit,emergency)>=minEmergency,label+': actual warning color not visible');
   assert.deepEqual(lit,restored,label+': exact normal recovery');assert.equal(JSON.stringify(m),before);
   console.log(software?'low':'high',label,changedRGB(lit,unlit),changedRGB(lit,emergency),'normal restoration exact');
  }
  assert.deepEqual([ice.geometry,viewport.geometry,front.geometry],geometry);assert.deepEqual(practical.matrix.elements,pose.elements);
  assert(practical.parent===rec.root);showPilotSections(rec,false);assert(!practical.parent&&!front.parent);showPilotSections(rec,true);assert(practical.parent===rec.root&&front.parent===rec.root);
 }finally{releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(deck);}
});
