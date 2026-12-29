import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera,frameAstraSternVisual} from '../src/astra-stern-visual-v154.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';

for(const software of [true,false])test((software?'low':'high')+' manual visual inspection fits original visible art and existing light cards throughout transitions',async()=>{
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
 const W=560,H=360,cam=new T.PerspectiveCamera(62,W/H,.00005,18000),rec=createAstraPilotVisual({_carrierView:{deck},software,camera:cam}),root=rec.root;
 const scene=new T.Scene();scene.background=new T.Color(0);scene.add(root);scene.userData.sky={day:1};scene.userData.sunDirection=new T.Vector3(.7,1,-.4).normalize();scene.add(new T.HemisphereLight(0xffffff,0x333333,.7));
 try{
  showPilotSections(rec,true);const quality=software?'low':'high',state={distance:null,dt:1/60},az=0,el=.2,p=new T.Vector3();let maxClip=0,maxStep=0,checked=0;
  const original=root.getObjectByName('XH_Supplied_Hull_White_Metal');
  const check=()=>{cam.updateProjectionMatrix();cam.updateMatrixWorld(true);root.updateMatrixWorld(true);
   function visit(o){if(!o.visible||o===original)return;if(o.isMesh&&o.geometry){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;if(b&&!b.isEmpty())for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){p.set(x,y,z).applyMatrix4(o.matrixWorld).project(cam);assert(Number.isFinite(p.x+p.y+p.z));assert(p.z>=-1.00001&&p.z<=1.00001);maxClip=Math.max(maxClip,Math.abs(p.x),Math.abs(p.y));assert(Math.abs(p.x)<.90001&&Math.abs(p.y)<.90001,o.name+' clipped '+p.toArray());checked++;}}
    for(const c of o.children)visit(c);
   }visit(root);
  };
  const draw=()=>{scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const a=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,cam,{data:a,width:W,height:H},W,H);let n=0;for(let i=0;i<a.length;i+=4)if(a[i]||a[i+1]||a[i+2])n++;return n;};
  const full=frameAstraExteriorCamera(root,cam,az,el,quality),oldPixels=draw();
  assert.equal(frameAstraExteriorCamera(root,cam,az,el,quality,state),full,'first inspection frame preserves original distance');check();
  let last=full;const frame=(a=az,e=el,checkStep=true)=>{const d=frameAstraExteriorCamera(root,cam,a,e,quality,state);if(checkStep){const step=Math.abs(d-last)/last;maxStep=Math.max(maxStep,step);assert(step<.05,'abrupt fixed-angle radial jump '+step);}last=d;check();return d;};
  for(let i=0;i<180;i++)frame();const idle=last,newPixels=draw();assert(idle<full*.8);assert(newPixels>oldPixels*1.7);assert(rec.stern.group.visible===false);
  // Test only the existing fictional visual-card presentation and its
  // original easing. No change to game motion or physical calculations.
  const visual={active:true,energyPercent:100,boost:true};let largest=0;
  for(let i=0;i<100;i++){frameAstraSternVisual(rec.stern,visual,{jump:true},1/60,i*16.67);frame();largest=Math.max(largest,last);}
  assert(rec.stern.group.visible&&rec.stern.power>.99);assert(largest>idle);
  for(let i=0;i<180;i++){frameAstraSternVisual(rec.stern,{...visual,boost:false},{},1/60,i*16.67);frame();}
  assert(!rec.stern.group.visible);assert(last<largest);assert(last>idle*.999);
  // Interrupted motion and rapid user angle/resolution changes always fit.
  for(const aspect of [844/390,390/844,667/375,1.5]){cam.aspect=aspect;for(let i=0;i<24;i++){frameAstraSternVisual(rec.stern,{...visual,boost:i%2===0},{jump:i%2===0},1/60,i*16.7);frame(-2.8+i*.24,-.95+(i%8)*.25,false);}}
  // Same-mission resume reuses transient radius without applying an inward
  // animation on its first frame. A larger actual envelope still wins.
  const resume={distance:last,dt:1/60,resume:true};const a=-2.8+23*.24,e=-.95+(23%8)*.25;assert.equal(frameAstraExteriorCamera(root,cam,a,e,quality,resume),last);check();
  const legacy=frameAstraExteriorCamera(root,cam,a,e,quality);assert.equal(frameAstraExteriorCamera(root,cam,a,e,quality),legacy);
  console.log(software?'low':'high','idle radius',full.toFixed(6),'→',idle.toFixed(6),'native pixels',oldPixels,'→',newPixels,'max fixed-angle relative step',maxStep.toFixed(5),'projection samples',checked,'max projected',maxClip.toFixed(5));
 }finally{releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(deck);}
});
