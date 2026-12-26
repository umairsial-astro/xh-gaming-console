import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {terrainHeight,rawTerrain,ENV} from '../src/surface-physics-core-mars-v118.mjs';
import {galeCoordinates} from '../src/gale-measured-terrain-v118.mjs';
import {installHorizonRelief as old} from '../src/mars-horizon-relief-v137.mjs';
import {installHorizonRelief as newer} from '../src/mars-horizon-relief-v140.mjs';
test('Direct MOLA source samples preserve exact collision seam and essentially identical visual heights',()=>{
 const s=new T.Scene(),g=new T.Group(),mat=new T.MeshStandardMaterial({vertexColors:true});s.add(g);let rev=0,countExact=0,countRaw=0;
 const args={heightAt:(x,z)=>{countExact++;return terrainHeight(x,z)},distantHeightAt:(x,z)=>{countRaw++;return rawTerrain(x,z)},coordinateAt:galeCoordinates,materialFor:()=>({material:mat,mapped:'atlas'}),extent:ENV.extentM,software:true,revision:()=>rev};
 const a=old(g,args),b=newer(g,args);a.update(0,0,45);countExact=countRaw=0;b.update(0,0,45);const [l,t,r,q]=b.innerBounds;let maxDelta=0,maxSeam=0,nSeam=0;
 for(let i=0;i<7;i++){const x=a.group.children[i],y=b.group.children[i],px=x.geometry.attributes.position,py=y.geometry.attributes.position;assert.equal(x.geometry.index.count,y.geometry.index.count);assert.equal(px.count,py.count);for(let j=0;j<px.count;j++){const xx=py.getX(j)+y.position.x,zz=py.getZ(j)+y.position.z,yy=py.getY(j)+y.position.y;assert.equal(px.getX(j),py.getX(j));assert.equal(px.getZ(j),py.getZ(j));maxDelta=Math.max(maxDelta,Math.abs(px.getY(j)+x.position.y-yy));if(((Math.abs(xx-l)<.0001||Math.abs(xx-r)<.0001)&&zz>=t-.0001&&zz<=q+.0001)||((Math.abs(zz-t)<.0001||Math.abs(zz-q)<.0001)&&xx>=l-.0001&&xx<=r+.0001)){nSeam++;maxSeam=Math.max(maxSeam,Math.abs(yy-terrainHeight(xx,zz)));}}}
 assert.equal(nSeam,1280);assert.ok(maxSeam<.0005);assert.ok(maxDelta<.1);assert.ok(countRaw>0&&countExact>0);const original=b.group.children[0];rev++;b.update(0,0,45);assert.notEqual(original,b.group.children[0]);console.log({nSeam,maxSeam,maxDelta,countExact,countRaw});a.dispose();b.dispose();
});
