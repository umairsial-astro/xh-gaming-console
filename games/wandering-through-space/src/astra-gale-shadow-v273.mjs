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
  const g=o.geometry,p=g.attributes.position,ix=g.index,xy=new Float32Array(p.count*2);xy.fill(NaN);vertexCount+=p.count;
  for(let i=0;i<p.count;i++){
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
function drape(terrain,bounds,field){
 const [l,t,r,b]=bounds,p=[],uv=[],ind=[],matrix=new T.Matrix4().copy(terrain.matrixWorld).invert(),world=new T.Matrix4(),v=new T.Vector3();
 // Use exactly the local measured and context mesh triangles intersecting
 // the mask, with their original diagonal/height, not a floating flat quad.
 terrain.updateWorldMatrix(true,true);matrix.copy(terrain.matrixWorld).invert();
 terrain.traverse(o=>{
  // The coarse registered context mesh is the measured playable source
  // too; it deliberately lacks the local terrain-detail material flag.
  // Admit that exact validated source by identity/name, never a horizon.
  const context=!!(field.contextCollision&&o.name==='GALE_REGISTERED_VISUAL_CONTEXT_12M'&&o.userData.sourcePlayableContext===true&&o.userData.sourceVisualOnly===false);
  if(!o.isMesh||!(o.material?.userData?.receiverTerrain||context)||!o.geometry?.attributes.position)return;
  const local=field.localBounds;
  // The context is a non-overlapping ring around the exact local mesh;
  // no need to scan its much larger triangle set for a wholly local mask.
  if(context&&local&&l>local.min.x&&r<local.max.x&&t>local.min.z&&b<local.max.z)return;
  if(!context&&local&&(r<local.min.x||l>local.max.x||b<local.min.z||t>local.max.z))return;
  const g=o.geometry,a=g.attributes.position,ix=g.index;world.multiplyMatrices(matrix,o.matrixWorld);
  const pts=[];for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(world);pts.push(v.x,v.y,v.z);}
  for(let i=0;i<(ix?.count??a.count);i+=3){
   const ids=[0,1,2].map(j=>(ix?ix.getX(i+j):i+j)*3),x=ids.map(k=>pts[k]),z=ids.map(k=>pts[k+2]);if(Math.min(...x)>r||Math.max(...x)<l||Math.min(...z)>b||Math.max(...z)<t)continue;
   for(const k of ids){ind.push(p.length/3);p.push(pts[k],pts[k+1]+.008,pts[k+2]);uv.push((pts[k]-l)/(r-l),(pts[k+2]-t)/(b-t));}
  }
 });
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
 const geom=drape(rec.root,projected.bounds,rec.field);if(!geom){if(old){old.valid=false;old.mesh.visible=false;old.last=now;}return false;}
 let record=old;
 if(!record){
  const map=new T.DataTexture(pixels,SIZE,SIZE,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.userData.sourceTopUV=true;map.minFilter=map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
  const material=new T.MeshBasicMaterial({color:0xffffff,map,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(geom,material);mesh.name=mark;mesh.renderOrder=15;rec.root.add(mesh);record={mesh,map,key:k,last:now,source,updates:0};rec.visualShadow=record;
 }else{
  record.mesh.geometry.dispose();record.mesh.geometry=geom;record.map.image.data=pixels;record.map.needsUpdate=true;
 }
 record.valid=true;record.key=k;record.last=now;record.source=source;record.updates++;record.coverage=coverage;record.vertexCount=projected.vertexCount;record.triangleCount=projected.triangleCount;record.bounds=projected.bounds;record.mesh.visible=true;record.mesh.material.opacity=opacity;return true;
}
export function releaseAstraGaleVisualShadow(rec){const q=rec?.visualShadow;if(!q)return;delete rec.visualShadow;q.mesh.removeFromParent();q.mesh.geometry.dispose();q.mesh.material.dispose();q.map.dispose();}
