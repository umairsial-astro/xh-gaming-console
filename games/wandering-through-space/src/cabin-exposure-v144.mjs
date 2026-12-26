// Local cabin camera illumination. Source texture, geometry and exterior pass are immutable.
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
// Practical fixtures only, never screen pixels, source display maps, status LEDs or glass.
export function cabinPracticalLight(m){return !!m?.userData?.cabinPracticalLight||/^(?:SURVEYOR \/ emissive_white|Ice)$/i.test(m?.name||'');}
export function cabinExposureProfile(m){
 if(/shell_white|White_Metal|^Ceramic$|hall_Material_186|Cockpit(?:MainBody|Panels|SecondaryPanels)/i.test(m?.name||'')||m?.userData?.cabinPanel)return 2;
 return 1;
}
// Compress highlights much more strongly than mids; slight low-level lift
// gives black plastic readable shape without crushing it. Apply a common gain
// to RGB (not independent channels) for source color and metal highlights.
export function cabinReflectedGain(r,g,b,profile=1){
 const peak=Math.max(0,r,g,b);return profile===2?.42/(.42+peak):.61/(.59+peak);
}
export function cabinReflectedLight(v){return v*cabinReflectedGain(v,v,v);}
export function cabinPracticalGain(r,g,b){return .43/(.33+Math.max(0,r,g,b));}
const variants=new WeakMap();
function materialVariant(m){
 const basic=m.isMeshBasicMaterial,practical=cabinPracticalLight(m),profile=cabinExposureProfile(m);
 let v=variants.get(m);if(!v||v.version!==m.version){
  if(v){m.removeEventListener('dispose',v.dispose);v.material.dispose();}
  const material=m.clone(),prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  if(!basic){
   const a=profile===2?'0.42':'0.61',b=profile===2?'0.42':'0.59';
   material.onBeforeCompile=(shader,renderer)=>{prior.call(m,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`vec3 cabinReflected = max(outgoingLight-totalEmissiveRadiance, vec3(0.0));
float cabinPeak = max(max(cabinReflected.r,cabinReflected.g),cabinReflected.b);
vec3 cabinEmit = totalEmissiveRadiance;
${practical?'cabinEmit *= 0.43/(0.33+max(max(cabinEmit.r,cabinEmit.g),cabinEmit.b));':''}
outgoingLight = cabinReflected * (${a}/(${b}+cabinPeak)) + cabinEmit;
#include <opaque_fragment>`);};material.customProgramCacheKey=()=>key+'|cabin-exposure-v145-'+profile+'-'+practical;
  }
  v={version:m.version,material};v.dispose=()=>{material.dispose();if(variants.get(m)===v)variants.delete(m);};variants.set(m,v);m.addEventListener('dispose',v.dispose);
 }
 v.material.color.copy(m.color);if(basic&&practical){const c=m.color;v.material.color.multiplyScalar(cabinPracticalGain(c.r,c.g,c.b));}
 if(!basic){v.material.emissive.copy(m.emissive);v.material.emissiveIntensity=m.emissiveIntensity;v.material.roughness=m.roughness;v.material.metalness=m.metalness;}
 return v.material;
}
export function withCabinExposure(scene,camera,draw){
 const context=cabinExposureContext(scene,camera);if(!context.active)return draw();
 const changed=[];
 scene.traverseVisible(o=>{if(!o.isMesh||!cabinExposureMesh(o,context))return;const old=o.material,adapt=m=>cabinExposureMaterial(m)||m?.isMeshBasicMaterial&&cabinPracticalLight(m)?materialVariant(m):m;const next=Array.isArray(old)?old.map(adapt):adapt(old);if(next===old)return;changed.push([o,old]);o.material=next;});
 try{return draw();}finally{for(const [o,m]of changed)o.material=m;}
}
