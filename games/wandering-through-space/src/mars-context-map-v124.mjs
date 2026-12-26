import * as T from '../vendor/three/three.module.min.js';
import {geoFromRadial} from './mars-geodesic-flight-v133.mjs';
import {activeGroundCoordinates,groundCoordinates} from './mars-ground-frame-v134.mjs';
import {geodesicCoordinates} from './mars-geodesic-flight-v133.mjs';
import {galeCoordinates} from './gale-measured-terrain-v118.mjs';
export const NASA_LANDING_SITE_SOURCE='https://www.giss.nasa.gov/tools/mars24/help/landers.html';
export const MARS_HISTORICAL_SITES=Object.freeze([
 ['Curiosity / Bradbury',-4.59,137.44,2012],['Perseverance / Jezero',18.44,77.45,2021],['Viking 1',22.27,-47.95,1976],['Viking 2',48.27,134.28,1976],['Pathfinder',19.47,-33.25,1997],['Spirit',-14.57,175.48,2004],['Opportunity',-1.95,-5.53,2004],['Phoenix',68.22,-125.75,2008],['InSight',4.50,135.62,2018]
].map(([name,lat,lon,year])=>Object.freeze({name,lat,lon,year})));
const wrap=lon=>((lon+180)%360+360)%360-180;
export function mapProject(lat,lon,W,H){return [(wrap(lon)+180)/360*W,(90-lat)/180*H];}
export function mapGeoForMission(m){if(m.manualSpace?.geodesic)return geodesicCoordinates(m.manualSpace.geodesic);const p=m.manualSpace?.positionM,a=m.spaceTravel?.anchor;if(p&&a)return galeCoordinates(a.x+p[0],a.z+p[2]);const f=m.surface?.flight;if(f?.piloting)return activeGroundCoordinates(f.x,f.z);return activeGroundCoordinates(m.player?.positionM?.[0]||0,m.player?.positionM?.[2]||0);}
let image=null,loaded=false,failed=false;
export function drawMarsContextMap(canvas,m){
 if(!canvas)return;const ctx=canvas.getContext?.('2d');if(!ctx)return;const W=canvas.width,H=canvas.height;
 if(!image&&!failed&&typeof Image!=='undefined'){image=new Image();image.onload=()=>{loaded=true;};image.onerror=()=>{failed=true;};image.src=new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url).href;}
 ctx.fillStyle='#251f1c';ctx.fillRect(0,0,W,H);if(!loaded){ctx.fillStyle='#ddd';ctx.font='12px system-ui';ctx.fillText(failed?'Mars source image unavailable; geographic chart only':'Loading genuine Viking optical map…',10,16);}else ctx.drawImage(image,0,0,W,H);
 ctx.strokeStyle='rgba(240,235,226,.23)';ctx.lineWidth=.7;
 for(let lat=-60;lat<=60;lat+=30){const [,y]=mapProject(lat,0,W,H);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 for(let lon=-150;lon<=150;lon+=30){const [x]=mapProject(0,lon,W,H);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
 const occupied=[];
 function textAt(name,x,y){const len=name.length*6+6;let px=x+5;if(px+len>W)px=x-len-5;let py=y-5;for(let tries=0;tries<5;tries++){if(!occupied.some(q=>px<q[0]+q[2]&&px+len>q[0]&&py<q[1]+12&&py+12>q[1]))break;py+=14;}py=Math.max(11,Math.min(H-3,py));occupied.push([px,py-10,len]);ctx.fillStyle='rgba(18,12,10,.75)';ctx.fillRect(px-2,py-11,len,14);ctx.fillStyle='#fcf6e8';ctx.fillText(name,px,py);}
 ctx.font='10px system-ui';for(const s of MARS_HISTORICAL_SITES){const [x,y]=mapProject(s.lat,s.lon,W,H);ctx.fillStyle='#ffcc97';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill();textAt(s.name,x,y);}
 // Existing Gale chart markers retain canonical geodetic positions during global flight.
 if(m.manualSpace?.geodesic){const a=m.spaceTravel?.anchor,marker=(name,px,pz,color)=>{if(!Number.isFinite(px+pz))return;const g=galeCoordinates(px,pz),[mx,my]=mapProject(g.latitudeDeg,g.longitudeDeg,W,H);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(mx-4,my);ctx.lineTo(mx,my-4);ctx.lineTo(mx+4,my);ctx.lineTo(mx,my+4);ctx.closePath();ctx.stroke();textAt(name,mx,my);};if(a){if(a.groundFrame){const g=groundCoordinates(a.groundFrame,a.x,a.z),[mx,my]=mapProject(g.latitudeDeg,g.longitudeDeg,W,H);textAt('Emergency anchor',mx,my);}else marker('Emergency anchor',a.x,a.z,'#c6c9ce');}for(const mark of m.markers||[])if(mark?.worldId===m.worldId&&mark.id==='local-waypoint'){if(mark.canonical?.length===3){const g=geoFromRadial(new T.Vector3(...mark.canonical)),[mx,my]=mapProject(g.latitudeDeg,g.longitudeDeg,W,H);textAt('Saved waypoint',mx,my);}else marker('Saved waypoint',mark.x,mark.z,'#f3ce7e');}}
 const geo=mapGeoForMission(m),[x,y]=mapProject(geo.latitudeDeg,geo.longitudeDeg,W,H);ctx.strokeStyle='#83f4da';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x,y-9);ctx.lineTo(x,y+9);ctx.stroke();
 return geo;
}
export function coordinateLabel({latitudeDeg,longitudeDeg}){return Math.abs(latitudeDeg).toFixed(5)+'° '+(latitudeDeg<0?'S':'N')+', '+Math.abs(longitudeDeg).toFixed(5)+'° '+(longitudeDeg<0?'W':'E');}
