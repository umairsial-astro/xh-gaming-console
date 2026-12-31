// Read-only historical source cross-section of the registered Gale game chart.
// Neither the selected reference nor plot authorizes a route or landing.
const $=id=>globalThis.document?.getElementById(id),finite=Number.isFinite;
const inside=(b,x,z)=>!!b&&x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z;
const vec=v=>Array.isArray(v)&&v.length===2&&v.every(finite);
export function galeReferenceProfile(rec,mark){
 const f=rec?.field,park=rec?.park;
 if(!vec(mark)||!f?.measuredSourceValidated||f.sourceEpoch!=='MSL Gale merged v3 historical orbital mosaics'||f.sourceSpacingM!==2||![2,4].includes(f.displaySpacingM)||!finite(park?.x)||!finite(park?.z)||(park.x!==0||park.z!==0)&&park.landingPoseKey!==[park.x,park.z,park.y,park.yaw].join('/')||typeof f.heightAt!=='function'||typeof f.geoAt!=='function'||!inside(f.bounds,park.x+mark[0],park.z+mark[1]))return null;
 const local=f.localBounds||f.bounds,inLocal=inside(local,park.x,park.z)&&inside(local,park.x+mark[0],park.z+mark[1]),context=f.contextCollision;
 // The local crop is rectangular, so a straight segment between its two
 // points cannot leave it. In the surrounding context use the conservative
 // maximum actual radial/tangential mesh spacing, not the finer original DEM.
 const stride=inLocal?f.displaySpacingM:Math.ceil(Math.max(12,context?.maxRadialSpacingM,context?.maxTangentialSpacingM));
 if(!finite(stride)||stride<=0)return null;
 const distanceM=Math.hypot(...mark),start=f.heightAt(park.x,park.z),end=f.heightAt(park.x+mark[0],park.z+mark[1]),geo=f.geoAt(park.x+mark[0],park.z+mark[1]);
 if(![distanceM,start,end,geo?.latitudeDeg,geo?.longitudeDeg].every(finite))return null;
 const n=Math.min(32,Math.floor(distanceM/stride)),points=[];
 if(n>=2)for(let i=0;i<=n;i++){const t=i/n,h=f.heightAt(park.x+mark[0]*t,park.z+mark[1]*t);if(!finite(h))return null;points.push({distanceM:distanceM*t,relativeM:h-start});}
 return {distanceM,relativeM:end-start,latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg,local:inLocal,strideM:stride,spacingM:n>=2?distanceM/n:null,points};
}
const fmt=n=>(Math.abs(n)<.05?'0.0':n.toFixed(1)),signed=n=>(n>=.05?'+':'')+fmt(n);
export function drawGaleReferenceProfile(canvas,profile){
 const c=canvas?.getContext?.('2d');if(!c||profile.points.length<3)return false;
 canvas.width=620;canvas.height=220;
 const W=620,H=220,l=64,r=22,t=30,b=45,lo=Math.min(-1,Math.floor(Math.min(...profile.points.map(p=>p.relativeM)))),hi=Math.max(1,Math.ceil(Math.max(...profile.points.map(p=>p.relativeM)))),range=hi-lo;
 const x=d=>l+(W-l-r)*d/profile.distanceM,y=e=>t+(H-t-b)*(hi-e)/range;
 c.fillStyle='#11161b';c.fillRect(0,0,W,H);
 c.font='14px system-ui';c.textAlign='right';c.textBaseline='middle';
 for(let i=0;i<=4;i++){const v=lo+range*i/4,yy=y(v);c.strokeStyle='#465158';c.lineWidth=1;c.beginPath();c.moveTo(l,yy);c.lineTo(W-r,yy);c.stroke();c.fillStyle='#d1d7dc';c.fillText(signed(v)+' m',l-7,yy);}
 c.strokeStyle='#e6bf78';c.lineWidth=2;c.beginPath();c.moveTo(l,y(0));c.lineTo(W-r,y(0));c.stroke();
 c.strokeStyle='#79e7dd';c.lineWidth=2.5;c.beginPath();profile.points.forEach((p,i)=>i?c.lineTo(x(p.distanceM),y(p.relativeM)):c.moveTo(x(p.distanceM),y(p.relativeM)));c.stroke();
 c.fillStyle='#79e7dd';for(const p of profile.points){c.beginPath();c.arc(x(p.distanceM),y(p.relativeM),3,0,Math.PI*2);c.fill();}
 c.fillStyle='#f5f7ff';c.textBaseline='top';c.textAlign='left';c.fillText('PAD · 0 m',l,H-b+8);c.textAlign='right';c.fillText('REF · '+fmt(profile.distanceM)+' m',W-r,H-b+8);
 c.textAlign='center';c.fillText('Relative model relief from pad ground',W/2,7);c.fillText('Straight source-plane distance',W/2,H-19);
 return true;
}
export function hideGaleReferenceProfile(w){const el=$('gale-reference-profile');if(el){el.hidden=true;el.open=false;}w._galeReferenceProfile=null;}
export function updateGaleReferenceProfile(w,mark,k){
 const box=$('gale-reference-profile'),note=$('gale-profile-reading'),caption=$('gale-profile-caption'),canvas=$('gale-profile-chart');
 if(!box||!note||!caption||!canvas)return;
 if(!mark||w.overlay!=='map'||w.atlasBridge?.active){hideGaleReferenceProfile(w);return;}
 const f=w._astraGround?.field,key=k+'|'+JSON.stringify(mark)+'|'+w._astraGround?.park?.landingPoseKey;
 if(w._galeReferenceProfile?.field===f&&w._galeReferenceProfile.key===key){box.hidden=!w._galeReferenceProfile.valid;return;}
 const p=galeReferenceProfile(w._astraGround,mark);w._galeReferenceProfile={field:f,key,valid:!!p};box.hidden=!p;
 if(!p){box.open=false;return;}
 const lat=Math.abs(p.latitudeDeg).toFixed(4)+'°'+(p.latitudeDeg<0?'S':'N'),lon=Math.abs(p.longitudeDeg).toFixed(4)+'°'+(p.longitudeDeg<0?'W':'E');
 note.textContent='Pad to reference: '+fmt(p.distanceM)+' m · Relative model elevation '+signed(p.relativeM)+' m · '+lat+' / '+lon+'.';
 canvas.hidden=p.points.length<3;canvas.setAttribute('aria-label','Historical Gale terrain profile: '+p.points.length+' points from pad to selected reference; elevation change '+signed(p.relativeM)+' metres in displayed model.');
 if(p.points.length>=3){drawGaleReferenceProfile(canvas,p);caption.textContent=p.points.length+' displayed-mesh estimates, '+fmt(p.spacingM)+' m apart. '+(p.local?'Local 2 m DEM posts; '+p.strideM+' m display mesh.':'Includes 12 m context DEM and interpolated seam; conservative '+p.strideM+' m display-spacing bound.')+' Relative model values, not measurement accuracy. Location registration is approximate (about 100 m); vertical uncertainty is not established here.';}
 else caption.textContent='Separation is too short for a resolved cross-section at '+p.strideM+' m displayed-mesh spacing. Endpoint model estimate only. Location registration is approximate (about 100 m); vertical uncertainty is not established here.';
}
