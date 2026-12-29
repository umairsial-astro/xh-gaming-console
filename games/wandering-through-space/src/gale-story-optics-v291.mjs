import * as T from '../vendor/three/three.module.min.js';
export const GALE_STORY_OPTICS=Object.freeze({context:[-772,-768,764,768],local:[-128,-128,128,128],featherM:12,encoding:'gain=1+(byte-128)/320; original registered grayscale / prior measured macro field; optical only'});
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function regionUV(x,z,b){if(x<b[0]||x>b[2]||z<b[1]||z>b[3])return null;return [(x-b[0])/(b[2]-b[0]),1-(z-b[1])/(b[3]-b[1]),smooth(Math.min(x-b[0],b[2]-x,z-b[1],b[3]-z)/12)];}
export function sourceGain(context,local,x,z){const c=regionUV(x,z,GALE_STORY_OPTICS.context);if(!c||!context)return 1;
 const l=regionUV(x,z,GALE_STORY_OPTICS.local),byte=(t,u,v)=>t.data[(Math.min(t.height-1,Math.max(0,Math.floor((1-v)*t.height)))*t.width+Math.min(t.width-1,Math.max(0,Math.floor(u*t.width))))*4];
 const ce=Math.min(x+772,764-x,z+768,768-z),le=Math.min(x+128,128-x,z+128,128-z),a=byte(context,c[0],c[1]);const b=l&&local?a+(byte(local,l[0],l[1])-a)*smooth(le):a;return 1+(b-128)/320*smooth(ce);
}
const loadTexture=(url)=>new Promise((ok,fail)=>new T.TextureLoader().load(url,ok,undefined,fail));
export function createGaleStoryOptics({material,software,quality,isAlive,onReady,load=loadTexture}){
 let pending=null,disposed=false,ready=false,maps=[];
 const base=new URL('../assets/gale-story-optics/',import.meta.url),high=!software&&quality==='high';
 function request(){if(disposed||ready||pending||!isAlive()||typeof Image==='undefined')return pending;
  const names=['gale-context-modulation.webp',high?'gale-local-modulation-high.webp':'gale-local-modulation-low.webp'];
  const job=Promise.allSettled(names.map(n=>load(new URL(n,base).href))).then(rs=>{
   const got=rs.filter(r=>r.status==='fulfilled').map(r=>r.value);
   if(disposed||!isAlive()||got.length!==2||got[0].image?.width!==768||got[0].image?.height!==768||got[1].image?.width!==(high?1024:512)||got[1].image?.height!==(high?1024:512)){got.forEach(t=>t.dispose());return false;}
   for(const t of got){t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.NearestFilter;t.minFilter=T.LinearMipmapLinearFilter;t.userData.galeStoryRegistered=true;}
   maps=got;ready=true;install();onReady?.(high?'0.25m local / 2m context':'0.5m local / 2m context');return true;
  }).finally(()=>{if(pending===job)pending=null;});pending=job;return job;
 }
 function install(){if(!ready||disposed)return false;
  const prev=material.onBeforeCompile,key=material.customProgramCacheKey;
  if(material.userData.galeStoryOptics?.compile===prev)return true;
  const rec={context:maps[0],local:maps[1],compile:null};rec.compile=function(shader,renderer){
   prev?.call(this,shader,renderer);
   shader.uniforms.galeStoryContext={value:rec.context};shader.uniforms.galeStoryLocal={value:rec.local};
   shader.vertexShader='attribute vec3 galeStoryXZ; varying vec3 vGaleStoryXZ;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvGaleStoryXZ=galeStoryXZ;');
   shader.fragmentShader='uniform sampler2D galeStoryContext; uniform sampler2D galeStoryLocal; varying vec3 vGaleStoryXZ;\nfloat galeStoryEdge(vec2 p,vec4 b){return min(min(p.x-b.x,b.z-p.x),min(p.y-b.y,b.w-p.y));}\nvec2 galeStoryUV(vec2 p,vec4 b){return vec2((p.x-b.x)/(b.z-b.x),1.0-(p.y-b.y)/(b.w-b.y));}\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec4 gbc=vec4(-772.0,-768.0,764.0,768.0);vec4 gbl=vec4(-128.0,-128.0,128.0,128.0);float gc=galeStoryEdge(vGaleStoryXZ.xy,gbc);
if(vGaleStoryXZ.z>.5&&gc>0.0){float gl=galeStoryEdge(vGaleStoryXZ.xy,gbl);float gq=(gl>0.0?texture2D(galeStoryLocal,galeStoryUV(vGaleStoryXZ.xy,gbl)).r:texture2D(galeStoryContext,galeStoryUV(vGaleStoryXZ.xy,gbc)).r)*255.0;if(gl>0.0&&gl<1.0)gq=mix(texture2D(galeStoryContext,galeStoryUV(vGaleStoryXZ.xy,gbc)).r*255.0,gq,smoothstep(0.0,1.0,gl));float gg=1.0+(gq-128.0)/320.0*smoothstep(0.0,1.0,gc);diffuseColor.rgb*=gg*gg;}`);
  };
  material.defaultAttributeValues={...(material.defaultAttributeValues||{}),galeStoryXZ:[0,0,0]};material.onBeforeCompile=rec.compile;material.customProgramCacheKey=()=>key.call(material)+'|gale-story-optics-v291';material.userData.galeStoryOptics=rec;material.needsUpdate=true;return true;
 }
 return {request,install,get ready(){return ready;},dispose(){disposed=true;for(const t of maps)t.dispose();maps=[];delete material.userData.galeStoryOptics;}};
}
