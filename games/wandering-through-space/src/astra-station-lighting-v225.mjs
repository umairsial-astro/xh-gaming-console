import * as T from '../vendor/three/three.module.min.js';
import {gameAtmosphereWarning} from './astra-game-warning-v157.mjs';
import {astraGroundChapter} from './astra-ground-chapter-v226.mjs';
export const LIGHT_ART='Astra source-mounted decorative light tubes and marker rings';
export function astraLightingState(m,{now=Date.now(),reducedMotion=false}={}){
 const q=m?.astraFlight,f=m?.astraNavigation,p=m?.player,aboard=!!m?.carrierVisit;
 const depleted=aboard&&((Number.isFinite(q?.energyPercent)&&q.energyPercent<=0)||(Number.isFinite(p?.healthPercent)&&p.healthPercent<=0)||(Number.isFinite(p?.oxygenPercent)&&p.oxygenPercent<=0));
 const danger=aboard&&!astraGroundChapter(m)&&f?.phase==='Clearance hold'&&!!f.clearanceBody,caution=aboard&&!!gameAtmosphereWarning(m,now);
 const mode=depleted?'emergency':danger?'danger':caution?'caution':'normal',clock=Number.isFinite(m?.elapsedSimulationSeconds)?Math.max(0,m.elapsedSimulationSeconds)/30:0;
 const pulse=reducedMotion||mode==='normal'||mode==='caution'?1:.60+.40*Math.cos(clock*Math.PI*2/1.4);return{mode,pulse,color:mode==='emergency'?0xff221a:mode==='danger'?0xff9a26:mode==='caution'?0xffca8c:0xffe8bd};
}
const decks=new WeakMap(),authoredPracticalSets=new WeakMap(),pilotAnnunciators=new WeakMap();
// These are original authored lamps, not warning decals, nav lamps, screen
// text or shiny white structure. Preserve the exact authored normal finish.
function updateAuthoredPracticals(deck,source,state){
 const roots=[deck.userData.stationV168?.detail,source.sleepChamber,source.dressingRoom,source.crewServices];
 let rec=authoredPracticalSets.get(deck);
 if(!rec||roots.some((o,i)=>o!==rec.roots[i])){
  const previous=rec?.materials||new Map(),materials=new Map();
  for(let i=0;i<roots.length;i++)roots[i]?.traverse(o=>{
   const m=o.material,n=m?.name;if(!o.isMesh||!m?.isMeshStandardMaterial||!m.emissiveIntensity||!m.emissive?.getHex())return;
   const matches=i===0?n==='XH_White_Light'&&/^(Cyber_Hover_White_Service_Ring|Garage_(Vertical_White_Light|Ceiling_Line|Floor_Line)|Interior_(Ceiling|Floor)_White_Strip)/.test(o.name):
     i===3?n==='Service Warm Tube':n==='Warm white overhead luminaire'||n==='Warm reading luminaire';
   if(matches&&!materials.has(m))materials.set(m,previous.get(m)||{color:m.color.clone(),emissive:m.emissive.clone(),intensity:m.emissiveIntensity});
  });
  rec={roots,materials,mode:null,pulse:null};authoredPracticalSets.set(deck,rec);
 }
 if(rec.mode===state.mode&&rec.pulse===state.pulse)return;
 for(const [mat,normal] of rec.materials){
  if(state.mode==='normal'){mat.color.copy(normal.color);mat.emissive.copy(normal.emissive);mat.emissiveIntensity=normal.intensity;}
  else{mat.color.set(state.color);mat.emissive.set(state.color);mat.emissiveIntensity=normal.intensity*state.pulse;}
 }
 rec.mode=state.mode;rec.pulse=state.pulse;
}
// The supplied pilot assembly has original green translucent indicator trim.
// Use only that visible existing physical source trim as a local game annunciator,
// retaining its exact neutral finish in normal mode; no screen or geometry overlay.
function updatePilotAnnunciators(deck,control,state){
 let rec=pilotAnnunciators.get(deck);if(!rec||rec.control!==control){const materials=new Map();control?.traverse(o=>{const m=o.material;if(o.isMesh&&m?.isMeshStandardMaterial&&m.name==='seat_Translucent_Plastic_004'&&m.userData?.astraMaterial==='seat_Translucent_Plastic_004')materials.set(m,{color:m.color.clone(),emissive:m.emissive.clone(),intensity:m.emissiveIntensity});});rec={control,materials,mode:null,pulse:null};pilotAnnunciators.set(deck,rec);}
 if(rec.mode===state.mode&&rec.pulse===state.pulse)return;
 for(const [mat,normal] of rec.materials){if(state.mode==='normal'){mat.color.copy(normal.color);mat.emissive.copy(normal.emissive);mat.emissiveIntensity=normal.intensity;}else{mat.color.set(state.color);mat.emissive.set(state.color);mat.emissiveIntensity=1.1*state.pulse;}}
 rec.mode=state.mode;rec.pulse=state.pulse;
}
export function updateAstraNativeFixtures(deck,m,opts={}){
 if(!deck)return astraLightingState(m,opts);const sections=deck.userData?.astra?.loaded;if(!sections)return astraLightingState(m,opts);
 let rec=decks.get(deck);if(!rec||rec.count!==sections.size){const mats=new Map();for(const id of ['control','dock','transit','garage','crew'])for(const o of sections.get(id)?.children||[]){const n=o.material?.name||'';if(o.isMesh&&o.geometry?.index?.count&&o.material?.isMeshStandardMaterial&&/^(ice|amber)$/i.test(n))mats.set(o.material,n.toLowerCase());}rec={count:sections.size,mats};decks.set(deck,rec);}
 const s=astraLightingState(m,opts);for(const [mat,name] of rec.mats){const c=s.mode==='normal'?(name==='ice'?0xffecd0:0xffb551):s.color;mat.color.set(c);mat.emissive.set(c);mat.emissiveIntensity=(name==='ice'?1.6:.85)*s.pulse;mat.metalness=.05;mat.roughness=.36;}updateAuthoredPracticals(deck,deck.userData.astra,s);updatePilotAnnunciators(deck,sections.get('control'),s);return s;
}
export function applyAstraFixtureLight(light,state,base=1){if(!light?.isLight)return;light.color.set(state.color);light.intensity=base*state.pulse;}
export function makeAstraPilotFill(){const l=new T.PointLight(0xffe8bd,28e-6,.013,2);l.name='Astra native bridge practical fill';l.position.set(12,2.7,0);return l;}
export function makeAstraForwardPracticalClone(control){const o=control?.children.find(o=>o.isMesh&&o.material?.name==='Ice');if(!o||!o.geometry?.index?.count)return null;o.updateMatrix();control.updateMatrix();const clone=new T.Mesh(o.geometry,o.material);clone.name='Astra original interior practicals behind forward window';new T.Matrix4().multiplyMatrices(control.matrix,o.matrix).decompose(clone.position,clone.quaternion,clone.scale);clone.castShadow=false;clone.receiveShadow=false;return clone;}
export function installAstraExteriorLighting(hull){
 if(!hull)return null;const prior=hull.getObjectByName(LIGHT_ART);if(prior)return prior;
 const rails=hull.children.filter(o=>o.isMesh&&/^XH_Crew_White_Outer_Light/.test(o.name)&&o.geometry.attributes.position.count===146),markers=['port','starboard'].map(side=>hull.getObjectByName('Astra outboard decorative light '+side));
 if(rails.length!==2||markers.some(m=>!m?.isMesh||m.geometry.attributes.position.count!==42))return null;
 const group=new T.Group();group.name=LIGHT_ART;const warm=new T.MeshBasicMaterial({name:'Astra warm deck-side source tube',color:0xffe7bc});
 for(const rail of rails){rail.updateMatrix();const p=rail.geometry.attributes.position,points=[];for(let i=0;i<p.count;i+=2){const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1);points.push(a.add(b).multiplyScalar(.5).applyMatrix4(rail.matrix));}const curve=new T.CatmullRomCurve3(points);const mesh=new T.Mesh(new T.TubeGeometry(curve,36,.125,6,false),warm);mesh.name='Astra warm source rail luminous tube';group.add(mesh);}
 for(let i=0;i<markers.length;i++){const o=markers[i];o.updateWorldMatrix(true,false);hull.updateWorldMatrix(true,false);const geo=new T.TorusGeometry(2.24,.09,5,28);geo.rotateY(-Math.PI/2);geo.scale(1,1,1.37);const m=new T.MeshBasicMaterial({name:'Astra decorative game navigation marker '+(i?'green':'red'),color:i?0x62d99a:0xff6252});const mesh=new T.Mesh(geo,m);mesh.name='Astra source-mounted outboard marker ring';hull.matrixWorld.clone().invert().multiply(o.matrixWorld).decompose(mesh.position,mesh.quaternion,mesh.scale);mesh.position.x-=.015;group.add(mesh);}
 hull.add(group);return group;
}
