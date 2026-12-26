// Visual Mars-inspired atmosphere, simulated with inexpensive depth-aware world-space streaks.
// No video, overlays or arbitrary screen-space particles. Works in GPU and
// existing CPU raster because all visible elements are ordinary Mesh geometry.
import * as T from '../vendor/three/three.module.min.js';
import {conditionsAt} from './atmosphere-survival-mars-v119.mjs';
export {conditionsAt};
import {createAstraMarsSky,updateAstraMarsSky,disposeAstraMarsSky} from './astra-mars-sky-v119.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
const TAU=2*Math.PI,hash=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
const fpart=n=>((n%1)+1)%1;
export function applyWeather(scene,wx){
 if(!scene?.fog||!wx)return;
 scene.fog.density=wx.fogDensity;
 const rig=scene.userData.solarRig,sky=scene.userData.sky,day=Number.isFinite(wx.day)?wx.day:sky?.day??1,d=clamp(wx.dust);
 // NASA Mars descriptions and Viking/Curiosity dusty sky reference.
 // Artistic colors, not a measured sky spectrum or optical depth.
 const hi=(wx.altitudeM||0)>20000;
 // CPU gradients sampled from the authored Astra mobile panorama pixels.
 const clearZen=mix(hi?0x000000:0x040302,hi?0x070503:0x603e2f,day),clearHorizon=mix(hi?0x37261f:0x4f362c,hi?0x7f573c:0xb77e57,day);
 const dustyZen=mix(0x281e18,0xb17c54,day),dustyHorizon=mix(0x493323,0xd0a06d,day);
 const zenith=clearZen.lerp(dustyZen,smoothDust(d)),horizon=clearHorizon.lerp(dustyHorizon,smoothDust(d));
 scene.fog.color.copy(horizon);
 if(sky){sky.zenith.copy(zenith);sky.horizon.copy(horizon);}
 const shader=scene.userData.skyMesh?.material;
 if(shader?.uniforms){shader.uniforms.zenith.value.copy(zenith);shader.uniforms.horizon.value.copy(horizon);}
 if(rig&&sky){rig.key.intensity=3.15*day*(1-.54*d);rig.hemi.intensity=.13+1.07*day*(1-.23*d);}updateAstraMarsSky(scene.userData.astraMarsArt,wx,sky);
}
function smoothDust(d){const a=clamp((d-.10)/.8);return a*a*(3-2*a);}
export function makeAtmosphericFlow(scene,software=false,quality='balanced'){
 let count=software?18:quality==='low'?28:quality==='high'?78:46;
 const group=new T.Group();group.name='Wind driven surface dust (non-colliding visual only)';group.userData.atmosphereFx=true;scene.add(group);
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([-0.5,0,0,-.28,.13,0,.38,.08,0,.5,0,0,.30,-.10,0,-.31,-.055,0],3));geom.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.22,1,.88,.81,1,.5,.8,.1,.19,.29],2));geom.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);geom.computeVertexNormals();
 const particles=[];
 for(let i=0;i<count;i++){const material=new T.MeshBasicMaterial({color:0xb5a693,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});const mesh=new T.Mesh(geom,material);mesh.renderOrder=5;mesh.visible=false;group.add(mesh);particles.push({mesh,i,seed:hash(i*3+7)});}
 const astra=createAstraMarsSky(scene,particles,software,quality);scene.userData.astraMarsArt=astra;return {group,particles,geom,scene,astra};
}
// camera world-space; terrainHeight is the same collision surface. Render one
// stable flow volume around camera, at most ~312 tiny triangles on high.
export function updateAtmosphericFlow(fx,camera,terrainHeight,wx,elapsedRealSeconds=0,{visible=true,reducedMotion=false}={}){
 if(!fx||!wx||!camera)return;
 const origin=camera.getWorldPosition(new T.Vector3()),dust=clamp(wx.dust), strength=clamp((dust-.1)*1.12);
 fx.group.visible=visible&&strength>.015&&!reducedMotion;
 if(!fx.group.visible)return;
 const v=wx.windVectorMps||[0,0,0],speed=Math.hypot(v[0],v[2]),yaw=Math.atan2(v[2],v[0]);
 const t=Number.isFinite(elapsedRealSeconds)?elapsedRealSeconds:0,limit=fx.particles.length*clamp(.22+strength);
 for(const {mesh,i,seed} of fx.particles){
  mesh.visible=i<limit;if(!mesh.visible)continue;
  // 28 m square bounded flow; deterministic relocation, mostly near ground.
  const x=origin.x+(fpart(hash(i+17)+v[0]*t/60)-.5)*28;
  const z=origin.z+(fpart(hash(i+119)+v[2]*t/60)-.5)*28;
  const height=.08+Math.pow(hash(i+20),2.3)*(1.2+strength*2.4);
  mesh.position.set(x,terrainHeight(x,z)+height,z);
  const dist=Math.hypot(x-origin.x,z-origin.z),far=1-smoothDust(clamp((dist-9)/7));
  mesh.material.opacity=clamp((.02+.11*strength)*(.55+seed*.45)*far);
  const length=.15+seed*.55+speed*.034*strength;
  mesh.scale.set(length,.08+seed*.16,1);
  // Three's Y rotation maps local +X to world X/-Z.
  mesh.rotation.set(.20*Math.sin(i+TAU*t*.07),-yaw,.06*Math.sin(i*7));
 }
}
export function disposeAtmosphericFlow(fx){if(!fx)return;disposeAstraMarsSky(fx.astra);if(fx.scene.userData.astraMarsArt===fx.astra)delete fx.scene.userData.astraMarsArt;fx.scene.remove(fx.group);fx.geom.dispose();for(const {mesh} of fx.particles)mesh.material.dispose();}
