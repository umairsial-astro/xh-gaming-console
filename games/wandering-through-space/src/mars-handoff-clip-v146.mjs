import * as T from '../vendor/three/three.module.min.js';
const states=new WeakMap();
// Screen-ray ownership, decided by one shared reference tangent plane. The
// local source has depth priority over globe fallback only inside the shared
// screen-ray coverage window. This is render LOD only; no collision/terrain height change.
export function handoffRadiusM(agl){const x=Math.max(0,Math.min(1,(680-agl)/480));return 8000*x*x*(3-2*x);}
export function setHandoffMaterial(material,mode,radius,planeY){if(!material)return;let r=states.get(material);
 if(!r||material.onBeforeCompile!==r.wrapper){const previous=material.onBeforeCompile,key=material.customProgramCacheKey,uniform={radius:{value:radius},planeY:{value:planeY},mode:{value:mode},depthM:{value:1}};r={uniform,wrapper:null,previous,key};r.wrapper=function(shader,renderer){previous?.call(this,shader,renderer);
 // Source terrain meters remain meters even when the borrowed mesh is in
 // the manual scene's km render units. FPP source camera's parent scale
 // differs from TPP, so the actual camera supplies the view-depth factor.
 if(uniform.mode.value>.5&&material.userData.receiverTerrain&&shader.fragmentShader.includes('max(vViewPosition.z,0.0)')){shader.uniforms.marsHandoffDepthM=uniform.depthM;shader.fragmentShader='uniform float marsHandoffDepthM;\n'+shader.fragmentShader.replace('max(vViewPosition.z,0.0)','max(vViewPosition.z,0.0)*marsHandoffDepthM');}shader.uniforms.marsHandoffRadius=uniform.radius;shader.uniforms.marsHandoffY=uniform.planeY;shader.uniforms.marsHandoffMode=uniform.mode;shader.vertexShader='varying vec3 marsHandoffWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmarsHandoffWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');shader.fragmentShader='varying vec3 marsHandoffWorld;\nuniform float marsHandoffRadius;\nuniform float marsHandoffY;\nuniform float marsHandoffMode;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float marsFeather=1.0;
gl_FragDepth=gl_FragCoord.z;
if(marsHandoffRadius>0.0){
 vec3 mr=marsHandoffWorld-cameraPosition;
 float mq=abs(mr.y)>1e-8?(marsHandoffY-cameraPosition.y)/mr.y:-1.0;
 vec2 mp=cameraPosition.xz+mr.xz*max(mq,0.0);
 bool mine=mq>0.0&&dot(mp,mp)<marsHandoffRadius*marsHandoffRadius;
 if(marsHandoffMode>0.5){if(!mine)discard;marsFeather=1.0-smoothstep(marsHandoffRadius*0.78,marsHandoffRadius,length(mp));}
 // Globe remains a source-colored fallback when a local pixel is absent. It
 // owns far depth only in this precise screen-ray window; ordinary scene depth retained.
 if(marsHandoffMode<0.5&&mine)gl_FragDepth=0.99999994;
}`).replace('#include <alphamap_fragment>','#include <alphamap_fragment>\nif(marsHandoffMode>0.5)diffuseColor.a*=marsFeather;');};material.onBeforeCompile=r.wrapper;material.customProgramCacheKey=function(){return (key?.call(this)||'')+'|mars-ray-handoff-v146';};states.set(material,r);material.needsUpdate=true;}
 r.uniform.radius.value=radius;r.uniform.planeY.value=planeY;r.uniform.mode.value=mode;material.userData.marsHandoffClipMode=mode;
}
export function handoffViewMetres(camera){const e=camera.matrixWorld.elements;return 1000*Math.hypot(e[0],e[1],e[2]);}
export function clipMeshTree(root,mode,radius,planeY){root?.traverse(o=>{if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials)setHandoffMaterial(m,mode,radius,planeY);
 if(mode===1&&materials.some(m=>m?.userData.receiverTerrain)&&!o.userData.handoffViewHook){o.userData.handoffViewHook=true;o.onBeforeRender=(renderer,scene,camera,geometry,material)=>{const r=states.get(material);if(r)r.uniform.depthM.value=handoffViewMetres(camera);};}
 });}
export function updateHandoffClip(view,local,agl){const radius=local?handoffRadiusM(agl)*.001:0,planeY=-agl*.001;view.scene.userData.marsHandoffClip={radius,planeY};if(radius>0){clipMeshTree(view.world,0,radius,planeY);clipMeshTree(local,1,radius,planeY);}else{view.world?.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material]){const r=states.get(m);if(r){if(m.onBeforeCompile===r.wrapper){m.onBeforeCompile=r.previous;m.customProgramCacheKey=r.key;m.needsUpdate=true;}states.delete(m);delete m.userData.marsHandoffClipMode;}}}});}}
export function cpuHandoffMask(camera,W,H,clip,storage){if(!clip||!(clip.radius>0))return null;const data=storage?.length===W*H?storage:new Uint8Array(W*H),m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements,fx=p[0]*W*.5,fy=p[5]*H*.5,dy=clip.planeY-m[13],r2=clip.radius**2;
 for(let y=0;y<H;y++){const yy=(H*.5-y-.5)/fy;for(let x=0;x<W;x++){const xx=(x+.5-W*.5)/fx,rx=m[0]*xx+m[4]*yy-m[8],ry=m[1]*xx+m[5]*yy-m[9],rz=m[2]*xx+m[6]*yy-m[10],q=Math.abs(ry)>1e-8?dy/ry:-1;if(q<=0){data[y*W+x]=0;continue;}const a=m[12]+rx*q,b=m[14]+rz*q;const d2=a*a+b*b;if(d2>=r2){data[y*W+x]=0;continue;}const f=Math.max(0,Math.min(1,(Math.sqrt(d2)/clip.radius-.78)/.22));data[y*W+x]=Math.round(255*(1-f*f*(3-2*f)));}}
 return data;
}
