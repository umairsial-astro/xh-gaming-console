import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {DepthBuffer,coveredCrewHallCell} from '../src/software-raster-source-occlusion-v149.mjs';
const W=96,H=64;
function fixture(){
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(4200*3),3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.position.z=-5;mesh.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(69,W/H,.045,700);camera.updateMatrixWorld(true);
 const bounds=new T.Box3(new T.Vector3(-.4,-.4,-.2),new T.Vector3(.4,.4,.2)),buf=new DepthBuffer(W,H,new Uint8ClampedArray(W*H*4));
 const depth=v=>{buf.depth.fill(v);buf.depthTileMin.fill(0);buf.markDepthTiles(0,W-1,0,H-1);};
 const hidden=(cell=bounds)=>coveredCrewHallCell(buf,mesh,camera,camera.matrixWorldInverse,camera.projectionMatrix.elements[0]*W/2,camera.projectionMatrix.elements[5]*H/2,W,H,cell);
 return {mesh,camera,bounds,buf,depth,hidden};
}
test('complete current opaque depth can reject only demonstrably hidden static source cells',()=>{
 const f=fixture();assert.equal(f.hidden(),false);f.depth(.5);assert.equal(f.hidden(),true);
 f.depth(.1);assert.equal(f.hidden(),false);f.depth(.5);f.buf.depth[(H/2)*W+W/2]=0;f.buf.markDepthTiles(0,W-1,0,H-1);assert.equal(f.hidden(),false);
 f.depth(.5);assert.equal(f.hidden(),true);f.buf.reset(new Uint8ClampedArray(W*H*4));assert.equal(f.hidden(),false);
});
test('near/far, malformed/moving source and non-perspective cameras conservatively fall back',()=>{
 const f=fixture();f.depth(.5);
 f.mesh.position.z=0;f.mesh.updateMatrixWorld(true);assert.equal(f.hidden(),false);
 f.mesh.position.z=-701;f.mesh.updateMatrixWorld(true);assert.equal(f.hidden(),false);
 f.mesh.position.z=-5;f.mesh.updateMatrixWorld(true);assert.equal(f.hidden(),true);
 const projection=new T.OrthographicCamera(-1,1,1,-1,.045,700);projection.updateMatrixWorld(true);assert.equal(coveredCrewHallCell(f.buf,f.mesh,projection,projection.matrixWorldInverse,1,1,W,H,f.bounds),false);
 const invalid=f.bounds.clone();invalid.min.x=NaN;assert.equal(f.hidden(invalid),false);f.mesh.matrixWorld.elements[3]=1;assert.equal(f.hidden(),false);f.mesh.matrixWorld.elements[3]=0;
 f.mesh.geometry.attributes.position.needsUpdate=true;assert.equal(f.hidden(),false);
});
