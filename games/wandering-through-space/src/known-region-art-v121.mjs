import * as T from '../vendor/three/three.module.min.js';
import {geoOffset,sampleElevation} from './astra-planets-v104.mjs';
import {SURVEY_REGIONS} from './planet-expedition-v121.mjs';
export const DISPLAY_METRES=3389500/12; // same metre->scene scale for both bodies
const RAD=Math.PI/180;
const radial=(lat,lon)=>new T.Vector3(Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD));
const wrap=x=>((x+180)%360+360)%360-180;
export function buildKnownRegion(resource,{software=false}={}){
 const b=resource?.body,g=resource?.grid,site=b&&SURVEY_REGIONS[b.id];if(!site||!g)return null;
 const size=site.extentM*2,N=software?72:108,positions=[],uv=[],indices=[],elevations=[],normal=radial(site.lat,site.lon);
 let min=Infinity,max=-Infinity;
 // Terrain vertices are absolute physical radius plus *actual* interpolated DEM elevation. 
 // No vertical exaggeration. A 12 m display-only overlay offset helps avoid coincident globe facets.
 for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){
  const east=size*(x/N-.5),north=size*(.5-y/N),q=geoOffset(b,site.lat,site.lon,east,north),e=sampleElevation(g,q.latDeg,q.lonDeg);
  min=Math.min(min,e);max=Math.max(max,e);const p=radial(q.latDeg,q.lonDeg).multiplyScalar((b.radiusM+e+12)/DISPLAY_METRES);
  positions.push(p.x,p.y,p.z);elevations.push(e);uv.push((wrap(q.lonDeg)+180)/360,(q.latDeg+90)/180);
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=y*(N+1)+x,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingSphere();
 // Correct triangle orientation if the sampling basis was inverted.
 const ia=indices[0],v=new T.Vector3().fromBufferAttribute(geom.attributes.normal,ia),p=new T.Vector3().fromBufferAttribute(geom.attributes.position,ia);
 if(v.dot(p)<0){for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];geom.setIndex(indices);geom.computeVertexNormals();}
 // Regional relief palette improves readable coarse source terrain, but is
 // explicitly elevation shading rather than optical Mars color. Both use regional elevation shading; actual optical
 // Moon WAC texture remains on the globe view.
 const colors=[],c=new T.Color(),low=new T.Color(b.id==='mars'?0x784929:0x61676e),high=new T.Color(b.id==='mars'?0xf0c99e:0xe7e8e9);
 for(const e of elevations){c.copy(low).lerp(high,(e-min)/Math.max(1,max-min));colors.push(c.r,c.g,c.b);}
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const material=new T.MeshStandardMaterial({map:null,vertexColors:true,color:0xffffff,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new T.Mesh(geom,material);mesh.name=b.name+' / coarse regional source DEM (no local-detail claims)';mesh.visible=false;
 // Optional survey contours are derived strictly from interpolated source
 // heights. These are cartographic overlays, not physical objects.
 const contourPositions=[],pA=new T.Vector3(),pB=new T.Vector3(),side=new T.Vector3(),rad=new T.Vector3();
 const point=(i,j,level)=>{const t=(level-elevations[i])/(elevations[j]-elevations[i]);return new T.Vector3().fromArray(positions,i*3).lerp(new T.Vector3().fromArray(positions,j*3),t);};
 const interval=b.id==='mars'?500:250,width=(b.id==='mars'?620:420)/DISPLAY_METRES;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const ix=y*(N+1)+x,ids=[ix,ix+1,ix+N+2,ix+N+1],values=ids.map(i=>elevations[i]),lo=Math.min(...values),hi=Math.max(...values);
  for(let level=Math.ceil(lo/interval)*interval;level<=hi;level+=interval){
   const lines=[];for(let k=0;k<4;k++){const i=ids[k],j=ids[(k+1)%4],a=elevations[i],b=elevations[j];if((a<=level&&b>level)||(b<=level&&a>level))lines.push(point(i,j,level));}
   for(let k=0;k+1<lines.length;k+=2){pA.copy(lines[k]);pB.copy(lines[k+1]);rad.copy(pA).add(pB).normalize();side.subVectors(pB,pA).cross(rad).normalize().multiplyScalar(width*.5);pA.addScaledVector(rad,45/DISPLAY_METRES);pB.addScaledVector(rad,45/DISPLAY_METRES);
    const a=pA.clone().add(side),bb=pA.clone().sub(side),c=pB.clone().add(side),d=pB.clone().sub(side);for(const v of [a,bb,c,bb,d,c])contourPositions.push(v.x,v.y,v.z);}
  }
 }
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(contourPositions,3));const cm=new T.MeshBasicMaterial({color:b.id==='mars'?0x664c3a:0x454b50,transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false});const contours=new T.Mesh(cg,cm);contours.name='Cartographic contours from source DEM';mesh.add(contours);

 const centerElevationM=sampleElevation(g,site.lat,site.lon),center=normal.clone().multiplyScalar((b.radiusM+centerElevationM)/DISPLAY_METRES);
 // north and east unit tangent vectors, used for a stable oblique archival viewpoint.
 const east=new T.Vector3(Math.cos(site.lon*RAD),0,-Math.sin(site.lon*RAD)),north=new T.Vector3().crossVectors(normal,east).normalize();
 const sky={isMars:b.id==='mars',hazeNote:b.id==='mars'?'Illustrative warm dusty scattering; NASA Mars facts/sunset references, not measured local optical depth.':'Vacuum approximation: no atmospheric haze or wind.'};
 return {mesh,site,center,centerElevationM,minElevationM:min,maxElevationM:max,normal,east,north,sky,
 dispose(){mesh.removeFromParent();geom.dispose();material.dispose();cg.dispose();cm.dispose();} };
}
// View-scale interpolation in actual displayed SI ratio, not flight physics.
export function frameKnownRegion(view,m,camera,elapsed){
 const s=m.planetExpedition,q=s?.survey?.progress||0,region=view.region;if(!region||q<=0)return false;
 const t=Math.max(0,Math.min(1,q)),ease=t*t*(3-2*t),R=view.displayRadius;
 // Begin with a physically colocated globe view. Approach the selected radial
 // direction and zoom exponentially toward a regional preview altitude.
 const start=new T.Vector3(Math.sin(s.lookYaw)*Math.cos(s.lookPitch),Math.sin(s.lookPitch)+.055,Math.cos(s.lookYaw)*Math.cos(s.lookPitch)).normalize();
 const site=region.normal.clone(),direction=start.clone().lerp(site,ease).normalize();if(direction.lengthSq()<.01)direction.copy(site);
 const ratio=Math.max(1,1/Math.max(.25,camera.aspect||1)),far=R*3*ratio;
 const nearClearance=(region.site.extentM*.47)/DISPLAY_METRES;
 const dist=R+(far-R)*Math.pow((nearClearance*Math.max(1,ratio*.6))/(far-R),ease);
 // At close range, target the regional site; offset slightly south to give
 // terrain relief a readable oblique angle, not a simulated vehicle pose.
 const oblique=Math.pow(ease,3)*region.site.extentM*.26/DISPLAY_METRES;
 camera.position.copy(direction).multiplyScalar(dist).addScaledVector(region.north,-oblique);
 const target=region.center.clone().multiplyScalar(Math.max(0,(ease-.28)/.72));camera.up.copy(ease>.85?region.north:new T.Vector3(0,1,0).lerp(region.north,ease).normalize());
 camera.lookAt(target);camera.near=Math.max(.0005,(dist-R)*.015);camera.far=240;camera.fov=54;
 view.holder.visible=true;view.holder.scale.setScalar(1);
 region.mesh.visible=ease>.76;
 // Regional patch takes over only when the camera is close enough that it
 // covers the viewport, avoiding coarse spheres obscuring true relief.
 if(view.globe)view.globe.visible=ease<.975;
 if(view.atmosphere)view.atmosphere.visible=ease<.87;
 // Atmosphere presentation is a restrained, artistic background only. Moon
 // stays black; no haze/air/wind. Mars fades from black to muted dusty tones.
 const localSun=region.normal.clone().multiplyScalar(.34).addScaledVector(region.east,.84).addScaledVector(region.north,.27).normalize();
 view.scene.userData.sunDirection=localSun;if(view.sun)view.sun.position.copy(localSun).multiplyScalar(70);view.scene.userData.sky.direction.copy(localSun);
 const atmo=region.sky.isMars?Math.max(0,(ease-.88)/.12):0,black=new T.Color(0x010203);
 const zenith=black.clone().lerp(new T.Color(0x765748),atmo),horizon=black.clone().lerp(new T.Color(0xa57b5c),atmo),ground=black.clone().lerp(new T.Color(0x675244),atmo);
 view.scene.background=zenith;Object.assign(view.scene.userData.sky,{zenith,horizon,ground});
 if(view.stars)view.stars.visible=ease<.8;
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);view.scene.updateMatrixWorld(true);
 return true;
}
