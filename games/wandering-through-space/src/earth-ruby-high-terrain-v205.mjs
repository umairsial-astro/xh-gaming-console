// Optional hardware High exact measured Ruby Beach source. The binary is
// already published (USGS 3DEP locked ID 40916, EPSG:32610; see source manifest).
// No additional image, terrain outside the crop, bathymetry or fabricated detail.
import * as T from '../vendor/three/three.module.min.js';
import {RUBY,rubyCanWalk} from '../assets/planetary/earth/ruby-beach/earth-ruby-height.mjs';
const H=320,N=161,S=2,DATUM=RUBY.datumNavd88M,LEFT=-160,RIGHT=160;
const SHA='4d6678322a7951ea7315e025187777a697592ff0ddc9698f1cf3c4d69ee5a762';
const URL1M=new URL('../assets/planetary/earth/ruby-beach/height-source-1m.bin',import.meta.url).href;
const close=(a,b,t=.00018)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
export const RUBY_HIGH_SOURCE=Object.freeze({url:URL1M,sha256:SHA,sourcePostingM:1,displaySpacingM:S,opticalPostingM:1,sourceSamples:H*H,sourceBoundsUTM:Object.freeze([393707,5284814,394027,5285134]),crs:'EPSG:32610'});
async function digest(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');}
export async function decodeRubyElevation1m(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==H*H*4||await digest(buffer)!==SHA)throw Error('Ruby Beach high source integrity mismatch');
 const a=new Float32Array(H*H),v=new DataView(buffer);for(let i=0;i<a.length;i++){const y=v.getFloat32(i*4,true);if(!Number.isFinite(y)||y<1||y>38)throw Error('Ruby Beach high source elevation invalid');a[i]=y;}return a;
}
// Original source pixel centres at x/z=.5,1.5,...319.5m within crop. Match
// current exporter at existing boundary: nearest valid source edge, never
// extrapolate; outer 2m guard prevents walking on edge.
function centerSample(grid,x,z){
 x=Math.max(0,Math.min(H-1,x-.5));z=Math.max(0,Math.min(H-1,z-.5));const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,r=Math.min(i+1,H-1),b=Math.min(j+1,H-1);
 return (grid[j*H+i]*(1-u)*(1-v)+grid[j*H+r]*u*(1-v)+grid[b*H+i]*(1-u)*v+grid[b*H+r]*u*v)-DATUM;
}
export function buildRubyHighGeometry(root,field,legacyGrid,source){
 if(!field?.measuredSourceValidated||!(legacyGrid instanceof Float32Array)||legacyGrid.length!==81*81||!(source instanceof Float32Array)||source.length!==H*H)throw Error('Ruby Beach high source prerequisites');
 root.updateMatrixWorld(true);
 let mesh=null;root.traverse(o=>{if(o.isMesh){if(mesh)throw Error('Ruby Beach unexpected high source meshes');mesh=o;}});
 const old=mesh?.geometry,uv=old?.attributes?.uv,pos=old?.attributes?.position,texture=mesh?.material?.map;
 if(!old||!uv||!pos||!texture||texture.image?.width!==320||texture.image?.height!==320||texture.flipY!==false||!mesh.matrixWorld.elements.every((a,i)=>close(a,(i%5===0?1:0),1e-7)))throw Error('Ruby Beach high source coordinate/optical mismatch');
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);if(!close(uv.getX(i),(x-LEFT)/320,1e-6)||!close(uv.getY(i),(z-LEFT)/320,1e-6))throw Error('Ruby Beach high source UV mismatch');}
 // Registration cross-check independently against every original 4m lattice
 // vertex. Do not rely solely on file name / hash or source metadata.
 for(let j=0;j<81;j++)for(let i=0;i<81;i++)if(!close(centerSample(source,i*4,j*4),legacyGrid[j*81+i]))throw Error('Ruby Beach high source registration mismatch');
 const P=new Float32Array(N*N*3),U=new Float32Array(N*N*2),I=new Uint16Array((N-1)*(N-1)*6),height=new Float32Array(N*N),mapGrid=new Float32Array(N*N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=j*N+i,x=LEFT+i*S,z=LEFT+j*S,y=centerSample(source,i*S,j*S);if(!Number.isFinite(y))throw Error('Ruby Beach high source invalid sample');P.set([x,y,z],k*3);U.set([i/(N-1),j/(N-1)],k*2);height[k]=P[k*3+1];mapGrid[k]=rubyCanWalk(legacyGrid,x,z)?height[k]:NaN;
 }
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;I.set([a,c,b,b,c,d],(j*(N-1)+i)*6);}
 const sourceHeightAt=(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<LEFT||x>RIGHT||z<LEFT||z>RIGHT)return NaN;
  const a=(x-LEFT)/S,b=(z-LEFT)/S,i=Math.min(N-2,Math.floor(a)),j=Math.min(N-2,Math.floor(b)),u=a-i,v=b-j,k=j*N+i,A=height[k],B=height[k+1],C=height[k+N],D=height[k+N+1];
  return u+v<=1?A+u*(B-A)+v*(C-A):D+(1-u)*(C-D)+(1-v)*(B-D);
 };
 const heightAt=(x,z)=>rubyCanWalk(legacyGrid,x,z)?sourceHeightAt(x,z):NaN,start={x:field.start.x,z:field.start.z,y:heightAt(field.start.x,field.start.z)};
 if(!Number.isFinite(start.y)||!Number.isFinite(heightAt(start.x,start.z+2.3)))throw Error('Ruby Beach high source safe spawn unavailable');
 let geometry;try{geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(P,3));geometry.setAttribute('uv',new T.BufferAttribute(U,2));geometry.setIndex(new T.BufferAttribute(I,1));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const bounds=geometry.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 return {mesh,geometry,field:{...field,bounds,size,resolution:N,grid:mapGrid,heightAt,sourceHeightAt,start,sourceSpacingM:1,displaySpacingM:S,opticalPostingM:1,highSourceValidated:true}};
 }catch(e){geometry?.dispose();throw e;}
}
export async function prepareRubyHighTerrain({root,field,legacyGrid,fetchImpl=globalThis.fetch}){
 const response=await fetchImpl(URL1M);if(!response.ok)throw Error('Ruby Beach optional 1m source unavailable: '+response.status);
 const source=await decodeRubyElevation1m(await response.arrayBuffer()),result=buildRubyHighGeometry(root,field,legacyGrid,source);
 // Transactional install only after full validation; no material/texture
 // reload. Old geometry no longer used by this one verified mesh.
 const old=result.mesh.geometry;result.mesh.geometry=result.geometry;old.dispose();return result.field;
}
