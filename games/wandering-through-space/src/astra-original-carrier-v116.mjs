import {loadAstraCrewServices,disposeAstraCrewServices,SERVICE_COLLISION,serviceDoorBoxes} from './astra-crew-services-v196.mjs';
import {installStationDesign,releaseStationMaterials,applyDeferredStationRoomDesign} from './station-design-v168.mjs';
import {fitArray} from './astra-array-v160.mjs';
import {installAstraOuterDoors} from './astra-outer-door-art-v158.mjs';
import {loadAstraDressingRoom,disposeAstraDressingRoom,DRESSING_LAYOUT} from './astra-dressing-room-v154.mjs';
import {loadAstraSleepChamber,disposeAstraSleepChamber,SLEEP_LAYOUT} from './astra-sleep-chamber-v153.mjs';
import {cutOldBridgeDesk} from './astra-bridge-cut-v143.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {relocateGarageCap} from './astra-garage-cap-v131.mjs';
import sourceLayout from '../assets/carrier/astra-layout-v105.mjs';
import {FORWARD_PILOT_BOX,orientBridgePilotMount} from './astra-bridge-forward-v222.mjs';
const layout={...sourceLayout,boxes:sourceLayout.boxes.map(b=>b.id==='Pilot'?FORWARD_PILOT_BOX:b)};
// Independently sourced deck/corridor/pilot seat. v168 installs the user-supplied exterior and retains physical doors.
export const ASTRA_LAYOUT=layout;
export const ASTRA_SECTIONS=Object.freeze(['dock','crew','transit','control','Hatch_1','Hatch_2','Hatch_3','shell','garage','Garage_Hatch']);
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const decode=(s,C)=>new C(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
const doorIndex=id=>layout.doors.findIndex(d=>d.id===id);
const scratchMaterials=new Set(['hull','panel','panelDark','steel','interior','deck','AstraArmor','AstraTitanium','AstraGraphite','AstraShadow']);
const files={
 high:{shell:()=>import('../assets/carrier/astra-original-high-shell-v105.mjs'),garage:()=>import('../assets/carrier/astra-original-high-garage-v105.mjs'),Garage_Hatch:()=>import('../assets/carrier/astra-original-high-garageDoor-v105.mjs'),dock:()=>import('../assets/carrier/astra-deck-high-dock-garage-v105.mjs'),crew:()=>import('../assets/carrier/astra-deck-high-crew-v104.mjs'),transit:()=>import('../assets/carrier/astra-deck-high-transit-open-v110.mjs'),control:()=>import('../assets/carrier/astra-deck-high-control-v104.mjs'),Hatch_1:()=>import('../assets/carrier/astra-deck-high-Hatch_1-v104.mjs'),Hatch_2:()=>import('../assets/carrier/astra-deck-high-Hatch_2-v104.mjs'),Hatch_3:()=>import('../assets/carrier/astra-deck-high-Hatch_3-v104.mjs'),materials:()=>import('../assets/carrier/astra-materials-high-v104.mjs'),base:()=>import('../assets/carrier/astra-maps-high-base-v104.mjs'),pbr:()=>import('../assets/carrier/astra-maps-high-pbr-v104.mjs')},
 low:{shell:()=>import('../assets/carrier/astra-original-low-shell-v105.mjs'),garage:()=>import('../assets/carrier/astra-original-low-garage-v105.mjs'),Garage_Hatch:()=>import('../assets/carrier/astra-original-low-garageDoor-v105.mjs'),dock:()=>import('../assets/carrier/astra-deck-low-dock-garage-v105.mjs'),crew:()=>import('../assets/carrier/astra-deck-low-crew-v104.mjs'),transit:()=>import('../assets/carrier/astra-deck-low-transit-open-v110.mjs'),control:()=>import('../assets/carrier/astra-deck-low-control-v104.mjs'),Hatch_1:()=>import('../assets/carrier/astra-deck-low-Hatch_1-v104.mjs'),Hatch_2:()=>import('../assets/carrier/astra-deck-low-Hatch_2-v104.mjs'),Hatch_3:()=>import('../assets/carrier/astra-deck-low-Hatch_3-v104.mjs'),materials:()=>import('../assets/carrier/astra-materials-low-v104.mjs'),base:()=>import('../assets/carrier/astra-maps-low-base-v104.mjs'),pbr:()=>import('../assets/carrier/astra-maps-low-pbr-v104.mjs')}
};
function texture(data,srgb){return new Promise((ok,fail)=>new T.TextureLoader().load(data,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;ok(t);},undefined,fail))}
// Preserve original UV and partitions; only restore material behavior from source labels.
export function refineAstraMaterial(m,name,software=false){
 if(/Architectural_Glass|^Viewport$|^glass$/i.test(name)){
  const isCockpit=name.includes('Architectural');m.color.set(isCockpit?0xaac1c8:0x7c98a5);m.metalness=0;m.roughness=.13;m.transparent=true;m.opacity=isCockpit?.10:.085;m.depthWrite=false;m.side=T.DoubleSide;m.emissive.set(0);m.emissiveIntensity=0;
  m.userData.astraGlass=true;
 }else if(/Old_White_Metal|^seat_Metal|^Aluminium$/.test(name)){
  m.metalness=Math.max(m.metalness,.55);m.roughness=Math.min(m.roughness,.36);
 }else if(/Piano_Black|Plastic/.test(name)){
  m.metalness=0;m.roughness=/Piano_Black/.test(name)?.20:.42;
  if(/Translucent_Plastic/.test(name)){m.color.multiplyScalar(.76);m.roughness=.36;}
 }else if(/rubber/i.test(name)){m.metalness=0;m.roughness=.90;}
 else if(name==='hall__1___Default'&&software){m.metalness=.27;m.roughness=.48;}
 m.userData.astraMaterial=name;return m;
}
function material(s,name){
 let cached=s.materialCache.get(name);if(cached)return cached;
 let md=null;for(const o of Object.values(s.meta)){if(o[name]){md=o[name];break}}
 if(!md)throw Error('missing Astra material '+name);
 const m=new T.MeshStandardMaterial({color:new T.Color(...md.color.slice(0,3)),roughness:md.roughness,metalness:md.metalness,emissive:new T.Color(...md.emissive.slice(0,3)),emissiveIntensity:md.emissiveIntensity,side:T.DoubleSide,transparent:md.alpha<.995,opacity:md.alpha,depthWrite:md.alpha>=.995});m.name=name;refineAstraMaterial(m,name,s.software);
 cached=(async()=>{
  if(typeof Image!=='undefined'){
   async function map(kind,prop,srgb,finish){const texName=md.maps[kind];if(!texName)return;let tex=s.textureCache.get(texName+'|'+srgb);if(!tex){const pkg=kind==='base'?s.base:s.pbr;if(!pkg)return;const data=(await pkg)[texName];if(!data)return;tex=texture(data,srgb);s.textureCache.set(texName+'|'+srgb,tex)}try{m[prop]=await tex;finish?.();}catch{}}
   const cpu=s.software?((await s.cpu)?.[name]):null;
   // CPU raster has no emissive-map shading. Source emissive and occlusion channels
   // are composited into the original diffuse map at the same UV, rather than
   // emitting solid white over the entire mesh.
   if(s.software&&md.maps.emissive){m.emissive.set(0);m.emissiveIntensity=0;}
   // CPU-only composites are native source textures too. Give them the
   // same per-deck disposal ownership as original channel maps. An already
   // retired deck must not start a new CPU image decode.
   if(cpu&&s.disposed)return m;
   let composite=null;
   if(cpu){const key='cpu:'+name+'|true';composite=s.textureCache.get(key);if(!composite){composite=texture(cpu.map,true);s.textureCache.set(key,composite);}}
   const work=cpu?[composite.then(t=>{m.map=t;m.color.set(0xffffff);if(cpu.displayOnly){m.emissive.set(0xffffff);m.emissiveIntensity=2.4;m.roughness=.32;}m.needsUpdate=true;})]:[map('base','map',true,()=>m.color.set(0xffffff))];
   if(!s.software)work.push(map('normal','normalMap',false),map('rough','roughnessMap',false,()=>m.roughness=1),map('metal','metalnessMap',false,()=>m.metalness=1),map('emissive','emissiveMap',true,()=>m.emissive.set(0xffffff)),map('ao','aoMap',false));
   await Promise.all(work);
  }m.needsUpdate=true;return m;
 })();s.materialCache.set(name,cached);return cached;
}
// The six retained original outer-shutter finishes are the exact shared
// values from both authored astra-armor-v157 LOD material tables. The
// browser replacement hull does not use any of the discarded old shell/armor
// meshes, but the physical original shutters must retain the same ownership.
const shutterFinishes=Object.freeze({
 AstraArmor:{color:[.29,.36,.4],metalness:.78,roughness:.36,emission:0},
 AstraCaution:{color:[.8,.37,.055],metalness:.36,roughness:.44,emission:0},
 AstraGraphite:{color:[.078,.11,.14],metalness:.65,roughness:.44,emission:0},
 AstraShadow:{color:[.028,.044,.063],metalness:.57,roughness:.49,emission:0},
 AstraTitanium:{color:[.49,.54,.55],metalness:.75,roughness:.31,emission:0},
 AstraWhiteLamp:{color:[.79,.91,1],metalness:.05,roughness:.30,emission:2.1}
});
function originalMaterial(s,name,md){
 let m=s.originalMaterialCache.get(name);
 if(!m){m=new T.MeshStandardMaterial({color:new T.Color(...md.color),roughness:md.roughness,metalness:md.metalness,emissive:new T.Color(...md.color),emissiveIntensity:md.emission,side:T.DoubleSide});
  m.name=name;refineAstraMaterial(m,name,s.software);
  if(s.originalMap&&scratchMaterials.has(name))s.originalMap.then(t=>{if(t){m.map=t;m.needsUpdate=true}});
  s.originalMaterialCache.set(name,m);
 }
 return m;
}
export async function ensureAstraSection(root,id){
 const s=root.userData.astra;if(!s||!ASTRA_SECTIONS.includes(id))throw Error('unknown section '+id);
 if(s.loaded.has(id))return s.loaded.get(id);
 if(s.pending.has(id))return s.pending.get(id);
 const pending=(async()=>{
  // The browser only displays the actual replacement source. Build the
  // retained original shutter subassembly, without decoding discarded art.
  // Existing headless original/legacy source mode remains unchanged.
  if(id==='shell'&&s.replacementShell){
   const group=new T.Group();group.name='Astra shell';
   for(const [name,md] of Object.entries(shutterFinishes))originalMaterial(s,name,md);
   const count=await installAstraOuterDoors(group,s.lod,s.originalMaterialCache);
   if(s.disposed){group.traverse(o=>o.geometry?.dispose());return null;}
   root.add(group);s.loaded.set(id,group);s.triangles+=count;return group;
  }
  const {default:base}=await files[s.lod][id]();const extra=id==='shell'?(await (s.lod==='high'?import('../assets/carrier/astra-armor-high-v157.mjs'):import('../assets/carrier/astra-armor-low-v157.mjs'))).default:null;const d=extra?{parts:[...base.parts,...extra.parts],materials:{...base.materials,...extra.materials},triangles:base.triangles+extra.triangles}:base;const group=new T.Group();group.name='Astra '+id;
  const di=doorIndex(id);if(di>=0)group.position.set(...layout.doors[di].closed);
  let removedDesk=0;const mats=await Promise.all(d.parts.map(p=>{if(d.materials)return originalMaterial(s,p.material,d.materials[p.material]);return material(s,p.material)}));
  for(let i=0;i<d.parts.length;i++){
   const p=d.parts[i],geo=new T.BufferGeometry();
   const positions=Float32Array.from(decode(p.p,Int16Array),x=>x*p.scale);relocateGarageCap(d,p,positions,s.lod);
   geo.setAttribute('position',new T.BufferAttribute(positions,3));
   geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(p.n,Int16Array),x=>x/32767),3));
   if(p.uv){const uv=Float32Array.from(decode(p.uv,Uint16Array),(x,j)=>p.uvMin[j%2]+p.uvRange[j%2]*x/65535);geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('uv1',new T.BufferAttribute(uv.slice(),2));}else if(d.materials){const pp=geo.attributes.position,nn=geo.attributes.normal,uv=new Float32Array(pp.count*2);for(let j=0;j<pp.count;j++){const x=pp.getX(j)+p.pivot[0],y=pp.getY(j)+p.pivot[1],z=pp.getZ(j)+p.pivot[2],a=Math.abs(nn.getX(j)),b=Math.abs(nn.getY(j)),c=Math.abs(nn.getZ(j));if(a>b&&a>c){uv[j*2]=z*.45;uv[j*2+1]=y*.45;}else if(b>c){uv[j*2]=x*.45;uv[j*2+1]=z*.45;}else{uv[j*2]=x*.45;uv[j*2+1]=y*.45;}}geo.setAttribute('uv',new T.BufferAttribute(uv,2));}
   const cut=cutOldBridgeDesk(id,p,positions,decode(p.i,Uint16Array));removedDesk+=cut.removed;geo.setIndex(new T.BufferAttribute(cut.indices,1));geo.computeBoundingBox();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mats[i]);mesh.position.set(...p.pivot);mesh.name=id+' / '+p.material;mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=!mesh.material.transparent;group.add(mesh);
  }
  const outerTriangles=id==='shell'?fitArray(group,s.originalMaterialCache,s.software)+await installAstraOuterDoors(group,s.lod,s.originalMaterialCache):0;
  if(id==='crew'&&!s.deferCrewRooms){
   // Both native rooms belong to the same physical section; overlap their
   // fetches but never attach a partial room or retain failed parse bytes.
   const [a,b]=await Promise.allSettled([loadAstraSleepChamber({software:s.software}),loadAstraDressingRoom({software:s.software})]);const sleep=a.status==='fulfilled'?a.value:null,dressing=b.status==='fulfilled'?b.value:null;
   if(s.disposed||!sleep||!dressing){disposeAstraSleepChamber(sleep);disposeAstraDressingRoom(dressing);group.traverse(o=>o.geometry?.dispose());if(s.disposed)return null;throw a.status==='rejected'?a.reason:b.reason;}
   group.add(sleep,dressing);s.sleepChamber=sleep;s.dressingRoom=dressing;s.triangles+=sleep.userData.triangles+dressing.userData.triangles;
  }
  if(s.disposed){group.traverse(o=>o.geometry?.dispose());return null;}
  if(id==='control'&&removedDesk!==276)throw Error('Original bridge desk cut did not match source');if(id==='control')orientBridgePilotMount(group);root.add(group);s.loaded.set(id,group);s.triangles+=d.triangles-removedDesk+outerTriangles;if(id==='control')s.legacyBridgeDeskRemoved=removedDesk;
  if(di>=0)setAstraDoor(root,id,s.doorProgress[id]);return group;
 })();s.pending.set(id,pending);try{return await pending}finally{s.pending.delete(id)}
}
// The freshly started, closed bridge hides both actual original crew rooms.
// Demand is atomic: no half-attached room or implicit interaction occurs.
export function requestAstraCrewRooms(root,{force=false,clock=performance.now(),loadSleep=loadAstraSleepChamber,loadDressing=loadAstraDressingRoom}={}){
 const s=root?.userData?.astra,group=s?.loaded?.get('crew');
 if(!s||s.disposed||!group)return Promise.resolve(false);
 if(s.sleepChamber&&s.dressingRoom)return Promise.resolve(true);
 if(s.crewRoomsPending)return s.crewRoomsPending;
 if(!force&&clock<(s.crewRoomsRetryAt||0))return Promise.resolve(false);
 let sleep=null,dressing=null,attached=false,pending;s.crewRoomsError=null;
 pending=Promise.resolve().then(async()=>{
  const [a,b]=await Promise.allSettled([Promise.resolve().then(()=>loadSleep({software:s.software})),Promise.resolve().then(()=>loadDressing({software:s.software}))]);
  sleep=a.status==='fulfilled'?a.value:null;dressing=b.status==='fulfilled'?b.value:null;
  if(s.disposed||group.parent!==root)return false;
  if(!sleep?.userData?.sleepChamber||!dressing?.userData?.dressingRoom)throw Error(a.status==='rejected'?String(a.reason?.message||a.reason):b.status==='rejected'?String(b.reason?.message||b.reason):'Original crew room source unavailable');
  if(root.userData.stationV168)applyDeferredStationRoomDesign([sleep,dressing],s);
  group.add(sleep,dressing);s.sleepChamber=sleep;s.dressingRoom=dressing;s.triangles+=sleep.userData.triangles+dressing.userData.triangles;
  attached=true;return true;
 }).catch(e=>{if(!s.disposed){s.crewRoomsError=String(e?.message||e);s.crewRoomsRetryAt=performance.now()+5000;}return false;}).finally(()=>{
  if(!attached){disposeAstraSleepChamber(sleep);disposeAstraDressingRoom(dressing);}
  if(s.crewRoomsPending===pending)s.crewRoomsPending=null;
 });
 s.crewRoomsPending=pending;return pending;
}
// Load new original Crew services only on actual approach or when a saved visit already needs them. One native source request; no placeholder mesh or automatic door action.
export function requestAstraCrewServices(root,{force=false,clock=performance.now(),load=loadAstraCrewServices}={}){
 const s=root?.userData?.astra,group=s?.loaded.get('crew');if(!s||s.disposed||!group)return Promise.resolve(false);if(s.crewServices)return Promise.resolve(true);if(s.crewServicesPending)return s.crewServicesPending;if(!force&&clock<(s.crewServicesRetryAt||0))return Promise.resolve(false);
 s.crewServicesStatus='loading';s.crewServicesError=null;let pending;pending=Promise.resolve().then(async()=>{if(s.deferCrewRooms&&!await requestAstraCrewRooms(root,{force,clock}))throw Error(s.crewRoomsError||'Original crew rooms unavailable');if(s.disposed)throw Error('Crew source disposed');return load({software:s.software});}).then(room=>{if(s.disposed||!group.parent){disposeAstraCrewServices(room);return false;}if(!room?.userData?.astraCrewServices){disposeAstraCrewServices(room);throw Error('Original crew services source invalid');}group.add(room);s.crewServices=room;s.crewServicesStatus='ready';s.triangles+=room.userData.triangles;return true;}).catch(e=>{if(!s.disposed){s.crewServicesStatus='unavailable';s.crewServicesError=String(e?.message||e);s.crewServicesRetryAt=performance.now()+5000;}return false;}).finally(()=>{if(s.crewServicesPending===pending)s.crewServicesPending=null;});s.crewServicesPending=pending;return pending;
}
export async function loadAstraCarrierDeck({software=false,sections=ASTRA_SECTIONS,dockedCraft='both',hallSourceDetail=false,crewServicesRequired=false,deferCrewRooms=false,replacementShell=typeof document!=='undefined'}={}){
 const root=new T.Group();root.name='Astra original carrier and independently authored interiors';
 const lod=software?'low':'high',meta=(await files[lod].materials()).default;
 const state={lod,software,hallSourceDetail:hallSourceDetail===true,meta,loaded:new Map(),pending:new Map(),doorProgress:Object.fromEntries(layout.doors.map(d=>[d.id,0])),materialCache:new Map(),originalMaterialCache:new Map(),textureCache:new Map(),triangles:0,dockedCraft,disposed:false,replacementShell:replacementShell===true,deferCrewRooms:deferCrewRooms===true&&!crewServicesRequired,crewRoomsPending:null,crewRoomsRetryAt:0,crewRoomsError:null,crewServices:null,crewServicesStatus:'deferred',crewServicesPending:null,crewServicesRetryAt:0,crewServicesError:null,cpu:software&&typeof Image!=='undefined'?import('../assets/carrier/astra-cpu-materials-v116.mjs').then(m=>m.default):null,base:typeof Image!=='undefined'?files[lod].base().then(m=>m.default):null,pbr:!software&&typeof Image!=='undefined'?files[lod].pbr().then(m=>m.default):null,originalMap:typeof Image!=='undefined'?import('../assets/carrier/astra-original-surface-v105.mjs').then(m=>texture(m.default,true)).catch(()=>null):null};
 root.userData.astra=state;const results=await Promise.allSettled([...new Set(sections)].map(id=>ensureAstraSection(root,id)));const failed=results.find(r=>r.status==='rejected');if(failed){disposeAstraCarrierDeck(root);throw failed.reason;}if(typeof document!=='undefined'||replacementShell===true){try{await installStationDesign(root);}catch(e){disposeAstraCarrierDeck(root);throw e;}}if(crewServicesRequired&&state.loaded.has('crew')&&!await requestAstraCrewServices(root,{force:true})){const message=state.crewServicesError||'Original crew services unavailable';disposeAstraCarrierDeck(root);throw Error(message);}return root;
}
export function astraZone(x,z,pad=0){return layout.zones.find(q=>x>=q.minX+pad-1e-7&&x<=q.maxX-pad+1e-7&&Math.abs(z-(q.centerZ||0))<q.width*.5-pad+1e-7)?.id||null;}
export function setAstraDoor(root,id,progress){
 const s=root.userData.astra,d=layout.doors.find(x=>x.id===id);if(!s||!d)return false;
 const p=clamp(progress),v=smooth(p);s.doorProgress[id]=p;const g=s.loaded.get(id);if(g)g.position.set(...d.closed.map((a,j)=>a+(d.open[j]-a)*v));return true;
}
export function getAstraDoorBox(id,progress){const d=layout.doors.find(x=>x.id===id);if(!d)return null;const v=smooth(progress);return {id,center:d.closed.map((a,j)=>a+(d.open[j]-a)*v),size:d.size};}
export function setAstraDockedCraft(root,craft){if(!['surveyor','hovercar','both',null].includes(craft))return false;root.userData.astra.dockedCraft=craft;return true;}
export function astraDoorProgress(root,id){return root.userData.astra?.doorProgress[id]||0;}
export function astraCollisionBoxes(root,{dockedCraft=root?.userData.astra?.dockedCraft??null}={}){
 const s=root?.userData.astra;return [...layout.boxes,...SLEEP_LAYOUT.collision,...DRESSING_LAYOUT.collision,...SERVICE_COLLISION,...serviceDoorBoxes(s?.crewServiceProgress),...layout.doors.map(d=>getAstraDoorBox(d.id,s?.doorProgress[d.id]||0)),...((dockedCraft==='surveyor'||dockedCraft==='both')?[layout.surveyor.proxy]:[]),...((dockedCraft==='hovercar'||dockedCraft==='both')?[layout.hovercar.proxy]:[])];
}
function intersects(box,x,y,z,r,height){
 const [cx,cy,cz]=box.center,[sx,sy,sz]=box.size;if(cy+sy/2<=y+.025||cy-sy/2>=y+height)return false;const dx=Math.max(0,Math.abs(x-cx)-sx/2),dz=Math.max(0,Math.abs(z-cz)-sz/2);return dx*dx+dz*dz<r*r;
}
export function canWalkAstra(root,x,z,{footY=0,radius=.28,height=1.76,allowMouthExit=false,dockedCraft=root?.userData.astra?.dockedCraft??null}={}){
 if(![x,z,footY,radius,height].every(Number.isFinite)||radius<0||height<=0)return false;
 const union=layout.zones.some(q=>x>=q.minX-radius&&x<=q.maxX+radius&&Math.abs(z-(q.centerZ||0))<=q.width*.5-radius);
 const inGaragePortal=Math.abs(z-6)<=radius+.16&&Math.abs(x+29.3)<=.9-radius; if(!union&&!inGaragePortal&&!(allowMouthExit&&x<-35&&(Math.abs(z)<6-radius||Math.abs(z-8.6)<2.6-radius)))return false;
 if(!allowMouthExit&&(x<-35+radius||x>16-radius))return false;
 return !astraCollisionBoxes(root,{dockedCraft}).some(b=>intersects(b,x,footY,z,radius,height));
}
export function astraFloorY(x,z){return layout.zones.some(q=>x>=q.minX&&x<=q.maxX&&Math.abs(z-(q.centerZ||0))<=q.width*.5)?0:null;}
export function moveAstraCapsule(root,from,to,opts={}){
 const dx=to[0]-from[0],dz=to[1]-from[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10)),out=[...from];
 for(let i=1;i<=n;i++){let x=from[0]+dx*i/n,z=from[1]+dz*i/n;if(!canWalkAstra(root,x,z,opts))return {position:out,blocked:true};out[0]=x;out[1]=z;}return {position:out,blocked:false};
}
export function placeAstraDockedCraft(root,craft,kind='surveyor'){
 if(!craft||!['surveyor','hovercar'].includes(kind))return false;const old=root.userData.astra.dockedCraft;setAstraDockedCraft(root,old&&old!==kind?'both':kind);
 const d=kind==='surveyor'?layout.surveyor:kind==='hovercar'?{center:layout.hovercar.slot,yaw:layout.hovercar.yaw}:null;if(!d)return false;
 craft.position.set(...d.center);craft.rotation.set(0,d.yaw,0);craft.name='Astra docked '+kind;root.add(craft);return true;
}
// Active game view uses clearScene on its mounted source tree (including
// decorative source-owned additions). Retire cached original materials/maps
// replaced by the fitted station palette without disposing mounted resources
// twice. Standalone deck disposal keeps its existing separate contract.
export function releaseAstraDetachedSourceCaches(root){
 const s=root?.userData?.astra;if(!s||s.detachedCachesReleased)return false;s.detachedCachesReleased=true;s.disposed=true;
 const materials=new Set(),textures=new Set();
 function mark(m){if(!m)return;materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
 root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])mark(m);});
 function retireTexture(t){if(t?.isTexture&&!textures.has(t)){textures.add(t);t.dispose();}}
 function retireMaterial(m){if(!m?.isMaterial||materials.has(m))return;materials.add(m);for(const v of Object.values(m))retireTexture(v);m.dispose();}
 const drain=()=>{for(const p of s.materialCache.values())Promise.resolve(p).then(retireMaterial).catch(()=>{});for(const p of s.textureCache.values())Promise.resolve(p).then(retireTexture).catch(()=>{});for(const m of s.originalMaterialCache.values())retireMaterial(m);if(s.originalMap)Promise.resolve(s.originalMap).then(retireTexture).catch(()=>{});};
 const forget=()=>{s.materialCache.clear();s.textureCache.clear();s.originalMaterialCache.clear();s.originalMap=null;};
 drain();if(s.pending.size)Promise.allSettled([...s.pending.values()]).then(()=>{drain();forget();});else forget();
 return true;
}
export function disposeAstraCarrierDeck(root){
 const s=root?.userData.astra;if(!s)return;s.disposed=true;releaseStationMaterials(root);disposeAstraSleepChamber(s.sleepChamber);disposeAstraDressingRoom(s.dressingRoom);disposeAstraCrewServices(s.crewServices);for(const g of s.loaded.values()){g.traverse(o=>o.geometry?.dispose());g.removeFromParent()}
 for(const p of s.materialCache.values())p.then(m=>m.dispose()).catch(()=>{});for(const p of s.textureCache.values())p.then(t=>t.dispose()).catch(()=>{});for(const m of s.originalMaterialCache.values())m.dispose();s.originalMap?.then(t=>t?.dispose());s.loaded.clear();
}

export const loadAstraOriginalCarrier=loadAstraCarrierDeck;
