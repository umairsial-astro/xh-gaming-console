import {marsSolarAt} from './mars-solar-context-v147.mjs';
import {formatLocalTime} from './planet-solar-time-v147.mjs';
import {makeStars} from './local-space-art-v105.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {ATMOSPHERE as ENV} from './atmosphere-survival-mars-v119.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const LOCAL_SOLAR_HOUR_AT_LANDING=10.5;
export function solarAt(elapsedSeconds=0,context=null){return marsSolarAt(elapsedSeconds,context);}
export function skyColors(day){
 const zenith=new T.Color(0x071017).lerp(new T.Color(0x2c3f50),day),horizon=new T.Color(0x10141c).lerp(new T.Color(0xb2a395),day),ground=new T.Color(0x0c0d12).lerp(new T.Color(0x8b7463),day);
 return {zenith,horizon,ground};
}
export function formatSolarHour(elapsed,context=null){return formatLocalTime(solarAt(elapsed,context).hour);}
export function analyticShadow(occluders,x,z,sun,day=1){
 if(!occluders?.length||sun.y<=.04||day<=.01)return 1;
 const h=Math.max(.28,sun.y);let factor=1;
 for(const o of occluders){
  const shiftX=-sun.x*o.height/h,shiftZ=-sun.z*o.height/h,dx=(x-o.x-shiftX)/Math.max(.15,o.rx),dz=(z-o.z-shiftZ)/Math.max(.15,o.rz);
  const soft=Math.exp(-(dx*dx+dz*dz)*1.85);
  const contact=Math.exp(-(((x-o.x)/Math.max(.15,o.rx*.63))**2+((z-o.z)/Math.max(.15,o.rz*.62))**2)*2.6);
  factor*=1-day*Math.min(.72,o.opacity*(soft*.82+contact*.25));
 }
 return Math.max(.23,factor);
}
function makeSky(){
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,uniforms:{zenith:{value:new T.Color()},horizon:{value:new T.Color()},ground:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},day:{value:1}},vertexShader:`
 varying vec3 vDir;
 void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 varying vec3 vDir;uniform vec3 zenith;uniform vec3 horizon;uniform vec3 ground;uniform vec3 sunDir;uniform float day;
 void main(){vec3 d=normalize(vDir); float height=max(0.0,d.y);
 vec3 c=mix(horizon,zenith,pow(height,.34)); if(d.y<0.0)c=mix(horizon,ground,min(1.0,-d.y*3.0));
 float angle=max(0.0,dot(d,normalize(sunDir)));float scatter=pow(angle,82.0)*day*.25;float sunDisc=smoothstep(.999986,.999995,angle)*day;
 c+=vec3(1.0,.69,.39)*scatter+vec3(1.0,.88,.65)*sunDisc*2.5;gl_FragColor=vec4(c,1.0);
 #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(174,40,24),material);sky.name='Mars simulated sky';sky.frustumCulled=false;sky.renderOrder=-1000;return sky;
}
export function initializeEnvironment(scene,stage){
 scene.fog=new T.FogExp2(0xb3a394,.0055);const hemi=new T.HemisphereLight(0xc1d2de,0x665144,1.2);scene.add(hemi);
 const key=new T.DirectionalLight(0xffe2be,3.2);key.target.position.set(0,0,-5);scene.add(key,key.target);
 if(stage?.renderer){stage.renderer.shadowMap.enabled=true;stage.renderer.shadowMap.type=T.PCFSoftShadowMap;key.castShadow=true;const size=stage.quality==='high'?2048:1024;key.shadow.mapSize.set(size,size);Object.assign(key.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:90});key.shadow.bias=-.0003;key.shadow.normalBias=.02;const sky=makeSky();scene.add(sky);scene.userData.skyMesh=sky;}
 scene.userData.surfaceArt=true;scene.userData.solarRig={key,hemi,last:-Infinity};
 updateEnvironment(scene,0);
}
export function updateEnvironment(scene,elapsed,camera=null,context=null){
 const rig=scene.userData.solarRig;if(!rig)return;
 if(camera&&scene.userData.skyMesh)scene.userData.skyMesh.position.copy(camera.position);if(camera&&scene.userData.surfaceNightStars)scene.userData.surfaceNightStars.position.copy(camera.position);
 if(context)scene.userData.solarContext=context;const geo=scene.userData.solarContext,key=geo?[Math.round(geo.latitudeDeg*10000),Math.round(geo.longitudeDeg*10000)].join(':'):'default';
 if(Math.abs(elapsed-rig.last)<12&&rig.solarKey===key)return;
 rig.last=elapsed;rig.solarKey=key;const sun=solarAt(elapsed,geo),c=skyColors(sun.day);scene.userData.sunDirection=sun.direction;scene.userData.sky={...c,day:sun.day,direction:sun.direction,hour:sun.hour};scene.userData.localSolar=sun;
 rig.key.position.copy(sun.direction).multiplyScalar(38).add(rig.key.target.position);rig.key.intensity=3.15*sun.day;rig.hemi.intensity=.13+1.07*sun.day;rig.key.color.set(0xead4ae).lerp(new T.Color(0xfff1dc),smooth(.05,.65,sun.direction.y));rig.key.castShadow=!!scene.userData.skyMesh&&sun.direction.y>.10;
 scene.fog.color.copy(c.horizon);scene.fog.density=.0055+.003*(1-sun.day);
 if(sun.day<.06&&!scene.userData.surfaceNightStars){const stars=makeStars(true,{upperOnly:true});stars.name='Authored night star field (not an astrometric sky)';stars.material.transparent=true;stars.material.depthWrite=false;stars.scale.setScalar(Math.max(1,(camera?.far||6000)*.9/480));stars.frustumCulled=false;scene.add(stars);scene.userData.surfaceNightStars=stars;}const stars=scene.userData.surfaceNightStars;if(stars){if(camera){stars.position.copy(camera.position);stars.scale.setScalar(Math.max(1,(camera.far||6000)*.9/480));}stars.visible=sun.day<.06;stars.material.opacity=Math.max(0,1-sun.day/.06);}
 const shader=scene.userData.skyMesh?.material;if(shader){shader.uniforms.zenith.value.copy(c.zenith);shader.uniforms.horizon.value.copy(c.horizon);shader.uniforms.ground.value.copy(c.ground);shader.uniforms.sunDir.value.copy(sun.direction);shader.uniforms.day.value=sun.day;}
}
