// Local, scene-space cabin exposure. Source materials and exterior pass are immutable.
const cabinKind=o=>o?.userData?.interior?.kind==='ship';
const astraSection=o=>/^Astra (dock|crew|transit|control|Hatch_[123]|garage|Garage_Hatch)$/.test(o?.name||'');
const astraRoot=o=>!!o?.userData?.astra||o?.name==='Astra actual manually piloted source';
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function cabinExposureContext(scene,camera){
 let ship=null,astra=null;
 for(let p=camera.parent;p;p=p.parent)if(cabinKind(p)&&visible(p)){ship=p;break;}
 if(scene.userData.interiorActive||scene.userData.cabinExposureActive){
  scene.traverseVisible(o=>{if(!ship&&cabinKind(o))ship=o;if(!astra&&astraRoot(o))astra=o;});
 }
 return {ship,astra,active:!!(ship||astra)};
}
export function cabinExposureMesh(o,context){
 if(!context?.active)return false;
 let section=false;
 for(let p=o;p;p=p.parent){if(p===context.ship)return true;if(astraSection(p))section=true;if(p===context.astra)return section;}
 return false;
}
export function cabinExposureMaterial(m){return !!m?.isMeshStandardMaterial&&!m.userData.cpuUnlit&&!m.transparent&&!m.userData.astraGlass&&!m.userData.cpuGlass;}
// Neutral dimmed practical-light look; soft shoulder preserves wall detail and specular separation.
// Emissive sources/displays retain their authored output. Only reflected irradiance is compressed.
export function cabinReflectedLight(v){const x=Math.max(0,v)*.68;return x/(1+.22*x);}
const variants=new WeakMap();
function materialVariant(m){
 let v=variants.get(m);if(!v||v.version!==m.version){if(v)v.material.dispose();const material=m.clone(),prior=m.onBeforeCompile,key=m.customProgramCacheKey();material.onBeforeCompile=(shader,renderer)=>{prior.call(m,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`vec3 cabinReflected = max(outgoingLight-totalEmissiveRadiance, vec3(0.0)) * 0.68;
outgoingLight = cabinReflected / (vec3(1.0)+0.22*cabinReflected) + totalEmissiveRadiance;
#include <opaque_fragment>`);};material.customProgramCacheKey=()=>key+'|cabin-exposure-v144';v={version:m.version,material};variants.set(m,v);m.addEventListener('dispose',()=>{material.dispose();if(variants.get(m)===v)variants.delete(m);});}
 // Live colors / emitter state may change without material version.
 v.material.color.copy(m.color);v.material.emissive.copy(m.emissive);v.material.emissiveIntensity=m.emissiveIntensity;v.material.roughness=m.roughness;v.material.metalness=m.metalness;return v.material;
}
export function withCabinExposure(scene,camera,draw){
 const context=cabinExposureContext(scene,camera);if(!context.active)return draw();
 const changed=[];
 scene.traverseVisible(o=>{if(!o.isMesh||!cabinExposureMesh(o,context))return;const old=o.material,adapt=m=>cabinExposureMaterial(m)?materialVariant(m):m;const next=Array.isArray(old)?old.map(adapt):adapt(old);if(next===old)return;changed.push([o,old]);o.material=next;});
 try{return draw();}finally{for(const [o,m]of changed)o.material=m;}
}
