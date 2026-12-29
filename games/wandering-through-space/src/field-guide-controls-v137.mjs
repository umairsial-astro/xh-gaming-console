import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene} from './render-stage-guide-material-v117.mjs';
import {OBJECTS as previous} from './field-guide-machinery-v117.mjs';
import {loadMachine} from './astra-machines-v113.mjs';
import {loadEquipment} from './astra-equipment-material-v117.mjs';
import {loadNativeAstraHabitat as loadOriginalAstraHabitat} from './astra-hab-native-material-v117.mjs';
import {loadNativeAstraHabitat as loadRepairedAstraHabitat} from './astra-hab-native-repair-v121.mjs';
import {loadJazooneShip} from './jazoone-surveyor-v124.mjs';
import {loadUserAstronaut} from './antropik-motion-v113.mjs';
import {loadSEV} from './lezalit-rover-v099.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,setAstraDoor,ASTRA_SECTIONS,ASTRA_LAYOUT} from './astra-original-carrier-v116.mjs';
import {loadLionsharpHovercar,HOVERCAR_SOURCE} from './lionsharp-hovercar-v102.mjs';
import {createPlanetResources} from './astra-planets-v104.mjs';
import {makePlanet,makeBlackHole} from './models.mjs';
import {earthTexture} from './render-stage-v051.mjs';
import {decodeGeology} from './astra-geology-art-v117.mjs';
import GEOLOGY from '../assets/geology/catalog.mjs';
import {JUPITER_GUIDE,loadJupiterGuideGlobe,disposeGuideNativeGlobe} from './field-guide-jupiter-v174.mjs';
import {CRAB_FERMI_GUIDE,loadCrabCounts,mountCrabReplay} from './crab-fermi-guide-v242.mjs';
import {SGRA_EHT_GUIDE,loadSgrAEHTPlate,WEBB_GUIDE_OBJECTS,webbGuideReference,loadWebbIceGiantPlate,disposeWebbIceGiantPlate,frameWebbIceGiantPlate} from './ice-giant-webb-v179.mjs';
import {NEPTUNE_OPAL_GUIDE,loadNeptuneOpalGuideGlobe,disposeNeptuneOpalGuideGlobe} from './field-guide-neptune-opal-v181.mjs';

import {ENCELADUS_CASSINI_GUIDE,ENCELADUS_SOURCE_VIEWS,loadEnceladusCassiniGuideGlobe,disposeEnceladusCassiniGuideGlobe} from './field-guide-enceladus-v185.mjs';

import {GANYMEDE_GUIDE,loadGanymedeGuideGlobe,disposeGanymedeGuideGlobe} from './field-guide-ganymede-v189.mjs';
import {PHOBOS_GUIDE,loadPhobosGuideShape,disposePhobosGuideShape} from './field-guide-phobos-v256.mjs';
import {DEIMOS_GUIDE,loadDeimosGuideShape,disposeDeimosGuideShape} from './field-guide-deimos-v260.mjs';
import {IO_GUIDE,loadIoGuideGlobe,disposeIoGuideGlobe} from './field-guide-io-v262.mjs';
import {CALLISTO_GUIDE,loadCallistoGuideGlobe,disposeCallistoGuideGlobe} from './field-guide-callisto-v263.mjs';
import {TRITON_GUIDE,loadTritonGuideGlobe,disposeTritonGuideGlobe} from './field-guide-triton-v268.mjs';
import {TITAN_CASSINI_GUIDE,loadTitanCassiniPlate} from './field-guide-titan-v274.mjs';

const machineCopy={
 electrical:['Reads current cabin electrical reserve. A fictional diagnostic cycle consumes 0.2 percentage points of the existing power resource; no real circuit parameters are claimed.',['Power rack and switches','Sliding service drawer','Diagnostic handle and display']],
 life_support:['Provides a status display for remaining cabin air and suit oxygen. Refill draws from the same finite reserve used by the cabin. A filter service consumes a cartridge and power; it does not create oxygen.',['Dedicated filter bays and air-loop cabinet','Interacting handle and hinged guard','Finite suit oxygen reserve']],
 maintenance:['A sheltered workshop for patching the suit or helmet. An actual repair consumes one available patch pack and cabin electrical power. The illustrated tools are fictional game equipment.',['Sliding tool drawer','Jaw and handle mechanisms','Tool bench and clamp']],
 charger:['Charges the stored portable battery module from cabin power. If a rover is parked within 12 game metres of the habitat entrance, it can receive a fictional limited battery top-up.',['Four modelled cell slots','Rotating retainer','Finite cabin power and battery accounting']],
 communications:['The console models a distress signal attempt without contacting any outside service. Each attempt consumes cabin power and logs the unresolved location; no response is fabricated.',['Independent pivoting screen','Microphone and operator controls','Sliding drawer and handle']],
 environment:['Records the current modeled local temperature, pressure and wind after spending a small amount of cabin power. These are simulation values for the fictional world, not live spacecraft observations.',['Environmental sensor cluster','Pivoting display','Service drawer and handle']],
 analysis:['Archive a field sample collected through the backpack while safely stopped. The machine stores its modeled elevation, slope and weather. Chemical composition and measured spectroscopy are not simulated.',['Six modeled sample wells','Pivoting screen and lid','Archive powered by finite cabin reserve']],
 medical:['Treat crew health inside the habitat by consuming an available first aid kit and cabin power. If the crew is already healthy, the station refuses the action and consumes nothing. This is game healing, not real medical advice.',['First aid trays and treatment bench','Independent drawer and screen','Finite cabin medical supplies']]
};
const equipmentOverrides={
 'equip-battery':'The portable power module is an original game prop. The habitat charging station can charge its persistent battery percentage from finite cabin power. It is not a real battery design.',
 'equip-sample':'Original sample canister. The game can collect up to six fictional field samples through the backpack and archive modeled terrain and weather at the analysis machine. No measured composition or individual drilling operation is claimed.',
 'equip-drill':'Source-authored drill model for geological sampling. Its original grip and bit marker are retained; individual drilling operation is not yet simulated.',
 'equip-scoop':'Source-authored geology scoop, with true model dimensions and grip marker. Individual excavation operation is not yet simulated.',
 'equip-antenna':'Original communication antenna prop. The separate habitat communications console can log fictional distress-signal attempts; this standalone antenna is not an actual radio link.'
};
const names={caprock_wall:'Layered caprock wall',desiccation:'Cracked regolith crust',mars_shard:'Angular rock fragment',mars_slab:'Laminar rock slab',mars_ventifact:'Wind-shaped ventifact'};
const geologyCopy={caprock_wall:'Layered rock wall with a modeled eroded profile and stratified rock texture.',desiccation:'Shallow polygonal surface fracture tile; the cracks are actual authored relief at metre-scale model dimensions, not a photograph.',mars_shard:'An angular broken rock fragment with an irregular original mesh, not a sphere.',mars_slab:'A fractured layered slab with distinct beds and source-authored stratum texture.',mars_ventifact:'A wind-shaped analog rock, modeled with uneven facets and abrasion-like form.'};
const grouping=o=>['astronaut','ship','rover','carrier','hovercar','hab'].includes(o.id)?'Vehicles & crew':o.assetId?'Field equipment':o.machineId?'Cabin machinery':o.rockId?'Geology':'Astronomy';
const carrier={id:'carrier',name:'Astra interstellar carrier',category:'Original spacecraft / connected deck',fact:'Fictional civilian carrier model · actual source-derived corridor and cockpit',text:'Explore the original Astra exterior or remove its shell and upper faces in the viewer-only section cut to inspect the connected docking bay, crew rooms, transit corridor, control space and separate hovercar garage. Gameplay docking uses the charted approach and independently animated hatches. The carrier is fictional; no interstellar propulsion or real docking engineering is represented.',parts:['Original non-franchise carrier exterior','Independently licensed corridor and cockpit','Connected crew/control deck and apertures','Separate garage and animated doors'],source:'X HORIZON original carrier; the_table corridor and sparshgupta cockpit (CC BY 4.0)',url:null,links:[['Spaceship Corridor — the_table (CC BY 4.0)','https://sketchfab.com/3d-models/spaceship-corridor-1cdd1db557b8428892af4773bdada913'],['Spaceship Cockpit + Seat — sparshgupta (CC BY 4.0)','https://sketchfab.com/3d-models/spaceship-cockpit-seat-8fe765ad88bf4da4a32e3656dfbe9133'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']],note:'The original franchise hull is excluded; the displayed outer shell and garage are original X HORIZON designs. Corridor/cockpit meshes and material images are sourced under CC BY 4.0, scaled, reduced and integrated.'};
const hover={id:'hovercar',name:'Lionsharp hovercar',category:'Civilian fictional mobility',fact:'Owner-supplied actual exterior · 5.80 × 2.794 × 1.795 m (length × width × height)',text:'Inspect the actual supplied fictional hovercar exterior from Astra’s garage. The game permits nearby free flight and return to its garage using fictional visual dynamics. This model has no playable cabin; it is not a real vehicle or propulsion design.',parts:['Source body panels and original UVs','Glazed surface and emissive details','Fictional parked/hover pose','Separate garage gameplay'],source:HOVERCAR_SOURCE.creator+' · '+HOVERCAR_SOURCE.name+' (CC BY-SA 4.0)',url:HOVERCAR_SOURCE.url,links:[['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/']],note:'Source original and its reduced LOD/material/texture derivatives are offered under CC BY-SA 4.0. The original asset was uploaded by the project owner. No playable interior or real-world vehicle specifications are claimed.'};
const rocks=Object.keys(GEOLOGY).map(id=>({id:'rock-'+id,rockId:id,name:names[id],category:'Fictional geology / original model',fact:'Original modeled relief; not a measured specimen',text:geologyCopy[id]+' The same source geometry family and original textures are used in the fictional game terrain. This object does not identify a real location or measured composition.',parts:['Original 3D relief and source materials','True game-model metre dimensions','High/low source meshes and separate collision geometry'],source:'X HORIZON original geology; CC0 procedural textures',url:null,links:[['CC0 texture dedication','https://creativecommons.org/publicdomain/zero/1.0/'],['NASA reference: layered outcrops and dunes','https://science.nasa.gov/photojournal/layer-outcrops-and-dunes/']],note:'NASA/USGS illustrations were visual references only. No external photograph was embedded or traced; this model and its placement remain fictional.'}));
export const OBJECTS=Object.freeze(previous.map(p=>{
 const copy={...p};if(copy.machineId){const [text,parts]=machineCopy[copy.machineId];copy.text=text;copy.parts=parts;}
 if(equipmentOverrides[copy.id])copy.text=equipmentOverrides[copy.id];
 if(copy.id==='astronaut'){copy.text='The original owner-supplied Antropik model is the same 71-joint astronaut used in the game. The source uses a fitted pressure suit, articulated gloves, boots, visor and life support backpack. In the game, separate source-authored motion clips animate walking, running, crouching, crawling, seating and other actions; the instrument HUD tracks fictional health and consumable reserves.';copy.note='Original Antropik CC BY 4.0 mesh, texture and rig converted to browser-native geometry. Owner-supplied Astra animations are visual game motion, not measured biomechanics or NASA engineering.';}
 if(copy.id==='ship')copy.text='Inspect the actual owner-supplied source hull with integrated folding stairs, openable source hatch and original fictional landing supports. The game also contains a connected walkable crew deck and pilot controls. The local Drive/Travel and docking dynamics are fictional game abstractions, not operational spacecraft engineering.';
 if(copy.id==='hab'){
  copy.fact='31.4 m fictional walkable wing · ≈ 7.9 m reconstructed tower diameter';
  copy.text='The gameplay habitat combines a clean exterior reconstruction based on the supplied Mars Desert Research Station (MDRS) scan envelope and actual original wall texture, with a fictional connected crew wing. Open the six modeled wing hatches or switch to the original supplied photogrammetry to compare the source scan and its missing surfaces. Only the authored wing is walkable, with finite oxygen, water, meals, power and cabin air.';
  copy.parts=['Source-derived continuous tower skin and conical roof','Reconstructed service hatch, vents, ladder and panel seams','Fictional connected airlock, storage, workshop, laboratory and crew quarters','Six independently animated wing hatches'];
  copy.note='The Earth-based MDRS source scan is credited to The Mars Society, CC BY 4.0. Its browser-native conversion is available separately for comparison, without the gameplay reconstruction or fictional wing. The clean tower uses reconstructed geometry and a sampled original source texture; it is not a measured engineering blueprint or actual Mars habitat.';
  copy.links=[['CC BY 4.0 license','https://creativecommons.org/licenses/by/4.0/']];
 }
 return copy;
}).slice(0,4).concat(carrier,hover,previous.slice(4).map(p=>{const q={...p};if(q.machineId){[q.text,q.parts]=machineCopy[q.machineId];}if(equipmentOverrides[q.id])q.text=equipmentOverrides[q.id];return q}),rocks,JUPITER_GUIDE,WEBB_GUIDE_OBJECTS,NEPTUNE_OPAL_GUIDE,ENCELADUS_CASSINI_GUIDE,GANYMEDE_GUIDE,PHOBOS_GUIDE,DEIMOS_GUIDE,SGRA_EHT_GUIDE,CRAB_FERMI_GUIDE,IO_GUIDE,CALLISTO_GUIDE,TRITON_GUIDE,TITAN_CASSINI_GUIDE));
export const modelGroup=grouping;
export function filterObjects(query='',group='all'){const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);return OBJECTS.filter(o=>(group==='all'||grouping(o)===group)&&terms.every(t=>[o.name,o.category,o.text,o.source].join(' ').toLowerCase().includes(t)));}
async function loadRock(id,software,quality){const def=GEOLOGY[id],lod=software||quality==='low'?'low':'high',g=decodeGeology((await import('../assets/geology/'+id+'-'+lod+'.mjs')).default),m=new T.MeshStandardMaterial({color:def.texture==='oxide'?0xbfa68e:def.texture==='crust'?0xdbc1a4:0xbdb1a1,roughness:.94});if(typeof Image!=='undefined'){const tex=async(kind)=>{const {default:src}=await import('../assets/geology/'+def.texture+'-'+kind+'.mjs');const t=await new T.TextureLoader().loadAsync(src);t.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;};try{const [color,normal,rough]=await Promise.allSettled([tex('color'),tex('normal'),tex('rough')]);if(color.status==='fulfilled'){m.map=color.value;m.color.set(0xffffff);}if(normal.status==='fulfilled'){m.normalMap=normal.value;m.normalScale.set(.64,.64);}if(rough.status==='fulfilled')m.roughnessMap=rough.value;m.needsUpdate=true;}catch{}}const mesh=new T.Mesh(g,m);mesh.name=names[id];return mesh;}
// Viewer-only section cut, never modifies live carrier model or source buffers.
function openDeckPreview(root){
 let removed=0;
 for(const group of root.children){const threshold=group.name==='Astra dock'?5.9:2.35;if(group.name.includes('Hatch'))continue;
  group.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry.index)return;const g=mesh.geometry,p=g.attributes.position,old=g.index.array,keep=[];for(let i=0;i<old.length;i+=3){const a=old[i],b=old[i+1],c=old[i+2],y0=p.getY(a)+mesh.position.y,y1=p.getY(b)+mesh.position.y,y2=p.getY(c)+mesh.position.y;if(Math.min(y0,y1,y2)>threshold){removed++;continue;}keep.push(a,b,c);}g.setIndex(new T.BufferAttribute(new old.constructor(keep),1));});
 }
 root.userData.guideCutawayTriangles=removed;return root;
}
export async function loadGuideModel(spec,{software=false,quality='balanced',variant='exterior',planets,signal}={}){
 const low=software||quality==='low';
 if(spec.id===JUPITER_GUIDE.id)return loadJupiterGuideGlobe();
 if(spec.id===SGRA_EHT_GUIDE.id)return loadSgrAEHTPlate(spec);
 if(spec.id===TITAN_CASSINI_GUIDE.id)return loadTitanCassiniPlate(spec);
 if(spec.fixedPlate)return loadWebbIceGiantPlate(spec);
 if(spec.id===NEPTUNE_OPAL_GUIDE.id)return loadNeptuneOpalGuideGlobe({software,quality,contrast:variant==='contrast'});
 if(spec.id===ENCELADUS_CASSINI_GUIDE.id)return loadEnceladusCassiniGuideGlobe({software,quality,infrared:variant==='infrared'});
 if(spec.id===GANYMEDE_GUIDE.id)return loadGanymedeGuideGlobe({software,quality});
 if(spec.id===PHOBOS_GUIDE.id)return loadPhobosGuideShape({software,quality});
 if(spec.id===DEIMOS_GUIDE.id)return loadDeimosGuideShape({signal});
 if(spec.id===IO_GUIDE.id)return loadIoGuideGlobe({software,quality,signal});
 if(spec.id===CALLISTO_GUIDE.id)return loadCallistoGuideGlobe({software,quality,signal});
 if(spec.id===TRITON_GUIDE.id)return loadTritonGuideGlobe({software,quality,signal});
 if(spec.id==='astronaut')return loadUserAstronaut({software:low});
 if(spec.id==='ship')return loadJazooneShip(low);
 if(spec.id==='rover')return loadSEV({software:low});
 if(spec.id==='hab'){
  const options={T,quality:low?'low':'high',software};
  if(variant==='original'){
   const m=await loadOriginalAstraHabitat(options),scan=m.getObjectByName('scan');if(!scan){clearScene(m);throw Error('Supplied original MDRS scan unavailable');}
   scan.removeFromParent();scan.visible=true;scan.name='MDRS supplied photogrammetry / archived browser-native scan';scan.userData.archiveSource={creator:'The Mars Society',license:'CC BY 4.0',nativeLod:m.userData.astraHabitat.lod,sourceOnly:true,repaired:false};clearScene(m);return scan;
  }
  const m=await loadRepairedAstraHabitat(options);if(variant==='interior')m.userData.setHabHatches({habHatchProgress:Object.fromEntries([1,2,3,4,5,6].map(i=>['hab-hatch-'+i,1]))});return m;
 }
 if(spec.id==='carrier'){const sections=variant==='interior'?ASTRA_SECTIONS.filter(x=>x!=='shell'):['shell','garage','Garage_Hatch'];const m=await loadAstraCarrierDeck({software:low,sections,dockedCraft:null});if(variant==='interior'){for(const d of ASTRA_LAYOUT.doors)setAstraDoor(m,d.id,1);openDeckPreview(m);}return m;}
 if(spec.id==='hovercar')return loadLionsharpHovercar({software:low});
 if(spec.machineId)return loadMachine(spec.machineId,{T,quality:low?'low':'high',software});
 if(spec.assetId)return loadEquipment(spec.assetId,{T,quality:low?'low':'high',software});
 if(spec.rockId)return loadRock(spec.rockId,software,quality);
 if(spec.id.endsWith('-observed')){const data=await planets.load(spec.id.split('-')[0],{systemId:'solar-system',quality:low?'low':'high',radius:2});return data?.mesh||null;}
 if(spec.id==='planet')return makePlanet(await earthTexture());
 if(spec.id==='blackhole')return makeBlackHole();
 return null;
}
function disposeModel(model){if(!model)return;if(disposeGuideNativeGlobe(model)||disposeWebbIceGiantPlate(model)||disposeNeptuneOpalGuideGlobe(model)||disposeEnceladusCassiniGuideGlobe(model)||disposeGanymedeGuideGlobe(model)||disposePhobosGuideShape(model)||disposeDeimosGuideShape(model)||disposeIoGuideGlobe(model)||disposeCallistoGuideGlobe(model)||disposeTritonGuideGlobe(model))return;if(model.userData.astra){disposeAstraCarrierDeck(model);model.removeFromParent();}else{model.removeFromParent();clearScene(model);}}
function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
const $=id=>document.getElementById(id);
function link(label,url){const a=node('a','provenance',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function studioEnvironment(renderer){
 if(!renderer)return null;
 try{
  // Original neutral studio reflection cards, not a sourced environment photograph.
  const studio=new T.Scene();studio.background=new T.Color().setRGB(.07,.075,.085);
  const rectangles=[[[0,3,0],0xffffff,6,1.7],[[3,1.5,2],0xe9f2ff,3,2], [[-3,1,2],0xfaf4df,4,2],[[0,1,-3],0xffffff,5,2]];
  for(const [p,col,w,h] of rectangles){const m=new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(2.2),side:T.DoubleSide});const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.position.set(...p);q.lookAt(0,0,0);studio.add(q);}
  const gen=new T.PMREMGenerator(renderer);const out=gen.fromScene(studio,.035,.1,30);gen.dispose();clearScene(studio);return out;
 }catch{return null;}
}
function modelInfo(spec,model){
 if(spec.profileOnly||spec.fixedPlate||spec.historicalMap||['planet','mars-observed','moon-observed','blackhole',JUPITER_GUIDE.id].includes(spec.id))return null;
 const b=new T.Box3().setFromObject(model),q=b.getSize(new T.Vector3());
 if(!q.toArray().every(v=>Number.isFinite(v)&&v>=0))return null;
 let tris=0;(spec.id==='hab'?model.traverseVisible.bind(model):model.traverse.bind(model))(o=>{if(o.isMesh&&o.geometry){tris+=Math.round((o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3);}});
 return {size:q.toArray().map(v=>v.toFixed(v<1?3:2)).join(' × ')+' m',tris};
}
const modeName=spec=>['carrier','hab'].includes(spec.id)?'section':spec.id==='ship'?'access':spec.machineId?'machine':spec.id==='astronaut'?'motion':null;
export class ModelGuide{
 constructor(host,buttons,info,quality,initial={}){
  this.host=host;this.buttons=buttons;this.info=info;this.quality=quality;this.stage=new RenderStage(host,quality);
  this.scene=new T.Scene();this.scene.userData.interiorActive=true;this.scene.userData.sunDirection=new T.Vector3(-.48,.77,.57).normalize();
  this.camera=new T.PerspectiveCamera(38,1,.01,300);this.token=0;this.dead=false;this.yaw=.75;this.pitch=.20;this.zoom=1;this.distance=5;this.center=new T.Vector3();this.raf=0;this.drag=null;this.handlers=[];this.planets=createPlanetResources();this.environment=studioEnvironment(this.stage.renderer);this.scene.environment=this.environment?.texture||null;this.scene.environmentIntensity=.85;this.variant='exterior';this.motion='idle';
  this.lights=new T.Group();this.lights.name='neutral studio lighting';this.lights.add(new T.HemisphereLight(0xf1f5ff,0x4d4b47,1.4));
  for(const [x,y,z,c,intensity] of [[-6,9,5,0xfff4de,2.7],[4,5,7,0xe6f0ff,1.3],[3,4,-7,0xdbe7ff,2.0]]){const l=new T.DirectionalLight(c,intensity);l.position.set(x,y,z);this.lights.add(l);}this.scene.add(this.lights);
  this.status=node('div','guide-loading','Loading actual model…');this.status.setAttribute('role','status');host.append(this.status);
  this.photoCredit=node('div','guide-photo-credit');this.photoCredit.hidden=true;Object.assign(this.photoCredit.style,{position:'absolute',left:'4px',right:'4px',bottom:'4px',zIndex:'3',background:'#111d',color:'#fff',padding:'5px 7px',font:'11px/1.3 system-ui',textAlign:'center'});host.append(this.photoCredit);
  this.nav=node('aside','guide-navigation');this.nav.setAttribute('aria-label','Model library navigation');buttons.parentNode.insertBefore(this.nav,buttons);this.nav.append(buttons);
  const toolbar=node('div','guide-filter');const lab=node('label','guide-filter-label','Find a model');this.search=node('input','guide-search');this.search.type='search';this.search.placeholder='Search models';this.search.setAttribute('aria-label','Search models');lab.append(this.search);toolbar.append(lab);
  const glab=node('label','guide-filter-label','Category');this.category=node('select','guide-category');this.category.setAttribute('aria-label','Model category');for(const [value,label] of [['all','All models'],...Array.from(new Set(OBJECTS.map(grouping))).map(x=>[x,x])]){const o=node('option','',label);o.value=value;this.category.append(o);}glab.append(this.category);toolbar.append(glab);this.count=node('div','guide-count');this.count.setAttribute('aria-live','polite');toolbar.append(this.count);this.nav.insertBefore(toolbar,buttons);
  this.rows=new Map();for(const o of OBJECTS){const b=node('button','object-list-item',o.name);b.type='button';b.dataset.model=o.id;b.setAttribute('aria-pressed','false');this.bind(b,'click',()=>this.select(o.id));this.rows.set(o.id,b);}buttons.replaceChildren(...this.rows.values());
  this.sources=node('div','guide-source-links');$('model-source').insertAdjacentElement('afterend',this.sources);
  this.stats=node('div','guide-model-stats');$('model-fact').insertAdjacentElement('afterend',this.stats);
  this.extra=node('div','guide-extra-tools');const tools=info.querySelector('.model-tools');tools.insertAdjacentElement('afterend',this.extra);
  this.bind(this.search,'input',()=>this.applyFilters());this.bind(this.category,'change',()=>this.applyFilters());
  this.bind(buttons,'keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const list=this.visible.map(o=>this.rows.get(o.id));if(!list.length)return;e.preventDefault();let i=list.indexOf(document.activeElement);i=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;list[i].focus();});
  this.pointers=new Map();this.bind(host,'pointerdown',e=>{if(this.profileOnly)return;if(e.button!==0&&e.pointerType==='mouse')return;if(e.target===this.status||this.status.contains(e.target)||this.photoCredit.contains(e.target))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});host.setPointerCapture?.(e.pointerId);});
  this.bind(host,'pointermove',e=>{if(this.profileOnly)return;if(!this.pointers.has(e.pointerId))return;const old=this.pointers.get(e.pointerId);if(this.pointers.size===2){const other=[...this.pointers.entries()].find(([k])=>k!==e.pointerId)?.[1];const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(a>10&&b>10)this.zoom=clamp(this.zoom*a/b,.42,2.2);}else if(!this.fixedPlate){this.yaw+=(e.clientX-old.x)*.009;this.pitch=clamp(this.pitch+(e.clientY-old.y)*.008,-1.30,1.30);}this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.draw();});
  const release=e=>this.pointers.delete(e.pointerId);this.bind(host,'pointerup',release);this.bind(host,'pointercancel',release);this.bind(host,'lostpointercapture',release);
  this.bind(host,'wheel',e=>{if(this.profileOnly)return;e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(e.deltaY*.001),.42,2.2);this.draw();},{passive:false});
  this.bind(host,'keydown',e=>{if(this.profileOnly)return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')this.turn(-.2);if(e.key==='ArrowRight')this.turn(.2);if(e.key==='ArrowUp'&&!this.fixedPlate)this.pitch=clamp(this.pitch+.15,-1.3,1.3);if(e.key==='ArrowDown'&&!this.fixedPlate)this.pitch=clamp(this.pitch-.15,-1.3,1.3);if(e.key==='+'||e.key==='=')this.zoom=clamp(this.zoom-.15,.42,2.2);if(e.key==='-')this.zoom=clamp(this.zoom+.15,.42,2.2);this.draw();});
  this.ro=new ResizeObserver(()=>{if(this.model){this.fitDistance();this.draw();}});this.ro.observe(host);this.search.value=String(initial.query||'');this.category.value=[...this.category.options].some(o=>o.value===initial.category)?initial.category:'all';const selected=OBJECTS.find(o=>o.id===initial.id)||OBJECTS[0];this.id=selected.id;this.applyFilters();this.select(selected.id,initial.variant||'exterior');
 }
 bind(el,type,fn,opts){el.addEventListener(type,fn,opts);this.handlers.push([el,type,fn,opts]);}
 applyFilters(){this.visible=filterObjects(this.search.value||'',this.category.value||'all');const ids=new Set(this.visible.map(o=>o.id));for(const [id,b] of this.rows)b.hidden=!ids.has(id);this.count.textContent=this.visible.length+' of '+OBJECTS.length+' models';if(!this.visible.length)this.count.textContent='No matching models. Clear search or change category.';if(this.id&&!ids.has(this.id))this.count.textContent+=' · Current preview remains '+(OBJECTS.find(o=>o.id===this.id)?.name||'unchanged')+'.';}
 snapshot(){return{id:this.id,variant:this.variant,query:this.search.value,category:this.category.value};}
 setStatus(text,retry=false){this.status.replaceChildren(node('p','',text||''));this.status.hidden=!text;if(retry){const b=node('button','action','Retry source model');b.type='button';b.addEventListener('click',()=>this.select(this.id,this.variant));this.status.append(b);if(this.pendingToolFocus&&(!document.activeElement||document.activeElement===document.body)){this.pendingToolFocus=null;b.focus({preventScroll:true});}}}
 removeModel(){this.sourceGuideAbort?.abort();this.sourceGuideAbort=null;this.profileAbort?.abort();this.profileAbort=null;this.profileReplay?.dispose();this.profileReplay=null;if(this.model){if(this.planets.active?.mesh===this.model){this.model.removeFromParent();this.planets.clear();}else disposeModel(this.model);}else this.planets.clear();this.model=null;}
 async select(id,variant='exterior'){
  const spec=OBJECTS.find(o=>o.id===id);if(!spec||this.dead)return;const changedObject=this.id!==id,token=++this.token;this.id=id;this.variant=variant;this.fixedPlate=!!spec.fixedPlate;this.profileOnly=!!spec.profileOnly;this.pointers?.clear();this._selectionDrawPending=false;const caption=this.host.parentElement?.querySelector('.model-caption');if(caption)caption.textContent=this.profileOnly?'Historical detector profile · scrub phase or start 100× slowed replay':this.fixedPlate?'Fixed historical photograph · pinch / wheel or + / − to zoom · Reset view to fit':'Drag to rotate · pinch / wheel to zoom · arrow keys / + / −';this.host.setAttribute('aria-label',this.profileOnly?'Historical Crab gamma-ray detector profile. Use phase slider or playback controls; no 3D rotation.':this.fixedPlate?(spec.fixedAriaLabel||(id===SGRA_EHT_GUIDE.id?'Fixed historical EHT radio reconstruction. Use pinch, mouse wheel, plus or minus to zoom. Reset view to fit. No rotation.':'Fixed historical Webb photograph. Use pinch, mouse wheel, plus or minus to zoom. Reset view to fit. No rotation.')):'Interactive 3D model. Drag to rotate, use mouse wheel to zoom, or use arrow keys.');this.photoCredit.hidden=true;this.photoCredit.replaceChildren();this.applyFilters();this.motion='idle';this.opened=false;cancelAnimationFrame(this.raf);
  for(const [key,b] of this.rows){b.classList.toggle('selected',key===id);b.setAttribute('aria-pressed',String(key===id));}
  $('model-name').textContent=spec.name;$('model-category').textContent=spec.category;$('model-fact').textContent=spec.fact;$('model-description').textContent=spec.text;$('model-note').textContent=spec.note;
  // A different model starts its own description at the heading. Variant changes preserve the reader's independent position.
  if(changedObject){const details=this.info?.querySelector?.('.object-info');if(details)details.scrollTop=0;}
  if(spec.id==='hab'&&variant==='original'){
    $('model-fact').textContent='Archived terrestrial source scan · original browser-native photogrammetry';
    $('model-description').textContent='This is the original supplied Mars Desert Research Station photogrammetry, viewed without the reconstructed gameplay shell or fictional wing. Photogrammetry gaps and damaged-looking fragments are present in the source; they are intentionally retained for comparison.';
    $('model-note').textContent='The Mars Society · CC BY 4.0. The original supplied scan is converted to the requested browser-native level of detail, with no v121 exterior repair applied. It is a real Earth analog facility, not a real Mars habitat.';
  }
  const source=$('model-source');if(spec.url){source.href=spec.url;source.textContent=spec.source+' ↗';}else{source.removeAttribute('href');source.textContent=spec.source;}this.sources.replaceChildren(...(spec.links||[]).map(([n,u])=>link(n+' ↗',u)));
  $('model-parts').replaceChildren(...(spec.id==='hab'&&variant==='original'?['Original source scan geometry','Original source color photos / material map','Browser-native reduced LOD (no repaired shell)','Missing and irregular scan surfaces intentionally retained']:spec.parts).map(v=>node('li','',v)));this.stats.replaceChildren();this.removeModel();this.updateTools(spec);this.setStatus(spec.profileOnly?'Loading historical detector data…':'Loading actual '+spec.name+'…');this.stage.drawSelection(this.scene,this.camera,performance.now());
  try{if(spec.profileOnly){const controller=new AbortController();this.profileAbort=controller;const data=await loadCrabCounts({signal:controller.signal});if(this.dead||token!==this.token||controller.signal.aborted)return;this.profileAbort=null;this.profileReplay=mountCrabReplay(this.host,data);this.setStatus('');this.updateTools(spec);return;}
   const sourceController=spec.id===DEIMOS_GUIDE.id||spec.id===IO_GUIDE.id||spec.id===CALLISTO_GUIDE.id||spec.id===TRITON_GUIDE.id?new AbortController():null;if(sourceController)this.sourceGuideAbort=sourceController;
   const model=await loadGuideModel(spec,{software:this.stage.mode!=='webgl2',quality:this.quality,variant,planets:this.planets,signal:sourceController?.signal});if(this.sourceGuideAbort===sourceController)this.sourceGuideAbort=null;if(this.dead||token!==this.token){if(model&&model!==this.planets.active?.mesh)disposeModel(model);return;}
   if(!model)throw Error('missing source model');this.model=model;this.scene.add(model);this.frameModel(model);this.setStatus('');
   if(spec.fixedPlate){const a=link(spec.credit+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · '+(spec.fixedCreditDetail||spec.observed+' · assigned infrared colors · fixed observation · Image processing: '+spec.processed)));this.photoCredit.hidden=false;}
   if(spec.id===NEPTUNE_OPAL_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · 5–6 Nov 2018 · '+(variant==='contrast'?'archive contrast (not naked-eye color)':'approx. source I/F color')+' · dark slate north = no retained source · not current weather'));this.photoCredit.hidden=false;}
   if(spec.id===ENCELADUS_CASSINI_GUIDE.id){const view=ENCELADUS_SOURCE_VIEWS[variant==='infrared'?'infrared':'visible'],a=link(view.credit+' ↗',view.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · '+view.label+' · not live'));this.photoCredit.hidden=false;}
   if(spec.id===GANYMEDE_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · historical enhanced mosaic; synthesized red band + monochrome poles · dark slate = source gaps · not live'));this.photoCredit.hidden=false;}
   if(spec.id===PHOBOS_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · 2014 source shape · neutral relief, not optical or live'));this.photoCredit.hidden=false;}
   if(spec.id===DEIMOS_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · corrected 2023 Viking source shape · neutral relief, not optical or live'));this.photoCredit.hidden=false;}
   if(spec.id===IO_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · historical assigned-color, not natural color · dark slate = source gaps · not live'));this.photoCredit.hidden=false;}
   if(spec.id===CALLISTO_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · historical grayscale, not natural color · dark slate = missing/partial source · not live'));this.photoCredit.hidden=false;}
   if(spec.id===TRITON_GUIDE.id){const a=link(spec.source+' ↗',spec.url);a.style.color='#fff';this.photoCredit.append(a,node('span','',' · Voyager 2 historical processed colour · charcoal north = no-data · not live'));this.photoCredit.hidden=false;}
   const data=modelInfo(spec,model);if(data){this.stats.append(node('span','guide-stat',data.size+' · model X/Y/Z bounds'),node('span','guide-stat',data.tris.toLocaleString()+' rendered mesh triangles'));}
   if(variant==='interior')this.stats.append(node('span','guide-stat',spec.id==='hab'?'Six fictional wing hatches open':'Viewer-only source cutaway / top deck'));
   if(spec.id==='hab')this.stats.append(node('span','guide-stat',variant==='original'?'ARCHIVE · Source-only scan, no reconstruction':'GAMEPLAY · Source-derived tower + fictional wing'));
   this.updateTools(spec);this.draw(true);
  }catch(e){if(!this.dead&&token===this.token){if(spec.profileOnly)this.profileAbort=null;if(spec.id===DEIMOS_GUIDE.id||spec.id===IO_GUIDE.id||spec.id===CALLISTO_GUIDE.id||spec.id===TRITON_GUIDE.id)this.sourceGuideAbort=null;this.setStatus(spec.profileOnly?'Detector data could not load. No substitute is shown.':'Source model could not load. No substitute is shown.',true);this.updateTools(spec);}}
 }
 updateTools(spec){
  for(const id of ['model-left','model-right']){const e=$(id);if(e){e.disabled=!!(spec.fixedPlate||spec.profileOnly);if(spec.profileOnly)e.setAttribute('title','Historical detector chart; use native phase controls');else if(spec.fixedPlate)e.setAttribute('title','Fixed historical photograph; no unseen hemisphere');else e.removeAttribute('title');}}
  const active=document.activeElement;if(this.extra.contains(active)&&active?.dataset.guideAction)this.pendingToolFocus=active.dataset.guideAction;else if(this.pendingToolFocus&&active&&active!==document.body&&!this.extra.contains(active))this.pendingToolFocus=null;this.extra.replaceChildren();if(spec.profileOnly){this.pendingToolFocus=null;return;}const button=(key,n,fn,disabled=false)=>{const b=node('button','guide-tool',n);b.type='button';b.dataset.guideAction=key;b.disabled=disabled;b.addEventListener('click',fn);this.extra.append(b);};
  button('zoom-out','− Zoom out',()=>{this.zoom=clamp(this.zoom+.16,.42,2.2);this.draw();},!this.model);button('zoom-in','+ Zoom in',()=>{this.zoom=clamp(this.zoom-.16,.42,2.2);this.draw();},!this.model);
  if(spec.id===NEPTUNE_OPAL_GUIDE.id)button('opal-view',this.variant==='contrast'?'Show source reflectance color':'Show archive contrast',()=>this.select(spec.id,this.variant==='contrast'?'exterior':'contrast'),!this.model);
  if(spec.id===ENCELADUS_CASSINI_GUIDE.id)button('enceladus-view',this.variant==='infrared'?'Show visible grayscale':'Show assigned infrared colors',()=>this.select(spec.id,this.variant==='infrared'?'exterior':'infrared'),!this.model);
  if(spec.id===JUPITER_GUIDE.id)button('jupiter-frame',this.jupiterFullRings?'Focus cloud belts':'Show full faint ring system',()=>{if(!this.model)return;this.jupiterFullRings=!this.jupiterFullRings;const bounds=new T.Box3().setFromObject(this.model).getSize(new T.Vector3());this.radius=this.jupiterFullRings?Math.max(bounds.x,bounds.y,bounds.z)/2:2.0;this.zoom=1;this.pitch=this.jupiterFullRings?.43:-.14;this.fitDistance();this.updateTools(spec);this.draw();},!this.model);
  if(spec.id==='hab'){
   button('compare-scan',this.variant==='original'?'Show repaired gameplay habitat':'Compare original MDRS scan',()=>this.select(spec.id,this.variant==='original'?'exterior':'original'),!this.model);
   if(this.variant!=='original')button('wing-hatches',this.variant==='interior'?'Close wing hatches':'Open wing hatches',()=>this.select(spec.id,this.variant==='interior'?'exterior':'interior'),!this.model);
  }else if(modeName(spec)==='section'){button('carrier-cutaway',this.variant==='interior'?'Show exterior':'Show open deck',()=>this.select(spec.id,this.variant==='interior'?'exterior':'interior'),!this.model);}
  if(modeName(spec)==='access'){button('access',this.opened?'Close hatch':'Open hatch + stairs',()=>{if(!this.model)return;this.opened=!this.opened;this.model.userData.setAccess?.(this.opened?1:0,this.opened?1:0);this.updateTools(spec);this.draw();},!this.model);}
  if(modeName(spec)==='machine'){button('machine-mechanisms',this.opened?'Close mechanisms':'Open mechanisms',()=>{if(!this.model)return;this.opened=!this.opened;for(const n of Object.keys(this.model.userData.machine?.meta?.moving||{}))this.model.userData.setMotion?.(n,this.opened?1:0);this.updateTools(spec);this.draw();},!this.model);}
  if(modeName(spec)==='motion'&&this.model?.userData.userRig?.astraMotion){button('seating',this.motion==='idle'?'Preview seating pose':'Standing pose',async()=>{const {poseAstraClip}=await import('./antropik-motion-v113.mjs');if(!this.model||this.id!=='astronaut')return;this.motion=this.motion==='idle'?'seated':'idle';poseAstraClip(this.model,this.motion,this.motion==='idle'?0:.5);this.frameModel(this.model);this.updateTools(spec);this.draw();});}
  if(this.pendingToolFocus){const focus=this.extra.querySelector(`[data-guide-action="${this.pendingToolFocus}"]`);if(focus&&!focus.disabled){this.pendingToolFocus=null;focus.focus({preventScroll:true});}else if(this.model&&!focus)this.pendingToolFocus=null;}
 }
 frameModel(model){const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());this.center=box.getCenter(new T.Vector3());this.jupiterFullRings=false;this.radius=Math.max(.01,this.id===JUPITER_GUIDE.id?2.0:(this.id===NEPTUNE_OPAL_GUIDE.id||this.id===ENCELADUS_CASSINI_GUIDE.id||this.id===GANYMEDE_GUIDE.id||this.id===IO_GUIDE.id||this.id===CALLISTO_GUIDE.id||this.id===TRITON_GUIDE.id)?1.0:size.length()/2);if(this.id===PHOBOS_GUIDE.id||this.id===DEIMOS_GUIDE.id){this.center.set(0,0,0);this.radius=this.id===PHOBOS_GUIDE.id?PHOBOS_GUIDE.displayBoundRadiusM:DEIMOS_GUIDE.displayBoundRadiusM;}this.zoom=1;this.yaw=this.id===JUPITER_GUIDE.id?-.73:(this.id==='carrier'||this.id==='hab')?.7:.75;this.pitch=this.id===JUPITER_GUIDE.id?-.14:this.id===TRITON_GUIDE.id?-.32:this.id===NEPTUNE_OPAL_GUIDE.id?-.18:this.variant==='interior'?(this.id==='carrier'?1.06:.48):.22;this.fitDistance();}
 fitDistance(){const r=this.host.getBoundingClientRect(),aspect=Math.max(.25,r.width/Math.max(1,r.height)),halfV=T.MathUtils.degToRad(this.camera.fov/2),halfH=Math.atan(Math.tan(halfV)*aspect),fit=Math.min(halfV,halfH);this.distance=this.radius/Math.sin(fit)*1.10;this.camera.near=Math.max(.001,this.radius*.005);this.camera.far=Math.max(30,this.distance*6,this.radius*25);this.camera.updateProjectionMatrix();}
 turn(amount){if(this.profileOnly)return;if(!this.fixedPlate)this.yaw+=amount;this.draw();}
 reset(){if(this.profileReplay){this.profileReplay.reset();return;}if(this.model){this.frameModel(this.model);if(this.id===JUPITER_GUIDE.id)this.updateTools(JUPITER_GUIDE);}this.draw();}
 draw(selection=false){if(this.dead||!this.model)return;if(selection)this._selectionDrawPending=true;cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(now=>{if(this.dead||!this.model)return;const first=this._selectionDrawPending;this._selectionDrawPending=false;const render=()=>{if(first)this.stage.drawSelection(this.scene,this.camera,now);else this.stage.draw(this.scene,this.camera,now);};if(this.fixedPlate&&frameWebbIceGiantPlate(this.model,this.camera,this.host.getBoundingClientRect().width/Math.max(1,this.host.getBoundingClientRect().height),this.zoom)){render();return;}let d=this.distance*this.zoom;this.camera.position.set(this.center.x+d*Math.sin(this.yaw)*Math.cos(this.pitch),this.center.y+d*Math.sin(this.pitch),this.center.z+d*Math.cos(this.yaw)*Math.cos(this.pitch));this.camera.lookAt(this.center);render();});}
 destroy(){if(this.dead)return;this.dead=true;++this.token;cancelAnimationFrame(this.raf);this.ro.disconnect();for(const [t,e,fn,o] of this.handlers)t.removeEventListener(e,fn,o);this.removeModel();this.environment?.dispose?.();this.scene.environment=null;clearScene(this.scene);this.stage.destroy();this.buttons.replaceChildren();this.nav.parentNode?.insertBefore(this.buttons,this.nav);this.nav.remove();this.sources.remove();this.stats.remove();this.extra.remove();this.photoCredit.remove();for(const id of ['model-left','model-right']){const e=$(id);if(e){e.disabled=false;e.removeAttribute('title');}}}
}
function clamp(x,l,h){return Math.min(h,Math.max(l,x));}
