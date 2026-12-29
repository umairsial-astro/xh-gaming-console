import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {trimAstraGarageWindow} from '../src/station-garage-window-art-v270.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {updateAstraNativeFixtures,LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
const names=['Garage_White_Panel003','Garage_White_Panel004','Garage_White_Panel005','Garage_White_Panel006'],W=560,H=360;
const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
for(const software of [true,false])test((software?'Low':'High')+' original actual garage glass reveals real lighting without removing original source panels',async()=>{
 const source=await loadModel(new URL('../assets/station-v168/station-interior-detail.glb',import.meta.url).href);
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
 const detail=deck.userData.stationV168.detail,garage=deck.userData.astra.loaded.get('garage'),glass=garage.children.find(o=>o.material?.name==='glass');
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true}),cam=new T.PerspectiveCamera(45,W/H,.00005,100),rec=createAstraPilotVisual({_carrierView:{deck},software,camera:cam});
 try{
  assert(detail.userData.astraGarageWindowTrim);assert(!trimAstraGarageWindow(detail,garage),'idempotent');
  const collision=JSON.stringify(astraCollisionBoxes(deck)),before=JSON.stringify(m),glassGeometry=glass.geometry,glassMat=glass.material;
  deck.updateMatrixWorld(true);const optical=new T.Box3().setFromObject(glass);
  const panels=names.map(n=>detail.getObjectByName(n)),raw=names.map(n=>source.getObjectByName(n));assert(glassMat.transparent);
  for(let j=0;j<panels.length;j++){
   const o=panels[j],r=raw[j],g=o.geometry,p=g.attributes.position;assert.equal(o.material.name,r.material.name);assert.deepEqual(o.position.toArray(),r.position.toArray());assert.notEqual(g,r.geometry);
   for(let i=0;i<g.index.count;i+=3){const y=[0,1,2].map(k=>p.getY(g.index.getX(i+k))+o.position.y);assert(Math.max(...y)<=optical.min.y+1e-6||Math.min(...y)>=optical.max.y-1e-6,'no panel triangle crosses glazing '+JSON.stringify(y));}
   g.computeBoundingBox();r.geometry.computeBoundingBox();assert(g.boundingBox.min.distanceTo(r.geometry.boundingBox.min)<1e-6&&g.boundingBox.max.distanceTo(r.geometry.boundingBox.max)<1e-6);
  }
  for(const name of ['Garage_White_Panel','Garage_White_Panel001','Garage_White_Panel002']){
   const a=detail.getObjectByName(name).geometry,b=source.getObjectByName(name).geometry;assert.deepEqual(a.index.array,b.index.array);assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
  }
  assert.equal(JSON.stringify(astraCollisionBoxes(deck)),collision);assert.equal(JSON.stringify(m),before);assert(!canWalkCarrier(m.carrierVisit,-30,11.5),'existing garage wall still prevents walking out');
  showPilotSections(rec,true);const cg=rec.groups.find(g=>g.id==='garage').o,cs=names.map(n=>cg.getObjectByName(n));assert(cs.every((o,i)=>o.geometry===panels[i].geometry&&o.material===panels[i].material));
  const shell=rec.groups.find(g=>g.id==='shell').o,light=shell.getObjectByName(LIGHT_ART),steady=light.children.map(o=>o.material.color.getHex());
  const scene=new T.Scene();scene.background=new T.Color(0);scene.add(rec.root);scene.userData.sky={day:1};scene.userData.sunDirection=new T.Vector3(.7,1,-.4).normalize();scene.add(new T.HemisphereLight(0xffffff,0x333333,.7));
  cam.position.set(-.030,.0025,.025);cam.lookAt(-.030,.0016,.0115);
  const draw=()=>{scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=new Uint8ClampedArray(W*H*4);const raster=new SoftwareRaster();raster.draw(scene,cam,{data:a,width:W,height:H},W,H);return {a,depth:raster.buffer.depth.slice()};};
  const ray=new T.Raycaster(new T.Vector3(-.030,.00165,.025),new T.Vector3(0,0,-1),.00001,.1);
  const hits=()=>ray.intersectObject(cg,true).filter(h=>h.object.visible&&h.object.material.visible);
  const swap=old=>cs.forEach((o,i)=>{o.geometry=old?raw[i].geometry:panels[i].geometry;});
  assert.equal(updateAstraNativeFixtures(deck,m).mode,'normal');swap(true);const old=draw();assert(hits().some(h=>names.includes(h.object.name)));
  m.player.oxygenPercent=0;updateAstraNativeFixtures(deck,m,{reducedMotion:true});const oldRed=draw();assert.equal(changed(old.a,oldRed.a),0,'original lining masked all actual warning pixels');
  swap(false);assert(!hits().some(h=>names.includes(h.object.name)),'stowed lining no longer masks optical opening');
  const red=draw();assert.equal(updateAstraNativeFixtures(deck,m,{reducedMotion:true}).mode,'emergency');m.player.oxygenPercent=100;assert.equal(updateAstraNativeFixtures(deck,m).mode,'normal');const normal=draw();
  assert(changed(old.a,normal.a)>100);assert(changed(red.a,normal.a)>100);assert.deepEqual(red.depth,normal.depth);
  const f=stationFlight(m);f.phase='Clearance hold';f.clearanceBody='mars';m.elapsedSimulationSeconds=0;assert.equal(updateAstraNativeFixtures(deck,m).mode,'danger');const danger=draw();
  m.elapsedSimulationSeconds=21;assert.equal(updateAstraNativeFixtures(deck,m).mode,'danger');const pulse=draw();assert(changed(danger.a,pulse.a)>10);
  assert.deepEqual(light.children.map(o=>o.material.color.getHex()),steady,'navigation markers and existing exterior strips steady');
  f.phase='Manual station flight';delete f.clearanceBody;assert.equal(updateAstraNativeFixtures(deck,m).mode,'normal');assert.deepEqual(normal.a,draw().a);assert.equal(glass.geometry,glassGeometry);assert.equal(glass.material,glassMat);
  showPilotSections(rec,false);assert(!cg.parent);showPilotSections(rec,true);assert(cg.parent===rec.root);assert.deepEqual(normal.a,draw().a);assert.equal(JSON.stringify(astraCollisionBoxes(deck)),collision);
  console.log(software?'low':'high','actual native garage window normal improved RGB',changed(old.a,normal.a),'emergency visible RGB',changed(red.a,normal.a),'danger/pulse RGB',changed(danger.a,pulse.a),'exact normal restoration');
 }finally{releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(deck);releaseModel(source);}
});
