import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {clipDepth,clipCelestialViewport,projectVertex,DepthBuffer,SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {createHash} from 'node:crypto';
const W=320,H=220,fx=180,fy=180,near=1e-6;
const make=(x,y,z,u,v)=>[x,y,z,u,v,.92,.73,.51,0,.25,.4,.5],xyz=v=>new T.Vector3(v[0],v[1],v[2]);
function projectedFan(poly){return poly.map(v=>projectVertex(v,fx,fy,W,H));}
function perspectiveAt(p,x,y){
 for(let j=1;j<p.length-1;j++){const [a,b,c]=[p[0],p[j],p[j+1]],det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(det)<1e-10)continue;const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/det,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;let q=a[2]*w+b[2]*u+c[2]*v;return {q,uv:[3,4,9,10,11].map(k=>(a[k]*w+b[k]*u+c[k]*v)/q)};}
 return null;
}
test('stable camera-plane clipping retains exact source projective UV/attributes and depth against independent triangle rays',()=>{
 const entirely=[make(-.5,-.5,5,0,0),make(.5,-.5,5,1,0),make(0,.5,5,.5,1)];assert.deepEqual(clipCelestialViewport(entirely,fx,fy,W,H),entirely);
 const outside=[make(20,2,3,0,0),make(25,-3,4,1,0),make(30,5,5,.5,1)];assert.equal(clipCelestialViewport(outside,fx,fy,W,H).length,0);
 const fixtures=[
 [make(-400,-130,-20,0,0),make(430,-500,100,.9,.1),make(200,500,180,.3,.8)],
 [make(-3,-2,-1,.05,.2),make(5,-5,8,.9,.1),make(0,6,8,.2,.9)],
 [make(-20,25,2e-6,.2,.3),make(20,-10,12,.8,.2),make(1,3,20,.1,.9)],
 [make(-100,10,2,.2,.2),make(40,-100,70,.7,.2),make(70,100,50,.9,.9)]
 ];let hits=0,maxUV=0,maxDepth=0;
 for(const v of fixtures){
  const poly=clipCelestialViewport(clipDepth(v,near,true),fx,fy,W,H),p=projectedFan(poly);assert(p.length>=3);for(const a of p){assert(a.every(Number.isFinite));assert(a[0]>=-2.000001&&a[0]<=W+2.000001&&a[1]>=-2.000001&&a[1]<=H+2.000001);}
  const buf=new DepthBuffer(W,H,new Uint8ClampedArray(W*H*4));for(let j=1;j<p.length-1;j++)buf.triangle(p[0],p[j],p[j+1]);const tri=new T.Triangle(...v.map(xyz)),ray=new T.Ray(new T.Vector3(),new T.Vector3()),hit=new T.Vector3(),bary=new T.Vector3();
  for(let y=1;y<H;y+=3)for(let x=1;x<W;x+=3){ray.direction.set((x+.5-W*.5)/fx,(H*.5-y-.5)/fy,1).normalize();if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)||hit.z<near)continue;tri.getBarycoord(hit,bary);if(Math.min(bary.x,bary.y,bary.z)<1e-6)continue;
   const actual=perspectiveAt(p,x+.5,y+.5);assert(actual);const attrs=[3,4,9,10,11].map(k=>bary.x*v[0][k]+bary.y*v[1][k]+bary.z*v[2][k]);for(let k=0;k<attrs.length;k++)maxUV=Math.max(maxUV,Math.abs(attrs[k]-actual.uv[k]));assert(Math.abs(actual.q-1/hit.z)<1e-8*Math.max(1,1/hit.z));const d=buf.depth[y*W+x];assert(d>0);maxDepth=Math.max(maxDepth,Math.abs(d-1/hit.z)/Math.max(1e-10,1/hit.z));hits++;
  }
 }
 assert(hits>10000);assert(maxUV<1e-7);assert(maxDepth<1e-6);console.log('source rays',hits,'max perspective attr error',maxUV,'max Float32 depth relative',maxDepth);
});
test('unaffected ordinary geometry, distant celestial sphere, opaque/transparent foreground and near non-celestial clipping retain exact raster pixels and depth',()=>{
 const scene=new T.Scene();scene.background=new T.Color(0x202124);const camera=new T.PerspectiveCamera(62,W/H,.001,1000);camera.lookAt(0,0,-1);scene.add(camera);
 const far=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0xb97745}));far.position.set(5,1,-20);far.scale.setScalar(2);far.userData.cpuCelestialRangeKm=1e6;scene.add(far);
 const solid=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xabb5ba,metalness:.4}));solid.position.set(-.2,0,-3);scene.add(solid);
 const glass=new T.Mesh(new T.BoxGeometry(.5,.9,.1),new T.MeshBasicMaterial({color:0x88bbee,transparent:true,opacity:.3,depthWrite:false}));glass.position.set(.3,.1,-2);scene.add(glass);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-3,-1,-.001,.3,-.2,-3,.6,.2,-4],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,1],2));const t=new T.Mesh(g,new T.MeshBasicMaterial({color:0x66805e,side:T.DoubleSide}));scene.add(t);
 scene.updateMatrixWorld(true);const raster=new SoftwareRaster();
 // Exact .55.32 baseline hashes of RGBA bytes, Float32 reciprocal depth
 // bytes, and coverage counters for these same deterministic poses.
 const hashes=["4040370aba521d8d2f1ccb06f2b405fc380baf82bbe420d835675db4e1d97ba3", "8b88474ca4f33fca804a8a9b8bf675e89d8ec6968eb478ccb55e18831425626a", "60003fddb9261a0dc5d8a3d2baf1bfdb694dcda3ddb42646b161c54ea363300c", "e91ef48dfd517dfba9ef19a3b69609d797120c7e0023aa151cc11c1e53a1ffd9", "5bf50adc844064f40ad50c82a31b97e2fa31cde43a1ac399ca20d539f7cd9ea0", "628a5e043ed095939099ad4861db8447cdc93971aca137bb737ae26cf9276c41", "34cb6aed8c023f24ceac23753912d16b2f8f78aadefe20785f259c339dee09db", "fb4a6ccad032c0a874b3e72cf83d3588f476215488d5f5c9c409568b5030d47a"];
 for(let i=0;i<8;i++){camera.position.x=i*.015;camera.lookAt(0,0,-1);scene.updateMatrixWorld(true);const pixels=new Uint8ClampedArray(W*H*4),result=raster.draw(scene,camera,{data:pixels,width:W,height:H},W,H),hash=createHash('sha256').update(pixels).update(Buffer.from(raster.buffer.depth.buffer)).update(JSON.stringify(result)).digest('hex');assert.equal(hash,hashes[i]);}
 console.log('eight ordinary/distant source poses: full RGBA, Float32 depth, coverage counters exact');
});
