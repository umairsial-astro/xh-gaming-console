import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/planet-site-source-v121.mjs';import {decodeHeightPNG} from '../src/astra-planets-v104.mjs';import {makeMoonSourceHorizon,moonHorizonHeight,MOON_HORIZON} from '../src/moon-source-horizon-context-v144.mjs';import {makeMoonTerrain} from '../src/moon-regolith-material-v140.mjs';import {MOON_SORTIE} from '../src/moon-sortie-state-v139.mjs';
const data=p=>fs.readFileSync(new URL(p,import.meta.url)),texture=()=>{const t=new T.DataTexture(new Uint8Array([125,125,125,255]),1,1);t.needsUpdate=true;return t;};
function readTile(name){const meta=JSON.parse(data('../assets/'+name+'/manifest.json'));return {...decodeMarsTile(meta,data('../assets/'+name+'/height.bin')),texture:texture()};}
test('Actual source NAC context 4m joins unchanged 2m crop, true context heights, shared outer seam and real optical maps',async()=>{
 const tile=readTile('moon-apollo11-local'),ctx=readTile('moon-apollo11-context');assert.equal(tile.meta.datumElevationM,ctx.meta.datumElevationM);assert.equal(ctx.meta.sourceDEM.validFraction,1);assert.equal(ctx.meta.sourceOptical.validFraction,1);assert.equal(ctx.meta.sampleM,4);
 const local=makeMoonTerrain(tile,{software:true,quality:'balanced'}),raw=data('../assets/planets/Moon-height.png'),grid=await decodeHeightPNG(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)),global=texture(),h=makeMoonSourceHorizon(tile,grid,global,{software:true,context:ctx});assert.equal(h.children.length,2);assert.equal(h.userData.boundaryVertices,1024);
 const [inner,outer]=h.children;assert.equal(inner.material.map,ctx.texture);assert.equal(inner.material.userData.secondaryTerrainMap,tile.texture);assert.equal(outer.material.map,global);assert.equal(outer.material.userData.secondaryTerrainMap,ctx.texture);
 let count=0,maxErr=0;const p=inner.geometry.attributes.position,a=outer.geometry.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);if(Math.max(Math.abs(x),Math.abs(z))===256){count++;maxErr=Math.max(maxErr,Math.abs(y-tile.heightAt(Math.min(255.9999,Math.max(-255.9999,x)),Math.min(255.9999,Math.max(-255.9999,z)))));}}
 assert.equal(count,1024);assert.ok(maxErr<.00001);
 const x=600,z=200,drop=2*MOON_SORTIE.radiusM*Math.sin(Math.hypot(x,z)/(2*MOON_SORTIE.radiusM))**2;assert.ok(Math.abs(moonHorizonHeight(tile,grid,x,z,ctx)-(ctx.heightAt(x,z)-drop))<1e-8);
 const byKey=new Map();for(let i=0;i<p.count;i++)if(Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))===1024)byKey.set(p.getX(i)+':'+p.getZ(i),p.getY(i));let same=0;for(let i=0;i<a.count;i++)if(Math.max(Math.abs(a.getX(i)),Math.abs(a.getZ(i)))===1024){assert.equal(a.getY(i),byKey.get(a.getX(i)+':'+a.getZ(i)));same++;}
 assert.equal(same,256);assert.ok(h.userData.triangles<6000);const scene=new T.Scene();scene.add(local.group,h);scene.updateMatrixWorld(true);const ray=new T.Raycaster();for(const z of [-200,0,200])for(const x of [255.99,256,256.01,1023.99,1024,1024.01]){ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));assert.ok(ray.intersectObjects(scene.children,true).length>0);}
 console.log({boundary:count,maxErr,contextBoundary:same,triangles:h.userData.triangles,sourceContext:ctx.meta.actualElevationRangeM});
});

test('Context missing uses verified coarse global source, never invented context',async()=>{
 const {loadMoonHorizonSources}=await import('../src/moon-source-horizon-context-v144.mjs');const result=await loadMoonHorizonSources({fetchImpl:async url=>url.includes('moon-apollo11-context')?new Response('',{status:404}):new Response(fs.readFileSync(new URL(url))),textureLoader:async()=>texture()});assert.equal(result.context,null);assert.match(result.contextError,/unavailable/);assert.ok(result.grid);result.dispose();
});
