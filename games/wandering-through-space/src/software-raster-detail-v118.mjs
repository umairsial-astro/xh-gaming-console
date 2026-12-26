import * as T from '../vendor/three/three.module.min.js';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Quantized sRGB lookup with linear interpolation; full hardware pipeline unchanged.
const SRGB_LUT=Float32Array.from({length:4097},(_,i)=>{const v=i/4096;return v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;});
const srgb=v=>{let x=clamp(v,0,1)*4096,i=Math.min(4095,x|0);return SRGB_LUT[i]+(SRGB_LUT[i+1]-SRGB_LUT[i])*(x-i);};
const wrap=(v,n,repeat)=>repeat?((v%n)+n)%n:clamp(v,0,n-1);
// Interpolating projective attributes in reciprocal depth eliminates affine UV seams.
// Vertex: [viewX, viewY, positiveDepth, uvX, uvY, litR,litG,litB,fog].
export function clipDepth(vertices,limit,keepGreater){
 let result=[],a=vertices.at(-1),inside=keepGreater?a[2]>=limit:a[2]<=limit;
 for(const b of vertices){const next=keepGreater?b[2]>=limit:b[2]<=limit;
  if(inside!==next){const t=(limit-a[2])/(b[2]-a[2]);const v=a.map((x,k)=>x+(b[k]-x)*t);v[2]=limit;result.push(v);}
  if(next)result.push(b);a=b;inside=next;
 }return result;
}
export function projectVertex(v,fx,fy,W,H){
 const q=1/v[2],p=[W*.5+v[0]*fx*q,H*.5-v[1]*fy*q,q,v[3]*q,v[4]*q,v[5]*q,v[6]*q,v[7]*q,v[8]*q];if(v.length>9)p.push(v[9]*q,v[10]*q,v[11]*q);return p;
}
// Build a reusable box-filtered mip pyramid so distant photo texture grains
// do not shimmer or show a generic salt-and-pepper pattern. Level selection is
// conservative for perspective triangles; held instrument canvas stays full-res.
export function mipLevels(data,width,height){
 const result=[{data,width,height}];
 while(width>8&&height>8&&result.length<7){
  const w=Math.max(1,Math.floor(width/2)),h=Math.max(1,Math.floor(height/2)),small=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*2*width+x*2)*4,j=(y*w+x)*4;
   for(let k=0;k<4;k++)small[j+k]=(data[i+k]+data[i+4+k]+data[i+width*4+k]+data[i+width*4+4+k])*.25;
  }
  result.push({data:small,width:w,height:h});data=small;width=w;height=h;
 }return result;
}
export function chooseMip(tex,a,b,c,k=3){
 if(!tex?.levels||tex.levels.length<2)return tex;
 const edge=(A,B)=>Math.max(Math.abs(A[k]/A[2]-B[k]/B[2])*tex.width,Math.abs(A[k+1]/A[2]-B[k+1]/B[2])*tex.height)/Math.max(1,Math.hypot(B[0]-A[0],B[1]-A[1]));
 const e1=edge(a,b),e2=edge(b,c),e3=edge(c,a),m=Math.max(Math.min(e1,e2),Math.min(Math.max(e1,e2),e3)),level=clamp(Math.floor(Math.log2(Math.max(1,m)))-1,0,tex.levels.length-1);
 return tex.levelViews?tex.levelViews[level]:{...tex.levels[level],repeatS:tex.repeatS,repeatT:tex.repeatT};
}
export class DepthBuffer {
 constructor(W,H,pixels){this.W=W;this.H=H;this.pixels=pixels;this.depth=new Float32Array(W*H);this.receivers=new Uint8Array(W*H);this.triangles=0;this.fragments=0;}
 reset(pixels){this.pixels=pixels;this.depth.fill(0);this.receivers.fill(0);this.triangles=0;this.fragments=0;}
 triangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true){
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1];
  const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  if(Math.abs(det)<.00005||!Number.isFinite(det))return false;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));
  if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,delta1=b.map((x,i)=>x-a[i]),delta2=c.map((x,i)=>x-a[i]),pixels=this.pixels,z=this.depth;
  tex=chooseMip(tex,a,b,c);const tw=tex?.width,th=tex?.height,td=tex?.data,s=tex?.repeatS,t=tex?.repeatT;const t2=second&&a.length>9?chooseMip(second,a,b,c,9):null,td2=t2?.data;
  let fragments=0;
  for(let y=y0;y<=y1;y++){
   let u=(x0+.5-ax)*du+(y+.5-ay)*eu,v=(x0+.5-ax)*dv+(y+.5-ay)*ev,idx=y*W+x0;
   for(let x=x0;x<=x1;x++,idx++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,atten=clamp((a[8]+delta1[8]*u+delta2[8]*v)*d,0,1),clear=1-atten;
    let pixelAlpha=alpha,r=(a[5]+delta1[5]*u+delta2[5]*v)*d,g=(a[6]+delta1[6]*u+delta2[6]*v)*d,bv=(a[7]+delta1[7]*u+delta2[7]*v)*d;
    if(td){const U=(a[3]+delta1[3]*u+delta2[3]*v)*d,V=(a[4]+delta1[4]*u+delta2[4]*v)*d;
     const xx=wrap(Math.floor(U*tw),tw,s),yy=wrap(Math.floor((1-V)*th),th,t),k=(yy*tw+xx)*4;
     let cr=td[k],cg=td[k+1],cb=td[k+2];if(td2){const weight=clamp((a[11]+delta1[11]*u+delta2[11]*v)*d,0,1);if(weight>.005){const U2=(a[9]+delta1[9]*u+delta2[9]*v)*d,V2=(a[10]+delta1[10]*u+delta2[10]*v)*d,xx2=wrap(Math.floor(U2*t2.width),t2.width,t2.repeatS),yy2=wrap(Math.floor((1-V2)*t2.height),t2.height,t2.repeatT),j=(yy2*t2.width+xx2)*4;cr+=(td2[j]-cr)*weight;cg+=(td2[j+1]-cg)*weight;cb+=(td2[j+2]-cb)*weight;}}r*=cr;g*=cg;bv*=cb;pixelAlpha*=td[k+3]/255;if(pixelAlpha<.028)continue;
    }else{r*=255;g*=255;bv*=255;}
    const k=idx*4;r=r*clear+fog[0]*atten;g=g*clear+fog[1]*atten;bv=bv*clear+fog[2]*atten;
    pixels[k]=r*pixelAlpha+pixels[k]*(1-pixelAlpha);pixels[k+1]=g*pixelAlpha+pixels[k+1]*(1-pixelAlpha);pixels[k+2]=bv*pixelAlpha+pixels[k+2]*(1-pixelAlpha);pixels[k+3]=255;
    if(pixelAlpha>=.96&&depthWrite){z[idx]=q;this.receivers[idx]=receiver?1:0;}fragments++;
   }
  }
  if(fragments){this.triangles++;this.fragments+=fragments;}return !!fragments;
 }
}
// Compact, view-dependent CPU material approximation. This is not a path tracer or a GPU PBR implementation.
// Preserve authored linear colors, roughness, metalness and emissive; source textures remain unaltered.
// Scalar operations only; same per-vertex cache and pixel budget as prior software renderer.
export function cpuMaterialLight(out,base,normal,view,sun,rough,metal,day,interior,glass,half,vcv,local=0,hasLocal=false){
 const nx=normal.x,ny=normal.y,nz=normal.z,vx=view.x,vy=view.y,vz=view.z;
 const nv=clamp(nx*vx+ny*vy+nz*vz,0,1),amb=interior?(hasLocal?.29:.43):.19+.24*day;
 // Neutral overhead cabin illumination is independent of exterior solar angle.
 const lx=interior?-.42:sun.x,ly=interior?.83:sun.y,lz=interior?.36:sun.z;
 const lam=Math.max(0,nx*lx+ny*ly+nz*lz),fill=.08+.12*Math.max(0,ny);
 const diffuse=(amb+fill+(interior?.44:.12+.54*day)*lam+local)*(1-.62*metal);
 half.set(vx+lx,vy+ly,vz+lz).normalize();
 const nh=Math.max(0,nx*half.x+ny*half.y+nz*half.z),gloss=1-rough;
 const spec=Math.pow(nh,Math.min(110,2/(rough*rough)))*(.10+.65*metal)*(interior?1:.25+.75*day);
 const ry=2*nv*ny-vy,rx=2*nv*nx-vx,edge=1-nv,fres=edge*edge*edge*edge*edge;
 // Broad highlights of a neutral sky/ceiling. No fake environment texture or external reflection data.
 const sky=clamp(.5+.5*ry,0,1),stripe=Math.max(0,1-Math.abs(rx*.65+ry*.45)*2.2);
 const reflected=(interior?.24:.12+.24*day)*(.42+.58*sky)+.18*gloss*stripe;
 const amount=(.05+.26*metal)*reflected*(.5+.5*gloss)+.05*fres;
 const plastic=.035*(1-metal),metalSpec=.45*metal,edgeSpec=(glass?.24:.075)*fres;
 const rr=base.r*vcv.r,gg=base.g*vcv.g,bb=base.b*vcv.b;
 out[0]=rr*diffuse+spec*(plastic+rr*metalSpec)+amount*(.20+rr*metal)+edgeSpec;
 out[1]=gg*diffuse+spec*(plastic+gg*metalSpec)+amount*(.20+gg*metal)+edgeSpec;
 out[2]=bb*diffuse+spec*(plastic+bb*metalSpec)+amount*(.20+bb*metal)+edgeSpec;
 return out;
}
// Optional existing source PBR texture sampling in the CPU vertex path. No fabricated normal maps.
// Bounded to nearby indexed meshes; fall back to authored vertex normals when tangents/data are unavailable.
export function sampleMaterialMap(tex,u,v,channel=0){
 if(!tex?.data||!Number.isFinite(u)||!Number.isFinite(v))return null;
 const x=wrap(Math.floor(u*tex.width),tex.width,tex.repeatS),y=wrap(Math.floor((1-v)*tex.height),tex.height,tex.repeatT);
 return tex.data[(y*tex.width+x)*4+channel]/255;
}
export class SoftwareRaster {
 constructor(){this.maps=new WeakMap();this.tangentAttempts=new WeakSet();this.buffer=null;}
 texture(map){if(!map?.image)return null;let cached=this.maps.get(map);if(cached?.version===map.version)return cached;
  try{const img=map.image;let data,w,h;if(img.data){w=img.width;h=img.height;data=img.data;}else{const c=document.createElement('canvas');w=c.width=Math.min(1024,img.width);h=c.height=Math.min(1024,img.height);const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);data=ctx.getImageData(0,0,w,h).data;}
   cached={data,width:w,height:h,repeatS:map.wrapS===T.RepeatWrapping,repeatT:map.wrapT===T.RepeatWrapping,version:map.version};if(!map.isCanvasTexture){cached.levels=mipLevels(data,w,h);cached.levelViews=cached.levels.map(l=>({...l,repeatS:cached.repeatS,repeatT:cached.repeatT}));}this.maps.set(map,cached);return cached;
  }catch{return null;}
 }
 draw(scene,camera,image,W,H){
  if(this.buffer?.W!==W||this.buffer?.H!==H)this.buffer=new DepthBuffer(W,H,image.data);else this.buffer.reset(image.data);
  const buf=this.buffer,sun=scene.userData.sunDirection||new T.Vector3(-.6,1,.75).normalize(),day=scene.userData.sky?.day??1;
  const eye=camera.getWorldPosition(new T.Vector3()),viewMat=camera.matrixWorldInverse,proj=camera.projectionMatrix,fx=proj.elements[0]*W*.5,fy=proj.elements[5]*H*.5;
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(proj,viewMat)),nm=new T.Matrix3(),pos=new T.Vector3(),normal=new T.Vector3(),view=new T.Vector3(),half=new T.Vector3(),world=new T.Vector3(),vcv=new T.Color(),tangent=new T.Vector3(),bitangent=new T.Vector3(),mappedNormal=new T.Vector3(),fogColor=scene.fog?.color||new T.Color(0x9c9187);
  // A bounded terrain-vertex-only near-contact term. No additional pixel pass or raycasts.
 const rockOccluders=(scene.userData.astraGeologyOccluders||[]).map(o=>({...o,d:Math.hypot(eye.x-o.x,eye.z-o.z)})).filter(o=>o.d<Math.max(7,o.height*2.5+3)&&Math.abs(eye.y-terrainHeight(o.x,o.z))<10).sort((a,b)=>a.d-b.d).slice(0,2);
 const fog=[srgb(fogColor.r)*255,srgb(fogColor.g)*255,srgb(fogColor.b)*255],fogDensity=scene.fog?.density||0;let scanned=0;
  // Render opaque near-to-far to reject hidden fragments early; translucent
  // presentation slices are composited far-to-near after the opaque depth pass.
  const entries=[],center=new T.Vector3(),cpuLamps=[];
  scene.traverseVisible(o=>{if(o.isPointLight&&o.userData.cpuCabinLight){const p=o.getWorldPosition(new T.Vector3());cpuLamps.push({x:p.x,y:p.y,z:p.z,d:p.distanceToSquared(eye)});return;}if(!o.isMesh||!o.geometry?.attributes.position||!frustum.intersectsObject(o))return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m?.visible||m.isShaderMaterial)return;
   const sphere=o.geometry.boundingSphere;if(sphere)center.copy(sphere.center).applyMatrix4(o.matrixWorld);else center.setFromMatrixPosition(o.matrixWorld);
   entries.push({o,trans:m.transparent,d:center.distanceToSquared(eye)});});
  const interior=scene.userData.interiorActive===true;cpuLamps.sort((a,b)=>a.d-b.d);if(cpuLamps.length>2)cpuLamps.length=2;entries.sort((a,b)=>a.trans===b.trans?(a.trans?b.d-a.d:a.d-b.d):(a.trans?1:-1));
  for(const {o,d:distance2} of entries){
   const g=o.geometry,p=g.attributes.position,ind=g.index,uv=g.attributes.uv,vc=g.attributes.color,n=g.attributes.normal,uv2=g.attributes.terrainCliffUV,mix=g.attributes.terrainMix,material=Array.isArray(o.material)?o.material[0]:o.material;
   if(!material?.visible||material.isShaderMaterial)continue;
   const base=material.color||new T.Color(0xffffff),rough=Math.max(.1,material.roughness??1),metal=material.metalness??0,unlit=material.isMeshBasicMaterial,tex=uv?this.texture(material.map):null,second=uv2&&mix?this.texture(material.userData.secondaryTerrainMap):null;
   const receive=material.userData.receiverTerrain,pbr=material.isMeshStandardMaterial&&!receive&&!material.userData.cpuUnlit,glass=material.transparent&&material.opacity<.75&&(/glass|viewport|canopy|visor/i.test(material.name)||material.userData.cpuGlass===true),normMatrix=nm.getNormalMatrix(o.matrixWorld),vertices=new Array(p.count),projected=new Array(p.count),lit=[0,0,0];
   const rockContacts=receive&&rockOccluders.length?rockOccluders.filter(q=>{const bs=g.boundingSphere;if(!bs)return true;const m=o.matrixWorld.elements,cx=bs.center.x+m[12],cz=bs.center.z+m[14];return Math.hypot(q.x-cx,q.z-cz)<bs.radius+Math.max(q.rx,q.rz)*1.8+3;}):null;
   const mapped=pbr&&uv&&p.count<=12000&&distance2<625;
   const nTex=mapped?this.texture(material.normalMap):null,roughTex=mapped?this.texture(material.roughnessMap):null,metalTex=mapped?this.texture(material.metalnessMap):null;
   if(nTex&&n&&ind&&!g.attributes.tangent&&!this.tangentAttempts.has(g)){this.tangentAttempts.add(g);try{g.computeTangents();}catch{}}
   const tang=nTex?g.attributes.tangent:null;
   // Cache each transformed vertex once, including its smooth light and perspective attributes.
   for(let i=0;i<p.count;i++){
    world.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);pos.copy(world).applyMatrix4(viewMat);const depth=-pos.z;
    normal.set(0,1,0);if(n)normal.fromBufferAttribute(n,i).applyNormalMatrix(normMatrix);
    view.subVectors(eye,world).normalize();
    const u0=uv?uv.getX(i):0,v0=uv?uv.getY(i):0;
    if(tang&&tang.itemSize>=4){const tx=tang.getX(i),ty=tang.getY(i),tz=tang.getZ(i),tw=tang.getW(i);if(Number.isFinite(tx+ty+tz+tw)){
     tangent.set(tx,ty,tz).transformDirection(o.matrixWorld);bitangent.crossVectors(normal,tangent).multiplyScalar(tw).normalize();
     const mx=2*sampleMaterialMap(nTex,u0,v0,0)-1,my=2*sampleMaterialMap(nTex,u0,v0,1)-1,mz=2*sampleMaterialMap(nTex,u0,v0,2)-1;
     mappedNormal.copy(normal).multiplyScalar(mz).addScaledVector(tangent,mx*(material.normalScale?.x??1)).addScaledVector(bitangent,my*(material.normalScale?.y??1));if(mappedNormal.lengthSq()>.0001)normal.copy(mappedNormal.normalize());
    }}
    if(material.side===T.DoubleSide&&normal.dot(view)<0)normal.negate();
    vcv.setRGB(1,1,1);if(vc&&material.vertexColors)vcv.setRGB(vc.getX(i),vc.getY(i),vc.getZ(i));
    const em=material.emissive,emission=(material.emissiveIntensity||0)*.2;
    let local=0;if(pbr&&interior&&cpuLamps.length){for(const lamp of cpuLamps){const dx=lamp.x-world.x,dy=lamp.y-world.y,dz=lamp.z-world.z,dist=dx*dx+dy*dy+dz*dz;if(dist<64){const attenuation=1-dist/64;local+=.33*attenuation*attenuation*Math.max(.08,(normal.x*dx+normal.y*dy+normal.z*dz)/Math.sqrt(Math.max(.04,dist)));}}}
    if(pbr)cpuMaterialLight(lit,base,normal,view,sun,roughTex?clamp(rough*(sampleMaterialMap(roughTex,u0,v0,1)??1),.1,1):rough,metalTex?clamp(metal*(sampleMaterialMap(metalTex,u0,v0,2)??1),0,1):metal,day,interior,glass,half,vcv,local,interior&&cpuLamps.length>0);
    else {const lambert=Math.max(0,normal.dot(sun)),lum=unlit?1:((.13+.26*day)+(.09+.54*day)*lambert);let h=0;if(!unlit&&!receive&&metal>0){half.copy(view).add(sun).normalize();h=Math.pow(Math.max(0,normal.dot(half)),Math.min(90,2/(rough*rough)))*(.06+.28*metal)*day;}lit[0]=base.r*vcv.r*lum+h;lit[1]=base.g*vcv.g*lum+h*.92;lit[2]=base.b*vcv.b*lum+h*.79;}
    const contact=rockContacts?.length?geologyVertexContact(rockContacts,world.x,world.z,sun,day):1;
    const r=srgb(lit[0]*contact+(em?.r||0)*emission),gg=srgb(lit[1]*contact+(em?.g||0)*emission),bb=srgb(lit[2]*contact+(em?.b||0)*emission);
    const f=material.fog!==false?1-Math.exp(-Math.pow(Math.max(depth,0)*fogDensity,2)):0;
    let u=uv?uv.getX(i):0,v=uv?uv.getY(i):0;
    const V=[pos.x,pos.y,depth,u,v,r,gg,bb,f];if(second)V.push(uv2.getX(i),uv2.getY(i),mix.getX(i));vertices[i]=V;if(depth>=camera.near&&depth<=camera.far)projected[i]=projectVertex(V,fx,fy,W,H);
   }
   const count=ind?ind.count:p.count,alpha=material.transparent?(material.opacity??1):1;
   for(let i=0;i+2<count;i+=3){scanned++;let ai=ind?ind.getX(i):i,bi=ind?ind.getX(i+1):i+1,ci=ind?ind.getX(i+2):i+2;
    let A=projected[ai],B=projected[bi],C=projected[ci];
    if(A&&B&&C){const det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(material.side===T.FrontSide&&det>=0||material.side===T.BackSide&&det<=0)continue;buf.triangle(A,B,C,tex,fog,alpha,receive,second,material.depthWrite!==false);continue;}
    const da=vertices[ai][2],db=vertices[bi][2],dc=vertices[ci][2];if((da<camera.near&&db<camera.near&&dc<camera.near)||(da>camera.far&&db>camera.far&&dc>camera.far))continue;let poly=clipDepth([vertices[ai],vertices[bi],vertices[ci]],camera.near,true);if(poly.length<3)continue;poly=clipDepth(poly,camera.far,false);if(poly.length<3)continue;
    poly=poly.map(v=>projectVertex(v,fx,fy,W,H));for(let j=1;j<poly.length-1;j++){A=poly[0];B=poly[j];C=poly[j+1];const det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(material.side===T.FrontSide&&det>=0||material.side===T.BackSide&&det<=0)continue;buf.triangle(A,B,C,tex,fog,alpha,receive,second,material.depthWrite!==false);}
   }
  }
  const shadowed=applyContactShadows(buf,camera,scene.userData.groundOccluders,sun,day);return {scanned,visible:buf.triangles,fragments:buf.fragments,shadowed};
 }
}

export function geologyVertexContact(rocks,x,z,sun,day){
 let atten=0;const dh=Math.max(.5,sun.y);
 for(const o of rocks){const rx=o.rx*1.12+.35,rz=o.rz*1.12+.35,dx=x-o.x,dz=z-o.z;if(Math.abs(dx)>rx*1.9+3||Math.abs(dz)>rz*1.9+3)continue;
  const f=Math.max(0,1-(dx/rx)**2-(dz/rz)**2),span=Math.min(2.6,o.height/dh*.42),a=Math.max(0,1-((dx+sun.x*span)/(rx*1.5))**2-((dz+sun.z*span)/(rz*1.5))**2);
  atten=Math.max(atten,o.opacity*(.35*f*f+.15*a*a*(.25+.75*day)));}
 return Math.max(.72,1-atten);
}
export function contactFactor(o,x,z,sun,day=1){
 const h=Math.max(.28,sun.y),sx=o.x-sun.x*o.height/h,sz=o.z-sun.z*o.height/h;
 const dx=(x-sx)/Math.max(.15,o.rx),dz=(z-sz)/Math.max(.15,o.rz),d=dx*dx+dz*dz;
 const cx=(x-o.x)/Math.max(.12,o.rx*.72),cz=(z-o.z)/Math.max(.12,o.rz*.72),c=cx*cx+cz*cz;
 const soft=Math.max(0,1-d/3.3),contact=Math.max(0,1-c/2.1);
 return 1-day*Math.min(.75,o.opacity*(.61*soft*soft+.49*contact*contact));
}
export function applyContactShadows(buf,camera,occluders,sun,day){
 if(!occluders?.length||sun.y<=.04||day<=.01)return 0;
 const W=buf.W,H=buf.H,pix=buf.pixels,inv=camera.matrixWorld.elements,pr=camera.projectionMatrix.elements,fx=pr[0]*W*.5,fy=pr[5]*H*.5;
 const view=new T.Vector3(),hp=Math.max(.28,sun.y);let hits=0;
 for(const o of occluders){
  const sx=o.x-sun.x*o.height/hp,sz=o.z-sun.z*o.height/hp;
  const xmin=Math.min(o.x,sx)-o.rx*1.9,xmax=Math.max(o.x,sx)+o.rx*1.9,zmin=Math.min(o.z,sz)-o.rz*1.9,zmax=Math.max(o.z,sz)+o.rz*1.9;
  let l=W,r=0,t=H,b=0,valid=false,clipped=false;
  for(const x of [xmin,(xmin+xmax)*.5,xmax])for(const z of [zmin,(zmin+zmax)*.5,zmax]){
   view.set(x,terrainHeight(x,z)+.04,z).applyMatrix4(camera.matrixWorldInverse);
   if(-view.z<camera.near){clipped=true;continue;}const q=1/(-view.z),px=W*.5+view.x*fx*q,py=H*.5-view.y*fy*q;l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);valid=true;
  }
  if(!valid)continue;if(clipped){l=0;r=W;t=0;b=H;}
  l=clamp(Math.floor(l)-5,0,W);r=clamp(Math.ceil(r)+5,0,W);t=clamp(Math.floor(t)-5,0,H);b=clamp(Math.ceil(b)+5,0,H);
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const i=y*W+x;if(!buf.receivers[i]||buf.depth[i]<=0)continue;
   const depth=1/buf.depth[i],vx=(x+.5-W*.5)*depth/fx,vy=(H*.5-y-.5)*depth/fy,vz=-depth;
   const wx=inv[0]*vx+inv[4]*vy+inv[8]*vz+inv[12],wz=inv[2]*vx+inv[6]*vy+inv[10]*vz+inv[14];
   if(wx<xmin||wx>xmax||wz<zmin||wz>zmax)continue;const f=contactFactor(o,wx,wz,sun,day);if(f>.999)continue;
   const k=i*4;pix[k]*=f;pix[k+1]*=f*.985;pix[k+2]*=f*.97;hits++;
  }
 }return hits;
}
