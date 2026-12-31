import {paintPlutoSky} from './pluto-survey-haze-v183.mjs';
// CPU sky texture: same directional gradient and localized twilight blue
// scatter as GPU, at fixed coarse angular grid. No measured radiance claim.
import * as T from '../vendor/three/three.module.min.js';
import {paintSky as legacyPaintSky} from './render-stage-v051.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const RGB_TABLE=Uint8Array.from({length:4097},(_,i)=>{const x=i/4096;return Math.round(255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055));});
const srgb=x=>RGB_TABLE[Math.min(4096,Math.max(0,Math.round(x*4096)))];
export function renderMarsSkyPixels(camera,sky,w,h){
 const d=new Uint8ClampedArray(w*h*4),e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,o=sky.marsOptics,z=sky.zenith,hr=sky.horizon,g=sky.ground,sun=sky.direction,tw=.60*o.twilight*o.pressureVisual;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(2*(x+.5)/w-1)/p[0],b=(1-2*(y+.5)/h)/p[5],inv=1/Math.hypot(a,b,1),dx=(e[0]*a+e[4]*b-e[8])*inv,dy=(e[1]*a+e[5]*b-e[9])*inv,dz=(e[2]*a+e[6]*b-e[10])*inv;
  const t=dy>=0?Math.pow(dy,.34):clamp(-dy*3),c=dy>=0?z:g,angle=Math.max(0,dx*sun.x+dy*sun.y+dz*sun.z),warm=Math.pow(angle,82)*sky.day*.15*o.pressureVisual,blue=Math.pow(angle,28)*tw,k=(y*w+x)*4;
  d[k]=srgb(hr.r+(c.r-hr.r)*t+warm+.13*blue);d[k+1]=srgb(hr.g+(c.g-hr.g)*t+.69*warm+.27*blue);d[k+2]=srgb(hr.b+(c.b-hr.b)*t+.39*warm+.52*blue);d[k+3]=255;
 }
 return d;
}
const contexts=new WeakMap();
export function paintMarsSky(ctx,w,h,camera,sky){
 if(sky?.plutoHaze&&paintPlutoSky(ctx,w,h,camera,sky))return;
 if(!sky?.marsOptics||typeof document==='undefined'||!ctx?.drawImage)return legacyPaintSky(ctx,w,h,camera,sky);
 let c=contexts.get(ctx);if(!c){const canvas=document.createElement('canvas');c={canvas,ctx:canvas.getContext('2d')};contexts.set(ctx,c);}
 if(!c.ctx)return legacyPaintSky(ctx,w,h,camera,sky);
 const sw=Math.min(w,112),sh=Math.max(1,Math.round(sw*h/w));if(c.canvas.width!==sw||c.canvas.height!==sh){c.canvas.width=sw;c.canvas.height=sh;}
 const im=c.ctx.createImageData(sw,sh);im.data.set(renderMarsSkyPixels(camera,sky,sw,sh));c.ctx.putImageData(im,0,0);ctx.drawImage(c.canvas,0,0,w,h);
 // Full-resolution apparent disk (Mars solar angular radius ~0.175°).
 const dir=camera.getWorldDirection(new T.Vector3()),solar=sky.direction;if(sky.day<=.005||solar.dot(dir)<=.01||!ctx.arc)return;
 const q=camera.getWorldPosition(new T.Vector3()).addScaledVector(solar,1000).project(camera),x=(q.x+1)*w*.5,y=(1-q.y)*h*.5,r=Math.max(.8,h*.00305/(2*Math.tan(camera.fov*Math.PI/360)));
 if(!Number.isFinite(x+y)||x<-r||x>w+r||y<-r||y>h+r)return;
 // The solar disk must remain behind opaque terrain, even in thick haze.
 // Only capture undisc sky when the optional Astra horizon and disk coexist.
 const undisc=sky.galeHaze&&ctx.getImageData?ctx.getImageData(0,0,w,h).data:null;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='rgba(255,241,216,'+(sky.day*(1-.65*sky.marsOptics.dust))+')';ctx.fill();return undisc;
}
