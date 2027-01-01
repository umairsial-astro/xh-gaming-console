import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';

test('actual small distant Mars source footprint remains true-scale and locator centre is not covered by a glyph or fill',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const reticle=html.match(/#body-reference-marker\[data-locator-mode="reticle"\]::before\{([^}]+)\}/)?.[1];
 assert(reticle,'explicit reticle style');
 assert.match(reticle,/content:"";/);assert.match(reticle,/background:transparent/);assert.match(reticle,/border:1px solid/);
 assert.match(reticle,/width:var\(--body-locator-diameter\);height:var\(--body-locator-diameter\)/);
 assert.match(html,/--body-locator-diameter:clamp\(20px,2\.5vh,56px\)/);
 assert.match(html,/--body-locator-label:calc\(var\(--body-locator-diameter\) \/ 2 \+ 8px\)/);
 assert.match(html,/#body-reference-marker span\{[^}]*left:var\(--body-locator-label\)/);
 assert.match(html,/#body-reference-marker\[data-label-side="left"\] span\{left:auto;right:var\(--body-locator-label\)/);
 assert.match(html,/#body-reference-marker\[data-locator-mode="bearing"\] span\{left:0;right:auto;top:0;transform:translate\(-50%,-50%\)/);

 // Actual source map and angular geometry at the observed distant game range:
 // no arbitrary extra planet size; a true disk spans only ~1.5 backing pixels.
 const W=960,H=540,range=2061005.88,epoch=Date.parse('2027-01-01T20:29:00Z');
 const file=await readFile(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url));
 const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:file,maxBuffer:16000000});
 const map=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));map.flipY=true;map.needsUpdate=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.00005,18000);scene.add(camera);camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);
 const lookup=id=>id==='mars'?[0,0,0]:[1e8,1e7,1e8],view=createSpaceView({scene,camera,software:true,loadDefaults:false,streamingAssets:true,bodyIds:['mars'],lookup,textureLoader:{load(url,ok){queueMicrotask(()=>ok(map));return map;}}});
 try{
  await view.setPlanetAssets({mars:marsMdimAsset('balanced')});const update=()=>view.update({observerKm:[0,0,range],unixMs:epoch,marsMapEpochMs:epoch,selectedBodyId:'mars',starVisibility:0,assetViewport:{width:W,height:H}});
  update();await new Promise(r=>setImmediate(r));update();scene.updateMatrixWorld(true);
  const globe=view.group.getObjectByName('Mars / CPU orbital view'),sample=view.samples.find(s=>s.id==='mars');assert(globe.visible&&globe.userData.globe.material.map===map);assert(view.visualSource('mars').ready);
  assert(Math.abs(globe.scale.x/globe.position.distanceTo(camera.position)-sample.visualEquatorialRadiusKm/range)<1e-12);
  const sourceDiameter=2*Math.asin(sample.visualEquatorialRadiusKm/range)*180/Math.PI*60;assert(sourceDiameter>11&&sourceDiameter<12);
  const draw=()=>{const image=new Uint8ClampedArray(W*H*4);new SoftwareRaster().draw(scene,camera,{data:image,width:W,height:H},W,H);return image;};
  const visible=draw();globe.visible=false;const hidden=draw();let pixels=0,maxOffset=0;for(let i=0;i<visible.length;i+=4)if(visible[i]!==hidden[i]||visible[i+1]!==hidden[i+1]||visible[i+2]!==hidden[i+2]){pixels++;const x=i/4%W,y=Math.floor(i/4/W);maxOffset=Math.max(maxOffset,Math.hypot(x+.5-W/2,y+.5-H/2));}
  assert(pixels>0&&pixels<=8);assert(maxOffset<2);
  console.log('real MDIM Mars at center range',range,'true diameter arcmin',sourceDiameter,'native backing pixels',pixels,'all inside hollow annotation');
 }finally{view.dispose();}
});
