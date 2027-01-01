import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {marsMdimAsset} from '../src/mars-mdim-render-v198.mjs';
const file=await readFile(new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url));
const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:file,maxBuffer:16000000});
const map=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));map.flipY=true;map.needsUpdate=true;
const range=2061005.88,epoch=Date.parse('2027-01-01T20:29:00Z'),S=8;
function draw(scene,camera,W,H,raster=new SoftwareRaster()){
 const data=new Uint8ClampedArray(W*H*4);for(let i=3;i<data.length;i+=4)data[i]=255;raster.draw(scene,camera,{data,width:W,height:H},W,H);return data;
}
function downsample(data,W,H){const p=new Uint8ClampedArray(W*H*4),w=W*S;for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++){let sum=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++)sum+=data[((y*S+j)*w+x*S+i)*4+c];p[(y*W+x)*4+c]=sum/(S*S);}return p;}
const support=p=>{let n=0,sum=0;for(let i=0;i<p.length;i+=4)if(p[i]||p[i+1]||p[i+2]){n++;sum+=p[i]+p[i+1]+p[i+2];}return{n,sum};};
test('physical MDIM Mars below one backing pixel uses exact existing source triangles and fractional coverage, equivalent to independent 8× raster',async()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,384/264,.00005,18000);scene.userData.sky={vacuum:true,day:1};scene.add(camera);
 const lookup=id=>id==='mars'?[0,0,0]:[1e8,1e7,1e8],view=createSpaceView({scene,camera,software:true,loadDefaults:false,streamingAssets:true,bodyIds:['mars'],lookup,textureLoader:{load(url,ok){queueMicrotask(()=>ok(map));return map;}}});
 const raster=new SoftwareRaster();
 try{
  await view.setPlanetAssets({mars:marsMdimAsset('balanced')});
  const update=()=>view.update({observerKm:[0,0,range],unixMs:epoch,marsMapEpochMs:epoch,selectedBodyId:'mars',starVisibility:0,assetViewport:{width:480,height:330}});
  camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);update();await new Promise(r=>setImmediate(r));update();scene.updateMatrixWorld(true);
  const globe=view.group.getObjectByName('Mars / CPU orbital view');assert(globe.visible&&globe.userData.globe.material.map===map);assert(view.visualSource('mars').ready);
  for(const [W,H,offset] of [[384,264,0],[480,330,0],[480,330,.37],[760,522,.23]]){
   camera.aspect=W/H;camera.updateProjectionMatrix();camera.lookAt(Math.tan(camera.fov*Math.PI/360)*2*offset/H,0,-1);camera.updateMatrixWorld(true);update();scene.updateMatrixWorld(true);
   const frame=draw(scene,camera,W,H,raster),reference=downsample(draw(scene,camera,W*S,H*S),W,H),a=support(frame),b=support(reference);
   const originalRaster=new SoftwareRaster();originalRaster.drawTinyCelestial=()=>null;const previous=support(draw(scene,camera,W,H,originalRaster));
   let max=0,changed=0;for(let i=0;i<frame.length;i++){max=Math.max(max,Math.abs(frame[i]-reference[i]));if(frame[i]!==reference[i])changed++;}
   console.log({W,H,offset,previous,actual:a,reference:b,max,changed});
   if(offset===0&&W<600)assert.equal(previous.n,0,'old physical disk missed all single centres');
   assert(a.n>0&&a.n===b.n&&a.n<=9);assert(max<=1,'same actual source samples and coverage');
   assert(a.sum<=b.sum+3);
  }
  // No sky visibility through the original opaque foreground rendering.
  camera.aspect=480/330;camera.updateProjectionMatrix();camera.lookAt(0,0,-1);camera.updateMatrixWorld(true);update();const block=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshBasicMaterial({color:0x777777}));block.position.z=-1;scene.add(block);scene.updateMatrixWorld(true);
  const both=draw(scene,camera,480,330);globe.visible=false;const hidden=draw(scene,camera,480,330);assert.deepEqual(both,hidden);
 }finally{view.dispose();}
});
