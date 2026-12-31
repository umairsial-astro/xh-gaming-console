import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera,frameAstraSternVisual,resetAstraSternVisual} from '../src/astra-stern-visual-v154.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {sourceArt} from './source-shell-v275.mjs';import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';
const sharp=createRequire(import.meta.url)('sharp'),load=async url=>{const {data,info}=await sharp(await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
const rgbDelta=(a,b)=>{let count=0,sum=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>3)count++;sum+=d;}return{count,sum};};
for(const software of [true,false])test((software?'software':'high source')+' moving Astra has visibly increasing attached tapered streams, no idle/blocked or source mutation',async()=>{
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});const hull=deck.userData.stationV168.hull;await sourceArt(hull,load);await requestBodyPBR(deck,{load});
 const camera=new T.PerspectiveCamera(62,528/363,.00005,18000),rec=createAstraPilotVisual({_carrierView:{deck},software,camera});assert(rec?.stern);showPilotSections(rec,true);const scene=rec.space.scene;scene.add(camera);scene.userData.sunDirection=new T.Vector3(.4,1,.65).normalize();const s=rec.stern,boxes=JSON.stringify(astraCollisionBoxes(deck)),source=[];
 hull.traverse(o=>{if(o.isMesh)source.push([o,o.geometry,o.geometry.attributes.position,o.geometry.index,o.material]);});
 assert.equal(s.ejectRows.length,2);assert.equal(s.ejectRows.every(x=>x.waves.length===3&&x.body.length===3),true);
 for(const row of s.ejectRows)for(const o of [...row.body,...row.waves.flatMap(w=>w.ribs)]){assert.equal(o.parent,row.anchor);assert.equal(o.material.depthWrite,false);assert.equal(o.material.blending,software?T.NormalBlending:T.AdditiveBlending);assert.equal(o.rotation.y,0);assert.equal(o.rotation.z,0);assert.equal(o.geometry.attributes.position.array.every((v,i)=>i%3===0?v<=0:true),true);}
 const all=s.ejectRows.flatMap(r=>[...r.body,...r.waves.flatMap(w=>w.ribs)]);assert.equal(all.length,18);
 const run=(q,input={},n=120)=>{for(let i=0;i<n;i++)frameAstraSternVisual(s,q,input,1/60,i*16.67);};
 const flight={active:true,energyPercent:100,boost:false,visualMotion:false};const serial=JSON.stringify(flight);
 run(flight);assert.equal(s.ejectVisible,0);assert.equal(s.group.visible,false);assert.equal(JSON.stringify(flight),serial);
 run({...flight,visualBlocked:true,boost:true},{jump:true,sprint:true});assert.equal(s.ejectVisible,0);assert.equal(s.group.visible,false);
 const results={};
 for(const [name,boost] of [['normal',false],['boost',true]]){
  resetAstraSternVisual(s);run({...flight,visualMotion:true,boost});assert(s.group.visible);assert(s.ejectVisible>=4);const visible=s.ejectVisible;
  if(boost)assert(visible>=10);else assert(visible<=10);
  const record={visible,power:s.wavePower,views:{}};
  for(const [view,yaw,el,W,H] of [['side',0.05,.22,528,363],['aft-oblique',-.90,.19,528,363],['mobile',-.90,.19,560,259]]){
   camera.aspect=W/H;camera.updateProjectionMatrix();rec.root.updateWorldMatrix(true,true);frameAstraExteriorCamera(rec.root,camera,yaw,el,'balanced');camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
   const draw=()=>{let data=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,camera,{data},W,H);return data;};
   const withWaves=draw(),flags=all.map(o=>o.visible);all.forEach(o=>o.visible=false);const withoutWaves=draw();all.forEach((o,i)=>o.visible=flags[i]);const d=rgbDelta(withWaves,withoutWaves);assert(d.count>12,view+' visible stream contribution');record.views[view]=d;
   if(process.env.WTS_QA)await sharp(Buffer.from(withWaves),{raw:{width:W,height:H,channels:4}}).png().toFile(process.env.WTS_QA+'/'+(software?'low':'high')+'-'+name+'-'+view+'.png');
  }
  results[name]=record;
  const phase=s.wavePhase,heads=s.ejectRows[0].waves.map(w=>w.ribs[0].position.x);
  run({...flight,visualMotion:true,boost},{},4);
  assert.notEqual(s.wavePhase,phase);assert(s.ejectRows[0].waves.some((w,i)=>w.ribs[0].position.x<heads[i]));
  assert(s.ejectRows.every(row=>row.body.every(o=>o.visible&&o.position.x===0&&o.scale.x>o.scale.y)));

 }
 assert(results.boost.visible>=results.normal.visible);assert(results.boost.views.side.sum>results.normal.views.side.sum*2);
 frameAstraSternVisual(s,{...flight,visualMotion:false,visualBlocked:true},{sprint:true},1/60);assert.equal(s.ejectVisible,0);assert(!s.group.visible);assert.equal(s.power,0);
 for(const [o,g,p,i,m]of source){assert.equal(o.geometry,g);assert.equal(o.geometry.attributes.position,p);assert.equal(o.geometry.index,i);assert.equal(o.material,m);}
 assert.equal(JSON.stringify(astraCollisionBoxes(deck)),boxes);
 let disposed=0;for(const a of Object.values(s.waveAssets))a.addEventListener('dispose',()=>disposed++);releaseAstraPilotVisual(rec);assert.equal(disposed,3);disposeAstraCarrierDeck(deck);
 console.log(software?'software':'high source',JSON.stringify(results));
});
