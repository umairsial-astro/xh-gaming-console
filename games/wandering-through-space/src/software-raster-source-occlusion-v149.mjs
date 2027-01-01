import {closedCrewSeatSubmission} from './astra-crew-seat-occlusion-v207.mjs';
import {vehicleBeamContribution} from './vehicle-night-lights-v159.mjs';
import {cpuHandoffMask,handoffViewMetres} from './mars-handoff-clip-v146.mjs';
import {cabinExposureContext,cabinExposureMesh,cabinExposureMaterial,cabinExposureProfile,cabinReflectedGain,cabinPracticalLight,cabinPracticalGain} from './cabin-exposure-v144.mjs';
import {atlasUV} from './mars-orbit-detail-v123.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Quantized sRGB lookup with linear interpolation; full hardware pipeline unchanged.
const SRGB_LUT=Float32Array.from({length:4097},(_,i)=>{const v=i/4096;return v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;});
const srgb=v=>{let x=clamp(v,0,1)*4096,i=Math.min(4095,x|0);return SRGB_LUT[i]+(SRGB_LUT[i+1]-SRGB_LUT[i])*(x-i);};
// Existing white-RGB Earth cloud source: lazily compose only visible
// base texels at the selected source mips, retain sub-texel relative phase.
// The cache alpha byte is a validity marker, not a new transparency layer.
const LINEAR_U8=Float64Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
const cloudChannel=(channel,alpha)=>{const c=LINEAR_U8[channel];return 255*srgb(c+(1-c)*alpha);};
function cloudMip(base,cloud,state){
 let entries=state.cache.levels.get(base);if(!entries){entries=new WeakMap();state.cache.levels.set(base,entries);}let out=entries.get(cloud);if(!out){out={base,cloud,data:new Uint8ClampedArray(base.data.length),phase:state.phase,opacity:state.opacity};entries.set(cloud,out);state.cache.allocatedBytes+=out.data.byteLength;}return out;
}
function sourceCloudAlpha(tex,u,v){const w=tex.width,h=tex.height,x=u*w-.5,y=(1-v)*h-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,d=tex.data;
 const x0=wrap(ix,w,true),x1=wrap(ix+1,w,true),y0=Math.max(0,Math.min(h-1,iy)),y1=Math.max(0,Math.min(h-1,iy+1)),a=y0*w+x0,b=y0*w+x1,c=y1*w+x0,e=y1*w+x1;
 return (d[a]+(d[b]-d[a])*fx)*(1-fy)+(d[c]+(d[e]-d[c])*fx)*fy;
}
function fillCloudTexel(cache,x,y,k){
 const {base,cloud,data,phase,opacity}=cache,a=sourceCloudAlpha(cloud,(x+.5)/base.width+phase,1-(y+.5)/base.height)*opacity/255,s=base.data;
 if(a>0){data[k]=cloudChannel(s[k],a);data[k+1]=cloudChannel(s[k+1],a);data[k+2]=cloudChannel(s[k+2],a);}else{data[k]=s[k];data[k+1]=s[k+1];data[k+2]=s[k+2];}data[k+3]=255;
}
const wrap=(v,n,repeat)=>{if(!repeat)return v<0?0:v>=n?n-1:v;const m=v%n;return m<0?m+n:m;};
// Interpolating projective attributes in reciprocal depth eliminates affine UV seams.
// Vertex: [viewX, viewY, positiveDepth, uvX, uvY, litR,litG,litB,fog].
export function clipDepth(vertices,limit,keepGreater){
 let result=[],a=vertices.at(-1),inside=keepGreater?a[2]>=limit:a[2]<=limit;
 for(const b of vertices){const next=keepGreater?b[2]>=limit:b[2]<=limit;
  if(inside!==next){const t=(limit-a[2])/(b[2]-a[2]);const v=a.map((x,k)=>x+(b[k]-x)*t);v[2]=limit;result.push(v);}
  if(next)result.push(b);a=b;inside=next;
 }return result;
}
// Celestial proxy polygons can cross the eye plane with kilometre-sized
// coordinates. Clip their source attributes before perspective projection;
// otherwise enormous projected values lose the small scanline differences.
// A two-pixel guard keeps the real viewport coverage untouched.
export function clipCelestialViewport(vertices,fx,fy,W,H){
 const horizontal=(W*.5+2)/fx,vertical=(H*.5+2)/fy;
 let result=vertices;
 for(const [axis,slope,sign] of [[0,horizontal,1],[0,horizontal,-1],[1,vertical,1],[1,vertical,-1]]){
  if(!result.length)return result;
  const next=[];let a=result.at(-1),da=slope*a[2]+sign*a[axis],inside=da>=0;
  for(const b of result){const db=slope*b[2]+sign*b[axis],there=db>=0;
   if(inside!==there){const t=da/(da-db),v=a.map((x,k)=>x+(b[k]-x)*t);v[axis]=-sign*slope*v[2];next.push(v);}
   if(there)next.push(b);a=b;da=db;inside=there;
  }result=next;
 }
 return result;
}
export function projectVertex(v,fx,fy,W,H,jx=0,jy=0){
 const q=1/v[2],p=[W*.5+v[0]*fx*q+jx,H*.5-v[1]*fy*q+jy,q,v[3]*q,v[4]*q,v[5]*q,v[6]*q,v[7]*q,v[8]*q];if(v.length>9)p.push(v[9]*q,v[10]*q,v[11]*q);return p;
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
 const edge=(A,B)=>{const dx=B[0]-A[0],dy=B[1]-A[1];return Math.max(Math.abs(A[k]/A[2]-B[k]/B[2])*tex.width,Math.abs(A[k+1]/A[2]-B[k+1]/B[2])*tex.height)/Math.max(1,Math.sqrt(dx*dx+dy*dy));};
 const e1=edge(a,b),e2=edge(b,c),e3=edge(c,a),m=Math.max(Math.min(e1,e2),Math.min(Math.max(e1,e2),e3)),level=clamp(Math.floor(Math.log2(Math.max(1,m))-(tex.cpuTerrainNear&&m>6?.5:1)),0,tex.levels.length-1);
 return tex.levelViews?tex.levelViews[level]:{...tex.levels[level],repeatS:tex.repeatS,repeatT:tex.repeatT};
}
function filteredChannel(tex,u,v,ch){
 const w=tex.width,h=tex.height,x=u*w-.5,y=(tex.sourceTopUV?v:1-v)*h-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,d=tex.data;
 const x0=wrap(ix,w,tex.repeatS),x1=wrap(ix+1,w,tex.repeatS),y0=wrap(iy,h,tex.repeatT),y1=wrap(iy+1,h,tex.repeatT),a=(y0*w+x0)*4+ch,b=(y0*w+x1)*4+ch,c=(y1*w+x0)*4+ch,e=(y1*w+x1)*4+ch;
 return (d[a]+(d[b]-d[a])*fx)*(1-fy)+(d[c]+(d[e]-d[c])*fx)*fy;
}
function filteredRGB(tex,u,v,out){
 const w=tex.width,h=tex.height,x=u*w-.5,y=(tex.sourceTopUV?v:1-v)*h-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,d=tex.data;
 const x0=wrap(ix,w,tex.repeatS),x1=wrap(ix+1,w,tex.repeatS),y0=wrap(iy,h,tex.repeatT),y1=wrap(iy+1,h,tex.repeatT),a=(y0*w+x0)*4,b=(y0*w+x1)*4,c=(y1*w+x0)*4,e=(y1*w+x1)*4;
 for(let j=0;j<3;j++)out[j]=(d[a+j]+(d[b+j]-d[a+j])*fx)*(1-fy)+(d[c+j]+(d[e+j]-d[c+j])*fx)*fy;
 return out;
}
// Bilinear RGBA for true source overlay textures on the SAME globe surface.
function sourceRGBA(tex,u,v,out){const w=tex.width,h=tex.height,d=tex.data,x=u*w-.5,y=(1-v)*h-.5,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,x0=Math.max(0,Math.min(w-1,i)),x1=Math.max(0,Math.min(w-1,i+1)),y0=Math.max(0,Math.min(h-1,j)),y1=Math.max(0,Math.min(h-1,j+1)),a=(y0*w+x0)*4,b=(y0*w+x1)*4,c=(y1*w+x0)*4,e=(y1*w+x1)*4;for(let k=0;k<4;k++)out[k]=(d[a+k]+(d[b+k]-d[a+k])*fx)*(1-fy)+(d[c+k]+(d[e+k]-d[c+k])*fx)*fy;return out;}
// Snapshot of completed opaque depth. A block's minimum reciprocal depth
// is a conservative lower bound for every covered pixel; no false occlusion.
function opaqueDepthTiles(depth,W,H){const size=8,cols=Math.ceil(W/size),rows=Math.ceil(H/size),min=new Float32Array(cols*rows);min.fill(Infinity);for(let y=0;y<H;y++){const row=(y>>3)*cols;for(let x=0;x<W;x++){const i=row+(x>>3),v=depth[y*W+x];if(v<min[i])min[i]=v;}}return {cols,min};}
function tilesCoverDepth(tiles,l,r,t,b,q){const {cols,min}=tiles;for(let y=t>>3;y<=b>>3;y++)for(let x=l>>3;x<=r>>3;x++)if(min[y*cols+x]<q)return false;return true;}
// Strict compatibility crew-only source-hall cell rejection from *current frame*
// already written depth. A perspective projection of a wholly forward of the near plane
// affine box has image extent and reciprocal depth extrema at its eight
// corners. A generous screen/depth guard includes all raster edge roundoff.
// Never cache the rejection: moving doors/objects immediately change depth.
export function coveredCrewHallCell(buf,o,camera,viewMat,fx,fy,W,H,box){
 const g=o.geometry,p=g.attributes.position,i=g.index,count=i?.count??p.count,b=box,world=o.matrixWorld.elements,view=viewMat.elements;
 if(count<4200||p.version!==0||!b||o.isSkinnedMesh||o.morphTargetInfluences?.length||!camera.isPerspectiveCamera||world[3]||world[7]||world[11]||world[15]!==1||view[3]||view[7]||view[11]||view[15]!==1)return false;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,maxQ=0;
 for(let k=0;k<8;k++){const x=k&1?b.max.x:b.min.x,y=k&2?b.max.y:b.min.y,z=k&4?b.max.z:b.min.z;
  const wx=world[0]*x+world[4]*y+world[8]*z+world[12],wy=world[1]*x+world[5]*y+world[9]*z+world[13],wz=world[2]*x+world[6]*y+world[10]*z+world[14];
  const px=view[0]*wx+view[4]*wy+view[8]*wz+view[12],py=view[1]*wx+view[5]*wy+view[9]*wz+view[13],depth=-(view[2]*wx+view[6]*wy+view[10]*wz+view[14]);
  if(!(depth>camera.near*1.01&&depth<camera.far*.99))return false;const q=1/depth,u=W*.5+px*fx*q,v=H*.5-py*fy*q;if(!Number.isFinite(u+v+q))return false;
  left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);maxQ=Math.max(maxQ,q);
 }
 const l=Math.max(0,Math.floor(left)-3),r=Math.min(W-1,Math.ceil(right)+3),t=Math.max(0,Math.floor(top)-3),d=Math.min(H-1,Math.ceil(bottom)+3);
 if(l>r||t>d||!Number.isFinite(maxQ))return false;
 return buf.coveredByOpaqueDepth(l,r,t,d,maxQ+Math.max(1e-10,maxQ*.001));
}
// Source texture values are sRGB, while emissive intensity is linear.
const linearByte=v=>{v=clamp(v/255,0,1);return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
const SOURCE_EMISSION_LINEAR=Float32Array.from({length:256},(_,i)=>linearByte(i));
export class DepthBuffer {
 constructor(W,H,pixels){this.W=W;this.H=H;this.pixels=pixels;this.depth=new Float32Array(W*H);this.receivers=new Uint8Array(W*H);this.rgb0=[0,0,0];this.rgb1=[0,0,0];this.rgba0=[0,0,0,0];this.rgba1=[0,0,0,0];this.nearFilterBudget=Math.min(9000,Math.ceil(W*H*.04));this.triangles=0;this.fragments=0;this.depthCols=Math.ceil(W/8);this.depthRows=Math.ceil(H/8);this.depthTileMin=new Float32Array(this.depthCols*this.depthRows);this.depthTileDirty=new Uint8Array(this.depthTileMin.length);this.depthTileRejects=0;this.depthTilesEnabled=true;}
 reset(pixels){this.pixels=pixels;this.depth.fill(0);this.receivers.fill(0);this.nearFilterBudget=Math.min(9000,Math.ceil(this.W*this.H*.04));this.triangles=0;this.fragments=0;this.depthTileMin.fill(0);this.depthTileDirty.fill(0);this.depthTileRejects=0;}
 // Exact completed-depth summary. Tiles outside a triangle's rectangle can
 // only make rejection more conservative. Recompute dirty tile minima lazily
 // after depth writes; no room, model, texture or distance quality shortcut.
 markDepthTiles(l,r,t,b){const n=this.depthCols,tags=this.depthTileDirty,L=l>>3,R=r>>3,T=t>>3,B=b>>3;if(L===R&&T===B){tags[T*n+L]=1;return;}for(let y=T;y<=B;y++)tags.fill(1,y*n+L,y*n+R+1);}
 coveredByOpaqueDepth(l,r,t,b,q){
  const {depth,W,H,depthCols:n,depthTileMin:min,depthTileDirty:dirty}=this;
  // A single uncovered rectangle pixel disproves the tile rejection.
  if(depth[t*W+l]<q||depth[t*W+r]<q||depth[b*W+l]<q||depth[b*W+r]<q)return false;
  for(let ty=t>>3;ty<=b>>3;ty++)for(let tx=l>>3;tx<=r>>3;tx++){const j=ty*n+tx;if(min[j]>=q)continue; // stored minimum remains a valid lower bound as depth only increases
   if(dirty[j]){let m=Infinity;const y1=Math.min(H,(ty+1)*8),x1=Math.min(W,(tx+1)*8);for(let y=ty*8;y<y1;y++){const row=y*W;for(let x=tx*8;x<x1;x++){if(depth[row+x]<m)m=depth[row+x];}}min[j]=m;dirty[j]=0;}if(min[j]<q)return false;}
  this.depthTileRejects++;return true;
 }
 triangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1,sourceEmission=null){
  if(typeof globeOptics==='number'&&clipMode===null){clipMode=globeOptics;globeOptics=null;}const clip=clipMode!==null?this.marsHandoffMask:null;
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1],det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  if(Math.abs(det)<.00005||!Number.isFinite(det))return false;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth;
  const u1=b[3]-a[3],u2=c[3]-a[3],v1=b[4]-a[4],v2=c[4]-a[4],r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7],f1=b[8]-a[8],f2=c[8]-a[8];
  tex=chooseMip(tex,a,b,c);const cloud=tex&&earthCloud?cloudMip(tex,chooseMip(earthCloud.tex,a,b,c),earthCloud):null,cloudData=cloud?.data;
  const tw=tex?.width,th=tex?.height,td=tex?.data,s=tex?.repeatS,t=tex?.repeatT,opaqueTex=tex?.opaque===true;
  const emission=sourceEmission?chooseMip(sourceEmission.tex,a,b,c):null,ed=emission?.data;
  const t2=second&&a.length>9?(second.marsAtlas?second:chooseMip(second,a,b,c,9)):null,td2=t2?.data,uu1=td2?b[9]-a[9]:0,uu2=td2?c[9]-a[9]:0,vv1=td2?b[10]-a[10]:0,vv2=td2?c[10]-a[10]:0,m1=td2?b[11]-a[11]:0,m2=td2?c[11]-a[11]:0;
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0;
  const writeOpaque=alpha===1&&(!td||opaqueTex),writeReceiver=receiver?1:0,trackDepthTiles=this.depthTilesEnabled,haze=fog.skyPixels;let fragments=0,wroteDepth=false;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;
   let l=x0,rgt=x1;
   // Conservative scanline span for large thin triangles; retain the exact
   // original barycentric coverage/depth test, including one guard pixel.
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);
   }
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){
    if(u<-eps||v<-eps||u+v>1+eps||clip&&clipMode===1&&!clip[idx])continue;const q=q0+q1*u+q2*v,depthQ=clip&&clipMode===0&&clip[idx]?Math.min(q,1e-9):q;if(depthQ<=z[idx]||q<=0)continue;
    const d=1/q,atten=clamp((a[8]+f1*u+f2*v)*d,0,1),clear=1-atten;
    let pixelAlpha=alpha*(clip&&clipMode===1?clip[idx]/255:1),r=(a[5]+r1*u+r2*v)*d,g=(a[6]+g1*u+g2*v)*d,bv=(a[7]+b1*u+b2*v)*d;
    if(td){const terrainDepth=d*sourceDepthScale,U=(a[3]+u1*u+u2*v)*d,V=(a[4]+v1*u+v2*v)*d,xx=wrap(Math.floor(U*tw),tw,s),yy=wrap(Math.floor((tex.sourceTopUV?V:1-V)*th),th,t),k=(yy*tw+xx)*4;
     // Last source layers can be exactly opaque. Read them first; do not
     // sample buried basemap/atlas texels that mathematically contribute zero.
     let localPixel=null,regionalPixel=null,localAlpha=0,regionalAlpha=0;
     if(globeOptics&&U>.880&&U<.883&&V>.473&&V<.476){const X=(U*360-180-137.4)*59274.69752330622,Z=(-4.6-(V*180-90))*59274.69752330622;
      if(globeOptics.local&&globeOptics.localOpacity>.001&&X>=-772&&X<=764&&Z>=-768&&Z<=768){localPixel=sourceRGBA(globeOptics.local,(X+772)/1536,1-(Z+768)/1536,this.rgba1);localAlpha=localPixel[3]/255*globeOptics.localOpacity;}
      if(localAlpha!==1&&globeOptics.regional&&globeOptics.regionalOpacity>.001&&X>=-12017.01875570187&&X<=14031.432304344808&&Z>=-12179.098006741804&&Z<=13869.353053304874){regionalPixel=sourceRGBA(globeOptics.regional,(X+12017.01875570187)/26048.45106004668,1-(Z+12179.098006741804)/26048.45106004668,this.rgba0);regionalAlpha=regionalPixel[3]/255*globeOptics.regionalOpacity;}}
     let cr=td[k],cg=td[k+1],cb=td[k+2];
     if(localAlpha!==1&&regionalAlpha!==1){
     const atlas=t2?.marsAtlas?atlasUV(U,V):null;
     if(!atlas||atlas.mix!==1){
     // Selective linear filtering only on genuinely close source regolith;
     // distant mip texture and all scene geometry remain unchanged.
     const nearFilter=receiver&&tex.cpuTerrainNear&&terrainDepth<1.35&&tw>=128&&this.nearFilterBudget>0;if(tex.orbitalBilinear||nearFilter){if(nearFilter)this.nearFilterBudget--;const rgb=filteredRGB(tex,U,V,this.rgb0);cr=rgb[0];cg=rgb[1];cb=rgb[2];}
     }
     if(atlas){const a=atlas.mix;if(a>.005){const rgb=filteredRGB(t2,atlas.u,atlas.v,this.rgb1);cr+=(rgb[0]-cr)*a;cg+=(rgb[1]-cg)*a;cb+=(rgb[2]-cb)*a;}}
     else if(td2&&(!t2.moonMicroDetail||terrainDepth<28)){const weight=clamp((a[11]+m1*u+m2*v)*d,0,1);if(weight>.005){const U2=(a[9]+uu1*u+uu2*v)*d,V2=(a[10]+vv1*u+vv2*v)*d,xx2=wrap(Math.floor(U2*t2.width),t2.width,t2.repeatS),yy2=wrap(Math.floor((t2.sourceTopUV?V2:1-V2)*t2.height),t2.height,t2.repeatT),j=(yy2*t2.width+xx2)*4;
      let sr=td2[j],sg=td2[j+1],sb=td2[j+2];if(t2.orbitalBilinear){const rgb=filteredRGB(t2,U2,V2,this.rgb1);sr=rgb[0];sg=rgb[1];sb=rgb[2];}
      if(t2.moonMicroDetail){const t=clamp((terrainDepth-3)/25,0,1),detail=1-t*t*(3-2*t),factor=1+clamp((sr/255-.4862745)*1.25,-.37,.37)*detail;sr=cr*factor;sg=cg*factor;sb=cb*factor;}else if(t2.terrainOpticalDetail&&terrainDepth<100){const t=clamp((terrainDepth-12)*.011363636363636364,0,1),detail=1-t*t*(3-2*t);sr+=(cr*clamp(sr/153.7,.56,1.58)-sr)*detail;sg+=(cg*clamp(sg/125.8,.56,1.58)-sg)*detail;sb+=(cb*clamp(sb/94.5,.56,1.58)-sb)*detail;}
      cr+=(sr-cr)*weight;cg+=(sg-cg)*weight;cb+=(sb-cb)*weight;}}
     }
     if(regionalPixel){cr+=(regionalPixel[0]-cr)*regionalAlpha;cg+=(regionalPixel[1]-cg)*regionalAlpha;cb+=(regionalPixel[2]-cb)*regionalAlpha;}
     if(localPixel){cr+=(localPixel[0]-cr)*localAlpha;cg+=(localPixel[1]-cg)*localAlpha;cb+=(localPixel[2]-cb)*localAlpha;}
     if(cloudData){if(!cloudData[k+3])fillCloudTexel(cloud,xx,yy,k);cr=cloudData[k];cg=cloudData[k+1];cb=cloudData[k+2];}
     r*=cr;g*=cg;bv*=cb;
     // Original Surveyor emission atlas: independently add the actual emitted
     // color to its textured surface, after albedo, before fog/alpha. No
     // invented lights or uniform white emission; black texels are exact.
     if(ed){const ex=wrap(Math.floor(U*emission.width),emission.width,emission.repeatS),ey=wrap(Math.floor((emission.sourceTopUV?V:1-V)*emission.height),emission.height,emission.repeatT),ei=(ey*emission.width+ex)*4,k=sourceEmission.intensity;
      if(ed[ei])r=255*srgb(linearByte(r)+SOURCE_EMISSION_LINEAR[ed[ei]]*k);
      if(ed[ei+1])g=255*srgb(linearByte(g)+SOURCE_EMISSION_LINEAR[ed[ei+1]]*k);
      if(ed[ei+2])bv=255*srgb(linearByte(bv)+SOURCE_EMISSION_LINEAR[ed[ei+2]]*k);
     }
     if(!opaqueTex){pixelAlpha*=td[k+3]/255;if(pixelAlpha<.028)continue;}
    }else{r*=255;g*=255;bv*=255;}
    if(clip&&clipMode===1&&pixelAlpha<.028)continue;const k=idx*4;
    if(haze&&atten>.2&&haze[k+3]===255){const t=clamp((atten-.2)/.75,0,1),w=t*t*(3-2*t)*(td2?1-clamp((a[11]+m1*u+m2*v)*d,0,1):1);r=r*clear+(fog[0]+(haze[k]-fog[0])*w)*atten;g=g*clear+(fog[1]+(haze[k+1]-fog[1])*w)*atten;bv=bv*clear+(fog[2]+(haze[k+2]-fog[2])*w)*atten;}else{r=r*clear+fog[0]*atten;g=g*clear+fog[1]*atten;bv=bv*clear+fog[2]*atten;}
    if((writeOpaque&&!clip)||pixelAlpha===1){pixels[k]=r;pixels[k+1]=g;pixels[k+2]=bv;}else{const ia=1-pixelAlpha;pixels[k]=r*pixelAlpha+pixels[k]*ia;pixels[k+1]=g*pixelAlpha+pixels[k+1]*ia;pixels[k+2]=bv*pixelAlpha+pixels[k+2]*ia;}pixels[k+3]=255;
    if((pixelAlpha>=.96||clipMode===1&&clip&&pixelAlpha>.028)&&depthWrite){z[idx]=depthQ;this.receivers[idx]=writeReceiver;wroteDepth=trackDepthTiles;}fragments++;
   }
  }
  if(wroteDepth)this.markDepthTiles(x0,x1,y0,y1);if(fragments){this.triangles++;this.fragments+=fragments;}return !!fragments;
 }


 // Actual untextured, opaque station exterior metal, with zero fog and
 // already projected/culled bounds. Keep the identical reciprocal depth,
 // coverage and perspective-qualified source shade arithmetic. Every
 // other texture/alpha/clip/fog/terrain path uses the original renderer.
 opaqueStationMetalTriangle(a,b,c,det,x0,x1,y0,y1){
  const W=this.W,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1],inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth,r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7];
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;
   let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,k=idx*4;pixels[k]=(a[5]+r1*u+r2*v)*d*255;pixels[k+1]=(a[6]+g1*u+g2*v)*d*255;pixels[k+2]=(a[7]+b1*u+b2*v)*d*255;pixels[k+3]=255;
    z[idx]=q;this.receivers[idx]=0;fragments++;
   }
  }
  if(fragments){if(this.depthTilesEnabled)this.markDepthTiles(x0,x1,y0,y1);this.triangles++;this.fragments+=fragments;}return !!fragments;
 }

 // Registered Gale HiRISE single opaque source map. The actual source
 // uses top-oriented clamped linear optical sampling, no other draw layers.
 // Preserve exact mip, projected interpolation, fog, depth and receiver state;
 // omit the redundant nearest texel and unrelated material/alpha branches.
 galeHiriseSourceTriangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1,sourceEmission=null){
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const fallback=()=>this.triangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale,sourceEmission);
  if(![1024,1027].includes(tex?.width)||tex.height!==tex.width||tex.opaque!==true||tex.orbitalBilinear!==true||tex.sourceTopUV!==true||tex.repeatS||tex.repeatT||tex.cpuTerrainNear||alpha!==1||receiver!==true||second||depthWrite!==true||globeOptics||clipMode!==null||earthCloud||sourceEmission||sourceDepthScale!==1||!Number.isFinite(fog[0]+fog[1]+fog[2])||!Number.isFinite(det)||Math.abs(det)<64||!(Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001))||Math.max(a[2],b[2],c[2])>=1e100)return fallback();
  const map=chooseMip(tex,a,b,c);if(!map?.data||map.opaque!==true||map.orbitalBilinear!==true||map.sourceTopUV!==true||map.repeatS||map.repeatT||map.cpuTerrainNear||map.data.length!==map.width*map.height*4)return fallback();
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1];
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth;
  const u1=b[3]-a[3],u2=c[3]-a[3],v1=b[4]-a[4],v2=c[4]-a[4],r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7],f1=b[8]-a[8],f2=c[8]-a[8];
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,atten=clamp((a[8]+f1*u+f2*v)*d,0,1),clear=1-atten,U=(a[3]+u1*u+u2*v)*d,V=(a[4]+v1*u+v2*v)*d;
    const rgb=filteredRGB(map,U,V,this.rgb0);let r=(a[5]+r1*u+r2*v)*d,g=(a[6]+g1*u+g2*v)*d,bv=(a[7]+b1*u+b2*v)*d;r*=rgb[0];g*=rgb[1];bv*=rgb[2];
    const k=idx*4;pixels[k]=r*clear+fog[0]*atten;pixels[k+1]=g*clear+fog[1]*atten;pixels[k+2]=bv*clear+fog[2]*atten;pixels[k+3]=255;z[idx]=q;this.receivers[idx]=1;fragments++;
   }
  }
  if(fragments){if(this.depthTilesEnabled)this.markDepthTiles(x0,x1,y0,y1);this.triangles++;this.fragments+=fragments;}return !!fragments;
 }

 // Registered Gale USGS close terrain and its original 12 m context. The
 // actual MARDI luminance analogue remains exactly sampled when it contributes.
 // Avoid the unused nearest primary read, globe/atlas/alpha branches and
 // unrelated optical layers. All depth, receiver, source mip and fog math
 // match the generic path; unexpected material/texture state falls through.
 galeRegisteredSourceTriangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1,sourceEmission=null){
  const fallback=()=>this.triangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale,sourceEmission);
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(![512,768].includes(tex?.width)||tex.height!==tex.width||tex.opaque!==true||tex.orbitalBilinear!==true||tex.repeatS||tex.repeatT||tex.cpuTerrainNear||alpha!==1||depthWrite!==true||globeOptics||clipMode!==null||earthCloud||sourceEmission||fog.skyPixels||!Number.isFinite(fog[0]+fog[1]+fog[2])||!Number.isFinite(det)||Math.abs(det)<64||!(Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001))||Math.max(a[2],b[2],c[2])>=1e100)return fallback();
  if(receiver!==true&&receiver!==false||receiver&&sourceDepthScale!==1&&sourceDepthScale!==1000||!receiver&&sourceDepthScale!==1||second&&(!receiver||a.length<12||b.length<12||c.length<12||second.moonMicroDetail!==true||second.orbitalBilinear||second.marsAtlas||second.terrainOpticalDetail||second.cpuTerrainNear||second.repeatS!==true||second.repeatT!==true))return fallback();
  const map=chooseMip(tex,a,b,c),t2=second?chooseMip(second,a,b,c,9):null;
  if(!map?.data||map.opaque!==true||map.orbitalBilinear!==true||map.repeatS||map.repeatT||map.cpuTerrainNear||map.data.length!==map.width*map.height*4||second&&(!t2?.data||t2.moonMicroDetail!==true||t2.orbitalBilinear||t2.repeatS!==true||t2.repeatT!==true||t2.data.length!==t2.width*t2.height*4))return fallback();
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1];
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth;
  const u1=b[3]-a[3],u2=c[3]-a[3],v1=b[4]-a[4],v2=c[4]-a[4],r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7],f1=b[8]-a[8],f2=c[8]-a[8];
  const td2=t2?.data,uu1=td2?b[9]-a[9]:0,uu2=td2?c[9]-a[9]:0,vv1=td2?b[10]-a[10]:0,vv2=td2?c[10]-a[10]:0,m1=td2?b[11]-a[11]:0,m2=td2?c[11]-a[11]:0;
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0,writeReceiver=receiver?1:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,atten=clamp((a[8]+f1*u+f2*v)*d,0,1),clear=1-atten,U=(a[3]+u1*u+u2*v)*d,V=(a[4]+v1*u+v2*v)*d;
    const rgb=filteredRGB(map,U,V,this.rgb0);let cr=rgb[0],cg=rgb[1],cb=rgb[2];
    const terrainDepth=d*sourceDepthScale;
    if(td2&&terrainDepth<28){const weight=clamp((a[11]+m1*u+m2*v)*d,0,1);if(weight>.005){const U2=(a[9]+uu1*u+uu2*v)*d,V2=(a[10]+vv1*u+vv2*v)*d,xx2=wrap(Math.floor(U2*t2.width),t2.width,t2.repeatS),yy2=wrap(Math.floor((t2.sourceTopUV?V2:1-V2)*t2.height),t2.height,t2.repeatT),j=(yy2*t2.width+xx2)*4;
     const t=clamp((terrainDepth-3)/25,0,1),detail=1-t*t*(3-2*t),factor=1+clamp((td2[j]/255-.4862745)*1.25,-.37,.37)*detail;
     const sr=cr*factor,sg=cg*factor,sb=cb*factor;cr+=(sr-cr)*weight;cg+=(sg-cg)*weight;cb+=(sb-cb)*weight;}}
    let r=(a[5]+r1*u+r2*v)*d,g=(a[6]+g1*u+g2*v)*d,bv=(a[7]+b1*u+b2*v)*d;r*=cr;g*=cg;bv*=cb;
    const k=idx*4;pixels[k]=r*clear+fog[0]*atten;pixels[k+1]=g*clear+fog[1]*atten;pixels[k+2]=bv*clear+fog[2]*atten;pixels[k+3]=255;z[idx]=q;this.receivers[idx]=writeReceiver;fragments++;
   }
  }
  if(fragments){if(this.depthTilesEnabled)this.markDepthTiles(x0,x1,y0,y1);this.triangles++;this.fragments+=fragments;}return !!fragments;
 }

 // Actual Astra FPP original visor and source window: no textured/fogged
 // fragments or depth writes. Retain exact generic triangle coverage, depth
 // test, reciprocal interpolation, alpha blending and already-shaded PBR.
 // Invalid/changed source material state uses the established generic path.
 astraClearGlassTriangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1,sourceEmission=null){
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(!this.depthTilesEnabled||tex||second||receiver||depthWrite!==false||globeOptics||clipMode!==null||earthCloud||sourceEmission||!(alpha===.072||alpha===.085)||a[8]!==0||b[8]!==0||c[8]!==0||!Number.isFinite(fog[0]+fog[1]+fog[2])||!Number.isFinite(det)||Math.abs(det)<64||!(Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001))||Math.max(a[2],b[2],c[2])>=1e100)return this.triangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale,sourceEmission);
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1];
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth,ia=1-alpha;
  const r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7];
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,k=idx*4,r=(a[5]+r1*u+r2*v)*d*255,g=(a[6]+g1*u+g2*v)*d*255,bv=(a[7]+b1*u+b2*v)*d*255;
    pixels[k]=r*alpha+pixels[k]*ia;pixels[k+1]=g*alpha+pixels[k+1]*ia;pixels[k+2]=bv*alpha+pixels[k+2]*ia;pixels[k+3]=255;fragments++;
   }
  }
  if(fragments){this.triangles++;this.fragments+=fragments;}return !!fragments;
 }

 // Only chosen in the existing interior depth-tile context. The original
 // exterior triangle method and its loop remain byte-identical.
 cabinTriangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1){
  if(typeof globeOptics==='number'&&clipMode===null){clipMode=globeOptics;globeOptics=null;}const clip=clipMode!==null?this.marsHandoffMask:null;
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(this.depthTilesEnabled&&tex?.cockpitSurroundV288===true&&tex.width===512&&tex.height===512&&tex.opaque===true&&Math.abs(det)>=1024&&!clip&&!second&&!globeOptics&&!earthCloud&&!receiver&&alpha===1&&depthWrite&&a[8]===0&&b[8]===0&&c[8]===0&&Number.isFinite(fog[0]+fog[1]+fog[2])&&Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001)&&Math.max(a[2],b[2],c[2])<1e100&&Math.max(Math.abs(a[3]),Math.abs(a[4]),Math.abs(b[3]),Math.abs(b[4]),Math.abs(c[3]),Math.abs(c[4]))<1e100){const t=chooseMip(tex,a,b,c),w=t.width,h=t.height;if(t.opaque===true&&t.data&&t.repeatS===true&&t.repeatT===true&&!t.orbitalBilinear&&!t.cpuTerrainNear&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=512&&h<=512&&t.data.length===w*h*4&&(w&(w-1))===0&&(h&(h-1))===0)return this.opaqueCabinTextureTriangle(a,b,c,t);}
  // Cabin-only exact path: an unfogged, untextured opaque source triangle
  // cannot use the layered texture/alpha/fog branches. Keep the generic loop
  // intact for all other paths; reciprocal-depth bounds exclude unsafe values.
  if(this.depthTilesEnabled&&Math.abs(det)>=64&&!tex&&!clip&&alpha===1&&depthWrite&&a[8]===0&&b[8]===0&&c[8]===0&&Number.isFinite(fog[0]+fog[1]+fog[2])&&Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001)&&Math.max(a[2],b[2],c[2])<1e100)return this.plainCabinTriangle(a,b,c,receiver);

  return this.triangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale);
 }
 // Identical coverage and scanline interpolation to triangle(); only provably
 // unused material/fog branches are absent. No geometry or pixel reduction.
 plainCabinTriangle(a,b,c,receiver){
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1],det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  if(Math.abs(det)<.00005||!Number.isFinite(det))return false;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth;
  const r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7];
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0,writeReceiver=receiver?1:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,k=idx*4;pixels[k]=(a[5]+r1*u+r2*v)*d*255;pixels[k+1]=(a[6]+g1*u+g2*v)*d*255;pixels[k+2]=(a[7]+b1*u+b2*v)*d*255;pixels[k+3]=255;z[idx]=q;this.receivers[idx]=writeReceiver;fragments++;}
  }
  if(fragments){this.markDepthTiles(x0,x1,y0,y1);this.triangles++;this.fragments+=fragments;}return !!fragments;
 }

 // Only the actual source crew walking scene exposes this path. All other
 // rooms and exterior views keep their previous raster dispatch unchanged.
 crewAtlasCabinTriangle(a,b,c,tex=null,fog=[0,0,0],alpha=1,receiver=false,second=null,depthWrite=true,globeOptics=null,clipMode=null,earthCloud=null,sourceDepthScale=1){
  if(tex?.width!==1024||tex.height!==512)return this.cabinTriangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale);
  if(typeof globeOptics==='number'&&clipMode===null){clipMode=globeOptics;globeOptics=null;}const clip=clipMode!==null?this.marsHandoffMask:null;
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  // Crew source faceplate atlases are opaque repeating power-of-two maps with
  // ordinary nearest sampling. Large interior triangles can skip only the
  // mathematically unused layer/alpha/fog branches; identical mip selection.
  if(this.depthTilesEnabled&&tex?.width===1024&&tex.height===512&&tex.opaque===true&&Math.abs(det)>=1024&&!clip&&!second&&!globeOptics&&!earthCloud&&!receiver&&alpha===1&&depthWrite&&a[8]===0&&b[8]===0&&c[8]===0&&Number.isFinite(fog[0]+fog[1]+fog[2])&&Math.min(a[2],b[2],c[2])>Math.max(1e-100,Math.max(a[2],b[2],c[2])*.0001)&&Math.max(a[2],b[2],c[2])<1e100&&Math.max(Math.abs(a[3]),Math.abs(a[4]),Math.abs(b[3]),Math.abs(b[4]),Math.abs(c[3]),Math.abs(c[4]))<1e100){
   const t=chooseMip(tex,a,b,c),w=t.width,h=t.height;
   if(t.opaque===true&&t.data&&t.repeatS===true&&t.repeatT===true&&!t.orbitalBilinear&&!t.cpuTerrainNear&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=4096&&h<=4096&&t.data.length===w*h*4&&(w&(w-1))===0&&(h&(h-1))===0)return this.opaqueCabinTextureTriangle(a,b,c,t);
  }
  return this.cabinTriangle(a,b,c,tex,fog,alpha,receiver,second,depthWrite,globeOptics,clipMode,earthCloud,sourceDepthScale);
 }
 // Mip and source UV orientation are unchanged, including repeated negative UVs.
 opaqueCabinTextureTriangle(a,b,c,tex){
  const W=this.W,H=this.H,ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1],det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  if(Math.abs(det)<.00005||!Number.isFinite(det))return false;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)return false;
  const inv=1/det,du=(cy-ay)*inv,dv=-(by-ay)*inv,eu=-(cx-ax)*inv,ev=(bx-ax)*inv;
  const q0=a[2],q1=b[2]-q0,q2=c[2]-q0,pixels=this.pixels,z=this.depth;
  const u1=b[3]-a[3],u2=c[3]-a[3],v1=b[4]-a[4],v2=c[4]-a[4],tw=tex.width,th=tex.height,maskX=tw-1,maskY=th-1,td=tex.data,top=tex.sourceTopUV;
  const r1=b[5]-a[5],r2=c[5]-a[5],g1=b[6]-a[6],g2=c[6]-a[6],b1=b[7]-a[7],b2=c[7]-a[7];
  const useSpan=x1-x0>8&&y1-y0>2,eps=.00001,sd=du+dv,idu=du?1/du:0,idv=dv?1/dv:0,ids=sd?1/sd:0;let fragments=0;
  for(let y=y0;y<=y1;y++){
   const u0=(x0+.5-ax)*du+(y+.5-ay)*eu,v0=(x0+.5-ax)*dv+(y+.5-ay)*ev;let l=x0,rgt=x1;
   if(useSpan){if(du>0)l=Math.max(l,x0+Math.ceil((-eps-u0)*idu)-1);else if(du<0)rgt=Math.min(rgt,x0+Math.floor((-eps-u0)*idu)+1);
    if(dv>0)l=Math.max(l,x0+Math.ceil((-eps-v0)*idv)-1);else if(dv<0)rgt=Math.min(rgt,x0+Math.floor((-eps-v0)*idv)+1);
    if(sd>0)rgt=Math.min(rgt,x0+Math.floor((1+eps-u0-v0)*ids)+1);else if(sd<0)l=Math.max(l,x0+Math.ceil((1+eps-u0-v0)*ids)-1);}
   if(l>rgt)continue;let u=u0+(l-x0)*du,v=v0+(l-x0)*dv,idx=y*W+l;
   for(let x=l;x<=rgt;x++,idx++,u+=du,v+=dv){if(u<-eps||v<-eps||u+v>1+eps)continue;const q=q0+q1*u+q2*v;if(q<=z[idx]||q<=0)continue;
    const d=1/q,k=idx*4,U=(a[3]+u1*u+u2*v)*d,V=(a[4]+v1*u+v2*v)*d,xx=Math.floor(U*tw)&maskX,yy=Math.floor((top?V:1-V)*th)&maskY,j=(yy*tw+xx)*4;pixels[k]=(a[5]+r1*u+r2*v)*d*td[j];pixels[k+1]=(a[6]+g1*u+g2*v)*d*td[j+1];pixels[k+2]=(a[7]+b1*u+b2*v)*d*td[j+2];pixels[k+3]=255;z[idx]=q;this.receivers[idx]=0;fragments++;}
  }
  if(fragments){this.markDepthTiles(x0,x1,y0,y1);this.triangles++;this.fragments+=fragments;}return !!fragments;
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
// Source-only exterior metal response: actual authored base/metal/roughness
// with microfacet solar reflection and bounded artistic camera exposure.
// No added textures, geometry, palette overrides or measured sky claim.
export function cpuStationExteriorMetal(out,base,normal,view,sun,rough,metal,day,half,vcv){
 if(day<=.02)return cpuMaterialLight(out,base,normal,view,sun,rough,metal,day,false,false,half,vcv);
 let br=0,bg=0,bb=0,blend=1;if(day<.25){cpuMaterialLight(out,base,normal,view,sun,rough,metal,day,false,false,half,vcv);br=out[0];bg=out[1];bb=out[2];blend=clamp((day-.02)/.23,0,1);blend*=blend*(3-2*blend);}
 const nx=normal.x,ny=normal.y,nz=normal.z,vx=view.x,vy=view.y,vz=view.z;
 const nv=clamp(nx*vx+ny*vy+nz*vz,0,1),nl=Math.max(0,nx*sun.x+ny*sun.y+nz*sun.z);
 half.set(vx+sun.x,vy+sun.y,vz+sun.z).normalize();
 const nh=Math.max(0,nx*half.x+ny*half.y+nz*half.z),vh=clamp(vx*half.x+vy*half.y+vz*half.z,0,1),alpha=rough*rough,a2=alpha*alpha,k=(rough+1)*(rough+1)/8,
 den=nh*nh*(a2-1)+1,D=a2/(Math.PI*den*den),
 Gv=nv/(nv*(1-k)+k),Gl=nl/(nl*(1-k)+k),
 direct=Math.min(1.8,D*Gv*Gl/(4*Math.max(.04,nv)))*day*1.25;
 const e=1-vh,fres=e*e*e*e*e,edge=1-nv,edgeF=edge*edge*edge;
 const reflection=Math.max(0,((2*nv*nx-vx)*sun.x+(2*nv*ny-vy)*sun.y+(2*nv*nz-vz)*sun.z));
 // Camera exposure compensation for the actual pale metal source in dark
 // space. Neutral broad reflection is an artistic readability approximation,
 // not a fabricated reflection map or physically measured environmental light.
 const cameraShadow=clamp(.5-.5*(vx*sun.x+vy*sun.y+vz*sun.z),0,1),exposure=1.05+.50*cameraShadow*cameraShadow;
 const diffuse=(.22+.85*day*nl)*(1-metal),
 // Preserve distinct coated white and conductive silver source factors.
 // Lambert diffuse goes to the non-metal fraction; broad reflection
 // follows the true solar direction and low environment term.
 ambient=.045+.045*day,wide=reflection*reflection*reflection*(.12+.55*day),env=ambient+wide,
 glancing=.12*edgeF;
 for(let i=0;i<3;i++){
  const b=i===0?base.r*vcv.r:i===1?base.g*vcv.g:base.b*vcv.b,f0=.04*(1-metal)+b*metal,F=f0+(1-f0)*fres;
  const baseValue=b*diffuse+direct*F+env*f0+glancing*(.10+.90*f0);
  // Bounded view exposure of this actual material, not a replacement colour.
  // Retain local contrast and prevent metallic peaks clipping flat white.
  const exposed=baseValue*exposure/(1+.20*baseValue);
  const excess=Math.max(0,exposed-.65);out[i]=exposed<=.65?exposed:.65+.35*excess/(.35+excess);
 }
 if(blend<1){out[0]=br+(out[0]-br)*blend;out[1]=bg+(out[1]-bg)*blend;out[2]=bb+(out[2]-bb)*blend;}
 return out;
}
// Optional existing source PBR texture sampling in the CPU vertex path. No fabricated normal maps.
// Bounded to nearby indexed meshes; fall back to authored vertex normals when tangents/data are unavailable.
export function sampleMaterialMap(tex,u,v,channel=0){
 if(!tex?.data||!Number.isFinite(u)||!Number.isFinite(v))return null;
 const x=wrap(Math.floor(u*tex.width),tex.width,tex.repeatS),y=wrap(Math.floor((tex.sourceTopUV?v:1-v)*tex.height),tex.height,tex.repeatT);
 return tex.data[(y*tex.width+x)*4+channel]/255;
}
// Exact normalized packed channel values for the registered vertex bytes.
const bodyRoughByByte=Float64Array.from({length:256},(_,i)=>clamp(i/255,.1,1)),
 bodyMetalByByte=Float64Array.from({length:256},(_,i)=>i/255);
export class SoftwareRaster {
 constructor(){this.maps=new WeakMap();this.earthCloudCache=new WeakMap();this.earthCloudSources=new WeakMap();this.tangentAttempts=new WeakSet();this.vertexBuffers=new WeakMap();this.meshBatches=new WeakMap();this.frameRevision=0;this.buffer=null;}
 earthCloudSource(map){if(!map?.image)return null;let cache=this.earthCloudSources.get(map);if(cache?.version===map.version)return cache;
  try{const img=map.image,w=Math.min(1024,img.width),h=Math.max(1,Math.round(img.height*w/img.width));let mask=new Uint8Array(w*h);
   if(img.data){const src=img.data,sw=img.width,sh=img.height;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const l=Math.floor(x*sw/w),r=Math.max(l+1,Math.floor((x+1)*sw/w)),t=Math.floor(y*sh/h),b=Math.max(t+1,Math.floor((y+1)*sh/h));let sum=0,n=0;for(let j=t;j<b;j++)for(let i=l;i<r;i++){sum+=src[(j*sw+i)*4+3];n++;}mask[y*w+x]=Math.round(sum/n);}}
   else{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data;for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4+3];}
   const levels=[{data:mask,width:w,height:h}];let mw=w,mh=h;
   while(mw>8&&mh>8&&levels.length<7){const nw=Math.max(1,Math.floor(mw/2)),nh=Math.max(1,Math.floor(mh/2)),next=new Uint8Array(nw*nh);for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const i=y*2*mw+x*2;next[y*nw+x]=Math.round((mask[i]+mask[i+1]+mask[i+mw]+mask[i+mw+1])*.25);}levels.push({data:next,width:nw,height:nh});mask=next;mw=nw;mh=nh;}
   cache={...levels[0],levels,levelViews:levels,version:map.version};this.earthCloudSources.set(map,cache);return cache;
  }catch{return null;}
 }
 texture(map){if(!map?.image)return null;let cached=this.maps.get(map);if(cached?.version===map.version)return cached;
  try{const img=map.image;let data,w,h,directOpaque=false;if(img.data){w=img.width;h=img.height;data=img.data;}else{
    const cap=map.userData?.marsAtlas?2048:1024;w=Math.min(cap,img.width);h=Math.min(cap,img.height);
    // Same-size, previously opaque native CanvasTexture: read its original
    // sRGB 2D pixels directly once per source version. This removes an
    // intermediate full canvas allocation and draw/copy. Any changed alpha,
    // scale, color space or unsupported context uses the exact old route.
    if(map.isCanvasTexture&&cached?.opaque&&w===img.width&&h===img.height&&typeof img.getContext==='function')try{
     const src=img.getContext('2d'),attrs=src?.getContextAttributes?.();
     if(attrs?.colorSpace==='srgb'&&(!attrs.colorType||attrs.colorType==='unorm8')){
      const direct=src.getImageData(0,0,w,h).data;let opaque=direct instanceof Uint8ClampedArray&&direct.length===w*h*4;for(let i=3;opaque&&i<direct.length;i+=4)if(direct[i]!==255){opaque=false;break;}
      if(opaque){data=direct;directOpaque=true;}
     }
    }catch{/* Original copy/readback remains available. */}
    if(!data){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);data=ctx.getImageData(0,0,w,h).data;}
   }
   let opaque=true;if(!directOpaque)for(let i=3;i<data.length;i+=4)if(data[i]!==255){opaque=false;break;}cached={data,width:w,height:h,opaque,cockpitSurroundV288:!!map.userData?.cockpitSurroundV288,marsAtlas:!!map.userData?.marsAtlas,orbitalBilinear:!!map.userData?.orbitalBilinear,cpuTerrainNear:!!map.userData?.cpuTerrainNear,terrainOpticalDetail:!!map.userData?.terrainOpticalDetail,moonMicroDetail:!!map.userData?.moonMicroDetail,sourceTopUV:!!map.userData?.sourceTopUV,repeatS:map.wrapS===T.RepeatWrapping,repeatT:map.wrapT===T.RepeatWrapping,version:map.version};if(!map.isCanvasTexture){cached.levels=mipLevels(data,w,h);cached.levelViews=cached.levels.map(l=>({...l,repeatS:cached.repeatS,repeatT:cached.repeatT,opaque,orbitalBilinear:cached.orbitalBilinear,cpuTerrainNear:cached.cpuTerrainNear,terrainOpticalDetail:cached.terrainOpticalDetail,moonMicroDetail:cached.moonMicroDetail,sourceTopUV:cached.sourceTopUV}));}this.maps.set(map,cached);return cached;
  }catch{return null;}
 }
 activeTriangles(o,viewProjection){
  const g=o.geometry,p=g.attributes.position,ind=g.index,count=Math.floor((ind?ind.count:p.count)/3);if(count<1400)return null;
  let cache=this.meshBatches.get(g);
  // Animated/skinned buffers increment position.version. Never reuse stale
  // bounds; wait one unchanged frame before batching any mutated geometry.
  if(!cache||cache.version!==p.version||cache.index!==ind||cache.indexVersion!==(ind?.version??0)||cache.indexCount!==count){cache={version:p.version,index:ind,indexVersion:ind?.version??0,indexCount:count,batches:null};this.meshBatches.set(g,cache);if(p.version!==0)return null;}
  if(!cache.batches){
   if(!g.boundingBox||p.version!==0)g.computeBoundingBox();
   const b=g.boundingBox,dx=b.max.x-b.min.x,dy=b.max.y-b.min.y,dz=b.max.z-b.min.z,max=Math.max(dx,dy,dz);
   if(!(max>.00001))return null;const cells=Math.min(24,Math.max(5,Math.ceil(Math.sqrt(count/130)))),size=max/cells,groups=new Map();
   const at=i=>ind?ind.getX(i):i;
   for(let i=0;i<count;i++){const a=at(i*3),b=at(i*3+1),c=at(i*3+2),ax=p.getX(a),ay=p.getY(a),az=p.getZ(a),bx=p.getX(b),by=p.getY(b),bz=p.getZ(b),cx=p.getX(c),cy=p.getY(c),cz=p.getZ(c);
    const key=Math.floor(((ax+bx+cx)/3-g.boundingBox.min.x)/size)+':'+Math.floor(((ay+by+cy)/3-g.boundingBox.min.y)/size)+':'+Math.floor(((az+bz+cz)/3-g.boundingBox.min.z)/size);
    let group=groups.get(key);if(!group){group={indices:[],box:new T.Box3()};groups.set(key,group);}
    group.indices.push(i);const q=group.box;q.min.x=Math.min(q.min.x,ax,bx,cx);q.min.y=Math.min(q.min.y,ay,by,cy);q.min.z=Math.min(q.min.z,az,bz,cz);q.max.x=Math.max(q.max.x,ax,bx,cx);q.max.y=Math.max(q.max.y,ay,by,cy);q.max.z=Math.max(q.max.z,az,bz,cz);
   }
   cache.batches=[...groups.values()].map(q=>{q.box.expandByScalar(.00001);return {box:q.box,indices:Uint32Array.from(q.indices)};});cache.active=new Uint8Array(count);cache.frustum=new T.Frustum();cache.matrix=new T.Matrix4();
  }
  cache.matrix.multiplyMatrices(viewProjection,o.matrixWorld);const e=cache.matrix.elements;
  if(cache.lastMatrix&&e.every((v,i)=>v===cache.lastMatrix[i]))return cache.lastActive;
  cache.lastMatrix=e.slice();cache.frustum.setFromProjectionMatrix(cache.matrix);
  // Completely enclosed source geometry requires no per-cell checks.
  const bounds=g.boundingBox;let all=true;
  for(const p of cache.frustum.planes){const n=p.normal,x=n.x>=0?bounds.min.x:bounds.max.x,y=n.y>=0?bounds.min.y:bounds.max.y,z=n.z>=0?bounds.min.z:bounds.max.z;if(n.x*x+n.y*y+n.z*z+p.constant<0){all=false;break;}}
  if(all){cache.lastActive=null;return null;}
  const active=cache.active;active.fill(0);let total=0;
  for(const q of cache.batches)if(cache.frustum.intersectsBox(q.box)){for(const i of q.indices)active[i]=1;total+=q.indices.length;}
  cache.lastActive=total===count?null:active;return cache.lastActive;
 }
 // On the physical orbital backdrop, an opaque textured disk can fall
 // entirely between normal pixel centres. Resolve its *existing* source
 // triangles on a tiny, bounded 8× sample tile, then average coverage into
 // the native backing pixels. No body enlargement, point sprite or fixed
 // minimum brightness. Foreground and other celestial layers keep their
 // original order; no multisampling of the whole frame.
 drawTinyCelestial(o,tex,viewMat,camera,fx,fy,W,H,buf){
  const g=o.geometry,m=o.material,p=g.attributes.position,uv=g.attributes.uv,vc=g.attributes.color,ind=g.index,bs=g.boundingSphere;
  if(!bs||!p||!uv||!vc||!ind||p.count>1600||!tex?.opaque||!m.isMeshBasicMaterial||!m.vertexColors||m.transparent||m.depthWrite===false||m.side!==T.FrontSide||m.userData.earthOrbitalCloud||m.userData.marsGlobeComposite||!o.parent||o.parent.userData.globe!==o||o.parent.children.length!==1)return null;
  const modelView=new T.Matrix4().multiplyMatrices(viewMat,o.matrixWorld),centre=bs.center.clone().applyMatrix4(modelView),radius=bs.radius*o.matrixWorld.getMaxScaleOnAxis(),depth=-centre.z;
  if(!(depth>radius+camera.near&&depth+radius<camera.far&&radius>0))return null;
  // Cheap conservative upper bound first; ordinary resolved planets retain
  // their exact previous path. Only very small, meaningful footprints qualify.
  const estimate=2*radius*Math.max(fx,fy)/(depth-radius);
  if(!Number.isFinite(estimate)||estimate<.20||estimate>2.35)return null;
  const projected=new Array(p.count),v=new T.Vector3();let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(modelView);
   if(!(v.z<-camera.near&&-v.z<camera.far))return null;
   const q=-1/v.z,x=W*.5+v.x*fx*q,y=H*.5-v.y*fy*q;
   if(!Number.isFinite(x+y+q))return null;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   projected[i]=[x,y,q,uv.getX(i)*q,uv.getY(i)*q,srgb(m.color.r*vc.getX(i))*q,srgb(m.color.g*vc.getY(i))*q,srgb(m.color.b*vc.getZ(i))*q,0];
  }
  if(Math.max(right-left,bottom-top)>2.5)return null;
  const l=Math.max(0,Math.floor(left)),r=Math.min(W-1,Math.floor(right)),t=Math.max(0,Math.floor(top)),b=Math.min(H-1,Math.floor(bottom));
  if(l>r||t>b||r-l>=4||b-t>=4)return null;
  const S=8,w=(r-l+1)*S,h=(b-t+1)*S;
  let layer=this.tinyCelestialLayer;
  if(!layer||layer.W!==w||layer.H!==h)layer=this.tinyCelestialLayer=new DepthBuffer(w,h,new Uint8ClampedArray(w*h*4));
  else {layer.pixels.fill(0);layer.reset(layer.pixels);}
  layer.depthTilesEnabled=false;
  for(const a of projected){a[0]=(a[0]-l)*S;a[1]=(a[1]-t)*S;}
  const count=ind.count;
  for(let i=0;i<count;i+=3){
   const a=projected[ind.getX(i)],b=projected[ind.getX(i+1)],c=projected[ind.getX(i+2)],det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(det>=0||!Number.isFinite(det)||Math.abs(det)<.00005)continue;
   layer.triangle(a,b,c,tex,[0,0,0],1,false,null,true);
  }
  const n=S*S,src=layer.pixels,dst=buf.pixels;let written=0;
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
   let coverage=0,cr=0,cg=0,cb=0;
   for(let dy=0;dy<S;dy++)for(let dx=0;dx<S;dx++){
    const i=(((y-t)*S+dy)*w+(x-l)*S+dx)*4;
    if(!src[i+3])continue;coverage++;cr+=src[i];cg+=src[i+1];cb+=src[i+2];
   }
   if(!coverage)continue;
   const i=(y*W+x)*4,uncovered=n-coverage;
   dst[i]=(cr+dst[i]*uncovered)/n;dst[i+1]=(cg+dst[i+1]*uncovered)/n;dst[i+2]=(cb+dst[i+2]*uncovered)/n;dst[i+3]=(255*coverage+dst[i+3]*uncovered)/n;
   written++;
  }
  buf.triangles+=layer.triangles;buf.fragments+=written;
  return {scanned:Math.floor(count/3),written};
 }
 draw(scene,camera,image,W,H,sample=null){
  const jitter=(sample?.x===.25||sample?.x===-.25)&&(sample?.y===.25||sample?.y===-.25),jx=jitter?sample.x:0,jy=jitter?sample.y:0;
  if(this.buffer?.W!==W||this.buffer?.H!==H)this.buffer=new DepthBuffer(W,H,image.data);else this.buffer.reset(image.data);
  const revision=++this.frameRevision,buf=this.buffer,sun=scene.userData.sunDirection||new T.Vector3(-.6,1,.75).normalize(),day=scene.userData.sky?.day??1;
  const eye=camera.getWorldPosition(new T.Vector3()),viewMat=camera.matrixWorldInverse,proj=camera.projectionMatrix,fx=proj.elements[0]*W*.5,fy=proj.elements[5]*H*.5;
  const viewProjection=new T.Matrix4().multiplyMatrices(proj,viewMat),frustum=new T.Frustum().setFromProjectionMatrix(viewProjection),nm=new T.Matrix3(),pos=new T.Vector3(),normal=new T.Vector3(),view=new T.Vector3(),half=new T.Vector3(),world=new T.Vector3(),vcv=new T.Color(),tangent=new T.Vector3(),bitangent=new T.Vector3(),mappedNormal=new T.Vector3(),fogColor=scene.fog?.color||new T.Color(0x9c9187);
  // A bounded terrain-vertex-only near-contact term. No additional pixel pass or raycasts.
 const rockOccluders=(scene.userData.astraGeologyOccluders||[]).map(o=>({...o,d:Math.hypot(eye.x-o.x,eye.z-o.z)})).filter(o=>o.d<Math.max(18,o.height*3+6)&&Math.abs(eye.y-terrainHeight(o.x,o.z))<14).sort((a,b)=>a.d-b.d).slice(0,2);
 const fog=[srgb(fogColor.r)*255,srgb(fogColor.g)*255,srgb(fogColor.b)*255],fogDensity=scene.fog?.density||0;let scanned=0;
  // Render opaque near-to-far to reject hidden fragments early; translucent
  // presentation slices are composited far-to-near after the opaque depth pass.
  const entries=[],center=new T.Vector3(),cpuLamps=[],vehicleBeams=scene.userData.vehicleLightBeams||[],hiddenCrewSeats=closedCrewSeatSubmission(scene,camera);
  // The measured HYG full-sphere catalogue is infinitely behind physical
  // orbital bodies, regardless of their compressed proxy depths. Treat only
  // this actual SpaceView-owned catalogue as the first celestial layer.
  // Local surface/ordinary scene star rendering remains unchanged.
  const physicalCatalogue=Array.isArray(scene.userData.spaceObserverKm)?scene.userData.catalogueSky?.asset?.mesh:null;
  scene.traverseVisible(o=>{if(hiddenCrewSeats?.has(o))return;if(o.isPointLight&&o.userData.cpuCabinLight){const p=o.getWorldPosition(new T.Vector3());cpuLamps.push({x:p.x,y:p.y,z:p.z,d:p.distanceToSquared(eye),scale:Math.max(1e-6,o.getWorldScale(new T.Vector3()).x)});return;}if(!o.isMesh||!o.geometry?.attributes.position||!frustum.intersectsObject(o))return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m?.visible||m.isShaderMaterial)return;
   const sphere=o.geometry.boundingSphere;if(sphere)center.copy(sphere.center).applyMatrix4(o.matrixWorld);else center.setFromMatrixPosition(o.matrixWorld);
   entries.push({o,trans:m.transparent,d:center.distanceToSquared(eye),celestial:o===physicalCatalogue?Infinity:Number.isFinite(o.userData.cpuCelestialRangeKm)?o.userData.cpuCelestialRangeKm:null});});
  const exposure=cabinExposureContext(scene,camera),interior=scene.userData.interiorActive===true;buf.depthTilesEnabled=interior||exposure.active===true;const crew=scene.userData.astraCrewFurnitureVisibility,crewAtlas=buf.depthTilesEnabled&&crew?.root&&crew.mode==='carrier'&&crew.firstPerson&&camera.parent===scene&&camera.position.x>=-17.35&&camera.position.x<=-7.05;const rasterTriangle=(crewAtlas?buf.crewAtlasCabinTriangle:buf.depthTilesEnabled?buf.cabinTriangle:buf.triangle).bind(buf);cpuLamps.sort((a,b)=>a.d-b.d);if(cpuLamps.length>2)cpuLamps.length=2;entries.sort((a,b)=>a.celestial!==b.celestial?(a.celestial===null?1:b.celestial===null?-1:b.celestial-a.celestial):a.trans===b.trans?(a.trans?(a.o.userData.marsContinuityLayer&&b.o.userData.marsContinuityLayer?a.o.userData.marsContinuityLayer-b.o.userData.marsContinuityLayer:b.d-a.d):a.d-b.d):(a.trans?1:-1));
  const sourceViewM=scene.userData.marsHandoffClip?.radius>0?handoffViewMetres(camera):1;buf.marsHandoffMask=cpuHandoffMask(camera,W,H,scene.userData.marsHandoffClip,this.handoffMaskStorage);if(buf.marsHandoffMask)this.handoffMaskStorage=buf.marsHandoffMask;
  // Only the registered astronaut/Astra chapter's visual-only horizon uses
  // sky-colored haze. Snapshot the untouched backdrop before any mesh draws.
  let directionalFog=null;
  if(scene.userData.sky?.galeHaze&&entries.some(({o})=>o.material?.userData?.galeDirectionalHaze)){
   const source=image.skyWithoutSun?.length===image.data.length?image.skyWithoutSun:image.data;
   if(this.horizonSkyPixels?.length!==source.length)this.horizonSkyPixels=new Uint8ClampedArray(source.length);
   this.horizonSkyPixels.set(source);directionalFog=Object.assign(fog.slice(),{skyPixels:this.horizonSkyPixels});
  }
  let priorCelestial=null;
  for(const {o,d:distance2,celestial} of entries){
   // Celestial proxies all share a compressed projection scale. Compose by
   // actual range, depth-test own rings/disks, clear only depth between
   // celestial bodies and once before foreground (never clear colour).
   if(priorCelestial!==null&&priorCelestial!==celestial){buf.depth.fill(0);buf.receivers.fill(0);buf.depthTileMin.fill(0);buf.depthTileDirty.fill(0);}
   priorCelestial=celestial;
   const physicalBody=celestial!==null&&celestial!==Infinity,near=physicalBody?Math.min(camera.near,1e-6):camera.near;
   const g=o.geometry,p=g.attributes.position,ind=g.index,uv=g.attributes.uv,vc=g.attributes.color,n=g.attributes.normal,uv2=g.attributes.terrainCliffUV,mix=g.attributes.terrainMix,material=Array.isArray(o.material)?o.material[0]:o.material;
   if(!material?.visible||material.isShaderMaterial)continue;
   
   const cabinMesh=cabinExposureMesh(o,exposure),cabinTone=cabinMesh&&cabinExposureMaterial(material)?cabinExposureProfile(material):0,cabinPractical=cabinMesh&&cabinPracticalLight(material);const localInterior=exposure.active?cabinMesh:interior;const base=material.color||new T.Color(0xffffff),rough=Math.max(.1,material.roughness??1),metal=material.metalness??0,unlit=material.isMeshBasicMaterial,tex=uv?this.texture(material.map):null,second=uv2&&mix?this.texture(material.userData.secondaryTerrainMap):null;
   if(!jitter&&physicalBody&&scene.userData.sky?.vacuum===true&&!scene.userData.interiorActive&&Array.isArray(scene.userData.spaceObserverKm)&&!fogDensity&&tex?.opaque&&o.parent?.userData.globe===o&&o.parent.children.length===1&&!entries.some(e=>e.o!==o&&e.celestial===celestial)){
    const tiny=this.drawTinyCelestial(o,tex,viewMat,camera,fx,fy,W,H,buf);
    if(tiny){scanned+=tiny.scanned;continue;}
   }
   const go=material.userData.marsGlobeComposite,globeOptics=go?{regional:go.regionalOpacity>.001?this.texture(go.regional):null,local:go.localOpacity>.001?this.texture(go.local):null,regionalOpacity:go.regionalOpacity,localOpacity:go.localOpacity}:null;
   const ec=material.userData.earthOrbitalCloud,ct=ec&&tex&&ec.opacity>0?this.earthCloudSource(ec.map):null;
   let earthCloud=null;if(ct){const step=ct.width*2,phase=Math.round(ec.phase*step)/step;let cache=this.earthCloudCache.get(ec.map);if(!cache||cache.base!==tex||cache.cloud!==ct||cache.phase!==phase||cache.opacity!==ec.opacity){cache={base:tex,cloud:ct,phase,opacity:ec.opacity,levels:new WeakMap(),allocatedBytes:0};this.earthCloudCache.set(ec.map,cache);}earthCloud={tex:ct,phase,opacity:ec.opacity,cache};}
   const stationMetal=material.userData.stationExteriorMetal===true&&!localInterior;
   const packedVertex=stationMetal&&material.userData.stationBodyPBRV275===true&&material.userData.stationBodyVertexSource===true?g.attributes.stationBodyRoughMetal:null,bodyVertex=packedVertex?.itemSize===2&&packedVertex.count===p.count&&!packedVertex.normalized&&packedVertex.array instanceof Uint8Array?packedVertex:null,bodyChannels=bodyVertex?.array;
   const sourceEmission=material.userData.jazooneSourceEmission>0&&tex&&material.emissiveMap?{tex:this.texture(material.emissiveMap),intensity:material.userData.jazooneSourceEmission}:null;
   const nativeAstraGlass=!!exposure.astra&&material.transparent&&material.depthWrite===false&&((material.opacity===.072&&material.name==='Antropik actual curved visor / interior glass'&&material.userData.cpuGlass===true)||(material.opacity===.085&&material.userData.astraGlass===true));
   const nativeGaleHirise=o.name==='GALE_HIRISE_REGISTERED'&&o.parent?.name==='Historical Gale HiRISE source survey'&&material.userData.receiverTerrain===true&&material.map?.image?.width===1027&&material.map.image.height===1027&&tex?.sourceTopUV===true&&tex.orbitalBilinear===true&&[1024,1027].includes(tex.width)&&tex.height===tex.width;
   const meshFog=directionalFog&&material.userData.galeDirectionalHaze?directionalFog:fog;
   const nativeGaleRegistered=o.parent?.name==='Gale Crater source survey'&&(o.name==='GALE_REGISTERED_USGS'&&material.userData.receiverTerrain===true||o.name==='GALE_REGISTERED_VISUAL_CONTEXT_12M'&&o.userData.sourceVisualOnly===true)&&!material.userData.galeDirectionalHaze;
   const drawMeshTriangle=sourceEmission?.tex?buf.triangle.bind(buf):nativeAstraGlass?buf.astraClearGlassTriangle.bind(buf):nativeGaleHirise?buf.galeHiriseSourceTriangle.bind(buf):nativeGaleRegistered?buf.galeRegisteredSourceTriangle.bind(buf):rasterTriangle;
   const receive=material.userData.receiverTerrain,sourceDepthScale=material.userData.astraGroundMetresPerUnit??(receive&&material.userData.marsHandoffClipMode===1?sourceViewM:1),pbr=material.isMeshStandardMaterial&&!receive&&!material.userData.cpuUnlit,glass=material.transparent&&material.opacity<.75&&(/glass|viewport|canopy|visor/i.test(material.name)||material.userData.cpuGlass===true),normMatrix=nm.getNormalMatrix(o.matrixWorld),lit=[0,0,0];
   let cache=this.vertexBuffers.get(o);if(!cache||cache.n!==p.count){cache={n:p.count,vertices:new Array(p.count),projected:new Array(p.count),projectionStorage:new Array(p.count),xyz:new Float64Array(p.count*3),shadeStamp:new Int32Array(p.count),transformStamp:new Int32Array(p.count)};this.vertexBuffers.set(o,cache);}const {vertices,projected,projectionStorage,xyz,shadeStamp,transformStamp}=cache;
   cache.lastUsed=revision;
   const transformKey=cache.transformKey,wm=o.matrixWorld.elements,cm=viewMat.elements;
   const sameTransform=!!transformKey&&transformKey.position===p&&transformKey.version===p.version&&transformKey.W===W&&transformKey.H===H&&transformKey.fx===fx&&transformKey.fy===fy&&transformKey.near===near&&transformKey.far===camera.far&&transformKey.second===!!second&&wm.every((v,i)=>v===transformKey.wm[i])&&cm.every((v,i)=>v===transformKey.cm[i]);
   if(!sameTransform){
    const key=transformKey||{wm:new Float64Array(16),cm:new Float64Array(16)};
    key.position=p;key.version=p.version;key.W=W;key.H=H;key.fx=fx;key.fy=fy;key.jx=jx;key.jy=jy;key.near=near;key.far=camera.far;key.second=!!second;key.wm.set(wm);key.cm.set(cm);cache.transformKey=key;cache.transformRevision=revision;
    cache.candidateIndices=null;cache.inspectionCandidates=null;
   }else if(transformKey.jx!==jx||transformKey.jy!==jy){
    // Subpixel inspection changes only the sample location, not source pose,
    // lighting, reciprocal depth or perspective attributes. Reproject cached
    // vertices from the original camera-space values (no cumulative shift).
    for(let i=0;i<p.count;i++)if(transformStamp[i]===cache.transformRevision&&projected[i]){const V=vertices[i],P=projected[i];P[0]=W*.5+V[0]*fx*P[2]+jx;P[1]=H*.5-V[1]*fy*P[2]+jy;}
    transformKey.jx=jx;transformKey.jy=jy;
   }
   const transformRevision=cache.transformRevision;
   const positions=!p.isInterleavedBufferAttribute&&!p.normalized&&p.itemSize===3?p.array:null,indexArray=ind&&!ind.isInterleavedBufferAttribute&&!ind.normalized&&ind.itemSize===1?ind.array:null;
   const normals=n&&!n.isInterleavedBufferAttribute&&!n.normalized&&n.itemSize===3?n.array:null,uvs=uv&&!uv.isInterleavedBufferAttribute&&!uv.normalized&&uv.itemSize===2?uv.array:null;
   const rockContacts=receive&&rockOccluders.length?rockOccluders.filter(q=>{const bs=g.boundingSphere;if(!bs)return true;const m=o.matrixWorld.elements,cx=bs.center.x+m[12],cz=bs.center.z+m[14];return Math.hypot(q.x-cx,q.z-cz)<bs.radius+Math.max(q.rx,q.rz)*1.8+3;}):null;
   const beamContacts=receive&&vehicleBeams.length?vehicleBeams.filter(b=>{const bs=g.boundingSphere;if(!bs)return true;center.copy(bs.center).applyMatrix4(o.matrixWorld);const radius=bs.radius*o.matrixWorld.getMaxScaleOnAxis();return Math.hypot(b.x-center.x,b.y-center.y,b.z-center.z)<=b.range+radius;}):null;
   const mapped=pbr&&uv&&p.count<=12000&&distance2<625;
   const nTex=mapped?this.texture(material.normalMap):null,roughTex=mapped?this.texture(material.roughnessMap):null,metalTex=mapped?this.texture(material.metalnessMap):null;
   if(nTex&&n&&ind&&!g.attributes.tangent&&!this.tangentAttempts.has(g)){this.tangentAttempts.add(g);try{g.computeTangents();}catch{}}
   const tang=nTex?g.attributes.tangent:null;
   const shadeSignature=sameTransform?[p,p.version,n,n?.version,uv,uv?.version,vc,vc?.version,tang,tang?.version,uv2,uv2?.version,mix,mix?.version,base.r,base.g,base.b,rough,metal,unlit,receive,pbr,stationMetal,bodyVertex,bodyVertex?.version,glass,material.side,material.vertexColors,material.fog,material.emissive?.r,material.emissive?.g,material.emissive?.b,material.emissiveIntensity,nTex,nTex?.version,roughTex,roughTex?.version,metalTex,metalTex?.version,material.normalScale?.x,material.normalScale?.y,day,sun.x,sun.y,sun.z,fogDensity,localInterior,cabinTone,cabinPractical]:null;
   const mayReuseShade=!!shadeSignature&&!rockContacts?.length&&!cpuLamps.length&&!beamContacts?.length&&cache.shadeSignature?.length===shadeSignature.length&&shadeSignature.every((v,i)=>v===cache.shadeSignature[i]);
   if(!mayReuseShade){cache.shadeSignature=shadeSignature;cache.shadeRevision=revision;if(rockContacts?.length||cpuLamps.length||beamContacts?.length)cache.shadeSignature=null;}
   const shadeRevision=cache.shadeRevision;
   const plen=second?12:9,me=o.matrixWorld.elements,ve=viewMat.elements,terrainFast=receive&&material.side!==T.DoubleSide&&me[0]===1&&me[5]===1&&me[10]===1&&me[1]===0&&me[2]===0&&me[4]===0&&me[6]===0&&me[8]===0&&me[9]===0;
   // Phase 1: transform positions for all indexed vertices without lighting.
   // Scene objects are affine; the scalar path avoids temporary Vector3s.
   function prepare(i){if(transformStamp[i]===transformRevision)return;transformStamp[i]=transformRevision;
    const j0=i*3,x=positions?positions[j0]:p.getX(i),y=positions?positions[j0+1]:p.getY(i),z=positions?positions[j0+2]:p.getZ(i),wx=me[0]*x+me[4]*y+me[8]*z+me[12],wy=me[1]*x+me[5]*y+me[9]*z+me[13],wz=me[2]*x+me[6]*y+me[10]*z+me[14],j=i*3;xyz[j]=wx;xyz[j+1]=wy;xyz[j+2]=wz;
    const px=ve[0]*wx+ve[4]*wy+ve[8]*wz+ve[12],py=ve[1]*wx+ve[5]*wy+ve[9]*wz+ve[13],depth=-(ve[2]*wx+ve[6]*wy+ve[10]*wz+ve[14]);
    let V=vertices[i];if(!V||V.length!==plen)V=vertices[i]=new Array(plen);V[0]=px;V[1]=py;V[2]=depth;
    if(depth>=near&&depth<=camera.far){let P=projectionStorage[i];if(!P||P.length!==plen)P=projectionStorage[i]=new Array(plen);const q=1/depth;
     P[0]=W*.5+px*fx*q+jx;P[1]=H*.5-py*fy*q+jy;P[2]=q;projected[i]=P;
    }else projected[i]=null;
   }
   function storeShade(i,u,v,r,gg,bb,f){
    const V=vertices[i];V[3]=u;V[4]=v;V[5]=r;V[6]=gg;V[7]=bb;V[8]=f;
    if(second){V[9]=uv2.getX(i);V[10]=uv2.getY(i);V[11]=mix.getX(i);}
    const P=projected[i];if(P){const q=P[2];for(let j=3;j<plen;j++)P[j]=V[j]*q;}
   }
   // Phase 2: shade a vertex only when a surviving triangle references it.
   // Exact material/texture/skin normals maintained; no visual quality reduction.
   function shade(i){
    if(shadeStamp[i]===shadeRevision)return;shadeStamp[i]=shadeRevision;
    const j=i*3,depth=vertices[i][2];
    if(terrainFast){
     const x=xyz[j],y=xyz[j+1],z=xyz[j+2];let nx=normals?normals[j]:n?n.getX(i):0,ny=normals?normals[j+1]:n?n.getY(i):1,nz=normals?normals[j+2]:n?n.getZ(i):0;const nl=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=nl;ny*=nl;nz*=nl;
     const lambert=Math.max(0,nx*sun.x+ny*sun.y+nz*sun.z),lum=unlit?1:((.13+.26*day)+(.09+.54*day)*lambert)+(beamContacts?.length?vehicleBeamContribution(beamContacts,x,y,z,nx,ny,nz):0),contact=rockContacts?.length?geologyVertexContact(rockContacts,x,z,sun,day):1;
     const cr=vc&&material.vertexColors?vc.getX(i):1,cg=vc&&material.vertexColors?vc.getY(i):1,cb=vc&&material.vertexColors?vc.getZ(i):1,em=material.emissive,emission=(material.emissiveIntensity||0)*.2;
     const r=srgb(base.r*cr*lum*contact+(em?.r||0)*emission),gg=srgb(base.g*cg*lum*contact+(em?.g||0)*emission),bb=srgb(base.b*cb*lum*contact+(em?.b||0)*emission),f=material.fog!==false?1-Math.exp(-((Math.max(depth,0)*fogDensity)**2)):0;
     storeShade(i,uvs?uvs[i*2]:uv?uv.getX(i):0,uvs?uvs[i*2+1]:uv?uv.getY(i):0,r,gg,bb,f);return;
    }
    world.set(xyz[j],xyz[j+1],xyz[j+2]);
    normal.set(0,1,0);if(normals)normal.set(normals[j],normals[j+1],normals[j+2]).applyNormalMatrix(normMatrix);else if(n)normal.fromBufferAttribute(n,i).applyNormalMatrix(normMatrix);
    view.subVectors(eye,world).normalize();
    const u0=uvs?uvs[i*2]:uv?uv.getX(i):0,v0=uvs?uvs[i*2+1]:uv?uv.getY(i):0;
    if(tang&&tang.itemSize>=4){const tx=tang.getX(i),ty=tang.getY(i),tz=tang.getZ(i),tw=tang.getW(i);if(Number.isFinite(tx+ty+tz+tw)){
     tangent.set(tx,ty,tz).transformDirection(o.matrixWorld);bitangent.crossVectors(normal,tangent).multiplyScalar(tw).normalize();
     const ni=(wrap(Math.floor((nTex.sourceTopUV?v0:1-v0)*nTex.height),nTex.height,nTex.repeatT)*nTex.width+wrap(Math.floor(u0*nTex.width),nTex.width,nTex.repeatS))*4,mx=2*nTex.data[ni]/255-1,my=2*nTex.data[ni+1]/255-1,mz=2*nTex.data[ni+2]/255-1;
     mappedNormal.copy(normal).multiplyScalar(mz).addScaledVector(tangent,mx*(material.normalScale?.x??1)).addScaledVector(bitangent,my*(material.normalScale?.y??1));if(mappedNormal.lengthSq()>.0001)normal.copy(mappedNormal.normalize());
    }}
    if(material.side===T.DoubleSide&&normal.dot(view)<0)normal.negate();
    vcv.setRGB(1,1,1);if(vc&&material.vertexColors)vcv.setRGB(vc.getX(i),vc.getY(i),vc.getZ(i));
    const em=material.emissive,emission=(material.emissiveIntensity||0)*.2;
    let local=0;if(pbr&&localInterior&&cpuLamps.length){for(const lamp of cpuLamps){const dx=lamp.x-world.x,dy=lamp.y-world.y,dz=lamp.z-world.z,dist=dx*dx+dy*dy+dz*dz,radius=localInterior&&exposure.active?8*lamp.scale:8;if(dist<radius*radius){const attenuation=1-dist/(radius*radius);local+=.33*attenuation*attenuation*Math.max(.08,(normal.x*dx+normal.y*dy+normal.z*dz)/Math.sqrt(Math.max(.04*(localInterior&&exposure.active?lamp.scale**2:1),dist)));}}}
    // The authored high body atlas expressly binds packed top-UV roughness
    // and metalness. The specialized metal path must not silently bypass
    // these registered channels; preserve the legacy unmarked/no-map path.
    if(pbr&&stationMetal){
     let sourceRough=rough,sourceMetal=metal;
     if(bodyChannels){sourceRough=bodyRoughByByte[bodyChannels[i*2]];sourceMetal=bodyMetalByByte[bodyChannels[i*2+1]];}
     else if(roughTex?.sourceTopUV&&roughTex===metalTex&&Number.isFinite(u0)&&Number.isFinite(v0)){
      // Packed atlas: one address calculation for the two authored channels.
      const at=(wrap(Math.floor(v0*roughTex.height),roughTex.height,roughTex.repeatT)*roughTex.width+wrap(Math.floor(u0*roughTex.width),roughTex.width,roughTex.repeatS))*4;
      sourceRough=clamp(rough*(roughTex.data[at+1]/255),.1,1);sourceMetal=clamp(metal*(roughTex.data[at+2]/255),0,1);
     }else{
      if(roughTex?.sourceTopUV)sourceRough=clamp(rough*(sampleMaterialMap(roughTex,u0,v0,1)??1),.1,1);
      if(metalTex?.sourceTopUV)sourceMetal=clamp(metal*(sampleMaterialMap(metalTex,u0,v0,2)??1),0,1);
     }
     cpuStationExteriorMetal(lit,base,normal,view,sun,sourceRough,sourceMetal,day,half,vcv);
    }
    else if(pbr)cpuMaterialLight(lit,base,normal,view,sun,roughTex?clamp(rough*(sampleMaterialMap(roughTex,u0,v0,1)??1),.1,1):rough,metalTex?clamp(metal*(sampleMaterialMap(metalTex,u0,v0,2)??1),0,1):metal,day,localInterior,glass,half,vcv,local,localInterior&&cpuLamps.length>0);
    else {const lambert=Math.max(0,normal.dot(sun)),lum=unlit?1:((.13+.26*day)+(.09+.54*day)*lambert)+(beamContacts?.length?vehicleBeamContribution(beamContacts,world.x,world.y,world.z,normal.x,normal.y,normal.z):0);let h=0;if(!unlit&&!receive&&metal>0){half.copy(view).add(sun).normalize();h=Math.pow(Math.max(0,normal.dot(half)),Math.min(90,2/(rough*rough)))*(.06+.28*metal)*day;}lit[0]=base.r*vcv.r*lum+h;lit[1]=base.g*vcv.g*lum+h*.92;lit[2]=base.b*vcv.b*lum+h*.79;}
    const contact=rockContacts?.length?geologyVertexContact(rockContacts,world.x,world.z,sun,day):1;
    if(cabinTone){const gain=cabinReflectedGain(lit[0],lit[1],lit[2],cabinTone);lit[0]*=gain;lit[1]*=gain;lit[2]*=gain;}if(cabinPractical&&unlit){const gain=cabinPracticalGain(lit[0],lit[1],lit[2]);lit[0]*=gain;lit[1]*=gain;lit[2]*=gain;}
    const er=(em?.r||0)*emission,eg=(em?.g||0)*emission,eb=(em?.b||0)*emission,egain=cabinPractical&&!unlit?cabinPracticalGain(er,eg,eb):1;const r=srgb(lit[0]*contact+er*egain),gg=srgb(lit[1]*contact+eg*egain),bb=srgb(lit[2]*contact+eb*egain);
    const f=material.fog!==false?1-Math.exp(-Math.pow(Math.max(depth,0)*fogDensity,2)):0;
    let u=u0,v=v0;
    storeShade(i,u,v,r,gg,bb,f);
   }
   const count=ind?ind.count:p.count,alpha=material.transparent?(material.opacity??1):1,active=this.activeTriangles(o,viewProjection);
   const metalOpaqueFast=stationMetal&&!tex&&!second&&!receive&&!sourceEmission&&!globeOptics&&!earthCloud&&alpha===1&&material.depthWrite!==false&&material.userData.marsHandoffClipMode==null&&fogDensity===0&&!meshFog.skyPixels;
   const rimDepth=o.name==='Illustrative thin atmospheric rim'&&material.depthWrite===false?opaqueDepthTiles(buf.depth,W,H):null;
   // Cache only geometry/frustum/backface/viewport survivors; never cache a
   // depth test or visibility affected by another moving model.
   // Each real inspection sample has its own exact projected candidates;
   // retain original center candidates separately for the moving path.
   const phase=jx&&jy?(jx>0?1:0)+(jy>0?2:0):-1,phaseRecord=phase>=0?cache.inspectionCandidates?.[phase]:null,record=phase>=0?phaseRecord:cache;
   const reused=!!(sameTransform&&record&&record.candidateSide===material.side&&record.candidateIndex===ind&&record.candidateIndexVersion===(ind?.version||0)&&record.candidateIndexCount===count&&record.candidateIndices?.length>=0);
   const remember=sameTransform&&!reused,candidates=reused?record.candidateIndices:remember?[]:null,end=reused?candidates.length:Math.floor(count/3);
   let hiddenCells=null;
   if(!remember&&crewAtlas&&hiddenCrewSeats&&celestial===null&&!material.transparent&&material.depthWrite!==false&&!material.userData.marsHandoffClipMode&&o.name==='transit / hall__1___Default'){
    const rec=this.meshBatches.get(g);if(rec?.batches&&rec.version===p.version)for(const group of rec.batches){if(active&&!active[group.indices[0]])continue;
      if(coveredCrewHallCell(buf,o,camera,viewMat,fx,fy,W,H,group.box)){if(!hiddenCells){hiddenCells=rec.depthMask??(rec.depthMask=new Uint8Array(Math.floor(count/3)));hiddenCells.fill(0);}for(const t of group.indices)hiddenCells[t]=1;}
    }
   }
   for(let n=0;n<end;n++){let i=reused?candidates[n]:n*3;if(!reused&&active&&!active[i/3])continue;if(hiddenCells?.[i/3])continue;scanned++;let ai=indexArray?indexArray[i]:ind?ind.getX(i):i,bi=indexArray?indexArray[i+1]:ind?ind.getX(i+1):i+1,ci=indexArray?indexArray[i+2]:ind?ind.getX(i+2):i+2;prepare(ai);prepare(bi);prepare(ci);
    let A=projected[ai],B=projected[bi],C=projected[ci];
    const celestialClip=physicalBody&&(!A||!B||!C||Math.max(Math.abs(A[0]),Math.abs(B[0]),Math.abs(C[0]))>8*W||Math.max(Math.abs(A[1]),Math.abs(B[1]),Math.abs(C[1]))>8*H);
    if(A&&B&&C&&!celestialClip){const det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(det)<.00005||!Number.isFinite(det)||material.side===T.FrontSide&&det>=0||material.side===T.BackSide&&det<=0)continue;
     const l=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])-.5)),r=Math.min(W-1,Math.floor(Math.max(A[0],B[0],C[0])-.5)),t=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])-.5)),b=Math.min(H-1,Math.floor(Math.max(A[1],B[1],C[1])-.5));if(l>r||t>b)continue;if(remember)candidates.push(i);
     // Reciprocal depth is affine across the triangle. If the entire tiny
     // bounding box is already closer than its nearest vertex, no fragment
     // can pass. This rejects only provably invisible triangles.
     if((r-l+1)*(b-t+1)<=12){const q=Math.max(A[2],B[2],C[2]);let hidden=true;for(let y=t;y<=b&&hidden;y++)for(let x=l;x<=r;x++)if(buf.depth[y*W+x]<q){hidden=false;break;}if(hidden)continue;}
     else if(buf.depthTilesEnabled){const q=Math.max(A[2],B[2],C[2]),qMin=Math.min(A[2],B[2],C[2]);
      // Coverage accepts a ±1e-5 barycentric edge guard; bound reciprocal
      // depth above that extrapolation and Float32 comparison roundoff.
      const conservative=q+Math.max(1e-12,(q-qMin)*.00005,q*1e-7);if(buf.coveredByOpaqueDepth(l,r,t,b,conservative))continue;}
     if(rimDepth&&tilesCoverDepth(rimDepth,l,r,t,b,Math.max(A[2],B[2],C[2])))continue;
     shade(ai);shade(bi);shade(ci);if(metalOpaqueFast&&A[8]===0&&B[8]===0&&C[8]===0)buf.opaqueStationMetalTriangle(A,B,C,det,l,r,t,b);else drawMeshTriangle(A,B,C,tex,meshFog,alpha,receive,second,material.depthWrite!==false,globeOptics,material.userData.marsHandoffClipMode??null,earthCloud,sourceDepthScale,sourceEmission);continue;}
    const da=vertices[ai][2],db=vertices[bi][2],dc=vertices[ci][2];if((da<near&&db<near&&dc<near)||(da>camera.far&&db>camera.far&&dc>camera.far))continue;if(remember)candidates.push(i);shade(ai);shade(bi);shade(ci);let poly=clipDepth([vertices[ai],vertices[bi],vertices[ci]],near,true);if(poly.length<3)continue;poly=clipDepth(poly,camera.far,false);if(poly.length<3)continue;
    if(celestialClip){poly=clipCelestialViewport(poly,fx,fy,W,H);if(poly.length<3)continue;}
    poly=poly.map(v=>projectVertex(v,fx,fy,W,H,jx,jy));for(let j=1;j<poly.length-1;j++){A=poly[0];B=poly[j];C=poly[j+1];const det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(material.side===T.FrontSide&&det>=0||material.side===T.BackSide&&det<=0)continue;drawMeshTriangle(A,B,C,tex,meshFog,alpha,receive,second,material.depthWrite!==false,globeOptics,material.userData.marsHandoffClipMode??null,earthCloud,sourceDepthScale,sourceEmission);}
   }
   if(remember){const record=phase>=0?((cache.inspectionCandidates??=[])[phase]??={}):cache;record.candidateIndices=Uint32Array.from(candidates);record.candidateSide=material.side;record.candidateIndex=ind;record.candidateIndexVersion=ind?.version||0;record.candidateIndexCount=count;}
  }
  // Source deck remains fully mounted; only stale CPU projection/shading
  // scratch buffers are released. WeakMap does not otherwise drop caches
  // for long-lived meshes that have gone out of view behind a room wall.
  if(interior&&revision%30===0)scene.traverse(o=>{const cache=this.vertexBuffers.get(o);if(cache&&revision-cache.lastUsed>=90)this.vertexBuffers.delete(o);});
  const shadowed=applyContactShadows(buf,camera,scene.userData.groundOccluders,sun,day)+applySourceRockContact(buf,camera,rockOccluders,sun,day);return {scanned,visible:buf.triangles,fragments:buf.fragments,shadowed};
 }
}

// Small near-source boulders need a visible base contact term even when their
// metre footprint falls between 2.375m terrain vertices. This illustrative
// contact-only shade affects visible measured terrain pixels, never the DEM.
export function applySourceRockContact(buf,camera,rocks,sun,day){
 if(!rocks?.length)return 0;const W=buf.W,H=buf.H,p=buf.pixels,inv=camera.matrixWorld.elements,proj=camera.projectionMatrix.elements,fx=proj[0]*W*.5,fy=proj[5]*H*.5,v=new T.Vector3();let hits=0,budget=12000;
 for(const o of rocks){const rx=Math.max(.18,o.rx*1.16+.14),rz=Math.max(.18,o.rz*1.16+.14),span=Math.min(.9,o.height*.26/Math.max(.45,sun.y)),sx=o.x-sun.x*span,sz=o.z-sun.z*span,xmin=Math.min(o.x,sx)-rx*1.25,xmax=Math.max(o.x,sx)+rx*1.25,zmin=Math.min(o.z,sz)-rz*1.25,zmax=Math.max(o.z,sz)+rz*1.25;
  let l=W,r=0,t=H,b=0,clipped=false,valid=false;for(const x of [xmin,(xmin+xmax)*.5,xmax])for(const z of [zmin,(zmin+zmax)*.5,zmax]){v.set(x,terrainHeight(x,z)+.03,z).applyMatrix4(camera.matrixWorldInverse);if(-v.z<camera.near){clipped=true;continue;}const q=1/(-v.z),px=W*.5+v.x*fx*q,py=H*.5-v.y*fy*q;l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);valid=true;}
  if(!valid||budget<200)continue;if(clipped){l=0;r=W;t=0;b=H;}l=clamp(Math.floor(l)-2,0,W);r=clamp(Math.ceil(r)+2,0,W);t=clamp(Math.floor(t)-2,0,H);b=clamp(Math.ceil(b)+2,0,H);const area=(r-l)*(b-t);if(area<=0)continue;
  // Soft contact term only: when close, sample a bounded 1–5 pixel block.
  // No object pixels are affected; every modified pixel is a DEM receiver.
  const stride=Math.max(1,Math.ceil(Math.sqrt(area/budget)));if(stride>6)continue;budget-=Math.ceil((r-l)/stride)*Math.ceil((b-t)/stride);
  const irx=1/rx,irz=1/rz,opacity=o.opacity*(.45+.55*day);
  for(let y=t;y<b;y+=stride)for(let x=l;x<r;x+=stride){let xx=Math.min(r-1,x+(stride>>1)),yy=Math.min(b-1,y+(stride>>1)),i=yy*W+xx;if(!buf.receivers[i]||buf.depth[i]<=0)continue;
   const z=1/buf.depth[i],vx=(xx+.5-W*.5)*z/fx,vy=(H*.5-yy-.5)*z/fy,vz=-z,wx=inv[0]*vx+inv[4]*vy+inv[8]*vz+inv[12],wz=inv[2]*vx+inv[6]*vy+inv[10]*vz+inv[14];if(wx<xmin||wx>xmax||wz<zmin||wz>zmax)continue;
   const dx=(wx-o.x)*irx,dz=(wz-o.z)*irz,c=Math.max(0,1-dx*dx-dz*dz),ex=(wx-sx)*irx,ez=(wz-sz)*irz,h=Math.max(0,1-(ex*ex+ez*ez)/1.3),f=1-opacity*(.36*c*c+.16*h*h);if(f>.998)continue;
   for(let by=y;by<Math.min(b,y+stride);by++)for(let bx=x;bx<Math.min(r,x+stride);bx++){const j=by*W+bx;if(!buf.receivers[j])continue;const k=j*4;p[k]*=f;p[k+1]*=f;p[k+2]*=f;hits++;}
  }
 }
 return hits;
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
 // Cache reconstructed ground coordinates only for pixels tested by more than
 // one object shadow. The Float64 values preserve the existing depth algebra.
 const cacheWorld=occluders.length>1,n=W*H;
 if(cacheWorld&&(!buf.shadowXZ||buf.shadowXZ.length!==n*2)){buf.shadowXZ=new Float64Array(n*2);buf.shadowTags=new Uint32Array(n);buf.shadowRevision=0;}
 const stamp=cacheWorld?(++buf.shadowRevision>>>0):0;
 if(cacheWorld&&stamp===0){buf.shadowTags.fill(0);buf.shadowRevision=1;}
 const tag=cacheWorld?(buf.shadowRevision>>>0):0;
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
  const rx=Math.max(.15,o.rx),rz=Math.max(.15,o.rz),crx=Math.max(.12,o.rx*.72),crz=Math.max(.12,o.rz*.72),opacity=o.opacity;
  for(let y=t;y<b;y++){for(let x=l;x<r;x++){
   const i=y*W+x;if(!buf.receivers[i]||buf.depth[i]<=0)continue;
   let wx,wz;
   if(cacheWorld&&buf.shadowTags[i]===tag){wx=buf.shadowXZ[i*2];wz=buf.shadowXZ[i*2+1];}else{
    const depth=1/buf.depth[i],vx=(x+.5-W*.5)*depth/fx,vy=(H*.5-y-.5)*depth/fy,vz=-depth;
    wx=inv[0]*vx+inv[4]*vy+inv[8]*vz+inv[12];wz=inv[2]*vx+inv[6]*vy+inv[10]*vz+inv[14];
    if(cacheWorld){buf.shadowTags[i]=tag;buf.shadowXZ[i*2]=wx;buf.shadowXZ[i*2+1]=wz;}
   }
   if(wx<xmin||wx>xmax||wz<zmin||wz>zmax)continue;
   const dx=(wx-sx)/rx,dz=(wz-sz)/rz,d=dx*dx+dz*dz,cx=(wx-o.x)/crx,cz=(wz-o.z)/crz,c=cx*cx+cz*cz,soft=Math.max(0,1-d/3.3),contact=Math.max(0,1-c/2.1),f=1-day*Math.min(.75,opacity*(.61*soft*soft+.49*contact*contact));if(f>.999)continue;
   const k=i*4;pix[k]*=f;pix[k+1]*=f*.985;pix[k+2]*=f*.97;hits++;
  }}
 }return hits;
}
