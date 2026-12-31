// Optional visual-only wider measured Gale relief. Does NOT expand survey
// collision, change source field, game position, mission or launch permissions.
import * as T from '../vendor/three/three.module.min.js';
import GRID from '../assets/mars-wide-playable/mola-grid-v126.mjs';
import {decodeSourceArray} from './source-array-decode-v151.mjs';
import {GALE_SURVEY_RADIUS_M as R,GALE_SURVEY_PROJECTED as PROJ,GALE_SURVEY_DATUM_M as DATUM} from './gale-survey-source-v218.mjs';
const RAD=Math.PI/180,COS=Math.cos(PROJ[1]/R),CTX=[137.197265625,-4.833984375,137.63671875,-4.39453125],B=GRID.bounds,EXTENT=10500,clamp=(q,a,b)=>Math.max(a,Math.min(b,q)),smooth=(a,b,q)=>{q=clamp((q-a)/(b-a),0,1);return q*q*(3-2*q);};
const [W,H]=GRID.grid,raw=decodeSourceArray(GRID.height,Uint8Array),dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),heights=Float32Array.from({length:W*H},(_,i)=>dv.getFloat32(i*4,true));
export const ASTRA_GALE_HORIZON=Object.freeze({extentM:EXTENT,nominalMolaPostingM:GRID.spacingM,source:'NASA MGS MOLA MEGDR 128ppd · ~463 m native elevation; NASA/JPL-Caltech/MSSS MRO CTX NASA Trek historical optical ~20m/px, NASA/USGS global MDIM2.1 only for CTX missing pixels; source interpolated visual-only horizon; optional CTX tint harmonization from actual local overlap; not walkable terrain'});
function geo(x,z){return [(PROJ[0]+x/COS)/R/RAD,(PROJ[1]-z)/R/RAD];}
function uv(x,z){const [lon,lat]=geo(x,z);return [(lon-CTX[0])/(CTX[2]-CTX[0]),(lat-CTX[1])/(CTX[3]-CTX[1])];}
export function horizonMola(x,z){const [lon,lat]=geo(x,z);if(lon<B[0]||lon>B[2]||lat<B[1]||lat>B[3])return null;
 const u=clamp((lon-B[0])/(B[2]-B[0])*W-.5,0,W-1),v=clamp((B[3]-lat)/(B[3]-B[1])*H-.5,0,H-1),i=Math.floor(u),j=Math.floor(v),I=Math.min(W-1,i+1),J=Math.min(H-1,j+1),a=u-i,b=v-j;
 return ((heights[j*W+i]*(1-a)+heights[j*W+I]*a)*(1-b)+(heights[J*W+i]*(1-a)+heights[J*W+I]*a)*b)-DATUM;
}
function rgba(image){if(image?.data&&image.data.length===image.width*image.height*4)return {data:image.data,w:image.width,h:image.height};if(!image||!globalThis.document?.createElement)throw Error('Actual source image decode unavailable');const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const g=c.getContext('2d',{willReadFrequently:true});if(!g)throw Error('Actual source readback unavailable');g.drawImage(image,0,0);return {data:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};}
// Real task yield: scheduler.yield where supported, timer otherwise. A
// microtask-only promise would still block input and rendering.
const defaultYield=()=>typeof globalThis.scheduler?.yield==='function'?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0));
const WORK_BUDGET_MS=5;
async function compositeOptical(ctx,mdim,local,harmonize,alive,yieldToHost){
 if(!alive())return null;const c=rgba(ctx.image);await yieldToHost('readback-ctx');if(!alive())return null;const m=rgba(mdim.image);
 if(c.w!==1280||c.h!==1280||m.w!==512||m.h!==256)throw Error('Unexpected registered horizon image dimensions');
 const data=new Uint8Array(c.data);let missing=0,partial=0;const gain=[1,1,1];if(harmonize){const l=rgba(local.image),samples=[[],[],[]];for(let z=-620;z<=620;z+=40)for(let x=-620;x<=620;x+=40){const st=uv(x,z),i=Math.floor(st[0]*c.w),j=Math.floor((1-st[1])*c.h),k=(j*c.w+i)*4,lx=Math.floor((x/COS+772)/1536*l.w),lz=Math.floor((z+768)/1536*l.h),q=(lz*l.w+lx)*4;if(c.data[k+3]===255&&l.data[q+3]===255)for(let k2=0;k2<3;k2++)samples[k2].push(l.data[q+k2]/Math.max(1,c.data[k+k2]));}for(let k=0;k<3;k++){samples[k].sort((a,b)=>a-b);gain[k]=clamp(samples[k][samples[k].length>>1]||1,.75,1.8);}}
 // Same source-coordinate arithmetic and RGB rounding as v228. Longitude,
 // X weight and fallback column are constant per column, latitude and row
 // weight per row. The monotonic fade at max(|X|,|Z|) equals min(axis fades).
 // The source image remains byte-identical to v228 across both tint modes.
 const cols=new Uint16Array(c.w),wx=new Float64Array(c.w),factors=new Float64Array(c.w*3);
 for(let i=0;i<c.w;i++){const lon=CTX[0]+(i+.5)/c.w*(CTX[2]-CTX[0]),x=(lon*RAD*R-PROJ[0])*COS,weight=harmonize?1-smooth(1000,6000,Math.abs(x)):0;cols[i]=clamp(Math.floor((lon+180)/360*m.w),0,m.w-1);wx[i]=weight;for(let k=0;k<3;k++)factors[i*3+k]=1+(gain[k]-1)*weight;}
 await yieldToHost('before-rows');if(!alive())return null;let sliceStart=performance.now();
 for(let j=0;j<c.h;j++){
  const lat=CTX[3]-(j+.5)/c.h*(CTX[3]-CTX[1]),z=PROJ[1]-lat*RAD*R,wz=harmonize?1-smooth(1000,6000,Math.abs(z)):0,my=clamp(Math.floor((90-lat)/180*m.h),0,m.h-1),row=my*m.w*4,rf0=1+(gain[0]-1)*wz,rf1=1+(gain[1]-1)*wz,rf2=1+(gain[2]-1)*wz;
  for(let i=0;i<c.w;i++){
   const k=(j*c.w+i)*4,a=data[k+3],column=wx[i]<=wz,weight=column?wx[i]:wz;
   if(a===255&&weight===0)continue;
   const q=row+cols[i]*4,f0=column?factors[i*3]:rf0,f1=column?factors[i*3+1]:rf1,f2=column?factors[i*3+2]:rf2;
   if(a===0){missing++;data[k]=m.data[q];data[k+1]=m.data[q+1];data[k+2]=m.data[q+2];}
   else if(a===255){data[k]=Math.round(clamp(data[k]*f0,0,255));data[k+1]=Math.round(clamp(data[k+1]*f1,0,255));data[k+2]=Math.round(clamp(data[k+2]*f2,0,255));}
   else{partial++;const t=a/255;data[k]=Math.round(clamp(data[k]*f0,0,255)*t+m.data[q]*(1-t));data[k+1]=Math.round(clamp(data[k+1]*f1,0,255)*t+m.data[q+1]*(1-t));data[k+2]=Math.round(clamp(data[k+2]*f2,0,255)*t+m.data[q+2]*(1-t));}
   data[k+3]=255;
  }
  if(performance.now()-sliceStart>=WORK_BUDGET_MS){await yieldToHost('rows');if(!alive())return null;sliceStart=performance.now();}
 }
 if(!alive())return null;
 const texture=new T.DataTexture(data,c.w,c.h,T.RGBAFormat);texture.flipY=true;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;return {texture,missing,partial,gain};
}
async function build(rec,ctx,mdim,harmonize,alive,yieldToHost){
 const source=rec.root.children[1],g=source?.geometry,pos=g?.attributes?.position,norm=g?.attributes?.normal,st=g?.attributes?.uv,N=source?.userData?.innerVertices;
 if(!rec.field.measuredSourceValidated||!source.userData.sourcePlayableContext||!pos||!norm||!st||!Number.isInteger(N)||pos.count%N||N<248)throw Error('Actual Gale context edge unavailable');
 const rows=[0,120,320,700,1300,2400,4200,6800,9700],P=new Float32Array(N*rows.length*3),UV=new Float32Array(N*rows.length*2),U2=new Float32Array(N*rows.length*2),M=new Float32Array(N*rows.length),I=new Uint32Array(N*(rows.length-1)*6),edge=pos.count-N;
 let sliceStart=performance.now();for(let i=0;i<N;i++){
  const x0=pos.getX(edge+i),y0=pos.getY(edge+i),z0=pos.getZ(edge+i),r0=Math.max(Math.abs(x0),Math.abs(z0)),xe=x0/r0*EXTENT,ze=z0/r0*EXTENT,m0=horizonMola(x0,z0);if(!Number.isFinite(m0))throw Error('MOLA edge missing');
  for(let j=0;j<rows.length;j++){
   const d=rows[j],t=d/9700,x=x0+(xe-x0)*t,z=z0+(ze-z0)*t,raw=horizonMola(x,z);if(!Number.isFinite(raw))throw Error('MOLA source coverage missing');
   const curv=2*R*Math.sin(Math.hypot(x,z)/(2*R))**2*smooth(0,2400,d),y=j===0?y0:raw+(y0-m0)*(1-smooth(0,1500,d))-curv,k=j*N+i,q=uv(x,z);if(q.some(v=>v<0||v>1))throw Error('CTX source coverage missing');
   P.set([x,y,z],k*3);UV.set(q,k*2);U2.set([st.getX(edge+i),st.getY(edge+i)],k*2);M[k]=1-smooth(0,320,d);
   if(j<rows.length-1){const a=k,b=j*N+(i+1)%N,c=a+N,e=b+N;I.set([a,b,c,b,e,c],k*6);}
  }
  if(performance.now()-sliceStart>=WORK_BUDGET_MS){await yieldToHost('geometry');if(!alive())return null;sliceStart=performance.now();}
 }
 await yieldToHost('before-composite');if(!alive())return null;
 const optical=await compositeOptical(ctx,mdim,source.material.map,harmonize,alive,yieldToHost);if(!optical)return null;await yieldToHost('before-mesh');if(!alive()){optical.texture.dispose();return null;}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('uv',new T.BufferAttribute(UV,2));geo.setAttribute('terrainCliffUV',new T.BufferAttribute(U2,2));geo.setAttribute('terrainMix',new T.BufferAttribute(M,1));geo.setIndex(new T.BufferAttribute(I,1));geo.computeVertexNormals();
 for(let i=0;i<N;i++)geo.attributes.normal.array.set(norm.array.subarray((edge+i)*3,(edge+i)*3+3),i*3);geo.computeBoundingSphere();geo.computeBoundingBox();
 const material=new T.MeshStandardMaterial({map:optical.texture,color:source.material.color,roughness:source.material.roughness,metalness:0});material.userData.secondaryTerrainMap=source.material.map;
 material.onBeforeCompile=shader=>{shader.uniforms.galeEdgeMap={value:source.material.map};shader.vertexShader='attribute vec2 terrainCliffUV;attribute float terrainMix;varying vec2 galeEdgeUV;varying float galeEdgeMix;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ngaleEdgeUV=terrainCliffUV;galeEdgeMix=terrainMix;');shader.fragmentShader='uniform sampler2D galeEdgeMap;varying vec2 galeEdgeUV;varying float galeEdgeMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','sampledDiffuseColor=mix(sampledDiffuseColor,texture2D(galeEdgeMap,galeEdgeUV),galeEdgeMix);diffuseColor *= sampledDiffuseColor;'));};material.customProgramCacheKey=()=> 'astra-gale-horizon-source-seam-v227';
 // In the Astra chapter only, dense distant haze converges to the actual
 // directional Mars sky, not a flat zenith-independent orange color. Preserve
 // ordinary independent survey presentation and the original inner seam.
 const haze=rec.park?{galeSkyEnabled:{value:0},galeZenith:{value:new T.Color()},galeHorizon:{value:new T.Color()},galeGround:{value:new T.Color()},galeSun:{value:new T.Vector3()},galeDay:{value:0},galePressure:{value:0},galeTwilight:{value:0}}:null;
 if(haze){material.userData.galeDirectionalHaze=true;const seam=material.onBeforeCompile;material.onBeforeCompile=shader=>{seam(shader);Object.assign(shader.uniforms,haze);shader.fragmentShader='uniform float galeSkyEnabled,galeDay,galePressure,galeTwilight;uniform vec3 galeZenith,galeHorizon,galeGround,galeSun;\n'+shader.fragmentShader.replace('#include <fog_fragment>',T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`vec3 hazeColor=fogColor;
 if(galeSkyEnabled>0.5){vec3 ray=inverseTransformDirection(-vViewPosition,viewMatrix);vec3 skyColor=ray.y>=0.?mix(galeHorizon,galeZenith,pow(ray.y,.34)):mix(galeHorizon,galeGround,min(1.,-ray.y*3.));float a=max(0.,dot(ray,galeSun));skyColor+=vec3(1.,.69,.39)*pow(a,82.)*galeDay*.15*galePressure+vec3(.13,.27,.52)*pow(a,28.)*.60*galeTwilight*galePressure;hazeColor=mix(fogColor,linearToOutputTexel(vec4(skyColor,1.)).rgb,smoothstep(.2,.95,fogFactor)*(1.-galeEdgeMix));}
 gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeColor,fogFactor);`));};material.customProgramCacheKey=()=> 'astra-gale-horizon-directional-haze-v205';}
 const mesh=new T.Mesh(geo,material);mesh.name='Measured NASA MOLA + CTX distant horizon only';if(haze)mesh.onBeforeRender=(_r,scene)=>{const sky=scene.userData.sky,o=sky?.marsOptics;haze.galeSkyEnabled.value=o&&sky.galeHaze?1:0;if(!haze.galeSkyEnabled.value)return;haze.galeZenith.value.copy(sky.zenith);haze.galeHorizon.value.copy(sky.horizon);haze.galeGround.value.copy(sky.ground);haze.galeSun.value.copy(sky.direction);haze.galeDay.value=sky.day;haze.galePressure.value=o.pressureVisual;haze.galeTwilight.value=o.twilight;};mesh.userData.sourceVisualOnly=true;mesh.userData.sourceCollision=false;mesh.userData.sourceLabel=ASTRA_GALE_HORIZON.source;mesh.userData.innerVertices=N;mesh.userData.opticalMissing=optical.missing;mesh.userData.opticalPartial=optical.partial;mesh.userData.opticalGain=optical.gain;return {mesh,texture:optical.texture,source,disposed:false};
}
const defaultTexture=url=>new T.TextureLoader().loadAsync(url);
export function loadAstraGaleHorizon(rec,{textureLoader=defaultTexture,harmonize=true,isCurrent=()=>true,yieldToHost=defaultYield}={}){
 if(!rec?.root||rec.disposed||!isCurrent())return Promise.resolve(null);if(rec.horizon)return Promise.resolve(rec.horizon);if(rec.horizonPending)return rec.horizonPending;
 const token=Symbol('horizon');rec.horizonRequest=token;
 let ctx,mdim;const pending=(async()=>{try{ctx=await textureLoader(new URL('../assets/mars-continuity/gale-ctx-regional.webp',import.meta.url).href);if(rec.disposed||rec.horizonRequest!==token||!isCurrent())return null;mdim=await textureLoader(new URL('../assets/mars-globe/Mars-MDIM21-low.webp',import.meta.url).href);if(rec.disposed||rec.horizonRequest!==token||!isCurrent())return null;const alive=()=>!rec.disposed&&rec.horizonRequest===token&&isCurrent();const h=await build(rec,ctx,mdim,harmonize,alive,yieldToHost);if(!h)return null;if(!alive()){h.mesh.geometry.dispose();h.mesh.material.dispose();h.texture.dispose();return null;}rec.root.add(h.mesh);rec.horizon=h;return h;}finally{ctx?.dispose();mdim?.dispose();}})().finally(()=>{if(rec.horizonPending===pending)rec.horizonPending=null;if(rec.horizonRequest===token)rec.horizonRequest=null;});rec.horizonPending=pending;return pending;
}
export function releaseAstraGaleHorizon(rec){if(!rec)return;rec.horizonRequest=null;const h=rec.horizon;if(!h||h.disposed)return;h.disposed=true;h.mesh.removeFromParent();h.mesh.geometry.dispose();h.mesh.material.dispose();h.texture.dispose();delete rec.horizon;}
