import {MARS_HISTORICAL_SITES,NASA_LANDING_SITE_SOURCE,mapProject,fitGlobalViewport,mapGeoForMission,markerGeo,savedWaypoint,coordinateLabel} from './mars-map-observables-v138.mjs';
import {MARS_GEOLOGY} from './mars-geology-landmarks-v150.mjs';
import {groundCoordinates} from './mars-ground-frame-v134.mjs';
export {MARS_HISTORICAL_SITES,NASA_LANDING_SITE_SOURCE,mapProject,mapGeoForMission,coordinateLabel};
let image=null,loaded=false,failed=false;
export function drawMarsContextMap(canvas,m,{geology=null}={}){
 const geo=mapGeoForMission(m);if(!canvas||canvas.closest?.('[hidden]'))return geo;
 const ctx=canvas.getContext?.('2d');if(!ctx)return geo;const W=canvas.width,H=canvas.height,{x:left,y:top,width:w,height:h}=fitGlobalViewport(W,H),point=(lat,lon)=>mapProject(lat,lon,w,h).map((v,i)=>v+(i?top:left));
 if(!image&&!failed&&typeof Image!=='undefined'){image=new Image();image.onload=()=>{loaded=true;};image.onerror=()=>{failed=true;};image.src=new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url).href;}
 ctx.fillStyle='#101315';ctx.fillRect(0,0,W,H);ctx.fillStyle='#29201c';ctx.fillRect(left,top,w,h);if(loaded)ctx.drawImage(image,left,top,w,h);
 const detailed=w>=360&&h>=180;ctx.save?.();ctx.beginPath();ctx.rect?.(left,top,w,h);if(ctx.rect)ctx.clip?.();
 ctx.strokeStyle='rgba(240,235,226,.25)';ctx.lineWidth=.7;for(let lat=-60;lat<=60;lat+=30){const [,y]=point(lat,0);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+w,y);ctx.stroke();}
 for(let lon=-150;lon<=150;lon+=30){const [x]=point(0,lon);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,top+h);ctx.stroke();}
 const boxes=[];ctx.font='10px system-ui';
 function label(name,x,y){if(!detailed||!name)return;const len=ctx.measureText?ctx.measureText(name).width+5:name.length*5.6+5;let px=x+6;if(px+len>left+w-2)px=x-len-6;px=Math.max(left+2,Math.min(left+w-len-2,px));let py=y-5;for(let i=0;i<8;i++){py=Math.max(top+11,Math.min(top+h-3,py));if(!boxes.some(q=>px<q[0]+q[2]+2&&px+len>q[0]-2&&py<q[1]+13&&py+12>q[1]))break;py+=14;}boxes.push([px,py-10,len]);ctx.fillStyle='rgba(13,16,19,.78)';ctx.fillRect(px-2,py-11,len,14);ctx.fillStyle='#f6efde';ctx.fillText(name,px,py);}
 function mark(g,color,name,kind='dot'){if(!g||!Number.isFinite(g.latitudeDeg+g.longitudeDeg))return;const [x,y]=point(g.latitudeDeg,g.longitudeDeg);function glyph(px){ctx.beginPath();ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=1.5;if(kind==='cross'){ctx.arc(px,y,detailed?5.5:3.5,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(px-8,y);ctx.lineTo(px+8,y);ctx.moveTo(px,y-8);ctx.lineTo(px,y+8);ctx.stroke();}else if(kind==='geology'||kind==='geology-selected'){const r=kind==='geology-selected'?5:3.5;ctx.moveTo(px,y-r);ctx.lineTo(px-r,y+r);ctx.lineTo(px+r,y+r);ctx.closePath();ctx.stroke();}else if(kind==='diamond'){ctx.moveTo(px-4,y);ctx.lineTo(px,y-4);ctx.lineTo(px+4,y);ctx.lineTo(px,y+4);ctx.closePath();ctx.stroke();}else{ctx.arc(px,y,detailed?2.5:1.4,0,Math.PI*2);ctx.fill();}}glyph(x);if(x-left<8)glyph(x+w);if(left+w-x<8)glyph(x-w);label(name,x,y);}
 // Prioritize game pins, then the two precise interactive history records, then rounded GISS sites.
 mark(geo,'#83f4da','Game position','cross');const waypoint=markerGeo(savedWaypoint(m));mark(waypoint,'#f3ce7e','Saved waypoint','diamond');const a=m.spaceTravel?.anchor;if(a)mark(groundCoordinates(a.groundFrame||null,a.x,a.z),'#c6c9ce','Emergency anchor','diamond');
 for(const s of MARS_HISTORICAL_SITES)mark({latitudeDeg:s.lat,longitudeDeg:s.lon},'#f0b078',s.name);
 if(geology?.enabled)for(const s of MARS_GEOLOGY){const selected=geology.selectedId===s.id;mark({latitudeDeg:s.lat,longitudeDeg:s.lon},selected?'#e6ffff':'#8edbe8',selected?s.name:null,selected?'geology-selected':'geology');}
 ctx.restore?.();if(!loaded&&detailed){ctx.font='11px system-ui';ctx.fillStyle='#eee';ctx.fillText(failed?'Source image unavailable · reference grid only':'Loading Viking optical image…',left+8,top+13);}return geo;
}
