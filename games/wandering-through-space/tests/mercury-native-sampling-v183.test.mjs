import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {loadNathairSurveyTerrain} from '../src/mercury-nathair-survey-v170.mjs';
const nativeFetch=globalThis.fetch;globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{const data=execFileSync('python',['-c','import sys,io,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:Buffer.from(await blob.arrayBuffer()),maxBuffer:8e6});return {width:data.readUInt32LE(0),height:data.readUInt32LE(4),data:new Uint8Array(data.subarray(8)),close(){}};};
const requests=[];globalThis.fetch=async u=>{const url=new URL(typeof u==='string'?u:u.url||u.href);if(url.protocol==='blob:'||url.protocol==='data:')return nativeFetch(u);assert.equal(url.protocol,'file:');requests.push(url.pathname);return new Response(await readFile(url));};
const loadModel=async url=>(await new GLTFLoader().parseAsync(await(await fetch(url)).arrayBuffer(),'')).scene;
const releaseModel=root=>root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
function median(a){return [...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];}
await mkdir(new URL('../qa/',import.meta.url),{recursive:true});
const W=480,H=270,writePPM=async (file,data)=>{const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(data.subarray(i*4,i*4+3),i*3);await writeFile(new URL('../qa/'+file,import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));};

for(const [software,quality,lod] of [[true,'low','low'],[false,'high','high']]){
 const {root,field}=await loadNathairSurveyTerrain({software,quality,loadModel,releaseModel});
 let mesh;root.traverse(o=>{if(o.isMesh)mesh=o;});const material=mesh.material,map=material.map,g=mesh.geometry;
 assert.equal(map.userData.sourceTopUV,true);assert.equal(map.userData.orbitalBilinear,true);assert.equal(map.flipY,false);
 const sourceUV=g.attributes.uv.array.slice(),sourcePos=g.attributes.position.array.slice(),sourceRGB=map.image.data.slice();
 assert.equal(map.image.width,241);const scene=new T.Scene();scene.add(root);scene.userData.sunDirection=new T.Vector3(-.35,.78,.45).normalize();scene.userData.sky={day:1};
 const cam=new T.PerspectiveCamera(69,W/H,.08,50000),start=field.start;
 function setCam(height,pitch,yaw=0){cam.position.set(start.x,start.y+height,start.z+2.3);cam.lookAt(cam.position.clone().add(new T.Vector3(yaw,-pitch,-1)));cam.updateProjectionMatrix();cam.updateMatrixWorld(true);}
 function pixels(filter){map.userData.orbitalBilinear=filter;const raster=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4);for(let i=3;i<data.length;i+=4)data[i]=255;scene.updateMatrixWorld(true);raster.draw(scene,cam,{data,width:W,height:H},W,H);return {data,depth:raster.buffer.depth.slice()};}
 function compare(a,b){let count=0,changed=0,max=0,oldEdge=0,newEdge=0,backgroundChanged=0;for(let i=0;i<W*H;i++){assert.equal(a.depth[i],b.depth[i]);const k=i*4,d=Math.abs(a.data[k]-b.data[k])+Math.abs(a.data[k+1]-b.data[k+1])+Math.abs(a.data[k+2]-b.data[k+2]);if(a.depth[i]>0){count++;changed+=d>0;max=Math.max(max,d);
 for(const j of [i%W!==W-1?i+1:-1,i+W]){if(j<0||j>=W*H||!(a.depth[j]>0))continue;const q=j*4;oldEdge+=Math.abs(a.data[k]-a.data[q])>2;newEdge+=Math.abs(b.data[k]-b.data[q])>2;}}
 else if(d>0)backgroundChanged++;}
 assert.equal(backgroundChanged,0);return {count,changed,max,oldEdge,newEdge};}
 setCam(1.68,.42,.15);const litBefore=pixels(false),litAfter=pixels(true),lit=compare(litBefore,litAfter);
 await writePPM(lod+'-lit-before.ppm',litBefore.data);await writePPM(lod+'-lit-after.ppm',litAfter.data);
 // Remove lighting only for diagnostic isolation; original source geometry/UV/map stay identical.
 const basic=new T.MeshBasicMaterial({map,color:0xffffff});mesh.material=basic;const rawBefore=pixels(false),rawAfter=pixels(true),raw=compare(rawBefore,rawAfter);
 await writePPM(lod+'-raw-before.ppm',rawBefore.data);await writePPM(lod+'-raw-after.ppm',rawAfter.data);
 console.log(lod,{lit,raw});
 assert(lit.changed>1000);assert(raw.changed>1000);assert(raw.oldEdge>raw.newEdge,'source nearest boundaries must reduce');
 assert.deepEqual(g.attributes.position.array,sourcePos);assert.deepEqual(g.attributes.uv.array,sourceUV);assert.deepEqual(map.image.data,sourceRGB);
 assert.equal(field.maxCoordinateDeltaM<.001,true);assert.equal(map.userData.orbitalBilinear,true);
 mesh.material=material;basic.dispose();releaseModel(root);
}
console.log('PASS native actual .55.17 low/high source nearest sampling vs scoped bilinear, source RGB/UV/geometry and all depth exact, no background change');
