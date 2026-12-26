import * as T from '../vendor/three/three.module.min.js';
import {activeGroundFrame,groundRadial,radialToGround,groundFrameRevision,homeLocationInActive} from './mars-ground-frame-v134.mjs';
import {CONTINENTAL} from './mars-global-source-v129.mjs';
import {ENV,SITES,terrainHeight,roverSite,shipSite} from './surface-physics-core-mars-v118.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const REGIONAL_FEATURES=Object.freeze([{name:'Gale source origin',x:0,z:0}]);
export const SITE_ART=Object.freeze({ship:{color:'#9beaff',label:'Surveyor'},rover:{color:'#72f0be',label:'Rover'},kit:{color:'#ffb963',label:'Supply crate'},hab:{color:'#d7f08c',label:'Habitat'}});
export function projectRadar(x,z,cx,cz,yaw,scale,W,H){let dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);return [W/2+(dx*c-dz*s)*scale,H/2+(dx*s+dz*c)*scale];}
export function unprojectRadar(x,y,cx,cz,yaw,scale,W,H){let dx=(x-W/2)/scale,dz=(y-H/2)/scale,c=Math.cos(yaw),s=Math.sin(yaw);return [cx+dx*c+dz*s,cz-dx*s+dz*c];}
const markerWorld=m=>m.worldId||m.surface?.id||ENV.id;
export function currentWaypoint(m){const v=(m.markers||[]).find(v=>v?.id==='local-waypoint'&&v.worldId===markerWorld(m)&&Number.isFinite(v.x)&&Number.isFinite(v.z));if(!v)return null;const frame=activeGroundFrame();if(!frame&&!v.canonical)return v;const n=Array.isArray(v.canonical)&&v.canonical.length===3&&v.canonical.every(Number.isFinite)?new T.Vector3(...v.canonical):groundRadial(null,v.x,v.z),xy=radialToGround(frame,n);return xy?{...v,x:xy[0],z:xy[1]}:null;}
export function setWaypoint(m,x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return null;const v={id:'local-waypoint',worldId:markerWorld(m),x:clamp(x,-ENV.extentM+2,ENV.extentM-2),z:clamp(z,-ENV.extentM+2,ENV.extentM-2)};if(activeGroundFrame())v.canonical=groundRadial(activeGroundFrame(),v.x,v.z).toArray();m.markers=(m.markers||[]).filter(q=>q?.id!==v.id||q.worldId!==v.worldId);m.markers.push(v);return v;}
export function clearWaypoint(m){m.markers=(m.markers||[]).filter(v=>v?.id!=='local-waypoint'||v.worldId!==markerWorld(m));}
export function objectiveSite(m){return !m.surface.kitRecovered?'kit':!m.surface.habDeployed?'hab':'ship';}
function marker(ctx,x,y,id,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineWidth=1.5;ctx.strokeStyle='#161616';ctx.fillStyle=SITE_ART[id]?.color||'#ffcc80';ctx.beginPath();
 if(id==='ship'){ctx.moveTo(0,-7);ctx.lineTo(4,-3);ctx.lineTo(5,2);ctx.lineTo(7,5);ctx.lineTo(-7,5);ctx.lineTo(-5,2);ctx.lineTo(-4,-3);ctx.closePath();}
 else if(id==='rover'){ctx.rect(-5,-3,10,6);ctx.rect(-7,-4,2,8);ctx.rect(5,-4,2,8);}
 else if(id==='hab'){ctx.moveTo(-6,4);ctx.lineTo(-6,-1);ctx.quadraticCurveTo(0,-9,6,-1);ctx.lineTo(6,4);ctx.closePath();}
 else if(id==='kit'){ctx.rect(-4,-4,8,8);}
 else{ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();}
 ctx.fill();ctx.stroke();ctx.restore();}
export function mapSpec(m,large,mode='local'){const p=m.player.positionM,broad=large&&mode==='broad',continental=large&&mode==='continent',regional=large&&(mode==='region'||continental||broad);return {cx:broad?0:continental?Math.round(p[0]/250000)*250000:regional?Math.round(p[0]/10000)*10000:p[0],cz:broad?0:continental?Math.round(p[2]/250000)*250000:regional?Math.round(p[2]/10000)*10000:p[2],half:broad?ENV.extentM:continental?CONTINENTAL.extentM:regional?11400:large?76:26,yaw:large?0:m.player.yawRad,regional,continental,broad};}
function createRaster(cx,cz,half,N,regional){
 const c=document.createElement('canvas');c.width=c.height=N;let ctx=c.getContext('2d');if(!ctx?.createImageData)return null;const data=ctx.createImageData(N,N),values=new Float32Array(N*N),step=half*2/(N-1);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)values[y*N+x]=terrainHeight(cx-half+x*step,cz-half+y*step);
 let lo=Infinity,hi=-Infinity;for(const q of values){lo=Math.min(lo,q);hi=Math.max(hi,q);}const span=Math.max(regional?100:20,hi-lo);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let wx=cx-half+x*step,wz=cz-half+y*step,h=values[y*N+x],v=clamp((h-lo)/span,0,1),dx=values[y*N+Math.min(N-1,x+1)]-values[y*N+Math.max(0,x-1)],dz=values[Math.min(N-1,y+1)*N+x]-values[Math.max(0,y-1)*N+x],shade=clamp((dx+dz)/(2*step)*32,-16,16),interval=regional?100:2,contour=Math.abs(((h+interval/2)%interval+interval)%interval-interval/2)<(regional?5:.15)?17:0,level=Math.abs(wx)>ENV.extentM||Math.abs(wz)>ENV.extentM?10:clamp(30+v*107+shade+contour,16,185),i=(y*N+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=Math.round(level);data.data[i+3]=255;}
 ctx.putImageData(data,0,0);return {canvas:c,cx,cz,half};
}
export class Radar{
 constructor(){this.frameRevision=-1;this.local=null;this.regional=null;this.continental=null;this.broad=null;this.continentalKey='';this.regionKey='';this.localKey='';}
 draw(canvas,m,large=false,mode='local'){if(this.frameRevision!==groundFrameRevision()){this.frameRevision=groundFrameRevision();this.local=this.regional=this.continental=this.broad=null;this.regionKey=this.continentalKey=this.localKey='';}
 const ctx=canvas.getContext('2d');if(!ctx?.arc||!ctx?.setLineDash)return;const W=canvas.width,H=canvas.height,P=m.player.positionM,{half,cx,cz,yaw,regional,continental,broad}=mapSpec(m,large,mode),scale=Math.min(W,H)/(half*2),r=Math.min(W,H)/2-6,XYZ=(x,z)=>projectRadar(x,z,cx,cz,yaw,scale,W,H);
 let raster=null;try{if(broad){this.broad??=createRaster(0,0,ENV.extentM,256,true);raster=this.broad;}else if(continental){const key=cx+':'+cz;if(this.continentalKey!==key){this.continentalKey=key;this.continental=createRaster(cx,cz,half,256,true);}raster=this.continental;}else if(regional){const key=cx+':'+cz;if(this.regionKey!==key){this.regionKey=key;this.regional=createRaster(cx,cz,half,256,true);}raster=this.regional;}else{const tx=Math.round(cx/38),tz=Math.round(cz/38),key=tx+':'+tz;if(this.localKey!==key){this.localKey=key;this.local=createRaster(tx*38,tz*38,114,192,false);}raster=this.local;}}catch{}
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#181818';ctx.fillRect(0,0,W,H);ctx.save();if(!large){ctx.beginPath();ctx.arc(W/2,H/2,r,0,2*Math.PI);ctx.clip();}else{const side=Math.min(W,H);ctx.beginPath();ctx.rect(W/2-side/2,H/2-side/2,side,side);ctx.clip();}
 if(raster){ctx.save();if(large){const side=Math.min(W,H);ctx.beginPath();ctx.rect(W/2-side/2,H/2-side/2,side,side);ctx.clip();}ctx.translate(W/2,H/2);ctx.rotate(yaw);ctx.drawImage(raster.canvas,(raster.cx-raster.half-cx)*scale,(raster.cz-raster.half-cz)*scale,raster.half*2*scale,raster.half*2*scale);ctx.restore();}
 // Accurate north/east grid, rotated on the local heading-up radar.
 ctx.lineWidth=.8;ctx.strokeStyle='rgba(255,255,255,.18)';const grid=broad?500000:continental?50000:regional?2000:10,reach=half*1.42;for(let x=Math.floor((cx-reach)/grid)*grid;x<=cx+reach;x+=grid){let a=XYZ(x,cz-reach),b=XYZ(x,cz+reach);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}for(let z=Math.floor((cz-reach)/grid)*grid;z<=cz+reach;z+=grid){let a=XYZ(cx-reach,z),b=XYZ(cx+reach,z);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}
 const objective=objectiveSite(m),wp=currentWaypoint(m),target=wp||(objective==='ship'?shipSite(m):SITES[objective]),pp=XYZ(P[0],P[2]),tt=XYZ(target.x,target.z);
 ctx.strokeStyle=wp?'#ffd083':'#dedede';ctx.lineWidth=large?2:1.6;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(...pp);ctx.lineTo(...tt);ctx.stroke();ctx.setLineDash([]);
 for(const [id,base] of Object.entries(SITES)){if(id==='kit'&&m.surface.kitRecovered||id==='rover'&&m.surface.rover?.driving||id==='ship'&&m.surface.flight?.piloting)continue;const o=id==='rover'?roverSite(m):id==='ship'?shipSite(m):base;const [x,y]=XYZ(o.x,o.z);let dx=x-W/2,dy=y-H/2,mag=Math.hypot(dx,dy);if(!large&&mag>r-12){marker(ctx,W/2+dx/mag*(r-12),H/2+dy/mag*(r-12),id,.72);}else{marker(ctx,x,y,id,regional?.72:large?1.3:1);}}
 if(regional){ctx.font='bold 11px system-ui';ctx.textAlign='center';for(const f of REGIONAL_FEATURES){const site=homeLocationInActive(f.x,f.z),[x,y]=XYZ(site.x,site.z);ctx.strokeStyle='#101010';ctx.lineWidth=3;ctx.strokeText(f.name,x,y);ctx.fillStyle='#eae5d9';ctx.fillText(f.name,x,y);}ctx.textAlign='start';}
 if(wp){const [x,y]=tt;const dx=x-W/2,dy=y-H/2,mag=Math.hypot(dx,dy);if(!large&&mag>r-10)marker(ctx,W/2+dx/mag*(r-10),H/2+dy/mag*(r-10),'waypoint');else marker(ctx,x,y,'waypoint',1.2);}
 ctx.save();ctx.translate(...pp);ctx.rotate(large?-m.player.yawRad:0);ctx.fillStyle='#f3fff9';ctx.strokeStyle='#111111';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-6,7);ctx.lineTo(0,4);ctx.lineTo(6,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 if(!large){const north=[Math.sin(yaw)*r*.85,-Math.cos(yaw)*r*.85];ctx.fillStyle='#eeeeee';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText('N',W/2+north[0],H/2+north[1]+4);ctx.textAlign='start';}
 ctx.restore();if(!large){ctx.strokeStyle='#dddddd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,H/2,r,0,2*Math.PI);ctx.stroke();}
 else{ctx.fillStyle='#eeeeee';ctx.font='bold 12px system-ui';ctx.fillText(broad||continental?'CHART N ↑':'N ↑',12,18);ctx.fillText(broad?'~8,000 km / MOLA SOURCE CHART':continental?'1,000.16 km / MOLA TERRAIN':regional?'22.8 km / REGIONAL SURVEY':'152 m / LOCAL SURVEY',12,H-12);const bar=broad?1000000:continental?100000:regional?2000:20,px=bar*scale;ctx.strokeStyle='#f4f4f4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12,H-35);ctx.lineTo(12+px,H-35);ctx.moveTo(12,H-39);ctx.lineTo(12,H-31);ctx.moveTo(12+px,H-39);ctx.lineTo(12+px,H-31);ctx.stroke();ctx.fillText(bar+' m',12,H-43);ctx.fillStyle='#e1c081';ctx.fillText(wp?'WAYPOINT MARKED':'OPTIONAL OBJECTIVE',W-145,H-12);}
 }
}
