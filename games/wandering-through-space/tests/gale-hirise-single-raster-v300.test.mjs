import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {DepthBuffer,mipLevels} from '../src/software-raster-source-occlusion-v149.mjs';
const sharp=createRequire(import.meta.url)('sharp'),source=await readFile(new URL('../assets/planetary/mars/gale-hirise/ortho.png',import.meta.url));assert.equal(createHash('sha256').update(source).digest('hex'),'efb97edc034ee1dc6ea7a3d1e2b8abf6204eb1f33fed0ede6bbfc8ffb67299e4');
const {data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height],[1027,1027]);
const tex={data,width:info.width,height:info.height,opaque:true,orbitalBilinear:true,sourceTopUV:true,repeatS:false,repeatT:false};tex.levels=mipLevels(data,tex.width,tex.height);tex.levelViews=tex.levels.map(l=>({...l,opaque:true,orbitalBilinear:true,sourceTopUV:true,repeatS:false,repeatT:false}));
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas'),originalImage=await loadImage(source),canvas=createCanvas(1024,1024),ctx=canvas.getContext('2d');ctx.drawImage(originalImage,0,0,1024,1024);const capData=ctx.getImageData(0,0,1024,1024).data;
const capped={...tex,data:capData,width:1024,height:1024,levels:mipLevels(capData,1024,1024)};capped.levelViews=capped.levels.map(l=>({...l,opaque:true,orbitalBilinear:true,sourceTopUV:true,repeatS:false,repeatT:false}));
let seed=853531;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const eq=(a,b)=>{assert.equal(a.length,b.length);let d=0;for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))d++;assert.equal(d,0);};
test('actual registered source texture, perspective/fog/depth/edge, exact original path and guarded fallback',()=>{
 const W=73,H=51,n=W*H;let fast=0;
 for(let k=0;k<900;k++){
  const p=Uint8ClampedArray.from({length:n*4},()=>rnd()*255),a=new DepthBuffer(W,H,p.slice()),b=new DepthBuffer(W,H,p.slice());a.depthTilesEnabled=b.depthTilesEnabled=k%2===0;
  const d=Float32Array.from({length:n},()=>rnd()<.3?rnd()*3:0),rr=Uint8Array.from({length:n},()=>rnd()<.5?1:0);a.depth.set(d);b.depth.set(d);a.receivers.set(rr);b.receivers.set(rr);
  const v=()=>{const q=.001+rnd()*3;return [(rnd()*1.8-.4)*W,(rnd()*1.8-.4)*H,q,(rnd()*2-.5)*q,(rnd()*2-.5)*q,rnd()*q,rnd()*q,rnd()*q,rnd()*q];};const tr=[v(),v(),v()];const sourceTex=k%2?tex:capped;let params=[sourceTex,[112,91,80],1,true,null,true,null,null,null,1,null];
  if(k%18===1)params[0]={...sourceTex,sourceTopUV:false};if(k%18===2)params[0]={...sourceTex,repeatS:true};if(k%18===3)params[0]={...sourceTex,orbitalBilinear:false};if(k%18===4)params[2]=.8;if(k%18===5)params[3]=false;if(k%18===6)params[5]=false;if(k%18===7)params[7]=1;if(k%18===8)params[9]=1000;if(k%18===9)tr[1][2]=1e-9;if(k%18===10){tr[1][0]=tr[0][0]+.001;tr[1][1]=tr[0][1]+.001;}if(k%18===11)params[0]={...sourceTex,cpuTerrainNear:true};
  const native=b.triangle;let fallback=false;b.triangle=function(...x){fallback=true;return native.apply(this,x);};
  const x=a.triangle(...tr,...params),y=b.galeHiriseSourceTriangle(...tr,...params);if(!fallback)fast++;assert.equal(x,y);eq(a.pixels,b.pixels);eq(a.depth,b.depth);eq(a.receivers,b.receivers);eq(a.depthTileMin,b.depthTileMin);eq(a.depthTileDirty,b.depthTileDirty);assert.equal(a.triangles,b.triangles);assert.equal(a.fragments,b.fragments);assert.equal(a.nearFilterBudget,b.nearFilterBudget);
 }
 assert(fast>200);console.log('actual exact source optical test fast cases',fast,'of900');
});
