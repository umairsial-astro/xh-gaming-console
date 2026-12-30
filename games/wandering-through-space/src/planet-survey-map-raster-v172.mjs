// Measured/reconstructed survey fields remain immutable for a survey session.
// Keep at most two map rasters per weakly referenced field, never a strong
// reference to an expired world or a full-resolution new terrain texture.
const rasters=new WeakMap();
const MAX_RASTERS=2,MAX_PIXELS=1024*1024;
// Verified source-backed survey fields use a single physical X/Z metre scale.
// Legacy unregistered reconstruction retains existing rendering.
export function surveyLayout(v,W,H,{roundMini=false}={}){
 const f=v.field;
 if(((v.id==='europa'&&f.geographicSourceValidated===true)||f.measuredSourceValidated===true)&&Number.isFinite(f.size.x)&&Number.isFinite(f.size.z)&&f.size.x>0&&f.size.z>0){
  let scale=Math.min(W/f.size.x,H/f.size.z);
  // Actual HUD radar is a circle; preserve whole measured crop and both marker radii.
  if(roundMini)scale=Math.min(scale,Math.max(1,Math.min(W,H)-12)/Math.hypot(f.size.x,f.size.z));
  const w=f.size.x*scale,h=f.size.z*scale;
  return {x:(W-w)/2,z:(H-h)/2,w,h,metric:true};
 }
 return {x:0,z:0,w:W,h:H,metric:false};
}
function paintTerrain(ctx,f,W,H,layout){
 const n=f.columns||f.resolution,rows=f.rows||f.resolution;ctx.fillStyle='#111315';ctx.fillRect(0,0,W,H);
 let lo=Infinity,hi=-Infinity;for(const y of f.grid)if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}
 for(let z=0;z<rows;z+=2)for(let x=0;x<n;x+=2){const y=f.grid[z*n+x];if(!Number.isFinite(y))continue;const l=30+Math.round(145*(y-lo)/Math.max(1,hi-lo));ctx.fillStyle=`rgb(${l},${l},${l})`;
  if(layout.metric){// posts cover physical edge-to-edge extent, not N pixels wide.
   const u0=Math.max(0,x-1)/Math.max(1,n-1),u1=Math.min(n-1,x+1)/Math.max(1,n-1),v0=Math.max(0,z-1)/Math.max(1,rows-1),v1=Math.min(rows-1,z+1)/Math.max(1,rows-1);
   const px0=Math.round(layout.x+u0*layout.w),px1=Math.round(layout.x+u1*layout.w),pz0=Math.round(layout.z+v0*layout.h),pz1=Math.round(layout.z+v1*layout.h);
   ctx.fillRect(px0,pz0,px1-px0,pz1-pz0);
  }else ctx.fillRect(x/n*W,z/rows*H,Math.ceil(W/n*2),Math.ceil(H/rows*2));
 }
}
function pristine(ctx){
 const t=ctx.getTransform?.();
 return (!t||t.isIdentity)&&ctx.globalAlpha===1&&ctx.globalCompositeOperation==='source-over'&&(!ctx.filter||ctx.filter==='none')&&!ctx.shadowBlur&&!ctx.shadowOffsetX&&!ctx.shadowOffsetY;
}
function canvasFor(canvas,W,H){
 const doc=canvas.ownerDocument||globalThis.document;
 try{const c=doc?.createElement?.('canvas');if(c){c.width=W;c.height=H;return c;}if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(W,H);}catch{}
 return null;
}
function cachedRaster(canvas,ctx,f,W,H,layout){
 if(typeof ctx.drawImage!=='function'||!pristine(ctx)||!(W>0&&H>0)||W*H>MAX_PIXELS)return false;
 let group=rasters.get(f);
 if(!group||group.grid!==f.grid||group.n!==f.resolution||group.rows!==f.rows||group.columns!==f.columns){group={grid:f.grid,n:f.resolution,rows:f.rows,columns:f.columns,entries:[]};rasters.set(f,group);}
 const layoutKey=[layout.x,layout.z,layout.w,layout.h,layout.metric].join('/');let found=group.entries.find(e=>e.W===W&&e.H===H&&e.layoutKey===layoutKey);
 try{
  if(!found){const layer=canvasFor(canvas,W,H),lc=layer?.getContext?.('2d');if(!lc)return false;paintTerrain(lc,f,W,H,layout);found={W,H,layoutKey,layer};if(group.entries.length>=MAX_RASTERS)group.entries.shift();group.entries.push(found);}
  ctx.drawImage(found.layer,0,0);return true;
 }catch{return false;}
}
export function drawSurveyMap(v,canvas,overlay=null){
 if(!v?.active||!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
 const f=v.field,W=canvas.width,H=canvas.height,layout=surveyLayout(v,W,H,{roundMini:canvas.id==='mini-map'});
 if(!cachedRaster(canvas,ctx,f,W,H,layout))paintTerrain(ctx,f,W,H,layout);
 if(layout.metric&&typeof overlay==="function")overlay(ctx,layout,f);
 const mark=(p,color,r)=>{const x=layout.x+(p.x-f.bounds.min.x)/f.size.x*layout.w,z=layout.z+(p.z-f.bounds.min.z)/f.size.z*layout.h;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();};
 mark(v.anchor,'#aab2ba',5);mark(v.position,'#ffffff',3);
}
