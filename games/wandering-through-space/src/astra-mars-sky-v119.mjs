// Actual authored Astra art (not NASA observations), from branch commit
// 480bd5a1b771ae1317c66bb3d0fbecafacdc064d. Original shader remains fallback.
import * as T from '../vendor/three/three.module.min.js';
const base=new URL('../assets/atmosphere/',import.meta.url);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const load=(path)=>new Promise((ok,no)=>new T.TextureLoader().load(new URL(path,base).href,tex=>{tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;ok(tex);},undefined,no));
export function installAstraSkyShader(material,dayMap,twilightMap){
 if(!material?.uniforms||typeof material.fragmentShader!=='string')return false;
 if(!material.userData.astraMars){
  const anchor='float angle=max(0.0,dot(d,normalize(sunDir)));';
  if(!material.fragmentShader.includes(anchor))return false;
  material.uniforms.astraDayMap={value:dayMap};material.uniforms.astraTwilightMap={value:twilightMap};material.uniforms.astraDayBlend={value:1};material.uniforms.astraTwilightExposure={value:1};
  const declarations='uniform sampler2D astraDayMap;uniform sampler2D astraTwilightMap;uniform float astraDayBlend;uniform float astraTwilightExposure;\n';
  material.fragmentShader=declarations+material.fragmentShader.replace(anchor,[
   'if(d.y>=0.0){float su=atan(sunDir.x,sunDir.z)/6.2831853;', 
   'vec2 uv=vec2(fract(atan(d.x,d.z)/6.2831853+0.5-su),0.5+asin(clamp(d.y,-1.0,1.0))/3.14159265);',
   'vec3 authored=mix(texture2D(astraTwilightMap,uv).rgb*astraTwilightExposure,texture2D(astraDayMap,uv).rgb,astraDayBlend);',
   'c=mix(c,authored,0.64);}',
   anchor].join('\n'));
  material.needsUpdate=true;material.userData.astraMars=true;
 }else{material.uniforms.astraDayMap.value=dayMap;material.uniforms.astraTwilightMap.value=twilightMap;}
 return true;
}
export function createAstraMarsSky(scene,particles,software=false,quality='balanced'){
 const art={disposed:false,scene,particles,software,tier:software||quality==='low'?'mobile':'desktop',observer:null,loading:null,pair:null,dust:null};
 if(typeof Image==='undefined')return art;
 load('particles/dust-soft-density.webp').then(dust=>{if(art.disposed){dust.dispose();return;}art.dust=dust;for(const {mesh} of particles){mesh.material.map=dust;mesh.material.needsUpdate=true;}}).catch(()=>{});
 if(!software)loadAstraMarsSkyContext(art,'low');return art;
}
export async function loadAstraMarsSkyContext(art,observer){
 if(!art||art.disposed||art.software||typeof Image==='undefined'||art.observer===observer||art.loading===observer)return false;
 art.loading=observer;const token={};art.token=token;
 const results=await Promise.allSettled(['day','twilight'].map(phase=>load('panoramas/mars-'+observer+'-'+phase+'-'+art.tier+'.webp')));
 const textures=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
 if(art.disposed||art.token!==token||textures.length!==2){textures.forEach(t=>t.dispose());if(art.token===token)art.loading=null;return false;}
 const material=art.scene.userData.skyMesh?.material;
 if(!installAstraSkyShader(material,textures[0],textures[1])){textures.forEach(t=>t.dispose());art.loading=null;return false;}
 art.pair?.forEach(t=>t.dispose());art.pair=textures;art.observer=observer;art.loading=null;return true;
}
export function updateAstraMarsSky(art,wx,sky){
 if(!art||art.disposed)return;
 const observer=(wx.altitudeM||0)>20000?'high':'low';if(!art.software&&art.observer!==observer&&art.loading!==observer)loadAstraMarsSkyContext(art,observer);
 const mat=art.scene.userData.skyMesh?.material;
 if(mat?.userData.astraMars){const y=sky?.direction?.y??0;mat.uniforms.astraDayBlend.value=clamp(wx.day);mat.uniforms.astraTwilightExposure.value=clamp((y+.23)/.21);}
}
export function disposeAstraMarsSky(art){if(!art)return;art.disposed=true;art.token=null;art.pair?.forEach(t=>t.dispose());art.dust?.dispose();}
