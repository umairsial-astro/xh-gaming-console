import {paintPlutoSky} from './pluto-survey-haze-v183.mjs';
// CPU sky texture: same directional gradient and localized twilight blue
// scatter as GPU, at fixed coarse angular grid. No measured radiance claim.
import * as T from '../vendor/three/three.module.min.js';
import {paintSky as legacyPaintSky} from './render-stage-v051.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const RGB_TABLE=Uint8Array.from({length:4097},(_,i)=>{const x=i/4096;return Math.round(255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055));});
const srgb=x=>RGB_TABLE[Math.min(4096,Math.max(0,Math.round(x*4096)))];
function shadeMarsSky(camera,sky,w,h,d){
 const e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,o=sky.marsOptics,z=sky.zenith,hr=sky.horizon,g=sky.ground,sun=sky.direction,tw=.60*o.twilight*o.pressureVisual;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(2*(x+.5)/w-1)/p[0],b=(1-2*(y+.5)/h)/p[5],inv=1/Math.hypot(a,b,1),dx=(e[0]*a+e[4]*b-e[8])*inv,dy=(e[1]*a+e[5]*b-e[9])*inv,dz=(e[2]*a+e[6]*b-e[10])*inv;
  const t=dy>=0?Math.pow(dy,.34):clamp(-dy*3),c=dy>=0?z:g,angle=Math.max(0,dx*sun.x+dy*sun.y+dz*sun.z),warm=Math.pow(angle,82)*sky.day*.15*o.pressureVisual,blue=Math.pow(angle,28)*tw,k=(y*w+x)*4;
  d[k]=srgb(hr.r+(c.r-hr.r)*t+warm+.13*blue);d[k+1]=srgb(hr.g+(c.g-hr.g)*t+.69*warm+.27*blue);d[k+2]=srgb(hr.b+(c.b-hr.b)*t+.39*warm+.52*blue);d[k+3]=255;
 }
 return d;
}
function shadeGaleRays(sky,d,rays){
 const o=sky.marsOptics,z=sky.zenith,hr=sky.horizon,g=sky.ground,sun=sky.direction,tw=.60*o.twilight*o.pressureVisual;
 for(let k=0;k<d.length;k+=4){
  const dx=rays[k],dy=rays[k+1],dz=rays[k+2],t=rays[k+3],c=dy>=0?z:g,angle=Math.max(0,dx*sun.x+dy*sun.y+dz*sun.z),warm=Math.pow(angle,82)*sky.day*.15*o.pressureVisual,blue=Math.pow(angle,28)*tw;
  d[k]=srgb(hr.r+(c.r-hr.r)*t+warm+.13*blue);d[k+1]=srgb(hr.g+(c.g-hr.g)*t+.69*warm+.27*blue);d[k+2]=srgb(hr.b+(c.b-hr.b)*t+.39*warm+.52*blue);d[k+3]=255;
 }
}
export function renderMarsSkyPixels(camera,sky,w,h){return shadeMarsSky(camera,sky,w,h,new Uint8ClampedArray(w*h*4));}
// Reuse only exact camera-space directions and gradient weights. The live
// clock, weather, sun angle and all colors are evaluated anew each draw.
// No reduced angular grid, stale sky color or quantized camera movement.
function retainedGaleRays(c,camera,w,h,eligible){
 if(!eligible||w*h>112*224){c.rayKey=null;c.rays=null;return null;}
 const e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,key=[w,h,e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],p[0],p[5]];
 if(!c.rayKey||key.some((v,i)=>v!==c.rayKey[i])){c.rayKey=key;c.rays=null;return null;}
 if(!c.rays){
  const rays=new Float64Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=(2*(x+.5)/w-1)/p[0],b=(1-2*(y+.5)/h)/p[5],inv=1/Math.hypot(a,b,1),dy=(e[1]*a+e[5]*b-e[9])*inv,k=(y*w+x)*4;
   rays[k]=(e[0]*a+e[4]*b-e[8])*inv;rays[k+1]=dy;rays[k+2]=(e[2]*a+e[6]*b-e[10])*inv;rays[k+3]=dy>=0?Math.pow(dy,.34):clamp(-dy*3);
  }c.rays=rays;
 }
 return c.rays;
}
const contexts=new WeakMap();
export function paintMarsSky(ctx,w,h,camera,sky){
 if(sky?.plutoHaze&&paintPlutoSky(ctx,w,h,camera,sky))return;
 if(!sky?.marsOptics||typeof document==='undefined'||!ctx?.drawImage)return legacyPaintSky(ctx,w,h,camera,sky);
 let c=contexts.get(ctx);if(!c){const canvas=document.createElement('canvas');c={canvas,ctx:canvas.getContext('2d')};contexts.set(ctx,c);}
 if(!c.ctx)return legacyPaintSky(ctx,w,h,camera,sky);
 const sw=Math.min(w,112),sh=Math.max(1,Math.round(sw*h/w));if(c.canvas.width!==sw||c.canvas.height!==sh){c.canvas.width=sw;c.canvas.height=sh;}
 if(c.image?.width!==sw||c.image?.height!==sh)c.image=c.ctx.createImageData(sw,sh);const im=c.image,rays=retainedGaleRays(c,camera,sw,sh,sky.galeHaze===true);if(rays)shadeGaleRays(sky,im.data,rays);else shadeMarsSky(camera,sky,sw,sh,im.data);c.ctx.putImageData(im,0,0);ctx.drawImage(c.canvas,0,0,w,h);
 // Full-resolution apparent disk (Mars solar angular radius ~0.175°).
 const dir=camera.getWorldDirection(new T.Vector3()),solar=sky.direction;if(sky.day<=.005||solar.dot(dir)<=.01||!ctx.arc)return;
 const q=camera.getWorldPosition(new T.Vector3()).addScaledVector(solar,1000).project(camera),x=(q.x+1)*w*.5,y=(1-q.y)*h*.5,r=Math.max(.8,h*.00305/(2*Math.tan(camera.fov*Math.PI/360)));
 if(!Number.isFinite(x+y)||x<-r||x>w+r||y<-r||y>h+r)return;
 // The solar disk must remain behind opaque terrain, even in thick haze.
 // Only capture undisc sky when the optional Astra horizon and disk coexist.
 const undisc=sky.galeHaze&&ctx.getImageData?ctx.getImageData(0,0,w,h).data:null;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='rgba(255,241,216,'+(sky.day*(1-.65*sky.marsOptics.dust))+')';ctx.fill();return undisc;
}
