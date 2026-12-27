// Educational surface art only. The actual supplied Pluto weather profile
// describes tenuous nitrogen + organic aerosol haze, not measured local sky
// radiance. Render a narrow illustrative blue limb/horizon; no fog, cloud,
// precipitation, physical heating, weather solver or movement modifications.
import * as T from '../vendor/three/three.module.min.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q);};
export const PLUTO_HAZE_BAND=Object.freeze({above:.16,below:.035});
export function plutoHazeWeight(y,opacity){
 return opacity*(1-smooth(0,y>=0?PLUTO_HAZE_BAND.above:PLUTO_HAZE_BAND.below,Math.abs(y)));
}
export function plutoHazeSample(v,elevation){
 const color=v.profile?.palette?.haze||'#6685ad';
 // Bounded artistic visibility only, using sampled illustrative haze opacity
 // and the existing solar-phase direction. No conversion to measured radiance.
 const alpha=clamp(Number(v.weather?.hazeOpacity)||0,0,.06)*smooth(-.12,.025,elevation);
 return {alpha,color:new T.Color(color),source:'Profile-based illustrative organic haze · not observed local weather or measured radiance'};
}
export function plutoSkyColor(sky,y,out=new T.Color()){
 const p=sky.plutoHaze,base=sky.zenith;if(!p)return out.copy(base);
 return out.copy(base).lerp(p.color,plutoHazeWeight(y,p.alpha));
}
// GPU-only background mesh, camera-centred and behind all rendered source
// geometry. The software renderer uses the same directional mix, no mesh cost.
export function attachPlutoHazeSky(v,software){
 if(v.id!=='pluto'||software||v.plutoHazeMesh)return;
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,toneMapped:false,fog:false,uniforms:{
   baseSky:{value:v.sky.clone()},hazeColor:{value:new T.Color()},hazeAlpha:{value:0}
  },
  vertexShader:`varying vec3 horizonDirection; void main(){horizonDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec3 baseSky;uniform vec3 hazeColor;uniform float hazeAlpha;varying vec3 horizonDirection;
  void main(){float y=normalize(horizonDirection).y;float band=y>=0.0?${PLUTO_HAZE_BAND.above}:${PLUTO_HAZE_BAND.below};float w=hazeAlpha*(1.0-smoothstep(0.0,band,abs(y)));gl_FragColor=vec4(mix(baseSky,hazeColor,w),1.0);
  #include <colorspace_fragment>
  }`});
 const mesh=new T.Mesh(new T.SphereGeometry(1,32,24),material);
 mesh.name='Pluto / representative narrow organic haze sky background';
 mesh.renderOrder=-10000;mesh.frustumCulled=false;v.scene.add(mesh);v.plutoHazeMesh=mesh;return mesh;
}
export function updatePlutoHaze(v,elevation){
 if(v.id!=='pluto')return;
 const sky=v.scene.userData.sky,p=plutoHazeSample(v,elevation);
 sky.plutoHaze=p;
 // fallback painter and metadata receive the same low-opacity horizon color.
 plutoSkyColor(sky,0,sky.horizon);
 if(v.plutoHazeMesh){const u=v.plutoHazeMesh.material.uniforms;u.baseSky.value.copy(sky.zenith);u.hazeColor.value.copy(p.color);u.hazeAlpha.value=p.alpha;}
}
export function positionPlutoHaze(v,camera){
 if(!v.plutoHazeMesh)return;
 v.plutoHazeMesh.position.copy(camera.getWorldPosition(new T.Vector3()));
 v.plutoHazeMesh.scale.setScalar(Math.max(10,Math.min(500,camera.far*.6)));
}
const table=Uint8Array.from({length:4097},(_,i)=>{const x=i/4096;return Math.round(255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055));});
const byte=x=>table[clamp(Math.round(x*4096),0,4096)];
export function renderPlutoSkyPixels(camera,sky,w,h){
 const d=new Uint8ClampedArray(w*h*4),e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,base=sky.zenith,haze=sky.plutoHaze;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=(2*(x+.5)/w-1)/p[0],b=(1-2*(y+.5)/h)/p[5],dirY=(e[1]*a+e[5]*b-e[9])/Math.hypot(a,b,1);
  const t=plutoHazeWeight(dirY,haze.alpha),k=(y*w+x)*4;
  d[k]=byte(base.r+(haze.color.r-base.r)*t);d[k+1]=byte(base.g+(haze.color.g-base.g)*t);d[k+2]=byte(base.b+(haze.color.b-base.b)*t);d[k+3]=255;
 }return d;
}
const canvases=new WeakMap();
export function paintPlutoSky(ctx,w,h,camera,sky){
 if(typeof document==='undefined'||!ctx?.drawImage)return false;
 let r=canvases.get(ctx);if(!r){const canvas=document.createElement('canvas');r={canvas,ctx:canvas.getContext('2d')};canvases.set(ctx,r);}
 if(!r.ctx)return false;
 const sw=Math.min(w,192),sh=Math.max(1,Math.round(sw*h/w));if(r.canvas.width!==sw||r.canvas.height!==sh){r.canvas.width=sw;r.canvas.height=sh;}
 const im=r.ctx.createImageData(sw,sh);im.data.set(renderPlutoSkyPixels(camera,sky,sw,sh));r.ctx.putImageData(im,0,0);ctx.drawImage(r.canvas,0,0,w,h);return true;
}
export function plutoWeatherText(q){
 const tendency=q.volatileExchange==='sublimation tendency'?'N₂ sublimation tendency':q.volatileExchange==='condensation tendency'?'N₂ condensation tendency':'N₂ volatile cycle';
 return {reading:'REP. N₂ ICE '+q.temperatureK.toFixed(1)+' K · '+q.pressurePa.toFixed(2)+' Pa · '+tendency,title:'Illustrative volatile-ice thermal cycle and tenuous organic haze; representative wind '+q.windMps.toFixed(1)+' m/s. Not measured local weather, radiance, or a forecast. No rain, clouds or dust storms.',objective:'PLUTO · ILLUSTRATIVE ICE SURVEY',detail:'240 m source-informed reconstruction · not georeferenced · representative N₂ haze/thermal cycle'};
}
