import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
export const ASTRA_COCKPIT=Object.freeze({actor:[.65,0,-3.55],eye:[.65,1.28,-3.24],rear:[.65,.07,-2.12],egress:[1.19,.072,-3.22],bounds:[[-.12,.026,-4.45],[1.38,1.70,-2.08]],sourceCommit:'f12d146b10e3fdeb4c41b1b61284facb9df47468'});
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const materialClass=m=>m.name?.match(/glass/i),visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export async function loadAstraCockpit({software=false,quality='medium',fetchImpl=globalThis.fetch,lod=software||quality==='low'?2:quality==='high'?0:1}={}){
 const url=new URL('../assets/cockpit/models/surveyor-cockpit-lod'+lod+'.glb',import.meta.url),response=await fetchImpl(url.href);if(!response.ok)throw Error('Astra cockpit source asset unavailable');const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
 const root=new T.Group();root.name='Astra original measured Surveyor cockpit / '+lod;
 // Exact measured hull-to-deck mount. No arbitrary scale or position offsets.
 root.position.set(0,-1.94,0);root.rotation.y=Math.PI;root.add(gltf.scene);const clips=new Map();
 for(const clip of gltf.animations){const tracks=clip.tracks.map(track=>{const at=track.name.lastIndexOf('.'),name=track.name.slice(0,at),property=track.name.slice(at+1),node=root.getObjectByName(name);if(!node||!node[property]?.fromArray)throw Error('Missing native animated target '+track.name);return{node,property,interpolant:track.createInterpolant()};});clips.set(clip.name,{duration:clip.duration,tracks});}
 const anchorNames=['ANCHOR_AccessRear','ANCHOR_PilotActor','ANCHOR_PilotEye','SEAT_Pilot_EGRESS','SEAT_Pilot_SIT','CTRL_Grip_Left_HAND','CTRL_Grip_Right_HAND','CTRL_Throttle_HAND','CTRL_Pedal_Left_FOOT','CTRL_Pedal_Right_FOOT'];
 const anchors=Object.fromEntries(anchorNames.map(n=>[n,root.getObjectByName(n)]));if(clips.size!==39||Object.values(anchors).some(x=>!x))throw Error('Incomplete Astra cockpit anchors or animations');
 let triangles=0;const materials=new Set();root.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);o.castShadow=o.receiveShadow=true;}if(o.isPointLight){o.userData.cpuCabinLight=true;}});
 for(const m of materials){if(materialClass(m)){if(software){m.transmission=0;m.opacity=.115;m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.userData.cpuGlass=true;}else{m.transparent=true;m.opacity=.20;m.depthWrite=false;m.transmission=.72;m.roughness=.12;}m.needsUpdate=true;}}
 root.traverse(o=>{if(o.isMesh&&materialClass(o.material)){o.castShadow=false;o.receiveShadow=false;}});
 const result={root,lod,triangles,clips,anchors,materials,source:ASTRA_COCKPIT.sourceCommit,poses:{},displays:new Map(),lastDisplay:0,installed:false};root.userData.astraCockpit=result;
 // Neutral positions, including authored arm hinges. Animation values sampled on actual GLB channels.
 for(const n of clips.keys()){let t=/_(pitch|roll|sweep)$/.test(n)||n==='SEAT_Pilot_slide'?.5:0;sampleCockpitClip(result,n,t);}
 root.updateMatrixWorld(true);return result;
}
export function sampleCockpitClip(rec,name,progress=0){const clip=rec?.clips.get(name);if(!clip)return false;const time=clamp(progress)*clip.duration;for(const {node,property,interpolant}of clip.tracks){node[property].fromArray(interpolant.evaluate(time));node.updateMatrix();}return true;}
export function cockpitAnchor(rec,name,target=new T.Vector3()){const o=rec?.anchors[name]||rec?.root.getObjectByName(name);return o?.getWorldPosition(target)??null;}
// The source GLB UV atlas uses its own image-row convention. A fresh
// CanvasTexture uses Three's standard lower-left UV convention. Project the
// actual screen plane in cabin coordinates instead of guessing an atlas flip.
export function screenPlaneUV(rec,o){
 const geo=o.geometry.clone(),p=geo.attributes.position,n=geo.attributes.normal;if(!p||p.count<3||!n)return null;
 const base=rec.roomyRoot||rec.root;base.updateWorldMatrix(true,true);o.updateWorldMatrix(true,false);
 const local=base.matrixWorld.clone().invert().multiply(o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(local),normal=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<n.count;i++)normal.add(v.fromBufferAttribute(n,i).applyNormalMatrix(nm));
 if(normal.lengthSq()<1e-8)return null;normal.normalize();
 const up=new T.Vector3(0,1,0).addScaledVector(normal,-normal.y);if(up.lengthSq()<1e-8)return null;up.normalize();
 const right=new T.Vector3().crossVectors(up,normal).normalize(),xs=[],ys=[];let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(local);const x=v.dot(right),y=v.dot(up);xs.push(x);ys.push(y);l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
 if(r-l<1e-5||t-b<1e-5)return null;const uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=(xs[i]-l)/(r-l);uv[i*2+1]=(ys[i]-b)/(t-b);}
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));return {geo,width:r-l,height:t-b,up,right,normal};
}
// Once all original screen planes have acquired real live telemetry,
// the authored display atlas is no longer drawn. Retire only the original
// material that has lost its last mounted reference, and only unshared maps.
function retireReplacedScreenMaterial(rec,previous){
 if(!rec.materials?.has(previous))return;
 const mounted=new Set();(rec.roomyRoot||rec.root).traverse(o=>{for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])mounted.add(m);});
 if(mounted.has(previous))return;
 rec.materials.delete(previous);
 const used=new Set();for(const m of new Set([...mounted,...rec.materials]))for(const v of Object.values(m))if(v?.isTexture)used.add(v);
 const retired=new Set();for(const v of Object.values(previous))if(v?.isTexture&&!used.has(v)&&!retired.has(v)){retired.add(v);v.dispose();}
 previous.dispose();
}
function screenMaterial(rec,o){
 const plane=screenPlaneUV(rec,o);if(!plane)return null;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;const ctx=canvas.getContext?.('2d');if(!ctx?.fillText)return null;
 const old=o.geometry;o.geometry=plane.geo;old.dispose();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.flipY=true;
 const previous=o.material;o.material=new T.MeshBasicMaterial({name:'Original Astra screen / actual game telemetry',map,color:0xffffff,side:T.DoubleSide,toneMapped:false});retireReplacedScreenMaterial(rec,previous);return {ctx,map,name:o.name};
}
export function refreshAstraDisplays(rec,stat,m,t=performance.now()){
 if(!rec||typeof document==='undefined'||t-rec.lastDisplay<200)return;rec.lastDisplay=t;
 for(const name of ['Attitude','Communications','Environment','Navigation','Power','Systems']){const key='SCREEN_'+name+'_DISPLAY',o=rec.root.getObjectByName(key);if(!o?.isMesh)continue;let d=rec.displays.get(name);if(!d){d=screenMaterial(rec,o);if(!d)continue;rec.displays.set(name,d);}const c=d.ctx,f=m.surface.flight,p=m.player,fmt=x=>Math.abs(x)>=1000?(x/1000).toFixed(1)+' km':Math.round(x)+' m';c.fillStyle='#101b1e';c.fillRect(0,0,512,288);c.strokeStyle='#41676b';c.lineWidth=3;c.strokeRect?.(8,8,496,272);c.fillStyle='#86b9bd';c.font='bold 25px monospace';c.fillText('SURVEYOR / '+name.toUpperCase(),20,37);
 let main='',sub='',foot='GAME TELEMETRY';
 if(name==='Navigation'){main=fmt(stat.altitude);sub=Math.round(stat.speed*3.6)+' km/h';foot=stat.flightMode;}
 else if(name==='Power'){main=Math.round(stat.energy)+'%';sub='CABIN '+Math.round(stat.power)+'%';foot='FINITE RESERVE';}
 else if(name==='Systems'){main=Math.round(stat.hull)+'% HULL';sub='SUIT '+Math.round(p.suitPercent)+'%';foot=stat.low?'LOW RESERVE':'SOURCE GAME MODEL';}
 else if(name==='Environment'){main=stat.airHours.toFixed(1)+' h';sub='O₂ '+Math.round(p.oxygenPercent)+'%';foot='CABIN LIFE SUPPORT';}
 else if(name==='Attitude'){main=Math.round((m.manualSpace?.pitch||f.pitch||0)*180/Math.PI)+'°';sub='BANK '+Math.round((m.manualSpace?.bank||f.bank||0)*180/Math.PI)+'°';foot=stat.flightMode;}
 else {main=stat.dock?'ASTRA':'LOCAL';sub=stat.manual?'LOCAL SPACE':'SURVEYOR';foot='NO LIVE RADIO';}
 c.fillStyle='#e0f0ec';c.font='bold 66px monospace';c.fillText(main,20,130);c.font='bold 38px monospace';c.fillText(sub,20,194);c.fillStyle='#a7d2ca';c.font='24px monospace';c.fillText(foot,20,252);d.map.needsUpdate=true;}
}

// The fitted low shell cannot admit the full suited actor through either side
// aisle. Keep the existing verified roomy host enclosure and adapt only the
// source furnishings, instead of adding a fictitious teleport or scaling actor.
const FRONT_SHIFT=-.22,SEAT_SHIFT=-.06,ROOM_SHIFT=-.41;
function shiftDeck(o,delta){if(!o)return;o.updateWorldMatrix(true,false);const p=o.getWorldPosition(new T.Vector3()).add(new T.Vector3(...delta));o.parent.worldToLocal(p);o.position.copy(p);o.updateMatrix();}
function splitPoly(poly,axis,v,greater){if(poly.length<3)return[];const out=[],inside=x=>greater?x[axis]>=v-1e-7:x[axis]<=v+1e-7;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aa=inside(a),bb=inside(b);if(aa)out.push(a);if(aa!==bb){const k=(v-a[axis])/(b[axis]-a[axis]);out.push(a.map((q,j)=>q+(b[j]-q)*k));}}return out;}
function clipMesh(o,bounds,name){if(!o?.isMesh)return null;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index,positions=[],normals=[],uvs=[],nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);const a=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3(),triCount=(idx?.count??p.count)/3;
 for(let i=0;i<triCount;i++){let poly=[];for(let j=0;j<3;j++){const k=idx?idx.getX(i*3+j):i*3+j;a.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld);b.set(0,1,0);if(n)b.fromBufferAttribute(n,k).applyNormalMatrix(nm);poly.push([a.x,a.y,a.z,b.x,b.y,b.z,uv?.getX(k)||0,uv?.getY(k)||0]);}
  for(let dim=0;dim<3&&poly.length>=3;dim++){poly=splitPoly(poly,dim,bounds[0][dim],true);poly=splitPoly(poly,dim,bounds[1][dim],false);}for(let j=1;j<poly.length-1;j++){const t=[poly[0],poly[j],poly[j+1]];for(const v of t){positions.push(v[0],v[1],v[2]);q.set(v[3],v[4],v[5]).normalize();normals.push(q.x,q.y,q.z);uvs.push(v[6],v[7]);}}
 }
 if(!positions.length)return null;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setAttribute('uv1',new T.Float32BufferAttribute(uvs,2));geo.setIndex(Array.from({length:positions.length/3},(_,i)=>i));geo.computeBoundingSphere();const mesh=new T.Mesh(geo,o.material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
export function makeRoomyCockpitVariant(rec){
 if(rec.roomyRoot)return rec.roomyRoot;const root=rec.root;root.updateWorldMatrix(true,true);const roomy=new T.Group();roomy.name='Astra original cockpit furnishings / safe legacy aisle adaptation';const dashboard=new T.Group();dashboard.name='Source original front dashboard slices';dashboard.position.z=FRONT_SHIFT;roomy.add(dashboard);const gripMounts=[new T.Group(),new T.Group()];gripMounts.forEach((g,i)=>{g.name='Exact source cropped grip pedestal '+i;roomy.add(g)});
 const originals=[];root.traverse(o=>{if(o.isMesh&&/^STATIC_(?:dashboard|controls)_/.test(o.name))originals.push(o);});
 for(const o of originals){
  const front=clipMesh(o,[[-2,0,-4.6],[2,2,-3.81]],o.name+' / front retained');if(front)dashboard.add(front);
  for(let i=0;i<2;i++){const x=i===0?.30:1.0,q=clipMesh(o,[[x-(i===1?.06:.13),.05,-3.69],[x+.13,.72,-3.40]],o.name+' / native grip pedestal '+i);if(q)gripMounts[i].add(q);}o.visible=false;
 }
 const mount=root.getObjectByName('MOUNT_SurveyorHull');for(const o of mount.children){
  if(/^STATIC_(?:canopy|structure)_/.test(o.name))o.visible=false;
  else if(/^STATIC_seating_/.test(o.name)||['SEAT_Pilot','ANCHOR_PilotActor','ANCHOR_PilotEye'].includes(o.name))shiftDeck(o,[0,0,SEAT_SHIFT]);
  else if(/^SCREEN_Systems_/.test(o.name))shiftDeck(o,[1.05,0,.02]);
  else if(/^SCREEN_(?:Environment|Communications)_/.test(o.name))shiftDeck(o,[0,0,FRONT_SHIFT-.28]);
  else if(/^SCREEN_/.test(o.name)||/^CTRL_(?:Button_0|Toggle_|Knob_|Guard_|Throttle|Pedal_)/.test(o.name))shiftDeck(o,[0,0,FRONT_SHIFT]);
  else if(/^CTRL_Button_[LR]/.test(o.name))o.visible=false;
 }
 const left=root.getObjectByName('CTRL_Grip_Left'),right=root.getObjectByName('CTRL_Grip_Right');rec.gripRoots=[left,right];rec.gripMounts=gripMounts;rec.leftGripHome=left.position.clone();left.parent.updateWorldMatrix(true,false);rec.leftGripAxis=new T.Vector3(0,0,1).transformDirection(left.parent.matrixWorld.clone().invert()).multiplyScalar(.51);addPedalRails(rec,roomy);rec.roomyRoot=roomy;roomy.add(root);roomy.position.x=ROOM_SHIFT;roomy.updateWorldMatrix(true,true);rec.adaptation='Safe roomy host; source dash/seat/controls; not fitted low shell';return roomy;
}
// Fictional adjustable game-only pedal rail, mounted on source deck.
// Original source pedal body, rubber face and authored press pivots retained.
export const PEDAL_TRAVEL_M=.27;
function addPedalRails(rec,roomy){
 const root=rec.root;
 rec.pedalMounts=['Left','Right'].map(name=>{
  const pedal=root.getObjectByName('CTRL_Pedal_'+name),metal=pedal.getObjectByName('CTRL_Pedal_'+name+'_PIVOT_metal').material,rubber=pedal.getObjectByName('CTRL_Pedal_'+name+'_PIVOT_rubber').material;
  pedal.updateWorldMatrix(true,false);const home=pedal.position.clone(),q=pedal.getWorldPosition(new T.Vector3()),axis=new T.Vector3(0,0,1).transformDirection(pedal.parent.matrixWorld.clone().invert());
  const rail=new T.Group();rail.name='Original flush adjustable pedal track / '+name;roomy.add(rail);
  const carriage=new T.Group();carriage.name='Sliding pedal mounting shoe / '+name;roomy.add(carriage);
  function piece(parent,mat,w,h,l,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,l),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
  for(const side of [-1,1]){piece(rail,metal,.021,.013,.39,q.x+side*.045,.0065,q.z+.135);piece(rail,rubber,.006,.005,.35,q.x+side*.045,.015,q.z+.135);}
  piece(carriage,metal,.119,.032,.115,q.x,.030,q.z);piece(carriage,rubber,.091,.013,.082,q.x,.049,q.z);
  piece(carriage,metal,.068,.035,.074,q.x,.068,q.z);
  return {pedal,home,axis,rail,carriage};
 });
}
export function setNativePedalReach(rec,v){const k=clamp(v);for(const m of rec?.pedalMounts||[]){m.pedal.position.copy(m.home).addScaledVector(m.axis,PEDAL_TRAVEL_M*k);m.carriage.position.z=PEDAL_TRAVEL_M*k;m.pedal.updateMatrix();}rec.pedalReach=k;}
export function setNativeGripStow(rec,v){if(!rec.roomyRoot)return;const k=clamp(v);rec.gripRoots[0].position.copy(rec.leftGripHome).addScaledVector(rec.leftGripAxis,k);rec.gripMounts[0].position.z=.51*k;rec.gripRoots[0].updateMatrix();}
export function hideLegacyCockpit(cabin,rec){
 const old=cabin.userData.interior?.root;if(!old)return false;const hidden=[];
 for(const o of old.children){const p=o.position,lname=o.name||'',seat=p.z<-2.60&&p.z>-3.84&&Math.abs(p.x)<.81&&p.y>.105&&p.y<1.59,dash=p.z<-3.90&&p.z>-4.57&&Math.abs(p.x)<.85&&p.y>.16&&p.y<1.56;
  if(seat||dash||/Pilot.*control mount|Fictional game input pivot|Surveyor \/ fitted seat|backpack-clear seat|game command strip/i.test(lname)){hidden.push([o,o.visible]);o.visible=false;}}
 rec.hidden=hidden;return true;
}
export function restoreLegacyCockpit(rec){for(const[o,v]of rec?.hidden||[])o.visible=v;if(rec)rec.hidden=[];}
export function installCockpitAsset(cabin,rec){
 if(!cabin||!rec||cabin.userData.interior?.kind!=='ship')return false;
 if(cabin.userData.nativeAstraCockpit===rec)return true;
 const mount=makeRoomyCockpitVariant(rec);hideLegacyCockpit(cabin,rec);cabin.add(mount);cabin.userData.nativeAstraCockpit=rec;rec.installed=true;cabin.userData.interior.materialState='Astra original dashboard, seat and controls / existing validated roomy aisle';mount.updateWorldMatrix(true,true);
 const ls=Math.abs(cabin.scale.x);if(ls!==1)rec.root.traverse(o=>{if(o.isPointLight){o.intensity*=ls*ls;o.distance*=ls;}});
 rec.referenceSeatSIT=cabin.worldToLocal(cockpitAnchor(rec,'SEAT_Pilot_SIT'));setNativeGripStow(rec,1);setNativePedalReach(rec,0);return true;
}
