import assert from 'node:assert/strict';import test from 'node:test';import * as T from '../vendor/three/three.module.min.js';
import {regionTile,rockMix,attachTerrainBlend,buildLandscape} from '../src/surface-art-v092.mjs';
import {terrainHeight} from '../src/surface-physics-v091-core.mjs';
import {DepthBuffer,projectVertex,clipDepth} from '../src/software-raster-v092.mjs';
function edge(g,x){const p=g.attributes.position,n=g.attributes.normal,m=g.attributes.terrainMix,uu=g.attributes.uv,k=g.attributes.terrainCliffUV,a=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<.000001)a.push([p.getZ(i),p.getY(i),n.getX(i),n.getY(i),n.getZ(i),m.getX(i),uu.getX(i),uu.getY(i),k.getX(i),k.getY(i)]);return a.sort((a,b)=>a[0]-b[0]);}
test('4/8/16 segment tiles share all 17 boundary positions, normals, tint and both UVs exactly',()=>{
 for(const r of [4,8,16])for(const next of [4,8,16]){const a=regionTile(-1,-4,r),b=regionTile(0,-4,next);assert.equal(edge(a,0).length,17);assert.deepEqual(edge(a,0),edge(b,0));a.dispose();b.dispose();}
});
test('stitched cells fully cover terrain without overdraw or holes; near terrain raycast equals physical height',()=>{
 for(const res of [4,8,16]){const g=regionTile(-1,-4,res),p=g.attributes.position,ids=g.index.array;let area=0;for(let i=0;i<ids.length;i+=3){const [a,b,c]=ids.slice(i,i+3);area+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a)))/2;}assert.ok(Math.abs(area-38**2)<.001);if(res===16){const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));const ray=new T.Raycaster(new T.Vector3(-15.7,300,-140.4),new T.Vector3(0,-1,0));assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-terrainHeight(-15.7,-140.4))<.0001);}g.dispose();}
});
test('smooth continuous blend uses both texture sources in CPU and shader paths',()=>{
 assert.equal(rockMix(1,0,0),0);assert.ok(rockMix(.70,0,0)>rockMix(.85,0,0));assert.ok(rockMix(.79,0,0)-rockMix(.791,0,0)<.01);
 const pixels=new Uint8ClampedArray(16*16*4),d=new DepthBuffer(16,16,pixels),red={data:new Uint8ClampedArray([100,0,0,255]),width:1,height:1},green={data:new Uint8ClampedArray([0,200,0,255]),width:1,height:1};
 const v=(x,y,w)=>[x,y,1,0,0,1,1,1,0,0,0,w];d.triangle(v(0,0,.5),v(15,0,.5),v(0,15,.5),red,[0,0,0],1,true,green);let i=(3*16+3)*4;assert.equal(pixels[i],50);assert.equal(pixels[i+1],100);assert.equal(pixels[i+2],0);
 const a=[0,0,1,.1,.2,1,1,1,0,.3,.4,.6];assert.equal(projectVertex(a,100,100,200,200).length,12);assert.ok(clipDepth([a,[2,0,.01,0,0,1,1,1,0,0,0,1],[0,2,2,1,1,1,1,1,0,1,1,0]],.08,true).every(p=>p.length===12));
 const m=new T.MeshStandardMaterial(),t=new T.Texture();attachTerrainBlend(m,t);const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(shader);assert.equal(shader.uniforms.terrainCliffMap.value,t);assert.match(shader.fragmentShader,/mix\(sampledDiffuseColor.rgb,cliffSample/);assert.match(shader.vertexShader,/vTerrainMix=terrainMix/);
});
test('bounded streaming geometry remains a single material mesh per tile',()=>{const scene=new T.Scene(),l=buildLandscape(scene,'balanced',true);assert.ok(l.tiles.size<=121);assert.ok([...l.tiles.values()].every(t=>t.root.isMesh));l.updateLOD(360,310);assert.equal(l.tiles.has('0:0'),false);assert.equal(scene.userData.terrainSeams,'shared sixteen-segment edges');});
