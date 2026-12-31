// Illustrative, opt-out high-speed exposure cues for accepted fictional game
// motion. These straight tapered light streaks do not replace the actual
// source-star catalogue, body raster, ship or camera and are not ray tracing.
import * as T from '../vendor/three/three.module.min.js';
import {astraLightDriveStatus} from './astra-light-drive-v327.mjs';
import {ASTRA_VISUAL_BOUNDS} from './astra-stern-visual-v154.mjs';
import {spaceDiskBounds} from './space-view-v168.mjs';
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),frac=n=>n-Math.floor(n);
const hash=n=>frac(Math.sin(n*127.1+311.7)*43758.5453123),smooth=n=>{const x=clamp(n,0,1);return x*x*(3-2*x);};
const INNER=.58,OUTER=1.26,MAX_FOCUS=.28,LANES=72;
const white=[248,250,255],cool=[211,231,255],warm=[255,245,226];
// Fixed lanes and per-lane depths prevent random spark jumps frame to frame;
// no recurring circular wavefront or decorative curved rope is generated.
const stars=Array.from({length:LANES},(_,i)=>{const a=TAU*(i/LANES+(hash(i+1)-.5)*.013),tone=hash(i+124);
 return {u:Math.cos(a),v:Math.sin(a),seed:hash(i+61),speed:.70+.73*hash(i+84),length:.62+.75*hash(i+203),width:.27+.49*hash(i+67),alpha:.46+.54*hash(i+91),color:tone>.85?cool:tone<.06?warm:white};
});
const axis=new T.Vector3(1,0,0);
const valid3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
// Same native navigation-to-scene orientation as frameStationWorld. Project
// actual accepted motion with the settled render camera, never a key or drag
// alone. The visual focus is deliberately confined to the safe central region;
// this is a cinematic cue even when the true vanishing point is off screen.
export function astraLightStreakPerspective(w){
 const f=w?.m?.astraNavigation,camera=w?.camera,root=w?._astraPilotVisual?.root;
 if(!valid3(f?.velocity)||!Number.isFinite(f.yaw+f.pitch)||!camera?.isPerspectiveCamera||!root?.isObject3D)return null;
 const accepted=new T.Vector3(...f.velocity);if(!(accepted.lengthSq()>1e-12))return null;
 const c=Math.cos(f.pitch),heading=new T.Vector3(Math.sin(f.yaw)*c,Math.sin(f.pitch),-Math.cos(f.yaw)*c);
 const orientation=new T.Quaternion().setFromUnitVectors(axis,heading).invert().premultiply(root.quaternion);
 const invCam=camera.getWorldQuaternion(new T.Quaternion()).invert(),direction=accepted.normalize().applyQuaternion(orientation).applyQuaternion(invCam);
 const reverse=direction.z>0;
 if(reverse)direction.negate();
 const depth=Math.max(.08,-direction.z),e=camera.projectionMatrix.elements;
 let x=direction.x*e[0]/depth,y=-direction.y*e[5]/depth,n=Math.hypot(x,y);
 if(n>MAX_FOCUS){x*=MAX_FOCUS/n;y*=MAX_FOCUS/n;}
 // A conservative local envelope around the original mounted exterior.
 // Eight projected corners are far cheaper than scanning animated meshes.
 // Retain a little safety margin around the apparent hull, including wings.
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 const local=new T.Vector3(),lo=ASTRA_VISUAL_BOUNDS.artMin,hi=ASTRA_VISUAL_BOUNDS.hullMax;
 for(let i=0;i<8;i++){
  local.set(i&1?hi[0]+4:lo[0]-3,i&2?hi[1]+4:lo[1]-4,i&4?hi[2]+6:lo[2]-6).applyMatrix4(root.matrixWorld);
  if(local.clone().applyMatrix4(camera.matrixWorldInverse).z>=-.000005)return {x,y,reverse,hidden:true};
  local.project(camera);if(!Number.isFinite(local.x+local.y))return {x,y,reverse,hidden:true};
  left=Math.min(left,local.x);right=Math.max(right,local.x);top=Math.min(top,-local.y);bottom=Math.max(bottom,-local.y);
 }
 const margin=.035,protect=[left-margin,top-margin,right+margin,bottom+margin],bodyProtect=[];
 // Do not paint streaks over a clearly resolved historical planetary disk.
 // The already-rendered source sample and camera bound keep this an inexpensive
 // presentation mask, not a sky readback or new celestial approximation.
 const controller=w._stationSkyViews?.get(w._astraPilotVisual?.space?.scene),rings={saturn:2.5,uranus:2.1,jupiter:1.9,neptune:2.7};
 for(const sample of controller?.samples||[]){
  const ratio=Math.sin(sample.visualEquatorialAngularRadiusUpperBoundRad??sample.angularRadiusRad??0)*(rings[sample.id]||1);
  if(sample.visualInside||!(ratio>.045)||!valid3(sample.direction))continue;
  const direction=new T.Vector3(...sample.direction).applyQuaternion(orientation).applyQuaternion(invCam),b=spaceDiskBounds(direction,ratio,camera.projectionMatrix);
  if(b)bodyProtect.push([b[0]-.02,-b[3]-.02,b[2]+.02,-b[1]+.02]);
 }
 return {x,y,reverse,protect,bodyProtect};
}
// Intersection distance of a ray from a focus inside the protected ellipse.
const radiusAlong=(fx,fy,u,v,r)=>{const q=fx*u+fy*v;return -q+Math.sqrt(Math.max(0,q*q+r*r-fx*fx-fy*fy));};
const perspectiveDepth=t=>{const p=clamp(t,0,1);return (.58/(1-.54*p)-.58)/(.58/(1-.54)-.58);};
const rgba=(color,a)=>'rgba('+color.join(',')+','+clamp(a,0,1).toFixed(3)+')';
export function astraLightStreakSegments(w,h,strength,seconds,perspective={}){
 if(!(w>0&&h>0&&strength>.002)||!Number.isFinite(seconds)||perspective?.hidden)return [];
 const amount=Math.sqrt(clamp(strength,0,1)),rx=w*.5,ry=h*.5,center=perspective||{},reverse=center.reverse===true,protect=[center.protect,...(center.bodyProtect||[])].filter(b=>b?.length===4),scale=Math.max(.6,Math.min(1.35,h/360));
 let fx=Number.isFinite(center.x)?center.x:0,fy=Number.isFinite(center.y)?center.y:0,n=Math.hypot(fx,fy);if(n>MAX_FOCUS){fx*=MAX_FOCUS/n;fy*=MAX_FOCUS/n;}
 const result=[];
 for(const star of stars){
  // Fast depth traversal (~3-5 passages/sec at high accepted motion),
  // accelerated outward by perspective instead of slowly crawling a curve.
  const cycles=(1.45+2.8*amount)*star.speed,life=frac(star.seed+seconds*cycles),travel=reverse?1-life:life;
  const exposure=(.040+.030*amount)*star.length*cycles,prior=clamp(travel+(reverse?exposure:-exposure),0,1);
  const begin=radiusAlong(fx,fy,star.u,star.v,INNER),end=radiusAlong(fx,fy,star.u,star.v,OUTER),range=end-begin;
  const head=begin+range*perspectiveDepth(travel),tail=begin+range*perspectiveDepth(prior);
  const hx=fx+star.u*head,hy=fy+star.v*head,tx=fx+star.u*tail,ty=fy+star.v*tail;
  if(Math.min(Math.abs(hx),Math.abs(tx))>1.1||Math.min(Math.abs(hy),Math.abs(ty))>1.1)continue;
  if(protect.some(b=>Math.max(hx,tx)>=b[0]&&Math.min(hx,tx)<=b[2]&&Math.max(hy,ty)>=b[1]&&Math.min(hy,ty)<=b[3]))continue;
  const x0=(tx+1)*rx,y0=(ty+1)*ry,x1=(hx+1)*rx,y1=(hy+1)*ry,dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy);
  const fade=smooth(life/.13)*smooth((1-life)/.14),alpha=(.16+.66*amount)*star.alpha*fade;
  if(d<2.2||alpha<.026)continue;
  // A tiny half-width in the backing canvas becomes a fine, sharp line on
  // screen. A pointed tail and graded head retain a photographic impression.
  const half=scale*star.width*(.93+.19*amount);
  result.push({x0,y0,x1,y1,nx:-dy/d*half,ny:dx/d*half,color:star.color,alpha,life,travel,cycles});
 }
 return result;
}
export function drawAstraLightStreaks(ctx,w,h,strength,seconds,perspective={}){
 if(!(w>0&&h>0)||!ctx?.clearRect)return 0;
 ctx.clearRect(0,0,w,h);
 const segments=astraLightStreakSegments(w,h,strength,seconds,perspective);
 for(const s of segments){
  const gradient=ctx.createLinearGradient(s.x0,s.y0,s.x1,s.y1);gradient.addColorStop(0,rgba(s.color,0));gradient.addColorStop(.38,rgba(s.color,s.alpha*.20));gradient.addColorStop(.84,rgba(s.color,s.alpha*.79));gradient.addColorStop(1,rgba(s.color,s.alpha));
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(s.x0,s.y0);ctx.lineTo(s.x1+s.nx,s.y1+s.ny);ctx.lineTo(s.x1-s.nx,s.y1-s.ny);ctx.closePath();ctx.fill();
 }
 return segments.length;
}
function allowed(w){return !w.disposed&&!w.overlay&&!w.root?.hidden&&!globalThis.document?.hidden&&w.settings?.camera==='third-person'&&w.settings?.motionBlur!==false&&w.settings?.reducedMotion!==true&&!(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)&&w.activeAstra?.()&&!w.m?.astraGroundChapter&&!w.planetSurface?.active&&!w.crewDeck?.active;}
export function resetAstraLightStreaks(w,{dispose=false}={}){const s=w._astraLightStreaks;if(!s)return;if(s.canvas)s.canvas.style.opacity='0';s.last=0;if(dispose){s.canvas?.remove();delete w._astraLightStreaks;}}
export function syncAstraLightStreaks(w,priorDraw){
 const stage=w.stage,status=astraLightDriveStatus(w.m);if(!stage?.canvas||!globalThis.document?.createElement||!allowed(w)||!(status?.strength>.025)){resetAstraLightStreaks(w);return 0;}
 if(stage.lastDrawAt===priorDraw||!stage.lastDrawAt)return 0;
 const perspective=astraLightStreakPerspective(w);if(!perspective||perspective.hidden){resetAstraLightStreaks(w);return 0;}
 let s=w._astraLightStreaks;if(!s){const canvas=document.createElement('canvas'),ctx=canvas.getContext?.('2d',{alpha:true});if(!ctx?.createLinearGradient||!ctx?.lineTo||!stage.host?.append)return 0;canvas.className='astra-light-streaks';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;';stage.host.append(canvas);s=w._astraLightStreaks={canvas,ctx,last:0};}
 if(s.last&&stage.lastDrawAt>=s.last&&stage.lastDrawAt-s.last<28)return 0;s.last=stage.lastDrawAt;
 // Keep the transparent overlay cheap; slightly larger backing than the old
 // 420x260 overly blurred canvas, but never beyond 600x360 / 216k pixels.
 const baseW=stage.width>0?stage.width:stage.canvas.width,baseH=stage.height>0?stage.height:stage.canvas.height,scale=Math.min(1,600/baseW,360/baseH),width=Math.max(1,Math.round(baseW*scale)),height=Math.max(1,Math.round(baseH*scale));
 if(s.canvas.width!==width||s.canvas.height!==height){s.canvas.width=width;s.canvas.height=height;}
 const count=drawAstraLightStreaks(s.ctx,width,height,status.strength,stage.lastDrawAt/1000,perspective);s.canvas.style.opacity=count?'1':'0';return count;
}
