import * as T from '../vendor/three/three.module.min.js';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {ROVER_SOURCE} from './lezalit-rover-v099.mjs';
// Actual four source tire centerlines; independent persistent segments.
export const TRACK_PIVOTS=ROVER_SOURCE.trackPivots;
export function contactAt(p,x,z){const a=p.yawRad+Math.PI;return[p.x+x*Math.cos(a)+z*Math.sin(a),p.z-x*Math.sin(a)+z*Math.cos(a)];}
export function makeTrackLayer(scene){const m=new T.MeshStandardMaterial({color:0x51483a,roughness:1,transparent:true,opacity:.64,depthWrite:false,side:T.DoubleSide});const mesh=new T.Mesh(new T.BufferGeometry(),m);mesh.name='Four source-wheel terrain-aligned rover tracks';mesh.renderOrder=3;scene.add(mesh);return mesh;}
export function updateTrackLayer(mesh,tracks,cx,cz){if(!mesh||!tracks)return;const last=tracks.at(-1),key=(last?last.x+':'+last.z+':'+last.yawRad:'empty')+':'+tracks.length+':'+Math.floor(cx/38)+':'+Math.floor(cz/38);if(mesh.userData.key===key)return;mesh.userData.key=key;
 const p=[],ix=[];for(let i=1;i<tracks.length;i++){const a=tracks[i-1],b=tracks[i];if(Math.hypot(b.x-cx,b.z-cz)>130||Math.hypot(b.x-a.x,b.z-a.z)>2)continue;
  for(const [wx,wz] of TRACK_PIVOTS){const A=contactAt(a,wx,wz),B=contactAt(b,wx,wz),dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz);if(len<.015)continue;const qx=-dz/len*ROVER_SOURCE.trackHalfWidthM,qz=dx/len*ROVER_SOURCE.trackHalfWidthM,from=p.length/3;for(const [x,z] of [[A[0]+qx,A[1]+qz],[A[0]-qx,A[1]-qz],[B[0]+qx,B[1]+qz],[B[0]-qx,B[1]-qz]])p.push(x,terrainHeight(x,z)+.033,z);ix.push(from,from+1,from+2,from+1,from+3,from+2);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();if(p.length)g.computeBoundingSphere();mesh.geometry.dispose();mesh.geometry=g;mesh.visible=ix.length>0;mesh.userData.segments=ix.length/6;
}
