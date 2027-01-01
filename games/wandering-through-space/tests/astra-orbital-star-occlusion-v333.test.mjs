import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';

const epoch=Date.parse('2027-01-01T19:44:02.971Z');
const W=960,H=540;
const file=await readFile(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url));
const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:file,maxBuffer:16000000});
const map=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));map.flipY=true;map.needsUpdate=true;
const lookup=id=>id==='mars'?[0,0,0]:[1e8,1e7,1e8];
const fetchImpl=async u=>new Response(await readFile(new URL(u)));
const colorAt=(pixels,k)=>pixels[k]||pixels[k+1]||pixels[k+2];

test('actual registered HYG catalogue is behind the opaque MDIM Mars disk, including close orbit after boost',async()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.00005,18000);
 scene.userData.sky={vacuum:true,day:1};scene.add(camera);
 const view=createSpaceView({scene,camera,software:true,mobile:true,loadDefaults:false,streamingAssets:true,bodyIds:['mars'],lookup,fetchImpl,textureLoader:{load(url,ok){queueMicrotask(()=>ok(map));return map;}}});
 try{
  await view.setPlanetAssets({mars:marsMdimAsset('balanced')});
  for(const range of [12880.1,8389.5,3911.938]){
   const ob=[0,0,range];
   const update=()=>{camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);view.update({observerKm:ob,unixMs:epoch,marsMapEpochMs:epoch,selectedBodyId:'mars',starVisibility:1,assetViewport:{width:W,height:H}});scene.updateMatrixWorld(true);};
   update();await scene.userData.catalogueSky?.pending;await new Promise(r=>setImmediate(r));update();
   const stars=scene.userData.catalogueSky.asset.mesh,globe=view.group.getObjectByName('Mars / CPU orbital view');
   assert(globe.visible&&stars.visible&&globe.userData.globe.material.map===map);assert.equal(stars.userData.catalogue.mobileCount,1141);assert.equal(map.image.width,2048);assert.equal(view.visualSource('mars').ready,true);
   const draw=(body,star)=>{globe.visible=body;stars.visible=star;const pixels=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,camera,{data:pixels,width:W,height:H},W,H);return pixels;};
   const both=draw(true,true),onlyMars=draw(true,false),onlyStars=draw(false,true);
   let covered=0,uncovered=0,leaks=0,wrongOutside=0;
   for(let k=0;k<both.length;k+=4){const planet=colorAt(onlyMars,k),star=colorAt(onlyStars,k);if(!star)continue;const expected=planet?onlyMars:onlyStars;if(planet)covered++;else uncovered++;
    if(both[k]!==expected[k]||both[k+1]!==expected[k+1]||both[k+2]!==expected[k+2]){if(planet)leaks++;else wrongOutside++;}
   }
   console.log('Mars range',range,'actual star samples under disk',covered,'outside',uncovered,'leaks',leaks,'outside differences',wrongOutside);
   assert(covered>0,'actual star overlaps');assert.equal(leaks,0,'opaque planet must hide all background catalogue samples');assert.equal(wrongOutside,0,'ordinary unobscured stars unchanged');
   if(range===3911.938)assert.equal(uncovered,0,'near physical disk covers entire viewport');
   globe.visible=stars.visible=true;
  }
 }finally{view.dispose();}
});
