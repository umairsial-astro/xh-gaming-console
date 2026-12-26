import {ENV,SITES,terrainHeight,roverSite,shipSite} from './surface-physics-v09-core.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const SITE_ART=Object.freeze({ship:{color:'#9beaff',label:'Surveyor'},rover:{color:'#72f0be',label:'Rover'},kit:{color:'#ffb963',label:'Supply crate'},hab:{color:'#d7f08c',label:'Habitat'}});
export function projectRadar(x,z,cx,cz,yaw,scale,W,H){let dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);return [W/2+(dx*c-dz*s)*scale,H/2+(dx*s+dz*c)*scale];}
export function unprojectRadar(x,y,cx,cz,yaw,scale,W,H){let dx=(x-W/2)/scale,dz=(y-H/2)/scale,c=Math.cos(yaw),s=Math.sin(yaw);return [cx+dx*c+dz*s,cz-dx*s+dz*c];}
const markerWorld=m=>m.worldId||m.surface?.id||ENV.id;
export function currentWaypoint(m){return (m.markers||[]).find(v=>v?.id==='local-waypoint'&&v.worldId===markerWorld(m)&&Number.isFinite(v.x)&&Number.isFinite(v.z))||null;}
export function setWaypoint(m,x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return null;const v={id:'local-waypoint',worldId:markerWorld(m),x:clamp(x,-ENV.extentM+2,ENV.extentM-2),z:clamp(z,-ENV.extentM+2,ENV.extentM-2)};m.markers=(m.markers||[]).filter(q=>q?.id!==v.id||q.worldId!==v.worldId);m.markers.push(v);return v;}
export function clearWaypoint(m){m.markers=(m.markers||[]).filter(v=>v?.id!=='local-waypoint'||v.worldId!==markerWorld(m));}
export function objectiveSite(m){return !m.surface.kitRecovered?'kit':!m.surface.habDeployed?'hab':'ship';}
function marker(ctx,x,y,id,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineWidth=1.5;ctx.strokeStyle='#161616';ctx.fillStyle=SITE_ART[id]?.color||'#ffcc80';ctx.beginPath();
 if(id==='ship'){ctx.moveTo(0,-7);ctx.lineTo(4,-3);ctx.lineTo(5,2);ctx.lineTo(7,5);ctx.lineTo(-7,5);ctx.lineTo(-5,2);ctx.lineTo(-4,-3);ctx.closePath();}
 else if(id==='rover'){ctx.rect(-5,-3,10,6);ctx.rect(-7,-4,2,8);ctx.rect(5,-4,2,8);}
 else if(id==='hab'){ctx.moveTo(-6,4);ctx.lineTo(-6,-1);ctx.quadraticCurveTo(0,-9,6,-1);ctx.lineTo(6,4);ctx.closePath();}
 else if(id==='kit'){ctx.rect(-4,-4,8,8);}
 else{ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();}
 ctx.fill();ctx.stroke();ctx.restore();}
function createRaster(){
 const N=384,c=document.createElement('canvas');c.width=c.height=N;let ctx=c.getContext('2d');if(!ctx?.createImageData)return null;let data=ctx.createImageData(N,N),range=ENV.extentM*2;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let wx=(x/(N-1)-.5)*range,wz=(y/(N-1)-.5)*range,h=terrainHeight(wx,wz),nx=terrainHeight(wx+.2,wz)-terrainHeight(wx-.2,wz),nz=terrainHeight(wx,wz+.2)-terrainHeight(wx,wz-.2),v=clamp((h+2.5)/5.5,0,1),shade=clamp((nx+nz)*12,-9,9),contour=Math.abs(((h+.35)%0.7+0.7)%0.7-.35)<.045?20:0;
  let i=(y*N+x)*4;data.data[i]=Math.round(31+v*55+shade+contour);data.data[i+1]=Math.round(31+v*55+shade+contour);data.data[i+2]=Math.round(31+v*55+shade+contour);data.data[i+3]=255;
 }ctx.putImageData(data,0,0);return c;
}
export class Radar{
 constructor(){this.raster=null;this.attempt=false;}
 draw(canvas,m,large=false){
 const ctx=canvas.getContext('2d');if(!ctx?.arc||!ctx?.setLineDash)return;const W=canvas.width,H=canvas.height,P=m.player.positionM,half=large?ENV.extentM:26,scale=Math.min(W,H)/(half*2),cx=large?0:P[0],cz=large?0:P[2],yaw=large?0:m.player.yawRad,r=Math.min(W,H)/2-6,XYZ=(x,z)=>projectRadar(x,z,cx,cz,yaw,scale,W,H);
 if(!this.attempt){this.attempt=true;try{this.raster=createRaster();}catch{}}
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#181818';ctx.fillRect(0,0,W,H);ctx.save();if(!large){ctx.beginPath();ctx.arc(W/2,H/2,r,0,2*Math.PI);ctx.clip();}
 if(this.raster){ctx.save();ctx.translate(W/2,H/2);ctx.rotate(yaw);ctx.drawImage(this.raster,(-ENV.extentM-cx)*scale,(-ENV.extentM-cz)*scale,ENV.extentM*2*scale,ENV.extentM*2*scale);ctx.restore();}
 // Accurate north/east grid, rotated on the local heading-up radar.
 ctx.lineWidth=.8;ctx.strokeStyle='rgba(255,255,255,.18)';for(let x=-70;x<=70;x+=10){let a=XYZ(x,-76),b=XYZ(x,76);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}for(let z=-70;z<=70;z+=10){let a=XYZ(-76,z),b=XYZ(76,z);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}
 const objective=objectiveSite(m),wp=currentWaypoint(m),target=wp||(objective==='ship'?shipSite(m):SITES[objective]),pp=XYZ(P[0],P[2]),tt=XYZ(target.x,target.z);
 ctx.strokeStyle=wp?'#ffd083':'#dedede';ctx.lineWidth=large?2:1.6;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(...pp);ctx.lineTo(...tt);ctx.stroke();ctx.setLineDash([]);
 for(const [id,base] of Object.entries(SITES)){if(id==='kit'&&m.surface.kitRecovered||id==='rover'&&m.surface.rover?.driving||id==='ship'&&m.surface.flight?.piloting)continue;const o=id==='rover'?roverSite(m):id==='ship'?shipSite(m):base;const [x,y]=XYZ(o.x,o.z);let dx=x-W/2,dy=y-H/2,mag=Math.hypot(dx,dy);if(!large&&mag>r-12){marker(ctx,W/2+dx/mag*(r-12),H/2+dy/mag*(r-12),id,.72);}else{marker(ctx,x,y,id,large?1.3:1);}}
 if(wp){const [x,y]=tt;const dx=x-W/2,dy=y-H/2,mag=Math.hypot(dx,dy);if(!large&&mag>r-10)marker(ctx,W/2+dx/mag*(r-10),H/2+dy/mag*(r-10),'waypoint');else marker(ctx,x,y,'waypoint',1.2);}
 ctx.save();ctx.translate(...pp);ctx.rotate(large?-m.player.yawRad:0);ctx.fillStyle='#f3fff9';ctx.strokeStyle='#111111';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-6,7);ctx.lineTo(0,4);ctx.lineTo(6,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 if(!large){const north=[Math.sin(yaw)*r*.85,-Math.cos(yaw)*r*.85];ctx.fillStyle='#eeeeee';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText('N',W/2+north[0],H/2+north[1]+4);ctx.textAlign='start';}
 ctx.restore();if(!large){ctx.strokeStyle='#dddddd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(W/2,H/2,r,0,2*Math.PI);ctx.stroke();}
 else{ctx.fillStyle='#eeeeee';ctx.font='bold 12px system-ui';ctx.fillText('N ↑',12,18);ctx.fillText('152 m  /  LOCAL SURVEY',12,H-12);ctx.fillStyle='#e1c081';ctx.fillText(wp?'WAYPOINT MARKED':'OBJECTIVE ROUTE',W-132,H-12);}
 }
}
