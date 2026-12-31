// Local game chart from the same actual measured Gale source field.
import {GROUND_CREW_EXTENT_M,GROUND_CHAPTER,normalizeGroundMapMark} from './astra-ground-chapter-v226.mjs';
const terrainCache=new WeakMap(),PILOT_R=GROUND_CHAPTER.maxOffsetM+70;
export function groundMapProjection(canvas,q){const w=canvas?.width,h=canvas?.height;if(!q||!Number.isFinite(w+h)||w<=0||h<=0)return null;const walking=!!q.crewXZ,R=walking?GROUND_CREW_EXTENT_M:PILOT_R,D=Math.max(1,Math.min(w,h)-16),left=(w-D)/2,top=(h-D)/2,k=D/(2*R);return{walking,R,D,left,top,k,project:(x,z)=>[left+k*(x+R),top+k*(z+R)],inverse:(x,y)=>{if(!Number.isFinite(x+y)||x<left-1e-7||x>left+D+1e-7||y<top-1e-7||y>top+D+1e-7)return null;return[Math.max(-R,Math.min(R,(x-left)/k-R)),Math.max(-R,Math.min(R,(y-top)/k-R))];}};}
export function drawAstraGroundMap(canvas,rec,q,spec=null){
 if(!canvas||!rec?.field?.measuredSourceValidated||!q)return false;
 const c=canvas.getContext?.('2d');if(!c)return false;const w=canvas.width,h=canvas.height;if(!w||!h)return false;
 const {walking,R,D,left,top,k}=groundMapProjection(canvas,q),px=rec.park?.x||0,pz=rec.park?.z||0;
 let cache=terrainCache.get(canvas);
 if(!cache||cache.w!==w||cache.h!==h||cache.field!==rec.field||cache.R!==R||cache.px!==px||cache.pz!==pz){
  const raster=globalThis.document?.createElement?.('canvas');if(!raster)return false;raster.width=D;raster.height=D;const r=raster.getContext?.('2d');if(!r)return false;
  const n=walking?48:32,kk=D/n,heights=[];let lo=Infinity,hi=-Infinity;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const y=rec.field.heightAt(px-R+2*R*(i+.5)/n,pz-R+2*R*(j+.5)/n);heights.push(y);if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const y=heights[j*n+i],v=Number.isFinite(y)?Math.round(75+Math.max(0,Math.min(1,walking?(y-lo)/Math.max(.001,hi-lo):(y+4)/11))*80):35;r.fillStyle='rgb('+v+','+Math.round(v*.75)+','+Math.round(v*.56)+')';r.fillRect(i*kk,j*kk,Math.ceil(kk),Math.ceil(kk));}
  cache={w,h,R,px,pz,field:rec.field,raster};terrainCache.set(canvas,cache);
 }
 c.clearRect(0,0,w,h);c.fillStyle='#11161b';c.fillRect(0,0,w,h);c.drawImage(cache.raster,left,top,D,D);
 const sx=x=>left+k*(x+R),sz=z=>top+k*(z+R);
 c.strokeStyle='#ede5c1';c.lineWidth=1;c.strokeRect?.(left,top,D,D);
 const dual=!walking&&!!(px||pz);
 if(dual){c.save?.();if(c.rect&&c.clip){c.beginPath();c.rect(left,top,D,D);c.clip();}}
 c.beginPath();c.arc(sx(walking?0:-px),sz(walking?0:-pz),k*(walking?65:GROUND_CHAPTER.maxOffsetM),0,Math.PI*2);c.stroke();
 // The existing original-pad radius is solid; the equally authoritative
 // current-pad radius is dashed after a validated off-pad landing.
 if(dual){c.strokeStyle='#e6bf78';c.setLineDash?.([3,4]);c.beginPath();c.arc(sx(0),sz(0),k*GROUND_CHAPTER.maxOffsetM,0,Math.PI*2);c.stroke();c.setLineDash?.([]);c.restore?.();}
 if(walking&&spec&&[spec.upperX,spec.lowerX,spec.centerZ].every(Number.isFinite)){c.strokeStyle='#e6bf78';c.beginPath();c.moveTo(sx(spec.upperX),sz(spec.centerZ));c.lineTo(sx(spec.lowerX),sz(spec.centerZ));c.stroke();}
 c.fillStyle='#e6bf78';c.fillRect(sx(0)-3,sz(0)-3,6,6);
 // Keep the original launch pad visibly identifiable after a new validated
 // park. Current pad remains chart-local zero; terrain is sampled at actual
 // absolute source coordinates, never at the prior origin.
 if(px||pz){const ox=sx(-px),oz=sz(-pz);if(ox>=left&&ox<=left+D&&oz>=top&&oz<=top+D){c.strokeStyle='#e6bf78';c.lineWidth=1;c.strokeRect?.(ox-4,oz-4,8,8);if(D>=120&&c.fillText){c.fillStyle='#e6bf78';c.font='10px sans-serif';c.fillText('Original pad',ox+6,oz-6);}}}
 // Pilot symbol retains the exact pad centre. An outline stays visible when
 // the craft is parked on it or within the final local alignment radius.
 if(!walking){c.strokeStyle='#e6bf78';c.lineWidth=2;c.beginPath();c.arc(sx(0),sz(0),9,0,Math.PI*2);c.stroke();}
 const mark=normalizeGroundMapMark(q.mapMarks?.[walking?'crew':'pilot'],walking?'crew':'pilot');if(mark){const x=sx(mark[0]),z=sz(mark[1]);c.strokeStyle='#79e7dd';c.lineWidth=2;c.beginPath();c.moveTo(x,z-5);c.lineTo(x+5,z);c.lineTo(x,z+5);c.lineTo(x-5,z);c.closePath();c.stroke();}
 c.fillStyle='#f5f7ff';const p=q.crewXZ??q.offsetXZ;c.beginPath();c.arc(sx(p[0]),sz(p[1]),4,0,Math.PI*2);c.fill();
 if(!walking&&Number.isFinite(q.heading)){
  // Actual game-frame direction, not camera yaw. A nine-metre line was
  // shorter than the 4px centre dot on the compact chart and barely visible
  // on the expanded chart. This is a screen-space symbol, not a route.
  const x=sx(p[0]),z=sz(p[1]),dx=Math.cos(q.heading),dz=-Math.sin(q.heading),length=Math.max(18,Math.min(26,D*.055)),half=4.5;
  const tx=x+dx*length,tz=z+dz*length,bx=x+dx*(length-8),bz=z+dz*(length-8);
  c.beginPath();c.moveTo(x+dx*4,z+dz*4);c.lineTo(bx,bz);c.strokeStyle='#10161b';c.lineWidth=5;c.stroke();c.strokeStyle='#f5f7ff';c.lineWidth=2.5;c.stroke();
  c.beginPath();c.moveTo(tx,tz);c.lineTo(bx-dz*half,bz+dx*half);c.lineTo(bx+dz*half,bz-dx*half);c.closePath();c.fillStyle='#f5f7ff';c.fill();c.strokeStyle='#10161b';c.lineWidth=1.5;c.stroke();
 }
 if(D>=120){const scaleM=100,x=left+9,y=top+D-12;c.strokeStyle='#f5f7ff';c.lineWidth=1;c.beginPath();c.moveTo(x,y-3);c.lineTo(x,y);c.lineTo(x+k*scaleM,y);c.lineTo(x+k*scaleM,y-3);c.stroke();if(c.fillText){c.fillStyle='#f5f7ff';c.font='10px sans-serif';c.fillText(scaleM+' m',x,y-5);}}
 return true;
}
