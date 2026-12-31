import * as T from '../vendor/three/three.module.min.js';
import {COMPACT_BODY,RETAINED_BOW} from './station-compact-body-v222.mjs';
import {ENCLOSURE_FAIRING} from './station-enclosure-fairing-v221.mjs';
import {WING_ART} from './station-wing-art-v218.mjs';

// Game-art-only directional silhouette from the visible original station
// meshes. A bounded soft mask projected onto the existing measured Gale
// triangles, not a physical light transport solver or new terrain.
// Same transparent depth-tested overlay in software and hardware scenes.
const SIZE=128,STEP=4,MIN_SUN=.20,REFRESH_MS=200;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=Number.isFinite;
const groups=[COMPACT_BODY,RETAINED_BOW,ENCLOSURE_FAIRING,WING_ART];
const mark='Astra source-projected Gale visual shadow';
// UV seams, panel normals and material boundaries duplicate many exact
// positions in the original authored hull. Shadow projection depends on
// position only within one mesh (not UV/normal). Reuse only an earlier
// bit-identical coordinate for the same position attribute generation.
// Keep original vertex and index order, including invalid projected samples.
const samePositionGroups=new WeakMap();
function sourcePositionGroups(p){
 if(p.isInterleavedBufferAttribute||p.normalized||p.itemSize!==3||!(p.array instanceof Float32Array)||p.count<24||p.version!==0)return null;
 const old=samePositionGroups.get(p);if(old?.array===p.array&&old.count===p.count)return old.groups;
 const first=new Map(),groups=new Uint32Array(p.count),a=p.array,part=v=>Object.is(v,-0)?'-0':String(v);
 let distinct=0;
 for(let i=0;i<p.count;i++){const k=i*3,x=a[k],y=a[k+1],z=a[k+2];if(!finite(x+y+z)){groups[i]=i;distinct++;continue;}
  const key=part(x)+','+part(y)+','+part(z);const previous=first.get(key);if(previous===undefined){first.set(key,i);groups[i]=i;distinct++;}else groups[i]=previous;
 }
 const result=distinct<p.count?groups:null;samePositionGroups.set(p,{array:p.array,count:p.count,groups:result});return result;
}

function sourceProject(root,field,origin,scale,sun){
 const meshes=[],v=new T.Vector3(),sets=[];let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 root.updateWorldMatrix(true,true);
 for(const name of groups){
  const q=root.getObjectByName(name);if(!q)return null;
  q.traverseVisible(o=>{const m=o.material;if(o.isMesh&&o.geometry?.attributes.position&&m?.visible&&!m.transparent&&!Array.isArray(m))meshes.push(o);});
 }
 if(!meshes.length)return null;
 const h=field.heightAt(origin[0],origin[2]);if(!finite(h))return null;
 let vertexCount=0,triangleCount=0;
 for(const o of meshes){
  const g=o.geometry,p=g.attributes.position,ix=g.index,xy=new Float32Array(p.count*2);xy.fill(NaN);vertexCount+=p.count;const duplicates=sourcePositionGroups(p);
  for(let i=0;i<p.count;i++){
   const first=duplicates?.[i];if(first!==undefined&&first!==i){xy[i*2]=xy[first*2];xy[i*2+1]=xy[first*2+1];continue;}
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).divideScalar(scale);v.x+=origin[0];v.y+=origin[1];v.z+=origin[2];
   // Project toward the current visible game Sun; refine once with actual
   // measured height at the projected sample, never invent a ground plane
   // outside the data domain.
   let d=Math.max(0,(v.y-h)/sun.y),x=v.x-sun.x*d,z=v.z-sun.z*d,terrain=field.heightAt(x,z);
   if(!finite(terrain))continue;
   d=Math.max(0,(v.y-terrain)/sun.y);x=v.x-sun.x*d;z=v.z-sun.z*d;
   if(!finite(field.heightAt(x,z)))continue;
   xy[i*2]=x;xy[i*2+1]=z;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);
  }
  triangleCount+=(ix?.count??p.count)/3;sets.push({xy,ix,count:ix?.count??p.count});
 }
 if(!finite(l+r+t+b)||r-l<1||b-t<1||r-l>220||b-t>220)return null;
 // Leave at least one transparent texel around every source edge.
 const bounds=[Math.floor((l-STEP)/STEP)*STEP,Math.floor((t-STEP)/STEP)*STEP,Math.ceil((r+STEP)/STEP)*STEP,Math.ceil((b+STEP)/STEP)*STEP];
 return {sets,bounds,vertexCount,triangleCount};
}
function rasterMask(projected){
 const {sets,bounds:[l,t,r,b]}=projected,s=new Uint8Array(SIZE*SIZE),pixels=new Uint8Array(SIZE*SIZE*4),fx=SIZE/(r-l),fy=SIZE/(b-t);
 const edge=(ax,ay,bx,by,x,y)=>(bx-ax)*(y-ay)-(by-ay)*(x-ax);
 for(const {xy,ix,count} of sets)for(let i=0;i<count;i+=3){
  const a=(ix?ix.getX(i):i)*2,c=(ix?ix.getX(i+1):i+1)*2,d=(ix?ix.getX(i+2):i+2)*2;
  const ax=(xy[a]-l)*fx,ay=(xy[a+1]-t)*fy,bx=(xy[c]-l)*fx,by=(xy[c+1]-t)*fy,cx=(xy[d]-l)*fx,cy=(xy[d+1]-t)*fy;
  if(!finite(ax+ay+bx+by+cx+cy))continue;
  const area=edge(ax,ay,bx,by,cx,cy);if(Math.abs(area)<1e-6)continue;
  const sg=Math.sign(area),xmin=clamp(Math.floor(Math.min(ax,bx,cx)),0,SIZE-1),xmax=clamp(Math.ceil(Math.max(ax,bx,cx)),0,SIZE-1),ymin=clamp(Math.floor(Math.min(ay,by,cy)),0,SIZE-1),ymax=clamp(Math.ceil(Math.max(ay,by,cy)),0,SIZE-1);
  for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){const j=y*SIZE+x;if(s[j])continue;const xx=x+.5,yy=y+.5;
   if(sg*edge(ax,ay,bx,by,xx,yy)>=-.001&&sg*edge(bx,by,cx,cy,xx,yy)>=-.001&&sg*edge(cx,cy,ax,ay,xx,yy)>=-.001)s[j]=1;
  }
 }
 let coverage=0;
 // A one-texel penumbra is a restrained art approximation. Union mask
 // prevents dark overlap at the many shared source panels.
 for(let y=1;y<SIZE-1;y++)for(let x=1;x<SIZE-1;x++){
  let a=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)a+=s[(y+j)*SIZE+x+i]*(i===0&&j===0?4:i===0||j===0?2:1);
  const k=(y*SIZE+x)*4;pixels[k]=16;pixels[k+1]=14;pixels[k+2]=12;pixels[k+3]=Math.round(a*255/16);if(a)coverage++;
 }
 return {pixels,coverage};
}
// Cache only the current drape, with the exact contributing measured mesh
// identities, renderer attribute versions and relative transform. No extra
// terrain vertex cache, approximate matrix comparison, or unbounded history.
function drapeSources(terrain,bounds,field){
 const [l,t,r,b]=bounds,sources=[],matrix=new T.Matrix4(),world=new T.Matrix4();
 terrain.updateWorldMatrix(true,true);matrix.copy(terrain.matrixWorld).invert();
 terrain.traverse(o=>{
  // The registered playable context ring is also measured; horizon art is not.
  const context=!!(field.contextCollision&&o.name==='GALE_REGISTERED_VISUAL_CONTEXT_12M'&&o.userData.sourcePlayableContext===true&&o.userData.sourceVisualOnly===false);
  if(!o.isMesh||!(o.material?.userData?.receiverTerrain||context)||!o.geometry?.attributes.position)return;
  const local=field.localBounds;
  if(context&&local&&l>local.min.x&&r<local.max.x&&t>local.min.z&&b<local.max.z)return;
  if(!context&&local&&(r<local.min.x||l>local.max.x||b<local.min.z||t>local.max.z))return;
  const g=o.geometry,a=g.attributes.position,ix=g.index;world.multiplyMatrices(matrix,o.matrixWorld);
  sources.push({o,g,a,ix,array:a.array,indexArray:ix?.array,version:a.version,indexVersion:ix?.version,count:a.count,indexCount:ix?.count,itemSize:a.itemSize,normalized:a.normalized,world:world.clone()});
 });
 return sources;
}
function sameDrape(old,terrain,field,bounds,sources){
 const prior=old?.drape;
 return !!(prior&&prior.terrain===terrain&&prior.field===field&&bounds.every((v,i)=>v===prior.bounds[i])&&sources.length===prior.sources.length&&sources.every((q,i)=>{
  const p=prior.sources[i];return q.o===p.o&&q.g===p.g&&q.a===p.a&&q.ix===p.ix&&q.array===p.array&&q.indexArray===p.indexArray&&q.version!==undefined&&q.version===p.version&&(!q.ix||q.indexVersion!==undefined&&q.indexVersion===p.indexVersion)&&q.count===p.count&&q.indexCount===p.indexCount&&q.itemSize===p.itemSize&&q.normalized===p.normalized&&q.world.equals(p.world);
 }));
}
function drape(bounds,sources){
 const [l,t,r,b]=bounds,p=[],uv=[],ind=[],v=new T.Vector3();
 // Preserve original traversal, triangle order, double precision transform
 // and final Float32 positions/UVs. Reuse the exact same measured source
 // vertex within each source mesh. This visual-only unlit overlay has no
 // vertex normals or independent UV seams: both attributes depend only
 // on that source index and this exact drape's transform and bounds.
 for(const {a,ix,world} of sources){
  const pts=new Float64Array(a.count*3),used=new Int32Array(a.count);used.fill(-1);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(world);const k=i*3;pts[k]=v.x;pts[k+1]=v.y;pts[k+2]=v.z;}
  for(let i=0;i<(ix?.count??a.count);i+=3){
   const i0=(ix?ix.getX(i):i)*3,i1=(ix?ix.getX(i+1):i+1)*3,i2=(ix?ix.getX(i+2):i+2)*3;
   if(Math.min(pts[i0],pts[i1],pts[i2])>r||Math.max(pts[i0],pts[i1],pts[i2])<l||Math.min(pts[i0+2],pts[i1+2],pts[i2+2])>b||Math.max(pts[i0+2],pts[i1+2],pts[i2+2])<t)continue;
   for(let j=0;j<3;j++){const k=j===0?i0:j===1?i1:i2,vertex=k/3;let dst=used[vertex];if(dst<0){dst=p.length/3;used[vertex]=dst;p.push(pts[k],pts[k+1]+.008,pts[k+2]);uv.push((pts[k]-l)/(r-l),(pts[k+2]-t)/(b-t));}ind.push(dst);}
  }
 }
 if(!p.length)return null;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeBoundingSphere();return g;
}
export function updateAstraGaleVisualShadow(rec,source,{originM,scale,sun,day=0,dust=0,pads=1,ramp=0,now=performance.now()}={}){
 if(!rec?.field?.measuredSourceValidated||!rec.root||!source||!Array.isArray(originM)||originM.length!==3||!originM.every(finite)||![1,.001].includes(scale)||!sun||!finite(sun.x+sun.y+sun.z)||!finite(day+dust+pads+ramp+now))return false;
 const old=rec.visualShadow;
 const visibility=clamp((sun.y-MIN_SUN)/.12,0,1)*clamp(day,0,1);if(visibility<.005){if(old)old.mesh.visible=false;return false;}
 const q=source.quaternion,k=[...originM,sun.x,sun.y,sun.z,q.x,q.y,q.z,q.w,pads,ramp],changed=!old||!old.valid||old.source!==source||k.some((v,i)=>Math.abs(v-old.key[i])>(i<3?.75:i<6?.008:i<10?.009:.06));
 const opacity=.54*visibility*(1-.55*clamp(dust,0,1));
 if(old){old.mesh.material.opacity=opacity;old.mesh.visible=old.valid===true;}
 if(!changed||old&&old.source===source&&now-old.last<REFRESH_MS)return !!old?.valid;
 const projected=sourceProject(source,rec.field,originM,scale,sun);
 if(!projected){if(old){old.valid=false;old.mesh.visible=false;old.last=now;}return false;}
 const {pixels,coverage}=rasterMask(projected);if(!coverage){if(old){old.valid=false;old.mesh.visible=false;old.last=now;}return false;}
 const sources=drapeSources(rec.root,projected.bounds,rec.field),reuse=sameDrape(old,rec.root,rec.field,projected.bounds,sources);
 const geom=reuse?old.mesh.geometry:drape(projected.bounds,sources);if(!geom){if(old){old.valid=false;old.mesh.visible=false;old.last=now;}return false;}
 let record=old;
 if(!record){
  const map=new T.DataTexture(pixels,SIZE,SIZE,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.userData.sourceTopUV=true;map.minFilter=map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
  const material=new T.MeshBasicMaterial({color:0xffffff,map,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(geom,material);mesh.name=mark;mesh.renderOrder=15;rec.root.add(mesh);record={mesh,map,key:k,last:now,source,updates:0};rec.visualShadow=record;
 }else{
  if(!reuse){record.mesh.geometry.dispose();record.mesh.geometry=geom;}record.map.image.data=pixels;record.map.needsUpdate=true;
 }
 record.drape={terrain:rec.root,field:rec.field,bounds:projected.bounds,sources};record.valid=true;record.key=k;record.last=now;record.source=source;record.updates++;record.coverage=coverage;record.vertexCount=projected.vertexCount;record.triangleCount=projected.triangleCount;record.bounds=projected.bounds;record.mesh.visible=true;record.mesh.material.opacity=opacity;return true;
}
export function releaseAstraGaleVisualShadow(rec){const q=rec?.visualShadow;if(!q)return;delete rec.visualShadow;q.mesh.removeFromParent();q.mesh.geometry.dispose();q.mesh.material.dispose();q.map.dispose();}
