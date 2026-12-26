// Combine the existing NASA source optical layers on one opaque measured
// Mars globe. No lifted coplanar patches, no overlapping depth geometry.
import * as T from '../vendor/three/three.module.min.js';
export const GLOBE_OPTICAL_BOUNDS=Object.freeze({regional:{left:-12017.01875570187,top:-12179.098006741804,right:14031.432304344808,bottom:13869.353053304874},local:{left:-772,top:-768,right:764,bottom:768}});
const K=3396190*Math.PI/180;
export function globeSourceUV(u,v,b){const x=(u*360-180-137.4)*K,z=(-4.6-(v*180-90))*K;if(x<b.left||x>b.right||z<b.top||z>b.bottom)return null;return [(x-b.left)/(b.right-b.left),1-(z-b.top)/(b.bottom-b.top)];}
const fallback=(mat,rec)=>rec.regionalAtlas||mat.map;
export function applyMarsGlobeComposite(mat,rec){
 if(!mat?.map)return false;const atlas=rec.regionalAtlas,regional=rec.regionalTexture,local=rec.localTexture;
 if(atlas){atlas.userData.marsAtlas=true;atlas.userData.orbitalBilinear=true;mat.userData.secondaryTerrainMap=atlas;}
 // The exact CPU raster sees these source maps on the same geometry; no
 // changes to other scene materials or terrain paths.
 const state=mat.userData.marsGlobeComposite||{regional:null,local:null,regionalOpacity:0,localOpacity:0};mat.userData.marsGlobeComposite=state;state.regional=regional||null;state.local=local||null;state.regionalOpacity=regional?(rec.regionalOpacity??0):0;state.localOpacity=local?(rec.localOpacity??0):0;
 if(!mat.userData.marsCompositeInstalled){
  mat.userData.marsCompositeInstalled=true;
  mat.customProgramCacheKey=()=> 'Mars opaque optical composite v146';
  mat.onBeforeCompile=shader=>{
   const u=shader.uniforms;u.galeAtlas={value:fallback(mat,rec)};u.galeAtlasEnabled={value:rec.regionalAtlas?1:0};u.galeCTX={value:rec.regionalTexture||mat.map};u.galeNAC={value:rec.localTexture||mat.map};u.galeCTXOpacity={value:state.regionalOpacity};u.galeNACOpacity={value:state.localOpacity};mat.userData.marsCompositeUniforms=u;
   shader.vertexShader='varying vec2 vMarsUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMarsUV=uv;');
   shader.fragmentShader='uniform sampler2D galeAtlas;uniform float galeAtlasEnabled;uniform sampler2D galeCTX;uniform sampler2D galeNAC;uniform float galeCTXOpacity;uniform float galeNACOpacity;varying vec2 vMarsUV;\n'+
   'float axisMars(float x,float a,float b,float c,float d){return x<b?0.125*(x-a)/(b-a):x<c?0.125+0.75*(x-b)/(c-b):0.875+0.125*(x-c)/(d-c);}\n'+
   shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', [
    'float lon=vMarsUV.x*360.0-180.0;float lat=vMarsUV.y*180.0-90.0;float edge=min(min(lon-112.5,157.5-lon),min(lat+28.125,16.875-lat));',
    'if(galeAtlasEnabled>0.5&&edge>0.0){vec2 at=vec2(axisMars(lon,112.5,130.78125,142.03125,157.5),axisMars(lat,-28.125,-9.84375,1.40625,16.875));sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,texture2D(galeAtlas,at).rgb,smoothstep(0.0,5.625,edge));}',
    'vec2 xy=vec2((lon-137.4)*59274.69752330622,(-4.6-lat)*59274.69752330622);',
    'if(galeCTXOpacity>0.001&&xy.x>=-12017.01875570187&&xy.x<=14031.432304344808&&xy.y>=-12179.098006741804&&xy.y<=13869.353053304874){vec2 st=vec2((xy.x+12017.01875570187)/26048.45106004668,1.0-(xy.y+12179.098006741804)/26048.45106004668);vec4 p=texture2D(galeCTX,st);sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,p.rgb,p.a*galeCTXOpacity);}',
    'if(galeNACOpacity>0.001&&xy.x>=-772.0&&xy.x<=764.0&&xy.y>=-768.0&&xy.y<=768.0){vec2 st=vec2((xy.x+772.0)/1536.0,1.0-(xy.y+768.0)/1536.0);vec4 p=texture2D(galeNAC,st);sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,p.rgb,p.a*galeNACOpacity);}',
    'diffuseColor *= sampledDiffuseColor;'].join('\n')));
  };mat.needsUpdate=true;
 }
 const u=mat.userData.marsCompositeUniforms;if(u){u.galeAtlas.value=fallback(mat,rec);u.galeAtlasEnabled.value=atlas?1:0;u.galeCTX.value=regional||mat.map;u.galeNAC.value=local||mat.map;u.galeCTXOpacity.value=state.regionalOpacity;u.galeNACOpacity.value=state.localOpacity;}
 return true;
}
export function clearMarsGlobeComposite(mat){if(!mat)return;delete mat.userData.marsGlobeComposite;delete mat.userData.marsCompositeUniforms;delete mat.userData.marsCompositeInstalled;mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'';mat.needsUpdate=true;}
