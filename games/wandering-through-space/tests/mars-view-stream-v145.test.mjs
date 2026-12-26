import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {captureMarsView,planMarsViewTiles,viewMaySeeMacro} from '../src/mars-view-stream-v145.mjs';
const E=3999880,C=38,M=152;
function cam(x,z,alt,yaw){const c=new T.PerspectiveCamera(69,1.45,.08,35000);c.position.set(x,alt+1.6,z);c.lookAt(x+Math.cos(yaw)*100,alt,z+Math.sin(yaw)*100);c.updateMatrixWorld(true);return c;}
function coverage(plan,x,z){const counts=new Map();for(const v of plan.want.values()){const n=v.size/C;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(v.ix*n+i)+':'+(v.iz*n+j);counts.set(k,(counts.get(k)||0)+1);}}const mx=Math.floor(x/M),mz=Math.floor(z/M),r=plan.radius;assert.equal(counts.size,(2*r+1)**2*16);for(const n of counts.values())assert.equal(n,1);for(let j=(mz-r)*4;j<(mz+r+1)*4;j++)for(let i=(mx-r)*4;i<(mx+r+1)*4;i++)assert.equal(counts.get(i+':'+j),1);}
test('Camera-aware fine selection never leaves holes or changes physical near cells; high flight reduces loaded meshes',()=>{
 for(const [x,z,alt] of [[0,0,0],[76,76,0],[12050,6100,5],[0,0,140],[76,76,140]]){
  const old=planMarsViewTiles(x,z,alt,{software:true,extent:E}),view=captureMarsView(cam(x,z,alt,0)),p=planMarsViewTiles(x,z,alt,{software:true,extent:E,view});coverage(p,x,z);assert.ok(p.want.size<=old.want.size);
  const tx=Math.floor(x/C),tz=Math.floor(z/C);assert.equal(p.want.get('f:'+tx+':'+tz).res,16);
  if(alt>80)assert.ok(p.want.size<=old.want.size*.7);
  if(alt<60)for(const v of old.want.values())if(v.size===C&&viewMaySeeMacro(Math.floor(v.ix/4),Math.floor(v.iz/4),view))assert.deepEqual(p.want.get('f:'+v.ix+':'+v.iz),v);
  const turned=planMarsViewTiles(x,z,alt,{software:true,extent:E,view:captureMarsView(cam(x,z,alt,Math.PI))});coverage(turned,x,z);
 }
});
test('View token hysteresis is stable under ordinary head motion, changes on real turn',()=>{const a=captureMarsView(cam(76,76,0,0));const b=captureMarsView(cam(76,76,0,.2),a);assert.equal(a.token,b.token);const c=captureMarsView(cam(76,76,0,Math.PI),b);assert.notEqual(a.token,c.token);});
