import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import * as T from '../vendor/three/three.module.min.js';
import {WEBB_GUIDE_OBJECTS,webbIceGiantReference,webbImageUrl,loadWebbIceGiantPlate,frameWebbIceGiantPlate,disposeWebbIceGiantPlate} from '../src/ice-giant-webb-v179.mjs';
import {SoftwareRaster} from '../src/software-raster-material-v117.mjs';
import {profile as uranium,sampleWeather as uranusWeather} from '../src/planetary/uranus.mjs';import {profile as neptune,sampleWeather as neptuneWeather} from '../src/planetary/neptune.mjs';
for(const p of [uranium,neptune])assert.equal(p.hasSolidSurface,false);
assert.equal(uranusWeather().pressurePa,100000);assert.equal(neptuneWeather().pressurePa,100000);
const textures=new Map();async function loader(url){const input=readFileSync(new URL(url)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input,maxBuffer:16e6});const t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);t.flipY=true;t.needsUpdate=true;textures.set(url,t);return t;}
for(const spec of WEBB_GUIDE_OBJECTS){
 const meta=JSON.parse(readFileSync(new URL('../assets/planetary/'+spec.bodyId+'/PROVENANCE-webb-observation.json',import.meta.url)));assert.equal(meta.sha256,createHash('sha256').update(readFileSync(new URL(webbImageUrl(spec)))).digest('hex'));assert.equal(meta.dimensions[0],spec.width);assert.equal(meta.dimensions[1],spec.height);
 const model=await loadWebbIceGiantPlate(spec,{textureLoader:loader}),plate=model.children[0];assert.equal(model.children.length,1);assert.equal(plate.material.side,T.FrontSide);assert.equal(model.userData.fixedHistoricalPlate,true);assert.equal(plate.geometry.index.count,6);assert.equal(plate.material.map.image.width,spec.width);
 const texture=plate.material.map,image=texture.image,scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.01,300),raster=new SoftwareRaster();scene.add(model);
 for(const [W,H] of [[760,480],[350,420]]){camera.position.set(100,-40,-3);frameWebbIceGiantPlate(model,camera,W/H,1);assert(camera.position.z>0&&camera.position.x===0&&camera.position.y===0);const h=spec.height/spec.width;
 for(const x of [-1,1])for(const y of [-h,h]){const v=new T.Vector3(x,y,0).project(camera);assert(Math.abs(v.x)<1&&Math.abs(v.y)<1);}
 const data=new Uint8ClampedArray(W*H*4),start=performance.now();const stat=raster.draw(scene,camera,{data},W,H);let visible=0,err=0,n=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(data[(y*W+x)*4+3])visible++;}
 for(let j=1;j<10;j++)for(let i=1;i<10;i++){const u=i/10,v=j/10,world=new T.Vector3(2*u-1,h*(1-2*v),0).project(camera),x=Math.floor((world.x*.5+.5)*W),y=Math.floor((.5-world.y*.5)*H),src=(Math.floor(v*image.height)*image.width+Math.floor(u*image.width))*4,dst=(y*W+x)*4;
  for(let k=0;k<3;k++){err+=Math.abs(image.data[src+k]-data[dst+k]);n++;}}
 assert(visible>W*H*.2);assert(err/n<14,{body:spec.bodyId,W,H,meanAbs:err/n});const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(data.subarray(i*4,i*4+3),i*3);writeFileSync(new URL('../qa/'+spec.bodyId+'-'+W+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));
 console.log(spec.bodyId,W,H,'source-visible pixels',visible,'mean sampled RGB error',(err/n).toFixed(2),'isolated CPU ms',(performance.now()-start).toFixed(1));
 }
 let disposed=0;texture.addEventListener('dispose',()=>disposed++);assert(disposeWebbIceGiantPlate(model));assert.equal(disposed,1);assert.equal(model.children.length,0);
 await assert.rejects(()=>loadWebbIceGiantPlate(spec,{textureLoader:async()=>{throw Error('fixture source offline');}}),/no substitute/);
 const wrong=new T.DataTexture(new Uint8Array(4),1,1);let wrongDisposed=0;wrong.addEventListener('dispose',()=>wrongDisposed++);await assert.rejects(()=>loadWebbIceGiantPlate(spec,{textureLoader:async()=>wrong}),/dimensions/);assert.equal(wrongDisposed,1);
}
assert.equal(webbIceGiantReference('earth'),null);console.log('PASS exact source bytes, native fixed plane desktop/mobile, source orientation/color, no substitute on missing/corrupt source, cleanup and no solid landfall.');
