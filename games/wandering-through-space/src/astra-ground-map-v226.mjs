// Local game chart from the same actual measured Gale source field.
const terrainCache=new WeakMap(),R=110;
export function drawAstraGroundMap(canvas,rec,q){
 if(!canvas||!rec?.field?.measuredSourceValidated||!q)return false;
 const c=canvas.getContext?.('2d');if(!c)return false;const w=canvas.width,h=canvas.height;if(!w||!h)return false;
 let cache=terrainCache.get(canvas);
 if(!cache||cache.w!==w||cache.h!==h||cache.field!==rec.field){
  const raster=globalThis.document?.createElement?.('canvas');if(!raster)return false;raster.width=w;raster.height=h;const r=raster.getContext?.('2d');if(!r)return false;
  const n=32,kx=w/n,kz=h/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=-R+2*R*(i+.5)/n,z=-R+2*R*(j+.5)/n,y=rec.field.heightAt(x,z);const v=Number.isFinite(y)?Math.round(75+Math.max(0,Math.min(1,(y+4)/11))*80):35;r.fillStyle='rgb('+v+','+Math.round(v*.75)+','+Math.round(v*.56)+')';r.fillRect(i*kx,j*kz,Math.ceil(kx),Math.ceil(kz));}
  cache={w,h,field:rec.field,raster};terrainCache.set(canvas,cache);
 }
 c.clearRect(0,0,w,h);c.drawImage(cache.raster,0,0);
 const sx=x=>w*(x+R)/(2*R),sz=z=>h*(z+R)/(2*R);
 c.strokeStyle='#ede5c1';c.lineWidth=1;c.beginPath();c.arc(sx(0),sz(0),Math.min(w,h)*40/(2*R),0,Math.PI*2);c.stroke();
 c.fillStyle='#e6bf78';c.fillRect(sx(0)-3,sz(0)-3,6,6);
 c.fillStyle='#f5f7ff';const p=q.crewXZ??q.offsetXZ;c.beginPath();c.arc(sx(p[0]),sz(p[1]),4,0,Math.PI*2);c.fill();
 if(!q.crewXZ){c.strokeStyle='#f5f7ff';c.beginPath();c.moveTo(sx(p[0]),sz(p[1]));c.lineTo(sx(p[0]+Math.cos(q.heading)*9),sz(p[1]-Math.sin(q.heading)*9));c.stroke();}
 return true;
}
