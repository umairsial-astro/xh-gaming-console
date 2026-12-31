// Optional illustrative game speed cues. The actual sky/planet raster and
// camera stay untouched. Curved trails appear only in outer view while
// accepted fictional light-drive motion is occurring; never fake stars.
import {astraLightDriveStatus} from './astra-light-drive-v327.mjs';
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),frac=n=>n-Math.floor(n);
const hash=n=>frac(Math.sin(n*127.1+311.7)*43758.5453123);
export function drawAstraLightStreaks(ctx,w,h,strength,seconds){
 if(!(w>0&&h>0&&strength>.002)||!ctx?.clearRect)return 0;
 ctx.clearRect(0,0,w,h);const cx=w*.5,cy=h*.5,rx=w*.5,ry=h*.5,amount=clamp(strength,0,1);
 let count=0;
 // Elliptical edge band, leaving the native hull and resolved central
 // planet disk readable. Tangential curved streaks suggest visual bending,
 // without claiming relativistic ray-tracing or changing body positions.
 for(let i=0;i<40;i++){
  const a=TAU*(i/40+(hash(i+1)-.5)*.025),speed=.85+hash(i+4)*1.1,phase=frac(hash(i+15)+seconds*(.28+.9*amount)*speed),r=.52+.70*phase,tail=Math.min(r-.46,.035+.16*amount*speed),p=r-tail;
  const bend=(hash(i+7)-.5)*.13*amount,alpha=(.10+.52*amount)*Math.sin(Math.PI*phase)*(.55+.45*hash(i+18));
  if(alpha<.025||tail<=0)continue;
  const x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r,tx=cx+Math.cos(a+bend)*rx*p,ty=cy+Math.sin(a+bend)*ry*p;
  ctx.strokeStyle='rgba(188,220,255,'+alpha.toFixed(3)+')';ctx.lineWidth=.55+amount*1.15*hash(i+20);ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(cx+Math.cos(a+bend*.65)*rx*(p+r)*.5,cy+Math.sin(a+bend*.65)*ry*(p+r)*.5,x,y);ctx.stroke();count++;
 }
 // Very faint broad curved edge arcs carry the sense of a moving wavefront.
 for(let i=0;i<4;i++){const phase=frac(seconds*(.22+.45*amount)+i*.25),radius=.70+.37*phase,alpha=.095*amount*Math.sin(Math.PI*phase);if(alpha<.015)continue;ctx.strokeStyle='rgba(170,210,255,'+alpha.toFixed(3)+')';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(cx,cy,rx*radius,ry*radius,0,.18+i*Math.PI/2+phase*.12,.65+i*Math.PI/2+phase*.12);ctx.stroke();count++;}
 return count;
}
function allowed(w){return !w.disposed&&!w.overlay&&!w.root?.hidden&&!globalThis.document?.hidden&&w.settings?.camera==='third-person'&&w.settings?.motionBlur!==false&&w.settings?.reducedMotion!==true&&!(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)&&w.activeAstra?.()&&!w.m?.astraGroundChapter&&!w.planetSurface?.active&&!w.crewDeck?.active;}
export function resetAstraLightStreaks(w,{dispose=false}={}){const s=w._astraLightStreaks;if(!s)return;if(s.canvas)s.canvas.style.opacity='0';if(dispose){s.canvas?.remove();delete w._astraLightStreaks;}}
export function syncAstraLightStreaks(w,priorDraw){
 const stage=w.stage,status=astraLightDriveStatus(w.m);if(!stage?.canvas||!globalThis.document?.createElement||!allowed(w)||!(status?.strength>.025)){resetAstraLightStreaks(w);return 0;}
 if(stage.lastDrawAt===priorDraw||!stage.lastDrawAt)return 0;
 let s=w._astraLightStreaks;if(!s){const canvas=document.createElement('canvas'),ctx=canvas.getContext?.('2d',{alpha:true});if(!ctx?.quadraticCurveTo||!ctx?.ellipse||!stage.host?.append)return 0;canvas.className='astra-light-streaks';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;filter:blur(.4px);';stage.host.append(canvas);s=w._astraLightStreaks={canvas,ctx,last:0};}
 if(s.last&&stage.lastDrawAt-s.last<28)return 0;s.last=stage.lastDrawAt;
 const scale=Math.min(1,420/stage.canvas.width,260/stage.canvas.height),width=Math.max(1,Math.round(stage.canvas.width*scale)),height=Math.max(1,Math.round(stage.canvas.height*scale));
 if(s.canvas.width!==width||s.canvas.height!==height){s.canvas.width=width;s.canvas.height=height;}
 const count=drawAstraLightStreaks(s.ctx,width,height,status.strength,stage.lastDrawAt/1000);s.canvas.style.opacity=count?'1':'0';return count;
}
