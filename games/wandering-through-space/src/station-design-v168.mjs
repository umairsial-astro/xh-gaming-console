import {restoreAstraTransitPanels} from './astra-transit-source-panels-v291.mjs';
import {prepareCockpitSurround,releaseCockpitSurround} from './astra-cockpit-surround-pbr-v288.mjs';
import {prepareBodyPBR,releaseBodyPBR} from './station-body-pbr-v275.mjs';
import {trimAstraGarageWindow} from './station-garage-window-art-v270.mjs';
import {prepareNosePodFinish,releaseNosePodFinish} from './station-nose-pod-finish-v260.mjs';
import {releaseWingCladding} from './station-wing-cladding-v259.mjs';
import {installAstraExteriorLighting} from './astra-station-lighting-v225.mjs';
import {installCompactStationBody} from './station-compact-body-v222.mjs';
import {reshapeStationEnclosure} from './station-enclosure-fairing-v221.mjs';
import {hideStationSideHousing} from './station-side-hide-v220.mjs';
import {hideStationDish} from './station-dish-hide-v219.mjs';
import {installStationWingArt} from './station-wing-art-v218.mjs';
import {prepareCockpitPanelDetail,releaseCockpitPanelDetail} from './astra-cockpit-panel-material-v208.mjs';
import {splitBow,releaseBowFinish} from './station-bow-finish-v204.mjs';
import {splitHullArt,releaseStationHullArt} from './station-hull-art-v202.mjs';
import {restoreAstraCargoMaterial} from './astra-source-cargo-material-v198.mjs';
import {loadModel,releaseModel} from './planetary-assets-v168.mjs';
import {prepareStationCladding,releaseStationCladding} from './station-cladding-v193.mjs';
import * as T from '../vendor/three/three.module.min.js';
const asset=name=>new URL('../assets/station-v168/'+name,import.meta.url).href;
export function neutralStationMaterial(source,{hallSourceDetail=false}={}){
 if(!source?.isMaterial)return source;
 const m=source.clone(),name=source.name||'';
 if(source.userData?.astraGlass||/glass|viewport/i.test(name)){m.color?.set(0xc4c8cc);m.opacity=Math.min(m.opacity,.13);return m;}
 if(/screen|display|monitor|label|keyboard/i.test(name))return m;
 const light=/light|glow|emission|emissive|signal|strip/i.test(name),dark=/floor|deck|rubber|black|graphite|shadow|seat|plastic/i.test(name);
 m.map=null;m.color?.set(light?0xf5f5f5:dark?0x343638:0xd5d7d9);
 if('metalness'in m)m.metalness=light?.05:/rubber|seat/i.test(name)?.05:.65;
 if('roughness'in m)m.roughness=dark?.52:.34;
 if(m.emissive){m.emissive.set(light?0xffffff:0);m.emissiveIntensity=light?1.8:0;}
 // Original hall atlas on GPU or explicitly selected High quality only.
 if(hallSourceDetail&&name==='hall__1___Default'&&source.map){m.map=source.map;m.color?.set(0xffffff);}
 // Original user-provided pilot seat rear atlas. The source loader has
 // already decoded this actual source map at both supported tiers; retain
 // its UV/color instead of flattening the visible labels and cover markings.
 // No new URL, geometry or material finish change on the original source.
 if(name==='seat_ChairMain2_002'&&source.userData?.astraMaterial===name&&source.map?.image&&source.map.image.width===source.map.image.height&&[512,1024].includes(source.map.image.width)&&source.map.colorSpace===T.SRGBColorSpace){m.map=source.map;m.color.copy(source.color);m.userData.astraChairSourceAtlas=true;}
 m.needsUpdate=true;m.userData={...m.userData,xhNeutral:true};return m;
}
// Two registered native rooms carry their own complete authored PBR palette.
// The legacy neutral palette is for the older source sections only. Neither
// low nor high room contains texture maps; retain source material objects and
// their independent disposal ownership, including opaque screen glass.
function authoredCrewRoom(root){
 const d=root?.userData,t=d?.sourceTier;
 return !!(d&&(t==='low'||t==='high')&&(d.sleepChamber===true&&d.triangles===(t==='low'?5692:23432)||d.dressingRoom===true&&d.triangles===(t==='low'?6056:23960)));
}
function insideAuthoredCrewRoom(mesh){for(let o=mesh;o;o=o.parent)if(authoredCrewRoom(o))return true;return false;}
// Unregistered deferred sources keep the existing palette behavior.
export function applyDeferredStationRoomDesign(rooms,state){
 const mapped=new Map(),retained=new Set();
 for(const root of rooms){if(authoredCrewRoom(root))continue;root.traverse(o=>{
  if(!o.isMesh||o.userData?.astraSourceCargoAtlas||o.userData?.astraNativeServices)return;
  const map=m=>{if(!mapped.has(m))mapped.set(m,neutralStationMaterial(m,{hallSourceDetail:state.hallSourceDetail===true}));const out=mapped.get(m);retained.add(out);return out;};
  o.material=Array.isArray(o.material)?o.material.map(map):map(o.material);
 });}
 for(const m of mapped.keys())if(!retained.has(m))m.dispose();
}
export function markStationExteriorMetal(hull){hull?.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.isMeshStandardMaterial&&(m.name==='XH_Pearl_White_Metal'||m.name==='XH_Brushed_Silver'))m.userData.stationExteriorMetal=true;});}
export async function installStationDesign(deck){
 const state=deck?.userData?.astra;if(!state||deck.userData.stationV168)return;
 const assets=await Promise.allSettled([loadModel(asset(state.software?'station-shell-low.glb':'station-shell.glb')),loadModel(asset('station-interior-detail.glb'))]);
 if(state.disposed){for(const r of assets)if(r.status==='fulfilled')releaseModel(r.value);return;}
 const failed=assets.find(r=>r.status==='rejected');if(failed){for(const r of assets)if(r.status==='fulfilled')releaseModel(r.value);throw failed.reason;}
 const [hull,detail]=assets.map(r=>r.value),owned=new Map();
 // Only existing exterior metals; GPU keeps authored GLB PBR unchanged.
 markStationExteriorMetal(hull);
 // Owner requested no original ring fallback. The shell is still detached;
 // release all partially prepared source assets if any exact source gate fails.
 if(!prepareStationCladding(hull)||!reshapeStationEnclosure(hull)||!splitHullArt(hull)||!splitBow(hull)||!installStationWingArt(hull)||!hideStationDish(hull)||!hideStationSideHousing(hull)||!installCompactStationBody(hull)){releaseWingCladding(hull);releaseStationCladding(hull);releaseStationHullArt(hull);releaseBowFinish(hull);releaseModel(hull);releaseModel(detail);throw Error('Original compact Astra source unavailable; exterior preparation aborted');}
 prepareNosePodFinish(hull);prepareBodyPBR(hull,{software:state.software});installAstraExteriorLighting(hull);
 for(const [id,group] of state.loaded){if(id==='shell')continue;if(id==='transit'){restoreAstraCargoMaterial(group,{software:state.software,hallSourceDetail:state.hallSourceDetail});restoreAstraTransitPanels(group,{software:state.software,hallSourceDetail:state.hallSourceDetail});}group.traverse(o=>{if(!o.isMesh||o.userData?.astraSourceCargoAtlas||o.userData?.astraSourceTransitPanels||o.userData?.astraNativeServices||(id==='crew'&&insideAuthoredCrewRoom(o)))return;const map=m=>{if(!owned.has(m))owned.set(m,neutralStationMaterial(m,{hallSourceDetail:state.hallSourceDetail===true}));return owned.get(m);};o.material=Array.isArray(o.material)?o.material.map(map):map(o.material);if(/hall__1.*Default/i.test(o.material?.name||'')){const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,colors=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const floor=n?.getY(i)>.55&&p.getY(i)+o.position.y<.2,v=floor?.075:1;colors.set([v,v,v],i*3);}o.geometry.setAttribute('color',new T.BufferAttribute(colors,3));o.material.vertexColors=true;o.material.needsUpdate=true;}});}
 const shell=state.loaded.get('shell');
 if(shell){for(const child of [...shell.children])if(child.name!=='Astra exterior armored docking shutters'){child.removeFromParent();child.traverse(o=>o.geometry?.dispose());}shell.add(hull);
 // Matching visual finish only on the actual armored shutter material
 // clones. Keep native warning strips/lights, geometry, source material
 // objects and per-leaf ownership intact. The source map can finish later
 // on the original shared material, never on these exterior-only clones.
 const sh=shell.getObjectByName('Astra exterior armored docking shutters'),compact=hull.getObjectByName('Astra compact central lower visual enclosure'),satin=compact?.children[0]?.material,graphite=compact?.children[1]?.material;
 if(sh&&satin&&graphite){const finishes=new Map();sh.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!['AstraArmor','AstraTitanium','AstraGraphite','AstraShadow'].includes(m?.name))return;
 if(!finishes.has(m)){const c=m.clone(),src=m.name==='AstraArmor'||m.name==='AstraTitanium'?satin:graphite;c.color.copy(src.color);if(m.name==='AstraTitanium')c.color.lerp(satin.color.clone().multiplyScalar(1.35),.75);if(m.name==='AstraShadow')c.color.multiplyScalar(.70);c.map=null;c.metalness=src.metalness;c.roughness=src.roughness;c.userData={...c.userData,stationExteriorMetal:true};c.needsUpdate=true;finishes.set(m,c);owned.set(c,c);}
 o.material=finishes.get(m);});}
 }else releaseModel(hull);
 const garage=state.loaded.get('garage');if(garage){trimAstraGarageWindow(detail,garage);garage.add(detail);}else releaseModel(detail);
 let triangles=0;for(const group of state.loaded.values())group.traverse(o=>{if(o.isMesh)triangles+=(o.geometry?.index?.count||o.geometry?.attributes?.position?.count||0)/3;});state.triangles=triangles;
 deck.userData.stationV168={hull,detail,materials:[...owned.values()],palette:'white / silver / charcoal / white lights',source:'user supplied model rebuilt with Blender'};deck.name='X HORIZON Astra / neutral metallic station';prepareCockpitPanelDetail(deck);prepareCockpitSurround(deck);
}
export function releaseStationMaterials(deck){releaseCockpitSurround(deck);releaseCockpitPanelDetail(deck);const s=deck?.userData?.stationV168;if(!s)return;releaseBowFinish(s.hull);releaseStationHullArt(s.hull);releaseBodyPBR(s.hull);releaseNosePodFinish(s.hull);releaseWingCladding(s.hull);releaseStationCladding(s.hull);releaseModel(s.hull);releaseModel(s.detail);for(const m of s.materials||[])m?.dispose();}
