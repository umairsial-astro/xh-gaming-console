import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../vendor/three/three.module.min.js';import {fetchLocal} from './node-gltf-shim.mjs';import {JUPITER_GUIDE,loadJupiterGuideGlobe,disposeGuideNativeGlobe} from '../src/field-guide-jupiter-v174.mjs';import {SoftwareRaster,sampleMaterialMap} from '../src/software-raster-material-v117.mjs';globalThis.fetch=fetchLocal;
function view(model,W,H,full=false){const scene=new T.Scene();scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.48,.77,.57).normalize();scene.add(model);const camera=new T.PerspectiveCamera(38,W/H,.01,300),box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),radius=Math.max(.01,full?Math.max(size.x,size.y,size.z)/2:2.0),fit=Math.min(T.MathUtils.degToRad(19),Math.atan(Math.tan(T.MathUtils.degToRad(19))*W/H)),d=radius/Math.sin(fit)*1.1,yaw=-.73,pitch=full?.43:-.14;camera.near=Math.max(.001,radius*.005);camera.far=Math.max(30,d*6,radius*25);camera.updateProjectionMatrix();camera.position.set(center.x+d*Math.sin(yaw)*Math.cos(pitch),center.y+d*Math.sin(pitch),center.z+d*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(center);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const image={data:new Uint8ClampedArray(W*H*4)};return{scene,camera,image};}
test('Native Jupiter guide model eventually loads, actual legacy CPU raster north-up on desktop and mobile, owner disposal',async()=>{const guide=await loadJupiterGuideGlobe();assert.equal(JUPITER_GUIDE.id,'jupiter-cassini');assert.equal(guide.userData.guideOwnedNativeGlobe,true);const r=guide.children[0],m=r.getObjectByName('Jupiter_Cloud_Deck');assert(m.material.map.userData.sourceTopUV);assert.equal(m.material.map.flipY,false);const rings=[];guide.traverse(o=>{if(o.name.startsWith('Jupiter_Ring_'))rings.push(o);});assert.equal(rings.length,5);const raster=new SoftwareRaster(),tex=raster.texture(m.material.map);assert(tex.sourceTopUV&&tex.levelViews.every(l=>l.sourceTopUV));const GRSa=sampleMaterialMap(tex,.365,.62,0),GRSb=tex.data[(Math.floor(.62*tex.height)*tex.width+Math.floor(.365*tex.width))*4]/255;assert.equal(GRSa,GRSb);let info=[];for(const [name,W,H,full] of [['desktop',760,480,false],['mobile',350,420,false],['full-rings',760,480,true]]){const {scene,camera,image}=view(guide,W,H,full),stats=raster.draw(scene,camera,image,W,H);assert(stats.visible>100&&stats.fragments>1000,JSON.stringify(stats));let nonzero=0;for(let i=0;i<image.data.length;i+=4)if(image.data[i]||image.data[i+1]||image.data[i+2])nonzero++;assert(nonzero>1000);info.push({name,W,H,stats,nonzero});guide.removeFromParent();}console.log(JSON.stringify(info));const old=r.children[0];assert(disposeGuideNativeGlobe(guide));assert.equal(guide.children[0].children.length,0);assert(!disposeGuideNativeGlobe(new T.Group()));});
test('CPU top-UV opt-in does not touch previous unmarked sampling, including mip',()=>{const raster=new SoftwareRaster(),t=new T.DataTexture(Uint8Array.from([255,0,0,255,0,0,255,255]),1,2);let m=raster.texture(t);assert(!m.sourceTopUV);assert.equal(sampleMaterialMap(m,.5,0,0),0);assert.equal(sampleMaterialMap(m,.5,1,0),1);const n=new T.DataTexture(Uint8Array.from([255,0,0,255,0,0,255,255]),1,2);n.userData.sourceTopUV=true;m=raster.texture(n);assert.equal(sampleMaterialMap(m,.5,0,0),1);assert.equal(sampleMaterialMap(m,.5,1,0),0);});
test('Faint source rings retain alpha over the transparent library canvas, not opaque black footprint',async()=>{
 const guide=await loadJupiterGuideGlobe();
 try{
  const rings=[];guide.traverse(o=>{if(o.name.startsWith('Jupiter_Ring_'))rings.push(o);});
  const W=760,H=480,{scene,camera,image}=view(guide,W,H,true),raster=new SoftwareRaster();
  for(const ring of rings)ring.visible=false;
  raster.draw(scene,camera,image,W,H);const globeOnly=image.data.slice();
  for(const ring of rings)ring.visible=true;
  image.data.fill(0);raster.draw(scene,camera,image,W,H);
  let faint=0,opaqueRing=0,globeOpaque=0,maxAlpha=0;
  for(let i=0;i<image.data.length;i+=4){
   const a=image.data[i+3],b=globeOnly[i+3];
   if(b===0&&a>0){faint++;maxAlpha=Math.max(maxAlpha,a);if(a===255)opaqueRing++;}
   if(b===255&&a===255)globeOpaque++;
  }
  assert(faint>10000,{faint,maxAlpha});assert.equal(opaqueRing,0);assert(maxAlpha<=20,maxAlpha);assert(globeOpaque>1000);
  // Ring pixels on an opaque backdrop must retain the same old source-over
  // path and the underlying canvas remains opaque.
  image.data.fill(70);for(let i=3;i<image.data.length;i+=4)image.data[i]=255;
  raster.draw(scene,camera,image,W,H);assert(image.data.every((v,i)=>i%4!==3||v===255));
  console.log({faintRingPixels:faint,maxAlpha,opaqueRingPixels:opaqueRing,opaqueGlobePixels:globeOpaque});
 }finally{disposeGuideNativeGlobe(guide);}
});
