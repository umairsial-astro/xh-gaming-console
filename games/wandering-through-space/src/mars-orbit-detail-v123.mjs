import * as T from '../vendor/three/three.module.min.js';
// NASA Trek MDIM21 actual level 5 mosaic, source 64 tiles. Art uses no new relief.
export const GALE_ORBIT_REGION=Object.freeze({west:112.5,south:-28.125,east:157.5,north:16.875,fadeDegrees:5.625,credit:'NASA Viking / NASA Ames / USGS Astrogeology',pixelDegrees:45/2048,source:'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m'});
const clamp=x=>Math.max(0,Math.min(1,x));
export function regionalUV(u,v){const b=GALE_ORBIT_REGION,lon=u*360-180,lat=v*180-90,x=(lon-b.west)/(b.east-b.west),y=(lat-b.south)/(b.north-b.south),d=Math.min(lon-b.west,b.east-lon,lat-b.south,b.north-lat),f=clamp(d/b.fadeDegrees);return {u:x,v:y,mix:f*f*(3-2*f)};}
export function applyRegionalCoordinates(g){
 const uv=g.attributes.uv,p=[],weights=[];
 for(let i=0;i<uv.count;i++){let a=regionalUV(uv.getX(i),uv.getY(i));p.push(a.u,a.v);weights.push(a.mix);}
 g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(p,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(weights,1));
 return g;
}
export function applyRegionalMaterial(mat,tex){
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=4;
 mat.userData.secondaryTerrainMap=tex;
 mat.customProgramCacheKey=()=> 'Mars orbital MDIM21 regional blend v123';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.galeMap={value:tex};
  shader.vertexShader='attribute vec2 terrainCliffUV; attribute float terrainMix; varying vec2 vGaleUV; varying float vGaleMix;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvGaleUV=terrainCliffUV; vGaleMix=terrainMix;');
  shader.fragmentShader='uniform sampler2D galeMap; varying vec2 vGaleUV; varying float vGaleMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', 'vec3 regionalSample=texture2D(galeMap,vGaleUV).rgb; sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,regionalSample,clamp(vGaleMix,0.0,1.0)); diffuseColor *= sampledDiffuseColor;'));
 };
 mat.addEventListener('dispose',()=>tex.dispose());mat.needsUpdate=true;
 return mat;
}
export const GALE_ATLAS=Object.freeze({west:112.5,south:-28.125,east:157.5,north:16.875,innerWest:130.78125,innerSouth:-9.84375,innerEast:142.03125,innerNorth:1.40625,fadeDegrees:5.625});
export function atlasAxis(x,a,b,c,d){return x<b?.125*(x-a)/(b-a):x<c?.125+.75*(x-b)/(c-b):.875+.125*(x-c)/(d-c);}
export function atlasUV(u,v){const b=GALE_ATLAS,lon=u*360-180,lat=v*180-90;return {u:atlasAxis(lon,b.west,b.innerWest,b.innerEast,b.east),v:atlasAxis(lat,b.south,b.innerSouth,b.innerNorth,b.north),mix:regionalUV(u,v).mix};}
export function applyAtlasMaterial(mat,tex){
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=4;tex.userData.marsAtlas=true;tex.userData.orbitalBilinear=true;mat.map.userData.orbitalBilinear=true;
 mat.userData.secondaryTerrainMap=tex;
 mat.customProgramCacheKey=()=> 'Mars optical multiresolution atlas v123';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.galeMap={value:tex};
  shader.vertexShader='varying vec2 vMarsUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMarsUV=uv;');
  shader.fragmentShader='uniform sampler2D galeMap; varying vec2 vMarsUV;\nfloat axisMars(float x,float a,float b,float c,float d){return x<b?0.125*(x-a)/(b-a):x<c?0.125+0.75*(x-b)/(c-b):0.875+0.125*(x-c)/(d-c);}\n'+shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', 'float lon=vMarsUV.x*360.0-180.0; float lat=vMarsUV.y*180.0-90.0; float edge=min(min(lon-112.5,157.5-lon),min(lat+28.125,16.875-lat)); vec2 atlasUV=vec2(axisMars(lon,112.5,130.78125,142.03125,157.5),axisMars(lat,-28.125,-9.84375,1.40625,16.875)); vec3 regionalSample=texture2D(galeMap,atlasUV).rgb; sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,regionalSample,smoothstep(0.0,5.625,edge)); diffuseColor *= sampledDiffuseColor;'));
 };
 mat.addEventListener('dispose',()=>tex.dispose());mat.needsUpdate=true;return mat;
}
