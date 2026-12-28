// Measured/reconstructed survey fields remain immutable for a survey session.
// Keep at most two map rasters per weakly referenced field, never a strong
// reference to an expired world or a full-resolution new terrain texture.
const rasters=new WeakMap();
const MAX_RASTERS=2,MAX_PIXELS=1024*1024;
function paintTerrain(ctx,f,W,H){
 const n=f.columns||f.resolution,rows=f.rows||f.resolution;ctx.fillStyle='#111315';ctx.fillRect(0,0,W,H);
 let lo=Infinity,hi=-Infinity;for(const y of f.grid)if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}
 for(let z=0;z<rows;z+=2)for(let x=0;x<n;x+=2){const y=f.grid[z*n+x];if(!Number.isFinite(y))continue;const l=30+Math.round(145*(y-lo)/Math.max(1,hi-lo));ctx.fillStyle=`rgb(${l},${l},${l})`;ctx.fillRect(x/n*W,z/rows*H,Math.ceil(W/n*2),Math.ceil(H/rows*2));}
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
function cachedRaster(canvas,ctx,f,W,H){
 if(typeof ctx.drawImage!=='function'||!pristine(ctx)||!(W>0&&H>0)||W*H>MAX_PIXELS)return false;
 let group=rasters.get(f);
 if(!group||group.grid!==f.grid||group.n!==f.resolution||group.rows!==f.rows||group.columns!==f.columns){group={grid:f.grid,n:f.resolution,rows:f.rows,columns:f.columns,entries:[]};rasters.set(f,group);}
 let found=group.entries.find(e=>e.W===W&&e.H===H);
 try{
  if(!found){const layer=canvasFor(canvas,W,H),lc=layer?.getContext?.('2d');if(!lc)return false;paintTerrain(lc,f,W,H);found={W,H,layer};if(group.entries.length>=MAX_RASTERS)group.entries.shift();group.entries.push(found);}
  ctx.drawImage(found.layer,0,0);return true;
 }catch{return false;}
}
export function drawSurveyMap(v,canvas){
 if(!v?.active||!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
 const f=v.field,W=canvas.width,H=canvas.height;
 if(!cachedRaster(canvas,ctx,f,W,H))paintTerrain(ctx,f,W,H);
 const mark=(p,color,r)=>{const x=(p.x-f.bounds.min.x)/f.size.x*W,z=(p.z-f.bounds.min.z)/f.size.z*H;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();};
 mark(v.anchor,'#aab2ba',5);mark(v.position,'#ffffff',3);
}
