import {tritonSourceToGame,tritonOrientationEpochValid} from './triton-orbit-orientation-v266.mjs';
import {tritonVoyagerVisualStatus,tritonVoyagerTier,acquireTritonVoyagerMap,loadTritonVoyagerTexture} from './triton-voyager-render-v265.mjs';
import {TITAN_HAZE_VISUAL,TITAN_DISK_LINEAR,TITAN_LIMB_LINEAR,titanHazeMix,titanHazeSourceStatus} from './titan-visible-haze-v264.mjs';
import {plutoMvicVisualStatus} from './pluto-mvic-render-v203.mjs';
import {MARS_MDIM,marsVisualRotation,applyMdimFallbackUV} from './mars-mdim-render-v198.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {BODIES,positionKm} from './cosmos-data-v160.mjs';
import {acquireEnceladusOuterMap,enceladusOuterVisualStatus,shouldLoadEnceladusOuter} from './enceladus-orbital-v186.mjs';
import {acquireGanymedeOuterMap,ganymedeOuterVisualStatus,shouldLoadGanymedeOuter} from './ganymede-orbital-v189.mjs';
import {acquireCallistoOuterMap,callistoOuterVisualStatus,shouldLoadCallistoOuter} from './callisto-orbital-v262.mjs';
import {callistoSourceToGame,callistoOrientationEpochValid} from './callisto-orbit-orientation-v262.mjs';
import {acquireIoOuterMap,ioOuterVisualStatus,shouldLoadIoOuter} from './io-orbital-v261.mjs';
import {ioSourceToGame,ioOrientationEpochValid} from './io-orbit-orientation-v261.mjs';
import {acquireEuropaOuterMap,europaOuterVisualStatus,shouldLoadEuropaOuter} from './europa-orbital-v216.mjs';
import {updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {PHOBOS_OUTER,phobosShapeEpochValid,phobosOuterStatus,loadPhobosOuterShape,framePhobosOuterShape,phobosGeometryBytes} from './phobos-outer-shape-v258.mjs';
import {DEIMOS_OUTER,deimosShapeEpochValid,deimosOuterStatus,loadDeimosOuterShape,frameDeimosOuterShape,deimosGeometryBytes} from './deimos-outer-shape-v259.mjs';

// Camera-independent astronomy. Positions use the game's heliocentric J2000
// ecliptic X,Z,-Y frame, kilometres. A station can rotate freely without
// changing its observer position or the directions of the celestial bodies.
const DEG=Math.PI/180, TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const SPACE_BODY_IDS=Object.freeze(['sol','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','pluto']);
// Selected published stellar-radius solution, not a resolved surface or a
// replacement for the existing fictional game clearance radius.
export const ROSS128_VISUAL=Object.freeze({radiusKm:.1967*695700,radiusUncertaintyKm:.0077*695700,temperatureK:3192,source:'https://exoplanetarchive.ipac.caltech.edu/overview/Ross%20128%20b',label:'Ross 128 · Bonfils et al. (2018) NASA Exoplanet Archive radius 0.1967 ± 0.0077 solar, 3192 ± 60 K; representative emissive colour only, no resolved surface image.'});
const byId=new Map(BODIES.map(b=>[b.id,b]));
// NASA NSSDC planet fact sheets, equatorial/polar reference radii in km
// (giants at 1 bar). The catalogue retains volumetric mean radius for its
// existing flight model; visual reference axes are not that mean.
export const VISUAL_PLANET_AXES_KM=Object.freeze({mercury:[2440.53,2438.3],moon:[1738.1,1736.0],earth:[6378.137,6356.752],mars:[3396.19,3376.2],jupiter:[71492,66854],saturn:[60268,54364],uranus:[25559,24973],neptune:[24764,24341]});
const visualAxes=body=>body.id==='ross128'?[ROSS128_VISUAL.radiusKm,ROSS128_VISUAL.radiusKm]:VISUAL_PLANET_AXES_KM[body.id]||[body.radiusKm,body.radiusKm];
const oblate=Object.fromEntries(Object.entries(VISUAL_PLANET_AXES_KM).map(([id,[a,b]])=>[id,b/a]));
const defaultMaps={
 sol:'astronomy/sun-v164.webp',mercury:'astronomy/2k_mercury.jpg',
 venus:'astronomy/2k_venus_atmosphere.jpg',moon:'planets/Moon-high.webp',
 mars:'mars-globe/Mars-optical-high.webp',jupiter:'astronomy/jupiter.webp',
 saturn:'astronomy/2k_saturn.jpg',uranus:'astronomy/2k_uranus.jpg',neptune:'astronomy/2k_neptune.jpg'
};
// Ring silhouettes are representative annuli, not particle-by-particle maps.
// Radii are the existing cosmos model's planet-radius multiples.
const rings={
 saturn:[[1.28,1.58,.28],[1.59,2.02,.93],[2.1,2.28,.61],[2.29,2.35,.49],[2.40,2.407,.4]],
 uranus:[[1.64,1.65,.28],[1.78,1.79,.34],[1.87,1.88,.26],[2,2.016,.5]],
 jupiter:[[1.75,1.84,.055]],neptune:[[2.15,2.17,.11],[2.55,2.57,.14]]
};
export function planetRingRows(profile){const radius=profile.equatorialRadiusKm||profile.radiusKm,rows=[];for(const b of profile.rings?.bands||[]){let spans=[[b.innerRadiusKm,b.outerRadiusKm]];for(const gap of profile.rings?.gaps||[])spans=spans.flatMap(([lo,hi])=>gap.outerRadiusKm<=lo||gap.innerRadiusKm>=hi?[[lo,hi]]:[[lo,Math.max(lo,gap.innerRadiusKm)],[Math.min(hi,gap.outerRadiusKm),hi]].filter(([a,z])=>z>a));for(const [lo,hi]of spans)rows.push([lo/radius,hi/radius,profile.ringTextureUrl?1:profile.id==='jupiter'&&Number.isFinite(b.displayAlpha)?Math.max(0,Math.min(.018,b.displayAlpha)):1-Math.exp(-(b.normalOpticalDepth||0))]);}return rows.slice(0,32);}

export const SPACE_VIEW_SOURCES=Object.freeze({
 positions:'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
 stars:'https://github.com/astronexus/HYG-Database/tree/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg',
 exposure:'https://science.nasa.gov/blogs/earth-matters/2011/09/28/where-are-the-stars/',
 vacuum:'https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_star.html',
 limits:'Approximate Keplerian ephemeris; fixed J2000 star directions; no stellar proper motion, light-time or aberration. Surface rotation phase is illustrative. Weather imagery is not live.'
});

// ICRS/equatorial (x,y,z) -> ecliptic (x,z,-y). The additional obliquity
// rotation is essential: the existing ground-sky equatorial frame is not
// the solar-navigation frame.
export function eclipticCatalogueOrientation(){
 return new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2-23.43928*DEG);
}

export function spaceBodySample(id,observerKm,unixMs=Date.now(),lookup=positionKm){
 const body=byId.get(id);
 if(!body||!Array.isArray(observerKm)||observerKm.length!==3||!observerKm.every(Number.isFinite)||!Number.isFinite(unixMs))throw new RangeError('Invalid space observer, body or epoch');
 const position=lookup(id,unixMs),delta=position.map((x,i)=>x-observerKm[i]),rangeKm=Math.hypot(...delta);
 const displayRadiusKm=body.id==='ross128'?ROSS128_VISUAL.radiusKm:body.radiusKm;
 const inside=rangeKm<=displayRadiusKm;
 const direction=rangeKm?delta.map(x=>x/rangeKm):[0,0,0];
 const sun=lookup('sol',unixMs),light=sun.map((x,i)=>x-position[i]),lightLength=Math.hypot(...light);
 const toSun=lightLength?light.map(x=>x/lightLength):[0,1,0];
 const phaseCos=inside?0:clamp(-direction.reduce((sum,x,i)=>sum+x*toSun[i],0),-1,1);
 return {id,body,position,rangeKm,altitudeKm:rangeKm-displayRadiusKm,direction,toSun,inside,
  angularRadiusRad:inside?Math.PI/2:Math.asin(displayRadiusKm/rangeKm),illuminatedFraction:body.star?1:(1+phaseCos)/2};
}

// Conservative projected bounds of a sphere in camera coordinates. Returns
// null behind/outside the viewport. Ring bounds use their outermost radius.
export function spaceDiskBounds(directionCamera,radiusRatio,projection){
 const {x,y,z}=directionCamera,depth=-z,r=radiusRatio;
 if(!(r>0)||depth < -r)return null;
 if(depth<=r+1e-8)return [-1,-1,1,1];
 const bounds=v=>{
  const d=depth*depth-r*r,root=r*Math.sqrt(Math.max(0,v*v+depth*depth-r*r));
  return [(v*depth-root)/d,(v*depth+root)/d];
 };
 const bx=bounds(x),by=bounds(y),px=projection.elements[0],py=projection.elements[5];
 const a=[Math.max(-1,bx[0]*px),Math.max(-1,by[0]*py),Math.min(1,bx[1]*px),Math.min(1,by[1]*py)];
 return a[0]>=a[2]||a[1]>=a[3]?null:a;
}


// Software rasterization samples pixel centres. A conservative physical
// disk/ring rectangle missing every sample centre cannot contribute a
// fragment at the current backing resolution. Keep a quarter-pixel guard
// for boundary roundoff and prefetch near the next sample. Unknown/invalid
// geometry or dimensions fail open; normal GPU/selected/nearby paths stay.
export function rasterContactMayCoverPixel(bounds,viewport){
 const W=viewport?.width,H=viewport?.height;
 if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||!Number.isInteger(W)||!Number.isInteger(H)||W<=0||H<=0)return true;
 const [l,b,r,t]=bounds;if(l>r||b>t||l < -1.00001||r>1.00001||b < -1.00001||t>1.00001)return true;
 const guard=.25,x0=(l+1)*W*.5,x1=(r+1)*W*.5,y0=(1-t)*H*.5,y1=(1-b)*H*.5;
 return Math.max(0,Math.ceil(x0-.5-guard))<=Math.min(W-1,Math.floor(x1-.5+guard))&&
  Math.max(0,Math.ceil(y0-.5-guard))<=Math.min(H-1,Math.floor(y1-.5+guard));
}

const vertexShader=`
 uniform vec4 uRect;
 varying vec2 vScreen;
 void main(){
  vScreen=mix(uRect.xy,uRect.zw,uv);
  // An astronomical background always tests behind metre-scale station
  // geometry. Its true angular size is evaluated by the fragment rays.
  gl_Position=vec4(vScreen,0.9999999,1.0);
 }
`;
const fragmentShader=`
 precision highp float;
 varying vec2 vScreen;
 uniform mat4 uInverseProjection;
 uniform mat3 uCameraRotation;
 uniform mat3 uBodyFromScene;
 uniform vec3 uCentre,uSun,uColour,uRadii,uRingColour,uTitanLimbColour;
 uniform float uTitanHaze;
 uniform sampler2D uMap,uCloudMap;
 uniform float uHasMap,uHasClouds,uCloudOpacity,uCloudPhase,uStar,uRingCount,uOffset,uCassiniSourceUV,uMarsMdimSourceUV;
 uniform vec4 uRingBands[32];
 uniform sampler2D uRingMap;
 uniform float uHasRingMap;
 uniform vec2 uRingRange;
 const float TAU=6.283185307179586;
 float hitEllipsoid(vec3 origin,vec3 ray,vec3 radii){
  vec3 o=origin/radii,d=ray/radii;
  float a=dot(d,d),b=dot(o,d);
  vec3 closest=o-d*(b/a);
  float inside=1.0-dot(closest,closest);
  if(inside<0.0)return -1.0;
  float t=-b/a-sqrt(inside/a);
  return t>0.0?t:-1.0;
 }
 vec2 sphereUV(vec3 n){
  return vec2(fract(atan(n.z,-n.x)/TAU+uOffset),acos(clamp(n.y,-1.0,1.0))/3.141592653589793);
 }
 void main(){
  vec4 point=uInverseProjection*vec4(vScreen,1.0,1.0);
  vec3 ray=uBodyFromScene*normalize(uCameraRotation*normalize(point.xyz/point.w));
  vec3 center=uBodyFromScene*uCentre;
  float t=hitEllipsoid(-center,ray,uRadii);
  vec4 colour=vec4(0.0);
  if(t>0.0){
   vec3 p=ray*t-center;
   vec3 normal=normalize(p/(uRadii*uRadii));
   vec3 unit=normalize(p/uRadii);
   vec2 uv=sphereUV(unit);
   if(uCassiniSourceUV>.5){vec3 c=normalize(p);uv=vec2(fract(atan(c.z,c.x)/TAU+uOffset),acos(clamp(c.y,-1.0,1.0))/3.141592653589793);}
   if(uMarsMdimSourceUV>.5){vec3 c=normalize(p);uv=vec2(fract(atan(c.x,c.z)/TAU+.5),acos(clamp(c.y,-1.0,1.0))/3.141592653589793);}
   // Most supplied maps follow north-at-top equirectangular convention.
   uv.y=1.0-uv.y;
   vec3 surface=uHasMap>.5?texture2D(uMap,uv).rgb:uColour;
   if(uTitanHaze>.5&&uHasMap<.5){float muView=clamp(dot(normal,-ray),0.0,1.0);float radial=sqrt(max(0.0,1.0-muView*muView));surface=mix(surface,uTitanLimbColour,smoothstep(.55,.90,radial));}
   if(uHasClouds>.5){
    vec4 cloud=texture2D(uCloudMap,vec2(fract(uv.x+uCloudPhase),uv.y));
    surface=mix(surface,cloud.rgb,cloud.a*uCloudOpacity);
   }
   float mu=max(0.0,dot(normal,uSun));
   float brightness=uStar>.5?(.69+.31*max(0.0,dot(normal,-ray))):(.004+1.22*mu);
   colour=vec4(surface*brightness,1.0);
  }
  if(uRingCount>.5&&abs(ray.y)>0.0000001){
   float rt=center.y/ray.y;
   if(rt>0.0&&(t<0.0||rt<t)){
    vec3 rp=ray*rt-center;
    float r=length(rp.xz)/uRadii.x;
    float alpha=0.0;
    for(int i=0;i<32;i++){
     vec4 band=uRingBands[i];
     if(float(i)<uRingCount&&r>=band.x&&r<=band.y)alpha=band.z;
    }
    if(alpha>0.0){
     vec4 ringTex=uHasRingMap>.5?texture2D(uRingMap,vec2(clamp((r-uRingRange.x)/(uRingRange.y-uRingRange.x),.0002,.9998),.5)):vec4(uRingColour,1.0);
     alpha*=ringTex.a;
     float light=.11+.89*abs(uSun.y);
     if(hitEllipsoid(rp,uSun,uRadii)>0.0)light=.025;
     vec3 rc=ringTex.rgb*light;
     float a=alpha+colour.a*(1.0-alpha);
     colour=vec4((rc*alpha+colour.rgb*colour.a*(1.0-alpha))/max(a,.00001),a);
    }
   }
  }
  if(colour.a<.002)discard;
  gl_FragColor=colour;
  #include <colorspace_fragment>
 }
`;

/**
 * Attach the sky to an existing scene. update() never writes camera pose,
 * FOV, controls, flight position or time. `orientation` is a Quaternion
 * mapping game ecliptic vectors into this scene's coordinates (identity for
 * an inertial scene; inverse station attitude for a ship-local scene).
 *
 * setPlanetAssets({earth:{map:'URL',cloudMap:'URL',cloudOpacity:.6}})
 * accepts extracted/uploaded equirectangular maps or Three Texture objects.
 * GLB geometry is handled by the planet/station asset modules, not this sky.
 */
export function createSpaceView({scene,camera,mobile=false,software=false,bodyIds=SPACE_BODY_IDS,lookup=positionKm,fetchImpl=globalThis.fetch,loadDefaults=true,streamingAssets=false,textureLoader=null,enceladusTextureLoader=null,ganymedeTextureLoader=null,europaTextureLoader=null,ioTextureLoader=null,callistoTextureLoader=null}={}){
 if(!scene?.isScene||!camera?.isCamera)throw new TypeError('Space view needs a Three scene and camera');
 const previous={background:scene.background,fog:scene.fog};
 const background=new T.Color(0x000000);scene.background=background;scene.fog=null;
 const geometry=new T.PlaneGeometry(2,2),group=new T.Group();
 group.name='X HORIZON / physical celestial directions';scene.add(group);
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
 const records=new Map(),textureCache=new Map(),ownedTextures=new Set([white]),sharedTritonLeases=new Map();
 let disposed=false,lastSamples=[],lastError=null;
 const loader=textureLoader||(typeof document==='undefined'?null:new T.TextureLoader());
 const streamJobs=new Set();let requests=0,evictions=0,lastDemandMs=0;const STREAM_GRACE_MS=20000,STREAM_CONCURRENT=2;
 const vector=new T.Vector3(),cameraQ=new T.Quaternion(),cameraInverse=new T.Quaternion(),basisQ=new T.Quaternion();
 const bodyQ=new T.Quaternion(),spinQ=new T.Quaternion(),inverseBodyQ=new T.Quaternion(),matrix=new T.Matrix4();
 const localY=new T.Vector3(0,1,0),localZ=new T.Vector3(0,0,1);
 const starFrame=eclipticCatalogueOrientation();
 for(const id of bodyIds){
  const body=byId.get(id);if(!body||body.region)continue;
  const bands=(rings[id]||[]).map(([a,b,c])=>new T.Vector4(a,b,c,0));
  const count=bands.length;while(bands.length<32)bands.push(new T.Vector4());
  const uniforms={uRect:{value:new T.Vector4(-1,-1,1,1)},uInverseProjection:{value:new T.Matrix4()},uCameraRotation:{value:new T.Matrix3()},
   uBodyFromScene:{value:new T.Matrix3()},uCentre:{value:new T.Vector3()},uSun:{value:new T.Vector3()},uRadii:{value:new T.Vector3()},
   uColour:{value:id==='titan'?new T.Color(...TITAN_DISK_LINEAR):new T.Color(body.color||0xb6aca1)},uTitanHaze:{value:id==='titan'?1:0},uTitanLimbColour:{value:id==='titan'?new T.Color(...TITAN_LIMB_LINEAR):new T.Color(0)},uMap:{value:white},uCloudMap:{value:white},uHasMap:{value:0},uHasClouds:{value:0},
   uCloudOpacity:{value:.6},uCloudPhase:{value:0},uOffset:{value:0},uCassiniSourceUV:{value:0},uMarsMdimSourceUV:{value:0},uStar:{value:body.star?1:0},
   uRingCount:{value:count},uRingBands:{value:bands},uRingColour:{value:new T.Color(id==='saturn'?0xd8c7a8:0x302c28)},uRingMap:{value:white},uHasRingMap:{value:0},uRingRange:{value:new T.Vector2(1,3)}};
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:false});
  const mesh=new T.Mesh(geometry,material);mesh.name=body.name+' / real angular disk';mesh.frustumCulled=false;mesh.visible=false;group.add(mesh);
  let fallback=null;
  if(software){
   // Existing CPU rasterizer deliberately skips shader materials. Keep an
   // actual low-poly globe with catalogue texture and solar-phase vertex
   // colours there; no invented replacement background or enlarged planet.
   const geo=cpuGlobeGeometry(24,16);
   const globe=new T.Mesh(geo,new T.MeshBasicMaterial({color:id==='titan'?0xffffff:body.color||0xb6aca1,vertexColors:true}));
   fallback=new T.Group();fallback.name=body.name+' / CPU orbital view';fallback.add(globe);fallback.userData.globe=globe;
   for(const [a,b,opacity] of rings[id]||[]){
    const ring=new T.Mesh(new T.RingGeometry(a,b,48),new T.MeshBasicMaterial({color:id==='saturn'?0xd8c7a8:0x89919b,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;fallback.add(ring);
   }
   fallback.visible=false;group.add(fallback);
  }
  records.set(id,{body,mesh,uniforms,fallback,assetVersion:0,cloudWindMps:0,source:null,error:null,enceladusState:id==='enceladus'?'unrequested':null,enceladusLease:null,enceladusRetryAt:0,ganymedeState:id==='ganymede'?'unrequested':null,ganymedeLease:null,ganymedeRetryAt:0,europaState:id==='europa'?'unrequested':null,europaLease:null,europaRetryAt:0,...(id==='io'?{ioState:'unrequested',ioLease:null,ioEpoch:null,ioActive:false,ioLastNeeded:0,ioRetryAt:0}:null),...(id==='callisto'?{callistoState:'unrequested',callistoLease:null,callistoEpoch:null,callistoActive:false,callistoLastNeeded:0,callistoRetryAt:0}:null),...(id==='phobos'?{phobosState:'unrequested',phobosLoad:null,phobosShape:null,phobosEpoch:null,phobosMode:'sphere',phobosReason:'historical source epoch not set',phobosLastNeeded:0,phobosRetryAt:0}:null),...(id==='deimos'?{deimosState:'unrequested',deimosLoad:null,deimosShape:null,deimosEpoch:null,deimosMode:'sphere',deimosReason:'historical source epoch not set',deimosLastNeeded:0,deimosRetryAt:0}:null)});
 }
 function loadTexture(value){
  if(value?.isTexture)return Promise.resolve(value);
  if(typeof value!=='string'||!loader)return Promise.reject(new TypeError('Expected a texture URL or Three texture'));
  if(textureCache.has(value))return textureCache.get(value);
  const tritonTier=tritonVoyagerTier(value);
  if(tritonTier){
   const lease=acquireTritonVoyagerMap(tritonTier==='low',{textureLoader:url=>loadTritonVoyagerTexture(loader,url)});
   if(lease.started)requests++;sharedTritonLeases.set(value,lease);
   const p=lease.promise.then(texture=>{if(disposed||textureCache.get(value)!==p)throw Error('Triton source view retired');return texture;}).catch(error=>{
    if(textureCache.get(value)===p){textureCache.delete(value);sharedTritonLeases.delete(value);lease.release();}throw error;
   });textureCache.set(value,p);return p;
  }
  requests++;const p=new Promise((resolve,reject)=>{
   const texture=loader.load(value,()=>{
    if(disposed){texture.dispose();reject(new Error('Space view disposed'));return;}
    texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.anisotropy=mobile?1:4;ownedTextures.add(texture);resolve(texture);
   },undefined,()=>{texture.dispose();if(textureCache.get(value)===p)textureCache.delete(value);reject(new Error('Planet map unavailable: '+value));});
  });textureCache.set(value,p);return p;
 }
 // Existing source-backed Mars only: refine when the true angular disk is
 // large enough that coarse CPU facets stretch the registered optical map.
 // One mesh/material/texture; no change to radius, position, camera or GPU.
 function cpuGlobeGeometry(w,h){const g=new T.SphereGeometry(1,w,h);g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));return g;}
 function updateMarsCpuLOD(r,ratio){
  const globe=r.fallback?.userData.globe;if(!globe||r.body.id!=='mars')return;
  const ready=r.uniforms.uMarsMdimSourceUV.value===1&&r.uniforms.uHasMap.value===1,fine=!!r.marsFineGeometry&&globe.geometry===r.marsFineGeometry;
  const wants=ready&&ratio>=(fine?.38:.45);if(wants===fine)return;
  if(wants){r.marsCoarseGeometry??=globe.geometry;r.marsFineGeometry??=cpuGlobeGeometry(48,32);globe.geometry=r.marsFineGeometry;}
  else if(r.marsCoarseGeometry)globe.geometry=r.marsCoarseGeometry;
  applyMdimFallbackUV(globe,ready);
 }
 function releaseMarsCpuLOD(r){
  const globe=r.fallback?.userData.globe;if(!r.marsFineGeometry)return;
  if(globe&&r.marsCoarseGeometry)globe.geometry=r.marsCoarseGeometry;
  r.marsFineGeometry.dispose();r.marsFineGeometry=null;r.marsCoarseGeometry=null;
 }
 // The opt-in Sun lens can resolve a large disk even at a tiny physical
 // radius/range. Refine its existing source sphere only in this stationary
 // camera mode and only when the actual backing raster can show the limb.
 // Normal flight, all other body UVs/rings, and the analytic GPU stay exact.
 function updateSunCpuLOD(r,bounds,viewport,optical){
  const globe=r.fallback?.userData.globe;if(!globe||r.body.id!=='sol')return;
  const fine=!!r.sunFineGeometry&&globe.geometry===r.sunFineGeometry;
  const W=viewport?.width,H=viewport?.height;
  const span=bounds&&Number.isInteger(W)&&W>0&&Number.isInteger(H)&&H>0?Math.min((bounds[2]-bounds[0])*W*.5,(bounds[3]-bounds[1])*H*.5):0;
  const wants=!!(optical&&globe.material.map&&span>=(fine?64:80));
  if(wants===fine)return;
  if(wants){r.sunCoarseGeometry??=globe.geometry;r.sunFineGeometry??=cpuGlobeGeometry(48,32);globe.geometry=r.sunFineGeometry;}
  else if(r.sunCoarseGeometry)globe.geometry=r.sunCoarseGeometry;
 }
 function releaseSunCpuLOD(r){
  if(!r.sunFineGeometry)return;
  r.fallback.userData.globe.geometry=r.sunCoarseGeometry;
  r.sunFineGeometry.dispose();r.sunFineGeometry=null;r.sunCoarseGeometry=null;
 }
 function applyCassiniFallbackUV(r,active){
  const globe=r.fallback?.userData.globe,uv=globe?.geometry.attributes.uv,pos=globe?.geometry.attributes.position;if(!uv||!pos)return;
  const base=globe.userData.cassiniBaseUV??=(Float32Array.from(uv.array));
  if(globe.userData.cassiniSourceUV===active)return;globe.userData.cassiniSourceUV=active;
  for(let i=0;i<uv.count;i++)if(active){const lat=Math.atan2(pos.getY(i)*(oblate.jupiter||1),Math.hypot(pos.getX(i),pos.getZ(i)));uv.setXY(i,.5-base[i*2],.5+lat/Math.PI);}else uv.setXY(i,base[i*2],base[i*2+1]);uv.needsUpdate=true;
 }
 // The current CPU fallback used flat-colour annuli even when the GPU
 // consumed the radial texture. Use the same global radius UV range and
 // source alpha; preserve all geometry, current body position and scale.
 function applySaturnFallbackRings(r,texture){if(!r.fallback||!r.ringRows?.length)return;
  const range=r.uniforms.uRingRange.value;
  for(const ring of r.fallback.children){if(ring===r.fallback.userData.globe)continue;
   const mat=ring.material,pos=ring.geometry.attributes.position,uv=ring.geometry.attributes.uv;
   if(!texture){mat.map=null;mat.color.set(0xd8c7a8);mat.opacity=.65;mat.needsUpdate=true;continue;}
   for(let i=0;i<pos.count;i++)uv.setXY(i,clamp((Math.hypot(pos.getX(i),pos.getY(i))-range.x)/(range.y-range.x),0,1),.5);
   uv.needsUpdate=true;mat.map=texture;mat.color.set(0xffffff);mat.opacity=1;mat.transparent=true;mat.depthWrite=false;mat.needsUpdate=true;
  }
 }
 // Only station uses streamed textures; the public eager setPlanetAssets
 // contract stays intact for existing analysis/tests and non-station scenes.
 const textureFields=[['map','uMap','uHasMap'],['cloudMap','uCloudMap','uHasClouds'],['ringMap','uRingMap','uHasRingMap']];
 function textureJobs(id,r,spec,version){
  const jobs=[];
   for(const [key,uniform,enabled] of textureFields){
    if(spec[key]===null){r.uniforms[enabled].value=0;if(id==='earth'&&key==='cloudMap'&&r.fallback)delete r.fallback.userData.globe.material.userData.earthOrbitalCloud;if(id==='mars'&&key==='map'){r.uniforms.uMarsMdimSourceUV.value=0;releaseMarsCpuLOD(r);applyMdimFallbackUV(r.fallback?.userData.globe,false);}if(id==='saturn'&&key==='ringMap')applySaturnFallbackRings(r,null);if(id==='jupiter'&&key==='map'){r.uniforms.uCassiniSourceUV.value=0;applyCassiniFallbackUV(r,false);}continue;}
    if(!spec[key])continue;
    jobs.push(loadTexture(spec[key]).then(texture=>{
     if(disposed||r.assetVersion!==version)return false;
     if(id==='triton'&&key==='map'&&spec.tritonVoyagerSource){
      const [W,H]=spec.tritonVoyagerSize||[];if(!texture.image||texture.image.width!==W||texture.image.height!==H){releaseURL(spec[key],r);throw Error('Triton Voyager source map dimensions mismatch');}
      texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
     }
     if(id==='pluto'&&key==='map'&&spec.plutoMvicSource){
      const [W,H]=spec.plutoMvicSize||[];if(!texture.image||texture.image.width!==W||texture.image.height!==H){releaseURL(spec[key],r);throw Error('Pluto MVIC source map dimensions mismatch');}
      texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
     }
     r.uniforms[uniform].value=texture;r.uniforms[enabled].value=1;if(!streamingAssets)r.error=null;
     // Existing supplied white-RGB/alpha Earth cloud composite. CPU had
     // loaded this same layer and animated phase but never drawn it.
     if(id==='earth'&&key==='cloudMap'&&r.fallback){
      const m=r.fallback.userData.globe.material;if(typeof spec[key]==='string'&&new URL(spec[key],import.meta.url).pathname.endsWith('/planetary/earth/earth-clouds.png')&&typeof spec.map==='string'&&new URL(spec.map,import.meta.url).pathname.endsWith('/planetary/earth/earth-color.jpg'))m.userData.earthOrbitalCloud={map:texture,opacity:r.uniforms.uCloudOpacity.value,phase:r.uniforms.uCloudPhase.value};else delete m.userData.earthOrbitalCloud;
     }
     if(id==='saturn'&&key==='ringMap'&&spec.profile?.rings?.historicalRadialSource==='PIA11142'){texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;applySaturnFallbackRings(r,texture);}
     if(id==='jupiter'&&key==='map'){const cassini=typeof spec[key]==='string'&&new URL(spec[key],import.meta.url).pathname.endsWith('/jupiter-cassini-pia07782.webp');r.uniforms.uCassiniSourceUV.value=cassini?1:0;applyCassiniFallbackUV(r,cassini);}
     if(id==='mars'&&key==='map'){
      const mdim=spec.marsMdimSource===true;r.uniforms.uMarsMdimSourceUV.value=mdim?1:0;if(!mdim)releaseMarsCpuLOD(r);
      if(mdim)texture.userData.orbitalBilinear=true;
      applyMdimFallbackUV(r.fallback?.userData.globe,mdim);
     }
     if(key==='map'&&r.fallback){const mat=r.fallback.userData.globe.material;mat.map=texture;mat.color.set(0xffffff);mat.needsUpdate=true;}
     return streamingAssets?true:undefined;
    }).catch(error=>{if(!disposed&&r.assetVersion===version){r.error=error.message;lastError=error.message;}return streamingAssets?false:null;}));
   }

  return jobs;
 }
 function textureUrls(spec){return new Set(textureFields.map(([key])=>spec?.[key]).filter(x=>typeof x==='string'));}
 function releaseURL(url,excluding){
  // A source URL may be shared by map layers or records; dispose only the
  // exact promise's texture when no currently loading/resident record uses it.
  for(const r of records.values())if(r!==excluding&&(r.streamState==='loading'||r.streamState==='ready'||r.streamState==='retry')&&textureUrls(r.streamSpec).has(url))return;
  const promise=textureCache.get(url);if(!promise)return;
  textureCache.delete(url);const shared=sharedTritonLeases.get(url);if(shared){sharedTritonLeases.delete(url);shared.release();return;}
  promise.then(tex=>{if(ownedTextures.delete(tex))tex.dispose();}).catch(()=>{});
 }
 function clearTextureLayers(id,r){
  for(const [key,uniform,enabled]of textureFields){r.uniforms[uniform].value=white;r.uniforms[enabled].value=0;
   if(id==='earth'&&key==='cloudMap'&&r.fallback)delete r.fallback.userData.globe.material.userData.earthOrbitalCloud;
   if(key==='map'&&r.fallback){const mat=r.fallback.userData.globe.material;mat.map=null;mat.color.set(id==='titan'?0xffffff:r.body.color||0xb6aca1);mat.needsUpdate=true;}
   if(id==='mars'&&key==='map'){r.uniforms.uMarsMdimSourceUV.value=0;releaseMarsCpuLOD(r);applyMdimFallbackUV(r.fallback?.userData.globe,false);}
   if(id==='saturn'&&key==='ringMap')applySaturnFallbackRings(r,null);
   if(id==='jupiter'&&key==='map'){r.uniforms.uCassiniSourceUV.value=0;applyCassiniFallbackUV(r,false);}
  }
 }
 function retireStream(id,r){
  if(r.streamState!=='loading'&&r.streamState!=='ready'&&r.streamState!=='retry')return false;
  ++r.assetVersion;r.streamState='registered';clearTextureLayers(id,r);for(const url of textureUrls(r.streamSpec))releaseURL(url,r);evictions++;return true;
 }
 function startStream(id,r,now){
  if(!loader||!r.streamSpec||r.streamState==='loading'||r.streamState==='ready'||now<(r.streamRetryAt||0)||streamJobs.size>=STREAM_CONCURRENT)return;
  const version=r.assetVersion,spec=r.streamSpec;r.streamState='loading';r.error=null;
  const pending=Promise.all(textureJobs(id,r,spec,version)).then(results=>{
   if(disposed||r.assetVersion!==version)return;
   // Failed source loads are explicitly retried while needed, not marked
   // permanently generic. Successful parts retain their authentic source.
   if(results.some(ok=>ok!==true)){r.streamState='retry';r.streamRetryAt=Math.max(lastDemandMs,now)+15000;}
   else {r.streamState='ready';r.error=null;}
  }).finally(()=>streamJobs.delete(pending));
  streamJobs.add(pending);
 }
 function setPlanetAssets(assets={}){
  if(disposed)return Promise.resolve([]);
  const jobs=[];
  for(const [id,specInput] of Object.entries(assets)){
   const r=records.get(id);if(!r)continue;
   const spec=typeof specInput==='string'||specInput?.isTexture?{map:specInput}:specInput||{};
   if(streamingAssets)retireStream(id,r);
   const version=++r.assetVersion;
   if(Number.isFinite(spec.rotationOffsetDeg))r.uniforms.uOffset.value=spec.rotationOffsetDeg/360;
   if(Number.isFinite(spec.cloudOpacity))r.uniforms.uCloudOpacity.value=clamp(spec.cloudOpacity,0,1);
   if(Number.isFinite(spec.cloudWindMps))r.cloudWindMps=spec.cloudWindMps;
   if(spec.source)r.source=spec.source;
   if(spec.profile){const p=spec.profile,rows=planetRingRows(p);r.ringRows=rows;r.uniforms.uRingCount.value=rows.length;for(let i=0;i<32;i++)r.uniforms.uRingBands.value[i].set(...(rows[i]||[0,0,0]),0);if(rows.length)r.uniforms.uRingRange.value.set(Math.min(...rows.map(x=>x[0])),Math.max(...rows.map(x=>x[1])));if(r.fallback){for(const child of [...r.fallback.children])if(child!==r.fallback.userData.globe){child.removeFromParent();child.geometry?.dispose();child.material?.dispose();}for(const [a,b,opacity]of rows){const ring=new T.Mesh(new T.RingGeometry(a,b,64),new T.MeshBasicMaterial({color:id==='saturn'?0xd8c7a8:0x302c28,transparent:true,opacity:Math.min(opacity,id==='saturn'?.65:1),side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;r.fallback.add(ring);}}}

   if(streamingAssets){r.streamSpec=spec;r.streamState='registered';r.streamRetryAt=0;}
   else jobs.push(...textureJobs(id,r,spec,version));
  }
  return Promise.all(jobs);
 }
 function retireSpecialMoon(id,r){
  if(!['enceladus','ganymede','europa','io','callisto'].includes(id))return;
  const key=id+'Lease',lease=r[key];if(!lease)return;
  r[key]=null;lease.release();clearTextureLayers(id,r);r[id+'State']='unrequested';evictions++;
 }
 function retirePhobos(r){
  if(!r?.phobosLoad&&!r?.phobosShape)return;
  r.phobosLoad?.abort();r.phobosLoad=null;r.phobosShape?.dispose();r.phobosShape=null;r.phobosState='unrequested';r.phobosMode='sphere';r.phobosReason='historical shape outside current demand';evictions++;
 }
 function retireDeimos(r){
  if(!r?.deimosLoad&&!r?.deimosShape)return;
  r.deimosLoad?.abort();r.deimosLoad=null;r.deimosShape?.dispose();r.deimosShape=null;r.deimosState='unrequested';r.deimosMode='sphere';r.deimosReason='historical shape outside current demand';evictions++;
 }
 function maintainStream(demand,now){
  if(!streamingAssets)return;
  lastDemandMs=now;
  for(const [id,r]of records){
   if(id==='phobos'&&now-r.phobosLastNeeded>STREAM_GRACE_MS)retirePhobos(r);
   if(id==='deimos'&&now-r.deimosLastNeeded>STREAM_GRACE_MS)retireDeimos(r);
   if(id==='io'&&now-r.ioLastNeeded>STREAM_GRACE_MS)retireSpecialMoon(id,r);
   if(id==='callisto'&&now-r.callistoLastNeeded>STREAM_GRACE_MS)retireSpecialMoon(id,r);
   if(demand.has(id)){r.streamLastNeeded=now;continue;}
   if(now-(r.streamLastNeeded??now)>STREAM_GRACE_MS){retireStream(id,r);retireSpecialMoon(id,r);}
  }
  for(const [id,score]of [...demand].sort((a,b)=>b[1]-a[1])){
   if(streamJobs.size>=STREAM_CONCURRENT)break;
   const r=records.get(id);if(r?.streamSpec)startStream(id,r,now);
  }
 }
 function releaseStreamTextures(){
  if(!streamingAssets)return;
  for(const [id,r]of records){retireStream(id,r);retireSpecialMoon(id,r);if(id==='phobos')retirePhobos(r);if(id==='deimos')retireDeimos(r);}
 }
 function streamInventory(){
  if(disposed)return {resident:[],loading:[],retry:[],requests,evictions,pending:streamJobs.size,decodedBytes:0,ownedTextureCount:0,ownedDecodedBytes:0,ownedPhobosGeometryBytes:0,ownedDeimosGeometryBytes:0,lastDemandMs};
  const resident=[],loading=[],retry=[],textures=new Set(),owned=new Set(ownedTextures);for(const lease of sharedTritonLeases.values())if(lease.texture)owned.add(lease.texture);
  for(const [id,r]of records){if(r.streamState==='ready'||r.enceladusState==='ready'||r.ganymedeState==='ready'||r.europaState==='ready'||r.ioState==='ready'||r.callistoState==='ready'||r.phobosState==='ready'||r.deimosState==='ready')resident.push(id);if(r.streamState==='loading'||r.enceladusState==='loading'||r.ganymedeState==='loading'||r.europaState==='loading'||r.ioState==='loading'||r.callistoState==='loading'||r.phobosState==='loading'||r.deimosState==='loading')loading.push(id);if(r.streamState==='retry')retry.push(id);for(const [,uniform,enabled]of textureFields)if(r.uniforms[enabled].value)textures.add(r.uniforms[uniform].value);}
  return {resident,loading,retry,requests,evictions,pending:streamJobs.size,decodedBytes:[...textures].reduce((n,t)=>n+(t.image?.width||0)*(t.image?.height||0)*4,0),ownedTextureCount:Math.max(0,owned.size-1),ownedDecodedBytes:[...owned].reduce((n,t)=>n+(t===white?0:(t.image?.width||0)*(t.image?.height||0)*4),0),ownedPhobosGeometryBytes:phobosGeometryBytes(records.get('phobos')?.phobosShape),ownedDeimosGeometryBytes:deimosGeometryBytes(records.get('deimos')?.deimosShape),lastDemandMs};
 }
 if(loadDefaults&&loader){
  const defaults=Object.fromEntries(Object.entries(defaultMaps).map(([id,path])=>[id,{map:new URL('../assets/'+path,import.meta.url).href}]));
  setPlanetAssets(defaults);
  import('../assets/cinematics/earth.mjs').then(module=>{if(!disposed&&records.get('earth')?.assetVersion===0)setPlanetAssets({earth:{map:module.default}});}).catch(()=>{});
 }
 // Registered station-stream sources: report only the exact known map
 // bytes that this renderer actually uses. A supplied atlas is not a
 // calibrated NASA observation merely because its planet has fact-sheet refs.
 function outerPlanetVisualSource(id,r){
  const spec=r?.streamSpec;if(!spec)return null;
  const exact=(value,path)=>{try{return typeof value==='string'&&new URL(value,import.meta.url).pathname.endsWith('/assets/planetary/'+path);}catch{return false;}};
  const globe=id==='jupiter'?'jupiter/jupiter-cassini-pia07782.webp':id==='saturn'?'saturn/saturn-clouds-2k.jpg':id==='uranus'?'uranus/uranus-clouds-2k.jpg':id==='neptune'?'neptune/neptune-equirectangular-2k.jpg':null;
  if(!globe||!exact(spec.map,globe))return null;
  const loaded=r.uniforms.uHasMap.value===1;
  if(id==='jupiter'){
   const ready=loaded&&r.uniforms.uCassiniSourceUV.value===1;
   return {label:ready?'NASA/JPL/SSI Cassini PIA07782 · historical Dec 2000 cloud mosaic; not live weather':'Cassini PIA07782 source map not resident yet',ready,source:'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/'};
  }
  if(id==='saturn'){
   const ringKnown=exact(spec.ringMap,'saturn/saturn-rings-cassini-pia11142-radial.png')&&spec.profile?.rings?.historicalRadialSource==='PIA11142',ringReady=ringKnown&&r.uniforms.uHasRingMap.value===1;
   const cloudLabel=loaded?'Supplied Saturn cloud art · author/epoch unverified':'Supplied Saturn cloud art not resident yet';
   const ringLabel=ringReady?'Cassini PIA11142 historical radial ring appearance (not current brightness)':ringKnown?'Cassini PIA11142 ring texture not resident yet':'ring appearance source unverified';
   return {label:cloudLabel+'; '+ringLabel,ready:loaded&&ringReady,...(ringKnown?{source:'https://science.nasa.gov/photojournal/a-full-sweep-of-saturns-rings/'}:{})};
  }
  if(id==='uranus')return {label:loaded?'Supplied Uranus cloud art · author/epoch unverified; reference ring geometry, not live weather':'Supplied Uranus cloud art not resident yet',ready:loaded};
  return {label:loaded?'Supplied Neptune atlas derivative · unregistered art (embedded Nestaeric credit); not measured clouds or live weather':'Supplied Neptune atlas not resident yet',ready:loaded};
 }
 function visualSource(id){const r=records.get(id),outer=outerPlanetVisualSource(id,r);if(outer)return outer;if(id==='phobos')return phobosOuterStatus(r?.phobosState||'absent',r?.phobosMode||'sphere',r?.phobosReason||'not rendered in this saved reference',r?.phobosEpoch??null);if(id==='deimos')return deimosOuterStatus(r?.deimosState||'absent',r?.deimosMode||'sphere',r?.deimosReason||'not rendered in this saved reference',r?.deimosEpoch??null);if(id==='titan')return titanHazeSourceStatus(!!r?.titanVisible);if(id==='ross128'&&r)return {label:ROSS128_VISUAL.label,ready:true,source:ROSS128_VISUAL.source};if(id==='triton'&&r?.streamSpec?.tritonVoyagerSource)return tritonVoyagerVisualStatus(r.streamSpec,r.uniforms.uHasMap.value===1,r.tritonEpoch??null);if(id==='pluto'&&r?.streamSpec?.plutoMvicSource)return plutoMvicVisualStatus(r.streamSpec,r.uniforms.uHasMap.value===1);if(id==='mars'&&r?.streamSpec?.marsMdimSource){const ready=r.uniforms.uMarsMdimSourceUV.value===1&&r.uniforms.uHasMap.value===1,size=r.streamSpec.marsMdimSize?.join('×')||'';return {label:ready?'NASA/USGS MDIM2.1 '+size+' · historical processed optical, planetocentric source map':'NASA/USGS MDIM2.1 source map not resident yet',ready,source:MARS_MDIM.url};}return id==='enceladus'?enceladusOuterVisualStatus(r?.enceladusState||'absent'):id==='ganymede'?ganymedeOuterVisualStatus(r?.ganymedeState||'absent'):id==='europa'?europaOuterVisualStatus(r?.europaState||'absent'):id==='io'?ioOuterVisualStatus(r?.ioState==='ready'&&!r.ioActive?'resident':r?.ioState||'absent',r?.ioEpoch??null):id==='callisto'?callistoOuterVisualStatus(r?.callistoState==='ready'&&!r.callistoActive?'resident':r?.callistoState||'absent',r?.callistoEpoch??null):null;}
 // Report the actual current source layers, not the route target or a
 // request count. A loaded globe and pending clouds/rings are distinct;
 // a reconstruction or unavailable historical shape is not a texture.
 function sourceReadiness(id){
  const r=records.get(id);if(disposed||!r)return null;
  const source=visualSource(id),mapped=r.uniforms.uHasMap.value===1,detail=source?.label;
  if(SPACE_BODY_IDS.includes(id)||r.streamSpec?.map){
   const layers=textureFields.filter(([key,,enabled])=>key!=='map'&&r.streamSpec?.[key]&&r.uniforms[enabled].value!==1).map(([key])=>key==='ringMap'?'ring':'cloud');
   const reason=r.streamState==='retry'?'retry pending':r.streamState==='loading'?'loading':'awaiting source';
   if(mapped&&layers.length)return {state:'partial',text:'Globe texture loaded · '+layers.join(' / ')+' '+reason,detail:detail||'Original supplied globe loaded; additional registered layers are not yet resident. Not live imagery.'};
   if(mapped)return {state:'ready',text:'Source texture loaded · not live imagery',detail:detail||'Original supplied source texture; historical or illustrative, not live imagery.'};
   const state=r.streamState==='retry'?'retry':r.streamState==='loading'?'loading':'waiting';
   return {state,text:(state==='retry'?'Texture unavailable · retry pending':state==='loading'?'Source texture loading':'Awaiting source texture')+' · colour-only disk',detail:detail||'Temporary catalogue colour/phase; no source globe texture applied.'};
  }
  if(mapped)return {state:'ready',text:'Source texture loaded · not live imagery',detail:detail||'Original supplied source texture; not live imagery.'};
  if((id==='phobos'||id==='deimos')&&source?.ready)return {state:'ready',text:'Historical source shape · not live imagery',detail:detail||'Historical source shape.'};
  if(source?.state==='loading')return {state:'loading',text:'Source detail loading · representative disk',detail:detail||'Historical source detail not yet active.'};
  if(source?.state==='unavailable')return {state:'retry',text:'Source detail unavailable · representative disk',detail:detail||'Historical source detail is unavailable.'};
  return {state:'representative',text:'Representative view · not live imagery',detail:detail||'Representative catalogue geometry/colour; no resolved source texture.'};
 }
 function maybeLoadEnceladus(r,bounds,s,selectedBodyId){
  if(r.enceladusLease||(!loader&&!enceladusTextureLoader)||Date.now()<r.enceladusRetryAt||!shouldLoadEnceladusOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='enceladus'}))return;
  const lease=acquireEnceladusOuterMap(software||mobile,enceladusTextureLoader?{textureLoader:enceladusTextureLoader}:undefined);r.enceladusLease=lease;r.enceladusState='loading';
  lease.promise.then(texture=>{
   if(disposed||r.enceladusLease!==lease)return;
   // Unlike Jupiter's alternate Cassini convention this map is north-up,
   // east-increasing, with 0° at texture centre; ordinary sphere UV is exact.
   r.uniforms.uMap.value=texture;r.uniforms.uHasMap.value=1;r.uniforms.uOffset.value=0;r.uniforms.uCassiniSourceUV.value=0;
   if(r.fallback){const m=r.fallback.userData.globe.material;m.map=texture;m.color.set(0xffffff);m.needsUpdate=true;}
   r.enceladusState='ready';
  }).catch(()=>{if(r.enceladusLease===lease){lease.release();r.enceladusLease=null;if(!disposed){r.enceladusState='unavailable';r.enceladusRetryAt=Date.now()+30000;}}});
 }
 function maybeLoadGanymede(r,bounds,s,selectedBodyId){
  if(r.ganymedeLease||(!loader&&!ganymedeTextureLoader)||Date.now()<r.ganymedeRetryAt||!shouldLoadGanymedeOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='ganymede'}))return;
  const lease=acquireGanymedeOuterMap(software||mobile,ganymedeTextureLoader?{textureLoader:ganymedeTextureLoader}:undefined);r.ganymedeLease=lease;r.ganymedeState='loading';
  lease.promise.then(texture=>{
   if(disposed||r.ganymedeLease!==lease)return;
   // The NASA Trek CRS84 mosaic is north-up,
   // east-increasing, with 0° at texture centre; ordinary sphere UV is exact.
   r.uniforms.uMap.value=texture;r.uniforms.uHasMap.value=1;r.uniforms.uOffset.value=0;r.uniforms.uCassiniSourceUV.value=0;
   if(r.fallback){const m=r.fallback.userData.globe.material;m.map=texture;m.color.set(0xffffff);m.needsUpdate=true;}
   r.ganymedeState='ready';
  }).catch(()=>{if(r.ganymedeLease===lease){lease.release();r.ganymedeLease=null;if(!disposed){r.ganymedeState='unavailable';r.ganymedeRetryAt=Date.now()+30000;}}});
 }
 function maybeLoadEuropa(r,bounds,s,selectedBodyId){
  if(r.europaLease||(!loader&&!europaTextureLoader)||Date.now()<r.europaRetryAt||!shouldLoadEuropaOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='europa'}))return;
  const lease=acquireEuropaOuterMap(software||mobile,europaTextureLoader?{textureLoader:europaTextureLoader}:undefined);r.europaLease=lease;r.europaState='loading';
  lease.promise.then(texture=>{
   if(disposed||r.europaLease!==lease)return;
   // The official NASA Trek Europa CRS84 mosaic is north-up,
   // east-increasing, with 0° at texture centre; ordinary sphere UV is exact.
   r.uniforms.uMap.value=texture;r.uniforms.uHasMap.value=1;r.uniforms.uOffset.value=0;r.uniforms.uCassiniSourceUV.value=0;
   if(r.fallback){const m=r.fallback.userData.globe.material;m.map=texture;m.color.set(0xffffff);m.needsUpdate=true;}
   r.europaState='ready';
  }).catch(()=>{if(r.europaLease===lease){lease.release();r.europaLease=null;if(!disposed){r.europaState='unavailable';r.europaRetryAt=Date.now()+30000;}}});
 }
 function maybeLoadIo(r,bounds,s,selectedBodyId,samples,now){
  if(!streamingAssets||!ioOrientationEpochValid(r.ioEpoch)||!shouldLoadIoOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='io'}))return;
  for(const other of samples){if(other===s||!(other.rangeKm>0)||other.rangeKm>=s.rangeKm||other.id==='phobos'||other.id==='deimos')continue;const [a,b]=visualAxes(other.body),min=Math.min(a,b);if(other.rangeKm<=Math.max(a,b))continue;const separation=Math.acos(clamp(other.direction.reduce((sum,x,i)=>sum+x*s.direction[i],0),-1,1));if(other.rangeKm+min<s.rangeKm-s.body.radiusKm&&separation+s.angularRadiusRad<=Math.asin(min/other.rangeKm))return;}
  r.ioActive=true;r.ioLastNeeded=now;
  if(streamJobs.size>=STREAM_CONCURRENT||r.ioLease||(!loader&&!ioTextureLoader)||now<r.ioRetryAt||!shouldLoadIoOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='io'}))return;
  const lease=acquireIoOuterMap(software||mobile,ioTextureLoader?{textureLoader:ioTextureLoader}:undefined);r.ioLease=lease;r.ioState='loading';requests++;
  const pending=lease.promise.then(texture=>{
   if(disposed||r.ioLease!==lease)return;
   // The official NASA Trek Io CRS84 mosaic is north-up,
   // east-increasing, with 0° at texture centre; ordinary sphere UV is exact.
   r.uniforms.uMap.value=texture;r.uniforms.uHasMap.value=1;r.uniforms.uOffset.value=0;r.uniforms.uCassiniSourceUV.value=0;
   if(r.fallback){const m=r.fallback.userData.globe.material;m.map=texture;m.color.set(0xffffff);m.needsUpdate=true;}
   r.ioState='ready';
  }).catch(()=>{if(r.ioLease===lease){lease.release();r.ioLease=null;if(!disposed){r.ioState='unavailable';r.ioRetryAt=Math.max(now,lastDemandMs)+30000;}}}).finally(()=>streamJobs.delete(pending));streamJobs.add(pending);
 }
 function maybeLoadCallisto(r,bounds,s,selectedBodyId,samples,now){
  if(!streamingAssets||!callistoOrientationEpochValid(r.callistoEpoch)||!shouldLoadCallistoOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='callisto'}))return;
  for(const other of samples){if(other===s||!(other.rangeKm>0)||other.rangeKm>=s.rangeKm||other.id==='phobos'||other.id==='deimos')continue;const [a,b]=visualAxes(other.body),min=Math.min(a,b);if(other.rangeKm<=Math.max(a,b))continue;const separation=Math.acos(clamp(other.direction.reduce((sum,x,i)=>sum+x*s.direction[i],0),-1,1));if(other.rangeKm+min<s.rangeKm-s.body.radiusKm&&separation+s.angularRadiusRad<=Math.asin(min/other.rangeKm))return;}
  r.callistoActive=true;r.callistoLastNeeded=now;
  if(streamJobs.size>=STREAM_CONCURRENT||r.callistoLease||(!loader&&!callistoTextureLoader)||now<r.callistoRetryAt||!shouldLoadCallistoOuter({bounds,angularRadiusRad:s.angularRadiusRad,selected:selectedBodyId==='callisto'}))return;
  const lease=acquireCallistoOuterMap(software||mobile,callistoTextureLoader?{textureLoader:callistoTextureLoader}:undefined);r.callistoLease=lease;r.callistoState='loading';requests++;
  const pending=lease.promise.then(texture=>{
   if(disposed||r.callistoLease!==lease)return;
   // The official NASA Trek Callisto IAU2000::50400 mosaic is north-up,
   // east-increasing, with 0° at texture centre; ordinary sphere UV is exact.
   r.uniforms.uMap.value=texture;r.uniforms.uHasMap.value=1;r.uniforms.uOffset.value=0;r.uniforms.uCassiniSourceUV.value=0;
   if(r.fallback){const m=r.fallback.userData.globe.material;m.map=texture;m.color.set(0xffffff);m.needsUpdate=true;}
   r.callistoState='ready';
  }).catch(()=>{if(r.callistoLease===lease){lease.release();r.callistoLease=null;if(!disposed){r.callistoState='unavailable';r.callistoRetryAt=Math.max(now,lastDemandMs)+30000;}}}).finally(()=>streamJobs.delete(pending));streamJobs.add(pending);
 }
 // A shape's maximum physical radius (not a visual enlargement) supplies
 // its conservative screen bounds; existing mean-radius navigation stays.
 function framePhobos(r,s,samples,epoch,order,now){
  r.phobosEpoch=phobosShapeEpochValid(epoch)?epoch:null;r.phobosMode='sphere';if(r.phobosShape)r.phobosShape.root.visible=false;
  if(!streamingAssets||r.phobosEpoch===null){r.phobosReason='dated IAU model orientation unavailable';return;}
  if(s.rangeKm<=PHOBOS_OUTER.maxRadiusKm){r.phobosReason='inside conservative source-shape bounds; game mean-radius reference retained';return;}
  const angular=Math.asin(PHOBOS_OUTER.maxRadiusKm/s.rangeKm),direction=vector.fromArray(s.direction).applyQuaternion(basisQ);
  const bounds=spaceDiskBounds(direction.clone().applyQuaternion(cameraInverse),PHOBOS_OUTER.maxRadiusKm/s.rangeKm,camera.projectionMatrix);
  if(!bounds||angular<PHOBOS_OUTER.minAngularRadiusRad){r.phobosReason='angular size below source threshold or outside camera view';return;}
  for(const other of samples){
   if(other===s||!(other.rangeKm>0)||other.rangeKm>=s.rangeKm)continue;
   const [eq,polar]=visualAxes(other.body),irregular=other.id==='phobos'?PHOBOS_OUTER:other.id==='deimos'?DEIMOS_OUTER:null,nearShape=irregular&&other.rangeKm>irregular.maxRadiusKm&&Math.asin(irregular.maxRadiusKm/other.rangeKm)>=irregular.minAngularRadiusRad&&phobosShapeEpochValid(epoch),min=nearShape?0:Math.min(eq,polar);
   if(other.rangeKm<=Math.max(eq,polar))continue;
   const separation=Math.acos(clamp(other.direction.reduce((sum,x,i)=>sum+x*s.direction[i],0),-1,1));
   if(other.rangeKm+min<s.rangeKm-PHOBOS_OUTER.maxRadiusKm&&separation+angular<=Math.asin(min/other.rangeKm)){r.phobosReason='fully covered by a nearer celestial body';return;}
   // The native GPU mesh writes its own depth to resolve real source
   // crater/limb geometry. A later, nearer analytic disk cannot then be
   // composited safely at the fixed celestial depth. Preserve the original
   // analytic sphere whenever these conservative screen bounds overlap.
   if(!software){
    const ringScale=Math.max(1,...(records.get(other.id)?.ringRows||rings[other.id]||[]).map(x=>x[1]));
    const otherBounds=spaceDiskBounds(new T.Vector3().fromArray(other.direction).applyQuaternion(basisQ).applyQuaternion(cameraInverse),Math.max(eq,polar,nearShape?irregular.maxRadiusKm:0)*ringScale/other.rangeKm,camera.projectionMatrix);
    if(otherBounds&&bounds[0]<otherBounds[2]&&bounds[2]>otherBounds[0]&&bounds[1]<otherBounds[3]&&bounds[3]>otherBounds[1]){r.phobosReason='nearer celestial overlap; analytic depth-safe reference retained';return;}
   }
  }
  r.phobosLastNeeded=now;
  if(r.phobosShape&&framePhobosOuterShape(r.phobosShape,s,r.phobosEpoch,basisQ,camera,order)){r.phobosMode='shape';r.phobosReason='verified historical relief';return;}
  r.phobosReason='historical shape not resident';
  if(r.phobosLoad||now<r.phobosRetryAt||streamJobs.size>=STREAM_CONCURRENT)return;
  const controller=new AbortController();r.phobosLoad=controller;r.phobosState='loading';requests++;
  const pending=loadPhobosOuterShape({software,mobile,signal:controller.signal,fetchImpl}).then(rec=>{
   if(disposed||r.phobosLoad!==controller){rec.dispose();return;}
   r.phobosShape=rec;r.phobosLoad=null;r.phobosState='ready';group.add(rec.root);
  }).catch(()=>{if(r.phobosLoad===controller){r.phobosLoad=null;r.phobosState='unavailable';r.phobosRetryAt=Math.max(lastDemandMs,now)+30000;}}).finally(()=>streamJobs.delete(pending));
  streamJobs.add(pending);
 }
 function frameDeimos(r,s,samples,epoch,order,now){
  r.deimosEpoch=deimosShapeEpochValid(epoch)?epoch:null;r.deimosMode='sphere';if(r.deimosShape)r.deimosShape.root.visible=false;
  if(!streamingAssets||r.deimosEpoch===null){r.deimosReason='dated IAU model orientation unavailable';return;}
  if(s.rangeKm<=DEIMOS_OUTER.maxRadiusKm){r.deimosReason='inside conservative source-shape bounds; game mean-radius reference retained';return;}
  const angular=Math.asin(DEIMOS_OUTER.maxRadiusKm/s.rangeKm),direction=vector.fromArray(s.direction).applyQuaternion(basisQ);
  const bounds=spaceDiskBounds(direction.clone().applyQuaternion(cameraInverse),DEIMOS_OUTER.maxRadiusKm/s.rangeKm,camera.projectionMatrix);
  if(!bounds||angular<DEIMOS_OUTER.minAngularRadiusRad){r.deimosReason='angular size below source threshold or outside camera view';return;}
  for(const other of samples){
   if(other===s||!(other.rangeKm>0)||other.rangeKm>=s.rangeKm)continue;
   const [eq,polar]=visualAxes(other.body),irregular=other.id==='phobos'?PHOBOS_OUTER:other.id==='deimos'?DEIMOS_OUTER:null,nearShape=irregular&&other.rangeKm>irregular.maxRadiusKm&&Math.asin(irregular.maxRadiusKm/other.rangeKm)>=irregular.minAngularRadiusRad&&phobosShapeEpochValid(epoch),min=nearShape?0:Math.min(eq,polar);
   if(other.rangeKm<=Math.max(eq,polar))continue;
   const separation=Math.acos(clamp(other.direction.reduce((sum,x,i)=>sum+x*s.direction[i],0),-1,1));
   if(other.rangeKm+min<s.rangeKm-DEIMOS_OUTER.maxRadiusKm&&separation+angular<=Math.asin(min/other.rangeKm)){r.deimosReason='fully covered by a nearer celestial body';return;}
   // The native GPU mesh writes its own depth to resolve real source
   // crater/limb geometry. A later, nearer analytic disk cannot then be
   // composited safely at the fixed celestial depth. Preserve the original
   // analytic sphere whenever these conservative screen bounds overlap.
   if(!software){
    const ringScale=Math.max(1,...(records.get(other.id)?.ringRows||rings[other.id]||[]).map(x=>x[1]));
    const otherBounds=spaceDiskBounds(new T.Vector3().fromArray(other.direction).applyQuaternion(basisQ).applyQuaternion(cameraInverse),Math.max(eq,polar,nearShape?irregular.maxRadiusKm:0)*ringScale/other.rangeKm,camera.projectionMatrix);
    if(otherBounds&&bounds[0]<otherBounds[2]&&bounds[2]>otherBounds[0]&&bounds[1]<otherBounds[3]&&bounds[3]>otherBounds[1]){r.deimosReason='nearer celestial overlap; analytic depth-safe reference retained';return;}
   }
  }
  r.deimosLastNeeded=now;
  if(r.deimosShape&&frameDeimosOuterShape(r.deimosShape,s,r.deimosEpoch,basisQ,camera,order)){r.deimosMode='shape';r.deimosReason='verified historical relief';return;}
  r.deimosReason='historical shape not resident';
  if(r.deimosLoad||now<r.deimosRetryAt||streamJobs.size>=STREAM_CONCURRENT)return;
  const controller=new AbortController();r.deimosLoad=controller;r.deimosState='loading';requests++;
  const pending=loadDeimosOuterShape({software,mobile,signal:controller.signal,fetchImpl}).then(rec=>{
   if(disposed||r.deimosLoad!==controller){rec.dispose();return;}
   r.deimosShape=rec;r.deimosLoad=null;r.deimosState='ready';group.add(rec.root);
  }).catch(()=>{if(r.deimosLoad===controller){r.deimosLoad=null;r.deimosState='unavailable';r.deimosRetryAt=Math.max(lastDemandMs,now)+30000;}}).finally(()=>streamJobs.delete(pending));
  streamJobs.add(pending);
 }
 function update({observerKm,unixMs=Date.now(),marsMapEpochMs=unixMs,phobosEpochMs=null,ioEpochMs=null,tritonEpochMs=null,orientation=null,starVisibility=.82,selectedBodyId=null,assetNowMs=Date.now(),assetViewport=null,opticalBodyId=null}={}){
  if(disposed)return [];
  if(!Array.isArray(observerKm)||observerKm.length!==3||!observerKm.every(Number.isFinite)||!Number.isFinite(unixMs))throw new RangeError('Space observer must contain three finite kilometres and a finite epoch');
  if(orientation&&!orientation.isQuaternion)throw new TypeError('Space orientation must be a Three Quaternion');
  basisQ.copy(orientation||new T.Quaternion()).normalize();
  camera.updateMatrixWorld(true);camera.getWorldQuaternion(cameraQ);cameraInverse.copy(cameraQ).invert();
  const camMatrix=new T.Matrix3().setFromMatrix4(matrix.makeRotationFromQuaternion(cameraQ));
  const demand=new Map();
  const samples=[...records.keys()].map(id=>spaceBodySample(id,observerKm,unixMs,lookup)).sort((a,b)=>b.rangeKm-a.rangeKm);
  for(const [order,s] of samples.entries()){
   const r=records.get(s.id),u=r.uniforms,[eq,polar]=visualAxes(s.body),ratio=eq/Math.max(s.rangeKm,1e-12);
   const period=Math.abs(s.body.siderealHours||24)*3600000;
   if(s.id==='titan'){r.titanVisible=false;s.visualSource=visualSource('titan');}
   if(s.id==='io')r.ioActive=false;
   if(s.id==='io'&&!ioOrientationEpochValid(ioEpochMs)){retireSpecialMoon('io',r);r.ioEpoch=null;}
   if(s.id==='callisto')r.callistoActive=false;
   if(s.id==='callisto'&&!callistoOrientationEpochValid(ioEpochMs)){retireSpecialMoon('callisto',r);r.callistoEpoch=null;}
   if(s.id==='triton'){r.tritonEpoch=tritonOrientationEpochValid(tritonEpochMs)?tritonEpochMs:null;}
   if(s.id==='triton'&&r.tritonEpoch!==null){tritonSourceToGame(r.tritonEpoch,bodyQ);}
   else if(s.id==='io'&&ioOrientationEpochValid(ioEpochMs)){r.ioEpoch=ioEpochMs;ioSourceToGame(ioEpochMs,bodyQ);}
   else if(s.id==='callisto'&&callistoOrientationEpochValid(ioEpochMs)){r.callistoEpoch=ioEpochMs;callistoSourceToGame(ioEpochMs,bodyQ);}
   else if(s.id==='mars'&&r.streamSpec?.marsMdimSource)marsVisualRotation(s.body,Number.isFinite(marsMapEpochMs)?marsMapEpochMs:unixMs,bodyQ,spinQ);
   else{bodyQ.setFromAxisAngle(localZ,(s.body.tiltDeg||0)*DEG);
   spinQ.setFromAxisAngle(localY,((unixMs%period)/period)*TAU*Math.sign(s.body.siderealHours||1));bodyQ.multiply(spinQ);}
   bodyQ.premultiply(basisQ);inverseBodyQ.copy(bodyQ).invert();
   const unitCentre=vector.fromArray(s.direction).applyQuaternion(basisQ).applyQuaternion(inverseBodyQ);
   s.visualEquatorialRadiusKm=eq;s.visualPolarRadiusKm=polar;s.visualEquatorialAngularRadiusUpperBoundRad=Math.asin(Math.min(1,ratio));
   s.visualInside=s.rangeKm===0||s.rangeKm**2*((unitCentre.x**2+unitCentre.z**2)/eq**2+unitCentre.y**2/polar**2)<=1;
   r.mesh.visible=!s.visualInside&&!software;if(r.fallback)r.fallback.visible=!s.visualInside;
   if(s.id==='phobos'){framePhobos(r,s,samples,phobosEpochMs,order,assetNowMs);s.visualSource=visualSource(s.id);}
   if(s.id==='deimos'){frameDeimos(r,s,samples,phobosEpochMs,order,assetNowMs);s.visualSource=visualSource(s.id);}
   if(s.id==='enceladus'||s.id==='ganymede'||s.id==='europa'||s.id==='io'||s.id==='callisto')s.visualSource=visualSource(s.id);
   if(streamingAssets&&s.id===selectedBodyId)demand.set(s.id,Infinity);
   if(s.visualInside){if(s.id==='sol')updateSunCpuLOD(r,null,null,false);continue;}
   // Prefetch a nearby large globe even behind the camera; ordinary distant
   // bodies wait for their true angular disk to enter the current view.
   if(streamingAssets&&ratio>=.02&&!demand.has(s.id))demand.set(s.id,ratio);
   const direction=vector.fromArray(s.direction).applyQuaternion(basisQ);u.uCentre.value.copy(direction);
   const outer=Math.max(1,...(r.ringRows||rings[s.id]||[]).map(x=>x[1]));
   const bounds=spaceDiskBounds(direction.clone().applyQuaternion(cameraInverse),ratio*outer,camera.projectionMatrix);
   if(s.id==='enceladus'){maybeLoadEnceladus(r,bounds,s,selectedBodyId);s.visualSource=visualSource(s.id);}
   if(s.id==='ganymede'){maybeLoadGanymede(r,bounds,s,selectedBodyId);s.visualSource=visualSource(s.id);}
   if(s.id==='europa'){maybeLoadEuropa(r,bounds,s,selectedBodyId);s.visualSource=visualSource(s.id);}
   if(s.id==='io'){maybeLoadIo(r,bounds,s,selectedBodyId,samples,assetNowMs);s.visualSource=visualSource(s.id);}
   if(s.id==='callisto'){maybeLoadCallisto(r,bounds,s,selectedBodyId,samples,assetNowMs);s.visualSource=visualSource(s.id);}
   if(!bounds){r.mesh.visible=false;if(r.fallback)r.fallback.visible=false;if(s.id==='sol')updateSunCpuLOD(r,null,null,false);continue;}
   if(s.id==='titan'){r.titanVisible=!samples.some(other=>{if(other===s||!(other.rangeKm>0)||other.rangeKm>=s.rangeKm||other.id==='phobos'||other.id==='deimos')return false;const [a,b]=visualAxes(other.body),min=Math.min(a,b);if(other.rangeKm<=Math.max(a,b))return false;const sep=Math.acos(clamp(other.direction.reduce((sum,x,i)=>sum+x*s.direction[i],0),-1,1));return other.rangeKm+min<s.rangeKm-s.body.radiusKm&&sep+s.angularRadiusRad<=Math.asin(min/other.rangeKm);});s.visualSource=visualSource('titan');}
   // This affects source demand only, not mesh/ring visibility, apparent
   // size, source selection, shape demand or rendering. Selected and nearby
   // bodies were pinned above. Incidental software contacts with no
   // possible raster sample may wait for the next genuine pixel footprint.
   if(streamingAssets&&!demand.has(s.id)&&(!software||rasterContactMayCoverPixel(bounds,assetViewport)))demand.set(s.id,ratio*outer);
   u.uRect.value.fromArray(bounds);r.mesh.renderOrder=-1500+order;
   u.uInverseProjection.value.copy(camera.projectionMatrixInverse);u.uCameraRotation.value.copy(camMatrix);
   u.uBodyFromScene.value.setFromMatrix4(matrix.makeRotationFromQuaternion(inverseBodyQ));
   u.uSun.value.fromArray(s.toSun).applyQuaternion(basisQ).applyQuaternion(inverseBodyQ).normalize();
   u.uRadii.value.set(ratio,polar/Math.max(s.rangeKm,1e-12),ratio);
   u.uCloudPhase.value=((unixMs/1000)*r.cloudWindMps/(s.body.radiusKm*1000*TAU))%1;
   if(r.fallback){
    // Keep celestial mesh and rings within the projection's far extent.
    // Their depth is composited separately in the CPU renderer before station
    // geometry; absolute arbitrary proxy depth cannot occlude a local cabin.
    const distance=Math.min(camera.far*.68,camera.far*.96/(1+ratio*outer)),worldEye=camera.getWorldPosition(new T.Vector3());
    r.fallback.traverse(o=>{if(o.isMesh)o.userData.cpuCelestialRangeKm=s.rangeKm;});
    r.fallback.position.copy(u.uCentre.value).multiplyScalar(distance).add(worldEye);
    r.fallback.quaternion.copy(bodyQ);r.fallback.scale.setScalar(distance*ratio);
    if(s.id==='mars')updateMarsCpuLOD(r,ratio);if(s.id==='sol')updateSunCpuLOD(r,bounds,assetViewport,opticalBodyId==='sol');const globe=r.fallback.userData.globe;globe.scale.y=oblate[s.id]||1;
    const earthCloud=globe.material.userData.earthOrbitalCloud;if(earthCloud){earthCloud.phase=u.uCloudPhase.value;earthCloud.opacity=u.uCloudOpacity.value;}
    const normals=globe.geometry.attributes.normal,colours=globe.geometry.attributes.color;
    const titanHaze=s.id==='titan'&&!globe.material.map, titanView=titanHaze?u.uCentre.value.clone().applyQuaternion(inverseBodyQ):null;
    for(let i=0;i<normals.count;i++){
     vector.fromBufferAttribute(normals,i);vector.y/=(oblate[s.id]||1);vector.normalize();
     const k=s.body.star?1:.004+1.22*Math.max(0,vector.dot(u.uSun.value));if(titanHaze){const nDotCentre=vector.dot(titanView),muView=clamp((-nDotCentre-ratio)/Math.sqrt(Math.max(1e-12,1+2*ratio*nDotCentre+ratio*ratio)),0,1),radial=Math.sqrt(Math.max(0,1-muView*muView)),mix=titanHazeMix(radial);colours.setXYZ(i,(TITAN_DISK_LINEAR[0]+(TITAN_LIMB_LINEAR[0]-TITAN_DISK_LINEAR[0])*mix)*k,(TITAN_DISK_LINEAR[1]+(TITAN_LIMB_LINEAR[1]-TITAN_DISK_LINEAR[1])*mix)*k,(TITAN_DISK_LINEAR[2]+(TITAN_LIMB_LINEAR[2]-TITAN_DISK_LINEAR[2])*mix)*k);}else colours.setXYZ(i,k,k,k);
    }colours.needsUpdate=true;
   }
   if(r.phobosMode==='shape'){r.mesh.visible=false;if(r.fallback)r.fallback.visible=false;}
   if(r.deimosMode==='shape'){r.mesh.visible=false;if(r.fallback)r.fallback.visible=false;}
  }
  maintainStream(demand,assetNowMs);
  // Stars stay fixed to celestial coordinates; moving the camera changes
  // only the observer origin. No twinkle, random replacements or warp streaks.
  const starsQ=basisQ.clone().multiply(starFrame);
  const catalogue=updateCatalogueSky(scene,camera,{visibility:clamp(Number(starVisibility)||0,0,1),upperOnly:false,mobile,orientation:starsQ,sceneRadius:camera.far*.97,fetchImpl});
  if(catalogue?.asset)catalogue.asset.mesh.renderOrder=-2000;
  scene.background=background;scene.fog=null;
  scene.userData.spaceObserverKm=observerKm.slice();scene.userData.spaceEpochMs=unixMs;scene.userData.spaceMarsMapEpochMs=marsMapEpochMs;
  scene.userData.spaceViewSource=SPACE_VIEW_SOURCES;
  lastSamples=samples;return samples;
 }
 function dispose(){
  if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();
  for(const r of records.values()){
   retirePhobos(r);retireDeimos(r);r.enceladusLease?.release();r.enceladusLease=null;r.ganymedeLease?.release();r.ganymedeLease=null;r.europaLease?.release();r.europaLease=null;r.ioLease?.release();r.ioLease=null;r.callistoLease?.release();r.callistoLease=null;r.mesh.material.dispose();releaseMarsCpuLOD(r);releaseSunCpuLOD(r);r.fallback?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
  for(const [url,lease] of sharedTritonLeases){textureCache.delete(url);lease.release();}sharedTritonLeases.clear();
  for(const texture of ownedTextures)texture.dispose();ownedTextures.clear();
  releaseCatalogueSky(scene);if(scene.background===background)scene.background=previous.background;
  if(scene.fog===null)scene.fog=previous.fog;
  delete scene.userData.spaceObserverKm;delete scene.userData.spaceEpochMs;delete scene.userData.spaceMarsMapEpochMs;delete scene.userData.spaceViewSource;
 }
 return {group,update,setPlanetAssets,releaseStreamTextures,streamInventory,dispose,visualSource,sourceReadiness,get samples(){return lastSamples;},get error(){return lastError;},get disposed(){return disposed;}};
}
