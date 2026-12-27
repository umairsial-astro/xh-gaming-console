import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {deployOvdaObservation,stepPlanetSurface,framePlanetSurface,lookPlanetSurface,surfaceInstrument,usePlanetSurface,surfaceMap,closePlanetSurface} from '../src/planet-surface-v168.mjs';
import {planetSurfaceMapContext,applyPlanetSurfaceMapUI} from '../src/planet-surface-map-ui-v169.mjs';
import {isOvdaObservation,toggleOvdaRadar} from '../src/venus-ovda-observation-v173.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {profile as venus} from '../src/planetary/venus.mjs';
const nativeFetch=globalThis.fetch;globalThis.self=globalThis;globalThis.createImageBitmap=async()=>{throw Error('No image required in neutral relief');};
const requests=[];globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.url||url.href);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);assert.equal(u.protocol,'file:');requests.push(u.pathname);return new Response(await readFile(u));};
const ids=new Map();function elem(id){if(!ids.has(id))ids.set(id,{textContent:'',hidden:false,disabled:false,dataset:{},attrs:new Map(),getAttribute(k){return this.attrs.get(k);},setAttribute(k,v){this.attrs.set(k,String(v));},removeAttribute(k){this.attrs.delete(k);}});return ids.get(id);}
globalThis.document={getElementById:elem,hidden:false};
const loadRadar=async url=>{const a=await(await fetch(url)).arrayBuffer(),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:Buffer.from(a),maxBuffer:2e6}),t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);t.needsUpdate=true;return t;};
assert(venus.terrainUrl.endsWith('/tessera-terrain.glb'),'Existing illustrative walkable model retained');
const m={astraNavigation:{lock:'venus',target:'venus',phase:'Station keeping',route:null,xyz:[1,2,3]},spaceTravel:{anchor:{x:123,z:-456,altitudeM:88}},vehicleControl:{owner:'astra'},missionState:{fuel:75,inventory:['sample bag']}};
const notices=[],camera=new T.PerspectiveCamera(69,16/9,.08,1000),scene=new T.Scene(),carrier={scene:new T.Scene()};carrier.scene.add(camera);
const w={m,software:true,settings:{quality:'low',sensitivity:1},camera,scene,_carrierView:carrier,overlay:null,disposed:false,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){surfaceInstrument(this);},onNotice(n){notices.push(n);}};
for(const [software,quality,lod] of [[true,'low','low'],[false,'high','high']]){
 w.software=software;w.settings.quality=quality;assert(await deployOvdaObservation(w));const v=w.planetSurface;v.loadRadar=loadRadar;
 for(const [W,H] of [[480,270],[320,560]]){camera.aspect=W/H;w.cameraFrame();const raster=new SoftwareRaster();const draw=()=>{const data=new Uint8ClampedArray(W*H*4);raster.draw(v.scene,camera,{data,width:W,height:H},W,H);return {data,depth:raster.buffer.depth.slice()};};const a=draw();assert(await toggleOvdaRadar(w));const b=draw();assert(await toggleOvdaRadar(w));let covered=0,diff=0,edge=0;for(let i=0;i<W*H;i++){assert.equal(a.depth[i],b.depth[i]);if(a.depth[i]>0){covered++;const x=i%W,y=Math.floor(i/W);if(x===0||x===W-1||y===0||y===H-1)edge++;const j=i*4;if(Math.abs(a.data[j]-b.data[j])+Math.abs(a.data[j+1]-b.data[j+1])+Math.abs(a.data[j+2]-b.data[j+2])>8)diff++;}}
 assert(covered>W*H*.08&&edge===0&&diff>covered*.5);for(const [kind,q] of [['relief',a],['radar',b]]){const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(q.data.subarray(i*4,i*4+3),i*3);await writeFile(new URL('../qa/'+lod+'-'+W+'-'+kind+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));}
 console.log(lod,W,H,'covered',covered,'actual layer diff',diff,'edge clipped pixels',edge,'depth exact');}
 closePlanetSurface(w,true);
}
console.log('PASS native .55.5 actual source relief and lazy radar image rendering, high/low landscape/portrait framed, source geometry/depth unchanged across layer switch');