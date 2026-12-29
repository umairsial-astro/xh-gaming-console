import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {buildLandscape} from '../src/surface-art-mars-hysteresis-v150.mjs';
import {terrainHeight} from '../src/surface-physics-core-mars-v118.mjs';
import {activateGroundFrame} from '../src/mars-ground-frame-v134.mjs';
import {radialFromGeo} from '../src/mars-geodesic-flight-v133.mjs';

// This exercises actual active streamed geometry rather than just a tile-plan
// function. The remote source fixture represents a valid local map origin,
// not a claim of flying there from the story start.
test('distant, CTX transition and rebased Mars source edges stay closed across altitude and view changes',()=>{
 activateGroundFrame(null);
 const scene=new T.Scene();scene.fog=new T.FogExp2(0xb48b69,.00032);
 const landscape=buildLandscape(scene,'low',true,{deferUntilGround:true});
 const ray=new T.Raycaster();const down=new T.Vector3(0,-1,0);
 let cases=0,matches=0,hits=0,maxError=0;
 function inspect(x,z,alt,yaw){
  landscape.updateLOD(x,z,alt);
  const camera=new T.PerspectiveCamera(69,480/330,.08,52000);
  camera.position.set(x,terrainHeight(x,z)+alt+1.6,z);
  camera.lookAt(x+100*Math.cos(yaw),camera.position.y-10,z+100*Math.sin(yaw));
  landscape.updateView(camera);scene.updateMatrixWorld(true);
  const edges=new Map(),meshes=[];let equalEdges=0,localError=0;
  for(const {root,size} of landscape.tiles.values()){
   meshes.push(root);const p=root.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getZ(i);
    if(Math.min(Math.abs(a),Math.abs(a-size),Math.abs(b),Math.abs(b-size))>1e-5)continue;
    const xx=root.position.x+a,zz=root.position.z+b,y=p.getY(i)+root.position.y;
    const key=xx.toFixed(5)+':'+zz.toFixed(5);
    if(edges.has(key)){assert.equal(y,edges.get(key),'shared visible edge at '+key);equalEdges++;}
    else edges.set(key,y);
   }
  }
  assert(equalEdges>1000,'nontrivial shared-edge coverage at every frame');
  for(let dz=-9;dz<=9;dz+=3)for(let dx=-9;dx<=9;dx+=3){
   const xx=x+dx+.371,zz=z+dz+.319,y=terrainHeight(xx,zz);
   ray.set(new T.Vector3(xx,y+300,zz),down);
   const hit=ray.intersectObjects(meshes,false)[0];
   assert(hit,'missing actual rendered terrain at '+xx+','+zz);
   localError=Math.max(localError,Math.abs(hit.point.y-y));hits++;
  }
  assert(localError<.002,'near source rendered floor must agree with gameplay floor within 2 mm');
  cases++;matches+=equalEdges;maxError=Math.max(maxError,localError);
  console.log('source terrain case',x,z,alt,yaw,'tiles',meshes.length,'shared edges',equalEdges,'max floor error m',localError);
 }
 try{
  // Actual distant home chart, near CTX source edge; cross low/high hysteresis.
  for(const args of [[799999.9,399999.9,150,0],[800000.1,400000.1,105,Math.PI],[800038.1,400038.1,69,0],[800040,400040,110,Math.PI],[11854,37,60,Math.PI],[11857,39,110,0]])inspect(...args);
  // Actual remote source chart, cross physical 38/152m cells and frame zero,
  // change camera azimuth and altitude without changing source datum.
  const radial=radialFromGeo(18,-133),east=radialFromGeo(18,-132.999).sub(radialFromGeo(18,-133.001));
  east.addScaledVector(radial,-east.dot(radial)).normalize();
  activateGroundFrame({version:1,origin:radial.toArray(),east:east.toArray()});
  for(const args of [[37.999,151.999,169,0],[38.001,152.001,105,Math.PI],[38.1,152.1,69,0],[-.01,-.01,110,Math.PI]])inspect(...args);
  assert.equal(cases,10);assert.equal(hits,490);assert(matches>80000);
  console.log('actual source geometry edge/floor regression',cases,hits,matches,'max floor error m',maxError);
 }finally{landscape.dispose();activateGroundFrame(null);}
});
