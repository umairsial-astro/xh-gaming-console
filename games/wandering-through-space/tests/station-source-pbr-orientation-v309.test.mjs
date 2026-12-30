import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
import {SoftwareRaster,sampleMaterialMap} from '../src/software-raster-source-occlusion-v149.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';
import {sourceArt} from './source-shell-v275.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const load=async url=>{const {data,info}=await sharp(await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
function tex(data,top){const m=new T.DataTexture(Uint8Array.from(data),1,data.length/4,T.RGBAFormat);m.userData.sourceTopUV=top;m.needsUpdate=true;return m;}
const normalRows=[245,128,220,255,128,245,220,255,20,128,220,255,128,20,220,255];
const reverseRows=a=>Array.from({length:a.length/4},(_,i)=>a.slice(a.length-4-i*4,a.length-i*4)).flat();
test('actual active raster honors marked source top UV and retains unmarked legacy orientation',()=>{
 const r=new SoftwareRaster(), top=r.texture(tex(normalRows,true)), old=r.texture(tex(normalRows,false));
 for(const [v,row]of [[.125,0],[.375,1],[.625,2],[.875,3]])for(const channel of [0,1,2]){
  assert.equal(sampleMaterialMap(top,.5,v,channel),normalRows[row*4+channel]/255);
  assert.equal(sampleMaterialMap(old,.5,v,channel),normalRows[(3-row)*4+channel]/255);
 }
 const scene=new T.Scene(),g=new T.PlaneGeometry(1.6,1.6,2,2);
 // Interior points avoid edge-repeat ambiguity; normals must use the exact same
 // source row as diffuse/roughness, without changing UVs or mesh geometry.
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,.125+.5*uv.getY(i));
 const a=new T.MeshStandardMaterial({color:0xbebebe,roughness:.6,metalness:.35,normalMap:tex(normalRows,true),normalScale:new T.Vector2(.8,.8)}),o=new T.Mesh(g,a);scene.add(o);scene.userData.sunDirection=new T.Vector3(.5,.6,1).normalize();scene.userData.sky={day:1};
 const cam=new T.PerspectiveCamera(55,1,.01,50);cam.position.set(0,0,3);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const draw=map=>{a.normalMap=map;a.needsUpdate=true;const image={data:new Uint8ClampedArray(96*96*4)};const stats=r.draw(scene,cam,image,96,96);return{a:image.data,depth:r.buffer.depth.slice(),stats};};
 const mark=draw(a.normalMap),reference=draw(tex(reverseRows(normalRows),false)),wrong=draw(tex(normalRows,false));
 assert.deepEqual(mark.depth,reference.depth);assert.deepEqual(mark.stats,reference.stats);assert.equal(Buffer.compare(Buffer.from(mark.a),Buffer.from(reference.a)),0,'explicit source-row normal sampling equals the vertically converted legacy reference');assert.notEqual(Buffer.compare(Buffer.from(mark.a),Buffer.from(wrong.a)),0);
 g.dispose();a.dispose();
});
test('actual assembled high Astra source metal channels affect the selected body without geometry, owner or unrelated pixel changes',async()=>{
 const d=await loadAstraCarrierDeck({software:false,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});
 const h=d.userData.stationV168.hull;await sourceArt(h,load);assert(await requestBodyPBR(d,{load}));
 const mats=new Set(),geometry=[];h.traverse(o=>{if(o.isMesh){geometry.push([o,o.geometry,o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index]);if(o.material.userData.stationBodyPBRV275&&o.material.userData.stationExteriorMetal)mats.add(o.material);}});
 assert.equal(mats.size,4); // Includes marked graphite; all original authored metal response maps retained.
 const maps=new Map([...mats].map(m=>[m,[m.roughnessMap,m.metalnessMap,m.color.clone()]]));
 for(const [m,[rough,metal]]of maps){assert(rough&&metal&&rough===metal&&rough.userData.sourceTopUV);assert.equal(m.roughness,1);assert.equal(m.metalness,1);}
 const boxes=astraCollisionBoxes(d),cam=new T.PerspectiveCamera(62,480/330,.00005,18000);
 const rec=createAstraPilotVisual({_carrierView:{deck:d},software:false,camera:cam});assert(rec);showPilotSections(rec,true);const scene=rec.space.scene;scene.add(cam);
 const r=new SoftwareRaster(),views=[[1.5,.12,[.5,1,.7]],[.8,.35,[.4,1,.65]],[2.1,.32,[.6,1,.3]],[-1.9,.40,[-.6,.7,.1]],[.8,.83,[.7,1,-.4]]];
 const render=([az,el,sun])=>{frameAstraExteriorCamera(rec.root,cam,az,el,'balanced');cam.updateProjectionMatrix();cam.updateMatrixWorld(true);scene.userData.sunDirection=new T.Vector3(...sun).normalize();scene.updateMatrixWorld(true);const a=new Uint8ClampedArray(480*330*4);const stats=r.draw(scene,cam,{data:a},480,330);return{a,depth:r.buffer.depth.slice(),stats};};
 let changed=0;
 for(const view of views){
  for(const [m,[rough,metal,color]]of maps){m.roughnessMap=rough;m.metalnessMap=metal;m.color.copy(color);m.needsUpdate=true;}const actual=render(view);
  for(const m of mats){m.roughnessMap=m.metalnessMap=null;m.needsUpdate=true;}const without=render(view);
  for(const m of mats){m.color.set(0xff0000);m.needsUpdate=true;}const mask=render(view);
  assert.deepEqual(actual.depth,without.depth);assert.deepEqual(actual.depth,mask.depth);assert.deepEqual(actual.stats,without.stats);
  let n=0;for(let i=0;i<actual.a.length;i+=4)if(actual.a[i]!==without.a[i]||actual.a[i+1]!==without.a[i+1]||actual.a[i+2]!==without.a[i+2]){assert(without.a[i]!==mask.a[i]||without.a[i+1]!==mask.a[i+1]||without.a[i+2]!==mask.a[i+2],'only actual selected body material may differ');n++;}
  console.log('source mapped metal pixels',n);changed+=n;
 }
 assert(changed>1000,'original selected packed metal and roughness must not silently be ignored');
 for(const [m,[rough,metal,color]]of maps){m.roughnessMap=rough;m.metalnessMap=metal;m.color.copy(color);m.needsUpdate=true;}
 for(const [o,g,p,n,idx]of geometry){assert.equal(o.geometry,g);assert.equal(g.attributes.position,p);assert.equal(g.attributes.normal,n);assert.equal(g.index,idx);}
 assert.deepEqual(astraCollisionBoxes(d),boxes);releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(d);
});
