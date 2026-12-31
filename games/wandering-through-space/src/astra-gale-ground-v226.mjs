import {releaseAstraGaleVisualShadow} from './astra-gale-shadow-v273.mjs';
// Fictional fixed Gale source chapter presentation only. No mission/orbit/owner writes.
import * as T from '../vendor/three/three.module.min.js';
import {loadGaleSurveyTerrain,GALE_SOURCE} from './mars-gale-survey-v175.mjs';
import {releaseModel} from './planetary-assets-v168.mjs';
import {conditionsAt} from './atmosphere-survival-mars-v119.mjs';
import {marsSolarAt} from './mars-solar-context-v147.mjs';
import {marsOptics} from './weather-art-mars-v135.mjs';
import {updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
const CONTACTS=[[-22.5,-8.2],[-22.5,8.2],[23.5,-7.2],[23.5,7.2]];
// Measured native landing support. Preserve the original fixed pose exactly; other poses require a conservative footprint across actual displayed source triangles.
export function sampleAstraGalePark(field,localMesh,{x=0,z=0,yaw=0,contextMesh=null}={}){
 if(!field?.measuredSourceValidated||!Number.isFinite(x+z)||Math.hypot(x,z)>250+1e-8||yaw!==0||!localMesh?.geometry?.attributes?.position)return null;
 const p=localMesh.geometry.attributes.position;let max=-Infinity,vertices=0;
 const original=x===0&&z===0;
 if(original){for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<=55&&Math.abs(p.getZ(i))<=55){max=Math.max(max,p.getY(i));vertices++;}}
 else{
  // Every triangle whose X/Z bounds intersect the game footprint supplies
  // a conservative upper bound, even if none of its vertices is inside.
  // Distant visual-only relief cannot authorize support.
  for(const [u,v]of [[-55,-55],[-55,55],[55,-55],[55,55],[0,0]])if(!Number.isFinite(field.heightAt(x+u,z+v)))return null;
  const meshes=[localMesh,...(field.contextCollision&&contextMesh?.userData?.sourcePlayableContext===true?[contextMesh]:[])];
  const b=field.localBounds||field.bounds,localOnly=b&&x-55>=b.min.x&&x+55<=b.max.x&&z-55>=b.min.z&&z+55<=b.max.z;
  if(!localOnly&&meshes.length!==2)return null;
  for(const mesh of meshes){
   const g=mesh.geometry,a=g.attributes.position,ix=g.index;if(!ix)return null;
   for(let i=0;i<ix.count;i+=3){const A=ix.getX(i),B=ix.getX(i+1),C=ix.getX(i+2),xx=[a.getX(A),a.getX(B),a.getX(C)],zz=[a.getZ(A),a.getZ(B),a.getZ(C)];if(Math.max(...xx)<x-55||Math.min(...xx)>x+55||Math.max(...zz)<z-55||Math.min(...zz)>z+55)continue;max=Math.max(max,a.getY(A),a.getY(B),a.getY(C));vertices+=3;}
  }
 }
 if(!vertices||!Number.isFinite(max))return null;
 const y=Math.ceil((max+5.5)*4)/4,contacts=[];
 for(const [px,pz] of CONTACTS){
  const wx=x+px,wz=z+pz,h=field.heightAt(wx,wz),dx=(field.heightAt(wx+1,wz)-field.heightAt(wx-1,wz))*.5,dz=(field.heightAt(wx,wz+1)-field.heightAt(wx,wz-1))*.5;
  if(!Number.isFinite(h+dx+dz)||h-y< -11.5||h-y> -5.5||Math.hypot(dx,dz)>.13)return null;
  let maxResidualM=0,maxPositiveResidualM=0;const residual=d=>{maxResidualM=Math.max(maxResidualM,Math.abs(d));maxPositiveResidualM=Math.max(maxPositiveResidualM,d);};for(let j=0;j<64;j++){const a=j*Math.PI/32,u=1.05*Math.cos(a),v=1.05*Math.sin(a),d=field.heightAt(wx+u,wz+v)-h-dx*u-dz*v;if(!Number.isFinite(d))return null;residual(d);}for(const a of [p,...(!original&&contextMesh?.userData?.sourcePlayableContext===true?[contextMesh.geometry.attributes.position]:[])])for(let i=0;i<a.count;i++){const u=a.getX(i)-wx,v=a.getZ(i)-wz;if(Math.hypot(u,v)<=1.05)residual(a.getY(i)-h-dx*u-dz*v);}
  if(maxResidualM>.05)return null;
  const normal=new T.Vector3(-dx,1,-dz).normalize().toArray();contacts.push({x:px,z:pz,y:h-y+maxPositiveResidualM,normal,maxResidualM,maxPositiveResidualM,centerGroundM:h});
 }
 const geo=field.geoAt(x,z);if(!geo)return null;
 return {x,y,z,yaw,geo,contacts,landingPoseKey:[x,z,y,yaw].join('/'),sourceVertices:vertices,terrainMaximumM:max,minimumBellyClearanceM:y-3.18-max,sourceLabel:field.sourceLabel};
}
function makeSky(){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,uniforms:{zenith:{value:new T.Color()},horizon:{value:new T.Color()},ground:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},day:{value:1},pressure:{value:1},twilight:{value:0}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 d;uniform vec3 zenith,horizon,ground,sunDir;uniform float day,pressure,twilight;void main(){vec3 v=normalize(d);vec3 c=v.y>=0.?mix(horizon,zenith,pow(v.y,.34)):mix(horizon,ground,min(1.,-v.y*3.));float a=max(0.,dot(v,sunDir));c+=vec3(1.,.69,.39)*pow(a,82.)*day*.15*pressure+vec3(.13,.27,.52)*pow(a,28.)*.60*twilight*pressure;float disc=smoothstep(.999994,.999997,a)*day;c+=vec3(1.,.88,.65)*disc*2.5;gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 const o=new T.Mesh(new T.SphereGeometry(1,32,20),m);o.name='Gale representative local Mars sky';o.frustumCulled=false;o.renderOrder=-1000;return o;
}
export async function loadAstraGaleGround(options={}){
 const prepared=await loadGaleSurveyTerrain(options),park=sampleAstraGalePark(prepared.field,prepared.root.children[0]);
 if(!park){releaseModel(prepared.root);throw Error('Astra measured game site support contact could not be verified');}
 const material=prepared.root.children[0].material,metres={value:1};
 if(material.terrainCliffMap?.userData?.moonMicroDetail){const prior=material.onBeforeCompile,key=material.customProgramCacheKey;material.onBeforeCompile=shader=>{prior.call(material,shader);shader.uniforms.astraGroundMetres=metres;shader.fragmentShader='uniform float astraGroundMetres;\n'+shader.fragmentShader.replace('max(vViewPosition.z,0.0)','max(vViewPosition.z*astraGroundMetres,0.0)');};material.customProgramCacheKey=()=>key.call(material)+'-ground-metres-v226';material.needsUpdate=true;}
 return {...prepared,park,metres,material,dome:options.software?null:makeSky(),skyMobile:!!options.software||options.quality==='low',skyFetch:options.fetchImpl,nightSky:null,scene:null,prior:null,disposed:false};
}
const lightState=l=>l?{position:l.position.clone(),intensity:l.intensity,color:l.color.clone()}:null;
const restoreLight=(l,q)=>{if(l&&q){l.position.copy(q.position);l.intensity=q.intensity;l.color.copy(q.color);}};
function detach(rec){
 if(!rec?.scene)return;const s=rec.scene,p=rec.prior;rec.root.removeFromParent();rec.dome?.removeFromParent();
 // Only release the catalogue created by this chapter; a previous orbit sky
 // is borrowed/hidden, not disposed. Restore its record and source label.
 if(rec.nightSky&&s.userData.catalogueSky===rec.nightSky)releaseCatalogueSky(s);
 else if(rec.nightSky){rec.nightSky.disposed=true;const o=rec.nightSky.asset?.mesh;if(o){o.removeFromParent();o.geometry.dispose();o.material.dispose();}}
 if(p.catalogueSky===undefined)delete s.userData.catalogueSky;else s.userData.catalogueSky=p.catalogueSky;
 if(p.nightSkySource===undefined)delete s.userData.nightSkySource;else s.userData.nightSkySource=p.nightSkySource;rec.nightSky=null;
 s.background=p.background;s.fog=p.fog;for(const k of ['sky','sunDirection','localSolar'])if(p[k]===undefined)delete s.userData[k];else s.userData[k]=p[k];
 for(const [o,visible]of p.hidden||[])o.visible=visible;restoreLight(p.view.sun,p.sun);restoreLight(p.view.ambient,p.ambient);rec.scene=null;rec.prior=null;
}
// Read-only external environment model at the actual local chapter origin.
 // Does not attach scenery, allocate render assets, or update presentation state.
export function sampleAstraGaleEnvironment(rec,{originM=rec?.park?[rec.park.x,rec.park.y,rec.park.z]:null,elapsedSeconds=0}={}){
 if(!rec||rec.disposed||!Array.isArray(originM)||originM.length!==3||!originM.every(Number.isFinite))return null;
 const ground=rec.field.heightAt(originM[0],originM[2]),geo=rec.field.geoAt(originM[0],originM[2]);if(!Number.isFinite(ground)||!geo)return null;
 const elapsed=Math.max(0,Number.isFinite(elapsedSeconds)?elapsedSeconds:0),altitude=Math.max(0,originM[1]-ground),clock=marsSolarAt(elapsed,geo),weather=conditionsAt(elapsed,originM,altitude,geo);
 return {elapsed,altitude,geo,clock,weather};
}
// Same native terrain root across existing carrier metre scene and pilot km
// scene. Caller supplies actual chapter origin and existing light rig. No camera override.
export function frameAstraGaleGround(rec,{view,camera,scale=1,originM=rec?.park?[rec.park.x,rec.park.y,rec.park.z]:null,elapsedSeconds=0}={}){
 if(!view?.scene||!camera||!(scale===1||scale===.001))return false;
 const sample=sampleAstraGaleEnvironment(rec,{originM,elapsedSeconds});if(!sample)return false;
 const {elapsed,altitude,geo,clock,weather}=sample;
 const s=view.scene;if(rec.scene!==s){detach(rec);rec.scene=s;rec.prior={view,background:s.background,fog:s.fog,sky:s.userData.sky,sunDirection:s.userData.sunDirection,localSolar:s.userData.localSolar,sun:lightState(view.sun),ambient:lightState(view.ambient),hidden:new Map(),catalogueSky:s.userData.catalogueSky,nightSkySource:s.userData.nightSkySource};
  const stars=rec.prior.catalogueSky?.asset?.mesh;if(stars){rec.prior.hidden.set(stars,stars.visible);stars.visible=false;}delete s.userData.catalogueSky;delete s.userData.nightSkySource;
  s.add(rec.root);if(rec.dome)s.add(rec.dome);s.fog=new T.FogExp2(0,.001);}
 rec.root.position.set(-originM[0]*scale,-originM[1]*scale,-originM[2]*scale);rec.root.scale.setScalar(scale);rec.metres.value=1/scale;rec.material.userData.astraGroundMetresPerUnit=1/scale;
 const optics=marsOptics(weather,{direction:clock.direction,day:clock.day});
 const sky={zenith:optics.zenith,horizon:optics.horizon,ground:optics.ground,day:clock.day,direction:clock.direction,hour:clock.hour,marsOptics:optics,galeHaze:!!rec.horizon};
 s.background=sky.horizon;s.userData.sky=sky;s.userData.sunDirection=clock.direction;s.userData.localSolar=clock;s.fog.color.copy(sky.horizon);s.fog.density=weather.fogDensity/scale;
 if(view.sun){view.sun.position.copy(clock.direction).multiplyScalar(300*scale);view.sun.intensity=3.15*clock.day*(1-.54*optics.dust);view.sun.color.set(0xffe9c8);}
 if(view.ambient){view.ambient.intensity=.13+1.07*clock.day*(1-.23*optics.dust);view.ambient.color.set(0xc1d2de).lerp(sky.horizon,.30+.32*optics.dust);}
 if(rec.dome){rec.dome.position.copy(camera.getWorldPosition(new T.Vector3()));rec.dome.scale.setScalar(Math.min(1800*scale,camera.far*.92));const u=rec.dome.material.uniforms;u.zenith.value.copy(sky.zenith);u.horizon.value.copy(sky.horizon);u.ground.value.copy(sky.ground);u.sunDir.value.copy(clock.direction);u.day.value=clock.day;u.pressure.value=optics.pressureVisual;u.twilight.value=optics.twilight;}
 // Same source-backed Mars night policy as the original terrain: no stars
 // in daylight or dense modeled dust, and no catalogue request until dark.
 const starVisibility=Math.max(0,1-(weather.dust||0)/.55)*Math.max(0,1-clock.day/.06);
 if(!s.userData.catalogueSky||s.userData.catalogueSky===rec.nightSky){const r=updateCatalogueSky(s,camera,{body:'mars',seconds:elapsed,context:geo,visibility:starVisibility,upperOnly:true,mobile:rec.skyMobile,sceneRadius:camera.far*.96,...(rec.skyFetch?{fetchImpl:rec.skyFetch}:{})});if(r)rec.nightSky=r;}
 rec.root.updateMatrixWorld(true);rec.presentation={starVisibility,site:GALE_SOURCE.name,sourceLabel:rec.sourceLabel,geo,clock,weather,altitudeM:altitude,coverageM:rec.field.contextPlayableExtentM,representative:true,live:false};return true;
}
export function releaseAstraGaleGround(rec){if(!rec||rec.disposed)return;detach(rec);rec.disposed=true;releaseAstraGaleVisualShadow(rec);releaseModel(rec.root);if(rec.dome){rec.dome.geometry.dispose();rec.dome.material.dispose();}}
