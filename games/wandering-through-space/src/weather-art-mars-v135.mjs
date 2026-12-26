import {updateCatalogueSky} from './catalogue-night-sky-v148.mjs';
// Source-referenced Mars visual weather. Weather quantities come unchanged from
// simulated environment model; palette, wisps and optical scatter are illustrative.
import * as T from '../vendor/three/three.module.min.js';
import {conditionsAt} from './atmosphere-survival-mars-v119.mjs';
export {conditionsAt};
import {createAstraMarsSky,updateAstraMarsSky,disposeAstraMarsSky} from './astra-mars-sky-v135.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
const hash=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
const mod=(x,n)=>((x%n)+n)%n;
export function marsOptics(wx,sky){
 const d=clamp(wx.dust),day=clamp(wx.day??sky?.day??1),h=Math.max(0,wx.altitudeM||0),p=Math.exp(-h/11000),twilight=(1-smooth(.07,.24,Math.abs(sky?.direction?.y??1)))*smooth(-.16,-.02,sky?.direction?.y??1),dusk=smooth(.05,.8,d);
 const zen=mix(0x080705,0x755745,day).lerp(mix(0x211a17,0x9e7859,day),dusk).multiplyScalar(.009+.991*Math.pow(p,.65));
 const horizon=mix(0x17110f,0xc7966b,day).lerp(mix(0x32271d,0xc2a280,day),dusk).multiplyScalar(.015+.985*Math.pow(p,.32));
 return {zenith:zen,horizon,ground:horizon.clone().multiplyScalar(.72),twilight,pressureVisual:p,dust:d,day};
}
export function applyWeather(scene,wx){
 if(!scene?.fog||!wx)return;
 const rig=scene.userData.solarRig,sky=scene.userData.sky,o=marsOptics(wx,sky);
 scene.fog.density=wx.fogDensity;scene.fog.color.copy(o.horizon);const starVisibility=Math.max(0,1-(wx.dust||0)/.55)*Math.max(0,1-wx.day/.06);if(scene.userData.solarCamera){const rec=updateCatalogueSky(scene,scene.userData.solarCamera,{body:'mars',seconds:scene.userData.solarElapsed,context:scene.userData.solarContext,visibility:starVisibility,upperOnly:true,mobile:scene.userData.astraMarsArt?.software||scene.userData.astraMarsArt?.tier==='mobile'});if(rec?.asset)scene.userData.surfaceNightStars=rec.asset.mesh;}
 if(sky){sky.zenith.copy(o.zenith);sky.horizon.copy(o.horizon);sky.ground.copy(o.ground);sky.marsOptics=o;}
 const shader=scene.userData.skyMesh?.material;if(shader?.uniforms){shader.uniforms.zenith.value.copy(o.zenith);shader.uniforms.horizon.value.copy(o.horizon);shader.uniforms.ground.value.copy(o.ground);}
 if(rig&&sky){rig.key.intensity=3.15*o.day*(1-.54*o.dust);rig.hemi.intensity=.13+1.07*o.day*(1-.23*o.dust);rig.hemi.color.set(0xc1d2de).lerp(o.horizon,.30+.32*o.dust);}
 updateAstraMarsSky(scene.userData.astraMarsArt,wx,sky);
}
export function makeAtmosphericFlow(scene,software=false,quality='balanced'){
 const near=software?14:quality==='low'?24:quality==='high'?54:34,far=software?5:quality==='low'?7:quality==='high'?16:11;
 const group=new T.Group();group.name='Terrain-following advected Mars dust';group.userData.atmosphereFx=true;scene.add(group);
 const geom=new T.PlaneGeometry(1,1);const particles=[];
 for(let i=0;i<near+far;i++){const layer=i<near?'near':'far';const material=new T.MeshBasicMaterial({color:0xb5a693,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});const mesh=new T.Mesh(geom,material);mesh.renderOrder=5;mesh.visible=false;group.add(mesh);particles.push({mesh,i,seed:hash(i*3+7),layer});}
 const astra=createAstraMarsSky(scene,particles,software,quality);scene.userData.astraMarsArt=astra;
 return {group,particles,geom,scene,astra,advectX:0,advectZ:0,farX:0,farZ:0,lastTime:null,near,far,axes:new T.Matrix4(),xaxis:new T.Vector3(),yaxis:new T.Vector3(),zaxis:new T.Vector3()};
}
export function wrappedParticlePosition(origin,period,seed,offset){return origin+mod(seed*period+offset-origin+period*.5,period)-period*.5;}
export function updateAtmosphericFlow(fx,camera,terrainHeight,wx,elapsedRealSeconds=0,{visible=true,reducedMotion=false}={}){
 if(!fx||!wx||!camera)return;
 const origin=camera.getWorldPosition(new T.Vector3()),dust=clamp(wx.dust),strength=smooth(.13,.83,dust),v=wx.windVectorMps||[0,0,0],windX=Number.isFinite(v[0])?v[0]:0,windZ=Number.isFinite(v[2])?v[2]:0,speed=Math.hypot(windX,windZ),t=Number.isFinite(elapsedRealSeconds)?elapsedRealSeconds:0,dt=fx.lastTime===null?0:clamp(t-fx.lastTime,0,.25);fx.lastTime=t;
 // Wind is integrated, not multiplied by wall time. Particle centres do not
 // slide when the player moves; only invisible outer-edge particles wrap.
 fx.advectX=mod(fx.advectX+windX*dt*.72,36);fx.advectZ=mod(fx.advectZ+windZ*dt*.72,36);fx.farX=mod(fx.farX+windX*dt*.9,100);fx.farZ=mod(fx.farZ+windZ*dt*.9,100);
 const altitude=Math.max(0,origin.y-terrainHeight(origin.x,origin.z)),thin=1-smooth(4,45,altitude);
 fx.group.visible=visible&&strength>.007&&!reducedMotion;if(!fx.group.visible)return;
 const nx=speed>.01?windX/speed:1,nz=speed>.01?windZ/speed:0;
 const loaded=!!fx.astra?.dust; // avoid solid rectangle placeholders during decode
 for(const {mesh,i,seed,layer} of fx.particles){
  const far=layer==='far',period=far?100:36,ax=far?fx.farX:fx.advectX,az=far?fx.farZ:fx.advectZ;
  const x=wrappedParticlePosition(origin.x,period,hash(i+17),ax),z=wrappedParticlePosition(origin.z,period,hash(i+119),az);
  const dist=Math.hypot(x-origin.x,z-origin.z),edge=1-smooth(period*.34,period*.48,Math.max(Math.abs(x-origin.x),Math.abs(z-origin.z)));
  const density=far?smooth(.42,.95,dust):strength,falloff=far?smooth(9,22,dist):1-smooth(11,24,dist);
  const height=far?.55+Math.pow(hash(i+20),1.5)*(4+strength*4):.035+Math.pow(hash(i+20),2.6)*(1.1+strength*2.2);
  const y=terrainHeight(x,z)+height,eyeDist=Math.hypot(x-origin.x,y-origin.y,z-origin.z);
  mesh.visible=loaded&&edge*falloff*density>0.015&&eyeDist>(far?7:.5)&& (far||thin>.01);
  if(!mesh.visible)continue;
  mesh.position.set(x,y,z);
  mesh.material.color.copy(fx.scene.fog.color).lerp(new T.Color(0x80694f),far?.08:.28);
  mesh.material.opacity=(far?.19:.30)*density*edge*falloff*(.56+.44*seed)*(far?1:thin)*(.28+.72*(wx.day??1));
  mesh.scale.set(far?7+seed*10+speed*.16:.45+seed*1.15+speed*.045,far?1.5+seed*3.3:.16+seed*.33,1);
  // Long axis follows horizontal wind, broadside faces camera while preserving
  // that projected axis. No camera-relative screen overlay or opaque depth writes.
  fx.xaxis.set(nx,0,nz);fx.zaxis.copy(origin).sub(mesh.position);fx.zaxis.addScaledVector(fx.xaxis,-fx.zaxis.dot(fx.xaxis));if(fx.zaxis.lengthSq()<1e-6)fx.zaxis.set(-nz,0,nx);fx.zaxis.normalize();fx.yaxis.crossVectors(fx.zaxis,fx.xaxis).normalize();fx.axes.makeBasis(fx.xaxis,fx.yaxis,fx.zaxis);mesh.quaternion.setFromRotationMatrix(fx.axes);
 }
}
export function disposeAtmosphericFlow(fx){if(!fx)return;disposeAstraMarsSky(fx.astra);if(fx.scene.userData.astraMarsArt===fx.astra)delete fx.scene.userData.astraMarsArt;fx.scene.remove(fx.group);fx.geom.dispose();for(const {mesh} of fx.particles)mesh.material.dispose();}
