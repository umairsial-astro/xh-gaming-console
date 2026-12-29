import {regional128Coverage} from './mars-regional-128-v286.mjs';
import {activeGroundFrame} from './mars-ground-frame-v134.mjs';
import {globalHandoffPose} from './mars-ground-handoff-v137.mjs';
import {globalFlightFrame} from './mars-geodesic-flight-v133.mjs';
import {CONTINENTAL} from './mars-global-source-v129.mjs';
import {expandedGaleHeight,REGION_PLAYABLE} from './gale-wide-height-v126.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {globalMolaElevation} from './mars-global-mola4-v132.mjs';
import {activeMola16Elevation,activeMola16Coverage,mola16SourceRevision} from './mars-mola16-v144.mjs';
import {GALE_SITE,measuredGaleHeight,galeCoordinates,galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
const RAD=Math.PI/180,REF_R=3396190,PLANET_R=3389500,FADE=120;
export const SITE=Object.freeze({lat:GALE_SITE.latitudeDeg,lon:GALE_SITE.longitudeDeg,datum:GALE_SITE.datumElevationM,refRadius:REF_R,planetRadius:PLANET_R});
const a=SITE.lat*RAD,b=SITE.lon*RAD,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
const rotation=new T.Matrix4().set(cb,0,-sb,0,ca*sb,sa,ca*cb,0,sa*sb,-ca,sa*cb,0,0,0,0,1);
export const eastUpSouth=p=>p.applyMatrix4(rotation);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function sourceLocalPoint(x,z,yM=0){
 const v=galeCoordinates(x,z),lat=v.latitudeDeg*RAD,lon=v.longitudeDeg*RAD,r=PLANET_R+SITE.datum+yM;
 return eastUpSouth(new T.Vector3(r*Math.cos(lat)*Math.sin(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(lon)));
}
export function manualPlanetFrame(m,q){
 const a=m.spaceTravel.anchor,x=a.x+q.positionM[0],z=a.z+q.positionM[2],h=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);if(m.manualSpace?.geodesic){const d=globalHandoffPose(m,terrainHeight);return {...globalFlightFrame(m.manualSpace.geodesic,h+q.positionM[1]),anchorGround:h,absoluteX:d?.ready?d.xy[0]:x,absoluteZ:d?.ready?d.xy[1]:z,groundReady:!!d?.ready,rotationY:d?.rotationY||0,globalFlight:true};}const point=sourceLocalPoint(x,z,h+q.positionM[1]);
 const radial=sourceLocalPoint(x,z,0).normalize(),east=sourceLocalPoint(x+1,z,0).sub(sourceLocalPoint(x-1,z,0));east.addScaledVector(radial,-east.dot(radial)).normalize();
 const south=new T.Vector3().crossVectors(east,radial).normalize();
 const basis=new T.Matrix4().set(east.x,east.y,east.z,0,radial.x,radial.y,radial.z,0,south.x,south.y,south.z,0,0,0,0,1);
 const quaternion=new T.Quaternion().setFromRotationMatrix(basis),center=point.clone().applyQuaternion(quaternion).multiplyScalar(-.001);
 return {point,center,quaternion,coordinates:galeCoordinates(x,z),anchorGround:h,absoluteX:x,absoluteZ:z};
}
function localXY(lat,lon){return galeLocalOffset(lat,lon);}
export function orbitalElevation(grid,lat,lon,wide=null){
 const [x,z]=localXY(lat,lon),r=Math.max(Math.abs(x),Math.abs(z)),mola=activeMola16Elevation(lat,lon,globalMolaElevation(lat,lon));
 // The same already-resident, verified source hierarchy as the game ground.
 // No flat Gale datum while a duplicate global PNG is loading, no unrelated
 // reference DEM replacing an active source region. Legacy grid arg retained.
 const region=regional128Coverage(lat,lon);if(region.id==='aeolis-upper'){const h=expandedGaleHeight(x,z);if(Number.isFinite(h))return SITE.datum+h;}
 if(region.weight>0)return mola; // these registered source windows are disjoint from protected Gale
 let h=mola;if(r<REGION_PLAYABLE.extentM+80000){const extended=expandedGaleHeight(x,z);if(extended!==null){const sourceHeight=r<=REGION_PLAYABLE.extentM&&!activeGroundFrame()?terrainHeight(x,z):extended;h+=(SITE.datum+sourceHeight-h)*smooth((REGION_PLAYABLE.extentM+80000-r)/80000);}}
 if(wide){const w=wide.heightAt(x,z);if(w!==null){const [L,T,R,B]=wide.meta.heightBoundsRelativeM,k=smooth(Math.min(x-L,R-x,z-T,B-z)/900);h+=(w+SITE.datum-h)*k;}}
 if(r<750){const v=measuredGaleHeight(x,z);if(v!==null){const y=r<=608&&!activeGroundFrame()?terrainHeight(x,z):v,edge=smooth((750-r)/FADE);h+=(SITE.datum+y-h)*edge;}}
 return h;
}
const wrapLongitude=x=>((x+180)%360+360)%360-180;
export function remoteGlobeAxes(lons,lats,focus){
 const lat=focus.latitudeDeg,lon=wrapLongitude(focus.longitudeDeg),c=Math.max(.04,Math.cos(lat*RAD));
 const add=(out,center,span,step,offset,isLongitude)=>{const first=Math.ceil((center-span-offset)/step),last=Math.floor((center+span-offset)/step);for(let i=first;i<=last;i++){const x=offset+i*step;out.push(isLongitude?wrapLongitude(x):Math.max(-90,Math.min(90,x)));}};
 // Native 16ppd angular samples near the observer; evenly bounded
 // interpolated display posts for the coarse global fallback. At high
 // latitude cap angular density instead of making longitude singular.
 // These are visual samples of existing measured source, not finer DEMs.
 lats.push(lat);lons.push(lon);
 add(lats,lat,6,.5,.25,false);add(lats,lat,1.375,.0625,.03125,false);add(lats,lat,.75,.03125,.015625,false);
 if(Math.abs(lat)>88){for(let x=-180;x<180;x+=2.5)lons.push(x+.03125);}
 else {add(lons,lon,Math.min(180,6/c),.5/c,.25,true);add(lons,lon,Math.min(180,1.375/c),.0625/c,.03125,true);add(lons,lon,Math.min(180,.75/c),.03125/c,.015625,true);}
}
// Exact source UV geometry convention. One opaque sphere with bounded
// geographic focus around the actual canonical remote game observer.
export function makeContinuityGlobe(grid,{software=false,radius=100,wide=null,anchor=null,remoteFocus=null}={}){
 const div=software?72:144,lons=[],lats=[];
 for(let i=0;i<=div;i++)lons.push(-180+i*360/div);for(let i=0;i<=div/2;i++)lats.push(90-i*360/div);
 if(remoteFocus)remoteGlobeAxes(lons,lats,remoteFocus);else{
 for(const range of [[768,software?48:24],[6144,software?768:384],[36000,software?6000:3000]])for(let m=-range[0];m<=range[0];m+=range[1]){lons.push(SITE.lon+m/REF_R/RAD);lats.push(SITE.lat-m/REF_R/RAD);}
 for(const x of [LOCAL_ORTHO.left,LOCAL_ORTHO.right,CTX_ORTHO.left,CTX_ORTHO.right])lons.push(SITE.lon+x/REF_R/RAD);for(const z of [LOCAL_ORTHO.top,LOCAL_ORTHO.bottom,CTX_ORTHO.top,CTX_ORTHO.bottom])lats.push(SITE.lat-z/REF_R/RAD);
 for(let d=-CONTINENTAL.extentM;d<=CONTINENTAL.extentM;d+=software?100000:50000){lons.push(galeCoordinates(d,0).longitudeDeg);lats.push(galeCoordinates(0,d).latitudeDeg);}
 if(anchor&&Number.isFinite(anchor.x+anchor.z))for(const range of [[768,software?48:24],[6144,software?768:384]])for(let m=-range[0];m<=range[0];m+=range[1]){lons.push(galeCoordinates(anchor.x+m,anchor.z).longitudeDeg);lats.push(galeCoordinates(anchor.x,anchor.z+m).latitudeDeg);}
 }
 const unique=(a,descending=false)=>[...new Set(a.map(n=>+n.toFixed(10)))].sort((a,b)=>descending?b-a:a-b);
 const X=unique(lons),Y=unique(lats,true),p=[],uv=[],ind=[],vec=new T.Vector3();
 for(const lat of Y)for(const lon of X){const h=orbitalElevation(grid,lat,lon,wide),r=radius*(1+h/PLANET_R),a=lat*RAD,b=lon*RAD;eastUpSouth(vec.set(r*Math.cos(a)*Math.sin(b),r*Math.sin(a),r*Math.cos(a)*Math.cos(b)));p.push(vec.x,vec.y,vec.z);uv.push((lon+180)/360,(lat+90)/180);}
 const N=X.length;for(let y=0;y<Y.length-1;y++)for(let x=0;x<N-1;x++){const a=y*N+x,b=a+1,c=a+N,d=c+1;if(y>0)ind.push(a,c,b);if(y<Y.length-2)ind.push(b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.computeBoundingSphere();const coverage=remoteFocus?activeMola16Coverage(remoteFocus.latitudeDeg,remoteFocus.longitudeDeg):null;g.userData={source:'NASA MGS MOLA / USGS Gale DEM',latAxis:Y,lonAxis:X,remoteFocus:remoteFocus?{...remoteFocus}:null,sourceRevision:mola16SourceRevision(),focusSourcePostingM:remoteFocus&&regional128Coverage(remoteFocus.latitudeDeg,remoteFocus.longitudeDeg).weight>=.999?regional128Coverage(remoteFocus.latitudeDeg,remoteFocus.longitudeDeg).postingM:coverage?(coverage.weight>=.999?3705:14818.67):null,focusSourceCoverage:coverage};return g;
}
export function marsAtmosphericLook(altitudeM){
 // Authored visual optical-depth approximation only, not observed local weather.
 const a=Math.max(0,altitudeM),haze=Math.exp(-a/11000),dust=Math.exp(-a/6500),space=1-Math.exp(-a/23000);
 return {haze,dust,space,limb:smooth((a-2500)/16000)*.18,sky:new T.Color(0x020305).lerp(new T.Color(0xba9272),haze),horizon:new T.Color(0x020305).lerp(new T.Color(0xd8ad88),Math.exp(-a/18000)),ground:new T.Color(0x76563e).lerp(new T.Color(0xa7896e),dust)};
}
export const LOCAL_ORTHO=Object.freeze({left:-772,top:-768,right:764,bottom:768});
export function makeContinuityLocalPatch(g,texture,{bounds=LOCAL_ORTHO,liftM=.35}={}){
 const {latAxis:Y,lonAxis:X}=g.userData||{};if(!X||!Y||!texture)return null;
 const pos=g.attributes.position,norm=g.attributes.normal,ps=[],uv=[],ns=[],indices=[],remap=new Map(),w=X.length,v=new T.Vector3(),n=new T.Vector3(),b=bounds;
 function vertex(i){if(remap.has(i))return remap.get(i);const row=Math.floor(i/w),col=i%w,[x,z]=localXY(Y[row],X[col]);v.fromBufferAttribute(pos,i);n.fromBufferAttribute(norm,i);v.addScaledVector(v.clone().normalize(),liftM/PLANET_R*100);const id=ps.length/3;ps.push(v.x,v.y,v.z);ns.push(n.x,n.y,n.z);uv.push((x-b.left)/(b.right-b.left),1-(z-b.top)/(b.bottom-b.top));remap.set(i,id);return id;}
 for(let row=0;row<Y.length-1;row++)for(let col=0;col<X.length-1;col++){const [x0,z0]=localXY(Y[row],X[col]),[x1,z1]=localXY(Y[row+1],X[col+1]);if(x0<b.left-.001||z0<b.top-.001||x1>b.right+.001||z1>b.bottom+.001)continue;const a=vertex(row*w+col),b1=vertex(row*w+col+1),c=vertex((row+1)*w+col),d=vertex((row+1)*w+col+1);indices.push(a,c,b1,b1,c,d);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(ps,3));geom.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({map:texture,roughness:1,metalness:0,transparent:true,opacity:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const mesh=new T.Mesh(geom,mat);mesh.name='USGS Gale mapped orthophoto overlay (game tint)';mesh.renderOrder=2;mesh.userData.marsContinuityLayer=2;return mesh;
}
export function localPatchOpacity(altitude){return 1-smooth((altitude-900)/4000);}

export const CTX_ORTHO=Object.freeze({left:-12017.01875570187,top:-12179.098006741804,right:14031.432304344808,bottom:13869.353053304874});
export const regionalPatchOpacity=a=>1-smooth((a-12000)/44000);
