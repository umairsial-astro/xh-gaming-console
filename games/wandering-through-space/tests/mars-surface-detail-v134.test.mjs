import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {applySourceReflectance,localUVPhase,opticalDetailMix,attachMarsTerrainBlend,applyMarsSurfaceMaps,SOURCE_SURFACE_PROVENANCE} from '../src/mars-surface-material-v134.mjs';
import {regionTile,MARDI_TILE_METRES} from '../src/surface-art-mars-rigid-v122.mjs';
import {terrainHeight,ENV} from '../src/surface-physics-core-mars-v118.mjs';
import {installAstraGeology} from '../src/astra-geology-precision-v134.mjs';
import {DepthBuffer as OldDepth,SoftwareRaster as Old} from '../src/software-raster-continuity-v124.mjs';
import {DepthBuffer as NewDepth,SoftwareRaster as New} from '../src/software-raster-surface-v134.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const frac=x=>x-Math.floor(x);const periodic=(a,b)=>Math.abs((a-b)-Math.round(a-b));
test('Actual source macro reflectance is bounded and nonuniform; meter-phase UVs stay precise at continental distances',()=>{
 assert(SOURCE_SURFACE_PROVENANCE.macro.includes('PIA24269'));
 let lo=1,hi=1;for(let i=0;i<180;i++){let c=new T.Color(1,1,1);applySourceReflectance(c,499000+i*3,460000+i*6,true);for(const x of c.toArray()){assert(x>.83&&x<1.17);lo=Math.min(lo,x);hi=Math.max(hi,x);}}assert(hi-lo>.035);
 for(const x of [0,11400,499800,-499800,3999880]){const a=localUVPhase(x+38,x-15,x,x-38,MARDI_TILE_METRES),b=localUVPhase(x+38,x-15,x+38,x-38,MARDI_TILE_METRES);assert(a.every(Number.isFinite));assert(periodic(a[0],b[0])<1e-7);}
 const ix=Math.floor(Math.min(ENV.extentM-150,499800)/38),iz=Math.floor(460000/38),a=regionTile(ix,iz,16,{mapped:'atlas',chunkLocal:true}),b=regionTile(ix+1,iz,16,{mapped:'atlas',chunkLocal:true});const va=a.attributes.position,uv=a.attributes.uv,vb=b.attributes.position,ub=b.attributes.uv;
 for(let i=0;i<va.count;i++)if(Math.abs(va.getX(i)-38)<1e-5){let match=-1;for(let j=0;j<vb.count;j++)if(Math.abs(vb.getX(j))<1e-5&&Math.abs(vb.getZ(j)-va.getZ(i))<1e-5){match=j;break;}assert(match>=0);assert(Math.abs(va.getY(i)-vb.getY(match))<1e-5);assert(periodic(uv.getX(i),ub.getX(match))<2e-5);assert(periodic(uv.getY(i),ub.getY(match))<2e-5);}
});
test('Close mapped optical retains local contrast; distant source optical remains exact; GPU source maps applied consistently',()=>{
 const A=opticalDetailMix(180,140,100,160,120,85,.82,2),B=opticalDetailMix(120,95,70,160,120,85,.82,2),far=opticalDetailMix(180,140,100,160,120,85,.82,120);
 assert(A[0]-B[0]>45);assert.equal(far[0],180+(160-180)*.82);
 const m=new T.MeshStandardMaterial(),m2=new T.MeshStandardMaterial(),a=new T.Texture(),n=new T.Texture(),r=new T.Texture(),opt=new T.Texture();
 applyMarsSurfaceMaps([m,m2],{albedo:a,normal:n,roughness:r,software:false});assert.equal(m2.map,a);assert.equal(m2.normalMap,n);assert.equal(m2.roughnessMap,r);assert.equal(m.normalScale.x,.61);
 attachMarsTerrainBlend(m,opt,{optical:true});assert(opt.userData.terrainOpticalDetail);const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);assert(shader.fragmentShader.includes('closeDetail=1.0-smoothstep'));assert(shader.fragmentShader.includes('vViewPosition.z'));
});
test('Far actual-source microgravel uses local coordinates; triangles and source sizes survive continental origin',async()=>{
 const x=Math.min(ENV.extentM-60,499000),z=Math.min(ENV.extentM-60,460000),s=new T.Scene(),f=installAstraGeology(s,terrainHeight,'balanced',true);f.update(x,z);await sleep(280);
 const m=f.root.children.find(o=>o.name.startsWith('Actual Astra shard'));assert(m);assert(m.userData.localOrigin);assert(Math.abs(m.position.x-x)<6&&Math.abs(m.position.z-z)<6);
 const p=m.geometry.attributes.position,i=m.geometry.index.array;assert([...p.array].every(v=>Number.isFinite(v)&&Math.abs(v)<35));let min=Infinity;
 for(let k=0;k<i.length;k+=3){const a=new T.Vector3().fromBufferAttribute(p,i[k]),b=new T.Vector3().fromBufferAttribute(p,i[k+1]),c=new T.Vector3().fromBufferAttribute(p,i[k+2]);min=Math.min(min,b.sub(a).cross(c.sub(a)).length());}
 assert(min>1e-10,'tiny source triangles survive far-world coordinate precision');
});
test('Non-terrain CPU raster output is exact and new near texture filtering changes only flagged surface detail',()=>{
 const w=80,h=66,a={data:new Uint8ClampedArray(w*h*4)},b={data:new Uint8ClampedArray(w*h*4)},o=new OldDepth(w,h,a.data),n=new NewDepth(w,h,b.data),data=new Uint8ClampedArray(128*128*4);for(let i=0;i<data.length;i+=4){data[i]=i%229;data[i+1]=i%181;data[i+2]=i%143;data[i+3]=255;}
 const t={data,width:128,height:128,repeatS:true,repeatT:true,orbitalBilinear:true,opaque:true},v=(x,y,u,v)=>[x,y,1,u,v,.9,.9,.9,0];
 o.triangle(v(1,1,0,0),v(78,1,1,0),v(1,64,0,1),t);n.triangle(v(1,1,0,0),v(78,1,1,0),v(1,64,0,1),t);assert.deepEqual(a.data,b.data);
 const c={data:new Uint8ClampedArray(w*h*4)},d={data:new Uint8ClampedArray(w*h*4)},r0=new NewDepth(w,h,c.data),r1=new NewDepth(w,h,d.data),near={...t,orbitalBilinear:false,cpuTerrainNear:true};r0.triangle(v(1,1,0,0),v(78,1,1,0),v(1,64,0,1),near,undefined,1,false);r1.triangle(v(1,1,0,0),v(78,1,1,0),v(1,64,0,1),near,undefined,1,true);assert.notDeepEqual(c.data,d.data);
});
