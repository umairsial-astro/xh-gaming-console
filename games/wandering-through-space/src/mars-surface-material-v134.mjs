import * as T from '../vendor/three/three.module.min.js';
import FIELDS from '../assets/terrain/mont-mercou-reflectance-v134.mjs';
const fields=FIELDS.fields.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),N=FIELDS.size;
const frac=x=>x-Math.floor(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function sample(a,u,v,ch){const x=frac(u)*N,y=frac(v)*N,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,j=(ix+1)%N,k=(iy+1)%N,at=(X,Y)=>a[(Y*N+X)*3+ch];
 return FIELDS.decodeOffset+FIELDS.decodeScale*((at(ix,iy)*(1-fx)+at(j,iy)*fx)*(1-fy)+(at(ix,k)*(1-fx)+at(j,k)*fx)*fy)/255;
}
// Only low-frequency RGB from two actual NASA Mont Mercou ground crops.
// This is a representative reflectance illustration, not mapped rocks/heights.
export function applySourceReflectance(color,x,z,mapped=false){
 const u=(x*.731+z*.682)/13.7,v=(-x*.682+z*.731)/13.7,a=(x*.934-z*.357)/28.1,b=(x*.357+z*.934)/28.1,weight=mapped?.42:.63;
 for(let k=0;k<3;k++){const f=clamp(.66*sample(fields[0],u,v,k)+.34*sample(fields[1],a,b,k),.75,1.25),mult=1+(f-1)*weight;if(k===0)color.r*=mult;else if(k===1)color.g*=mult;else color.b*=mult;}
 return color;
}
export function localUVPhase(x,z,x0,z0,period){return [(x-x0)/period+frac(x0/period),(z-z0)/period+frac(z0/period)];}
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
// CPU source optical color is sRGB bytes. Near ground source atlas is a
// broad chromatic/reflectance modulation, not an overpaint of local gravel.
// At distance the original actual mapped optical image dominates as before.
export function opticalDetailMix(r,g,b,or,og,ob,w,depth){
 const f=1-smooth((depth-12)/88),r0=r*clamp(or/153.7,.56,1.58),g0=g*clamp(og/125.8,.56,1.58),b0=b*clamp(ob/94.5,.56,1.58);
 return [r+(or+(r0-or)*f-r)*w,g+(og+(g0-og)*f-g)*w,b+(ob+(b0-ob)*f-b)*w];
}
// Keep exact prior slope shader on local cliff source. Mapped CTX / MDIM21
// optical uses depth-sensitive microtexture modulation, preserving detail.
export function attachMarsTerrainBlend(material,cliff,{optical=false}={}){
 material.terrainCliffMap=cliff;material.userData.secondaryTerrainMap=cliff;
 if(optical){cliff.userData??={};cliff.userData.terrainOpticalDetail=true;}
 material.onBeforeCompile=shader=>{
  shader.uniforms.terrainCliffMap={value:material.terrainCliffMap};
  shader.vertexShader='attribute vec2 terrainCliffUV; attribute float terrainMix; varying vec2 vTerrainCliffUV; varying float vTerrainMix;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvTerrainCliffUV=terrainCliffUV; vTerrainMix=terrainMix;');
  const blend=optical?'vec3 cliffSample=texture2D(terrainCliffMap,vTerrainCliffUV).rgb; float closeDetail=1.0-smoothstep(12.0,100.0,max(vViewPosition.z,0.0)); vec3 sourceTint=clamp(cliffSample/vec3(.323,.207,.113),vec3(.56),vec3(1.58)); vec3 nearMaterial=sampledDiffuseColor.rgb*sourceTint; vec3 mappedColor=mix(cliffSample,nearMaterial,closeDetail); sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,mappedColor,clamp(vTerrainMix,0.0,1.0)); diffuseColor *= sampledDiffuseColor;':'vec3 cliffSample=texture2D(terrainCliffMap,vTerrainCliffUV).rgb; sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,cliffSample,clamp(vTerrainMix,0.0,1.0)); diffuseColor *= sampledDiffuseColor;';
  shader.fragmentShader='uniform sampler2D terrainCliffMap; varying vec2 vTerrainCliffUV; varying float vTerrainMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;',blend));
 };
 material.customProgramCacheKey=()=>optical?'wts-mars-source-optical-detail-v134':'wts-continuous-terrain-v092';material.needsUpdate=true;return material;
}
export function applyMarsSurfaceMaps(materials,{albedo,normal=null,roughness=null,software=false}){
 albedo.userData??={};if(software)albedo.userData.cpuTerrainNear=true;else albedo.anisotropy=4;
 for(const m of new Set(materials)){
  if(m.map&&m.map!==albedo)m.map.dispose();m.map=albedo;m.color.set(0xf2e2ce);
  if(!software&&normal){if(m.normalMap&&m.normalMap!==normal)m.normalMap.dispose();m.normalMap=normal;m.normalScale.set(.61,.61);if(m.roughnessMap&&m.roughnessMap!==roughness)m.roughnessMap.dispose();m.roughnessMap=roughness;m.roughness=1;m.metalness=0;}
  m.needsUpdate=true;
 }
}
export const SOURCE_SURFACE_PROVENANCE=Object.freeze({micro:'NASA/JPL-Caltech/MSSS PIA16018, 0.448m tiled image derivative, 0.5mm source posting/effective ~1.5mm; visual normal and roughness proxies only',macro:FIELDS.source,optical:'Measured source CTX / NASA Viking MDIM21 regional optical; near-source colour modulation retains microtexture, not measured subpixel detail'});
