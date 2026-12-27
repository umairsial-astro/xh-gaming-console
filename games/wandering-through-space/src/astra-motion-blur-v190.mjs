// Lightweight opt-out temporal exposure for actual game Astra movement.
// No fabricated star trails, screen-space velocity, second scene render,
// post-process readback or flight physics. History is two <=240px canvases.
const WIDTH=240,MAX_PIXELS=43200,MAX_ALPHA=.10,FAST_FRAMES=4;
const clockMs=()=>performance.now();
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export function astraExposureAlpha(deltaKm,ms){
 if(!finite3(deltaKm)||!(ms>0&&ms<=85))return 0;
 const speedMps=Math.hypot(...deltaKm)*1e6/ms;
 if(speedMps<.5)return 0;
 return Math.min(MAX_ALPHA,.025+.075*(1-Math.exp(-speedMps/40)));
}
function reduced(w){
 return w.settings?.motionBlur===false||w.settings?.reducedMotion===true||typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
}
function pilot(w){const m=w.m,f=m?.astraNavigation;return !w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&!reduced(w)&&m?.vehicleControl?.owner==='astra-pilot'&&!w.planetSurface?.active&&!w.crewDeck?.active&&!m.planetExpedition&&!f?.lock&&finite3(f?.position)&&finite3(f?.velocity)&&Math.hypot(...f.velocity)>.0005;}
function hide(s){for(const c of s.canvases||[])c.style.opacity='0';s.previous=null;}
export function resetAstraMotionBlur(w,{dispose=false}={}){
 w._astraBlurFastFrames=0;const s=w._astraMotionBlur;if(!s)return;hide(s);
 if(dispose){for(const c of s.canvases||[])c.remove();delete w._astraMotionBlur;}
}
function make(w){
 const s={canvases:[],contexts:[],previous:null,index:0,copySlow:0,disabled:false};
 for(let n=0;n<2;n++){
  const c=document.createElement('canvas');c.className='astra-motion-history';c.setAttribute('aria-hidden','true');
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;';
  const ctx=c.getContext('2d',{alpha:true});if(!ctx){for(const x of s.canvases)x.remove();return null;}s.canvases.push(c);s.contexts.push(ctx);
 }
 w.stage.host.append(...s.canvases);return s;
}
function key(w){const s=w.stage,c=s.canvas;return [w.settings.camera,c.width,c.height,s.width,s.height].join(':');}
export function syncAstraMotionBlur(w,priorDraw,clock=clockMs){
 const stage=w.stage;if(!stage?.canvas||typeof document==='undefined'||!pilot(w)){resetAstraMotionBlur(w);return 0;}
 const fastLimit=stage.renderer?20:16;
 if(!(stage.drawMs>0&&stage.drawMs<=fastLimit)||stage.cpuWarmup&&!stage.cpuWarmup.done||w.settings.quality==='low'){resetAstraMotionBlur(w);return 0;}
 const s0=w._astraMotionBlur;if(s0?.disabled)return 0;
 if(s0?.previous&&(s0.previous.key!==key(w)||s0.previous.scene!==w._astraPilotVisual?.space?.scene))resetAstraMotionBlur(w);
 if(!stage.lastDrawAt||stage.lastDrawAt===priorDraw)return 0;
 const gap=priorDraw?stage.lastDrawAt-priorDraw:0;
 if(!(gap>0&&gap<=36)){resetAstraMotionBlur(w);return 0;}
 w._astraBlurFastFrames=Math.min(FAST_FRAMES,(w._astraBlurFastFrames||0)+1);if(w._astraBlurFastFrames<FAST_FRAMES)return 0;
 const c=stage.canvas;let W=Math.min(WIDTH,c.width,Math.max(1,Math.floor(Math.sqrt(MAX_PIXELS*c.width/c.height)))),H=Math.max(1,Math.round(W*c.height/c.width));while(W>1&&W*H>MAX_PIXELS){W--;H=Math.max(1,Math.round(W*c.height/c.width));}
 if(!W||!H||W*H>MAX_PIXELS){resetAstraMotionBlur(w);return 0;}
 const s=s0||(w._astraMotionBlur=make(w));if(!s)return 0;
 const f=w.m.astraNavigation,k=key(w),scene=w._astraPilotVisual?.space?.scene;
 if(!scene){hide(s);return 0;}
 const p=s.previous;if(p&&(p.key!==k||p.scene!==scene||stage.lastDrawAt-p.at>85))hide(s);
 const old=s.previous,alpha=old?astraExposureAlpha(f.position.map((n,i)=>n-old.position[i]),stage.lastDrawAt-old.at):0;
 if(old&&alpha===0){hide(s);return 0;} // no accepted displacement since previous actual rendered frame
 const index=s.index;s.index=1-index;const out=s.canvases[index],ctx=s.contexts[index];
 // Hide stale frames before capture; old history is never composited into canvas.
 for(const h of s.canvases)h.style.opacity='0';
 const start=clock();
 try{
  if(out.width!==W||out.height!==H){out.width=W;out.height=H;}ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);ctx.drawImage(c,0,0,W,H);
 }catch{hide(s);s.disabled=true;return 0;}
 const elapsed=clock()-start;s.copySlow=elapsed>1.25?s.copySlow+1:0;
 if(elapsed>2.5||s.copySlow>=2){hide(s);s.disabled=true;return 0;}
 if(old&&alpha>0)s.canvases[old.index].style.opacity=String(alpha);
 s.previous={key:k,scene,position:f.position.slice(),at:stage.lastDrawAt,index};
 return alpha;
}
