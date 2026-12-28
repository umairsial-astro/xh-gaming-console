import { HAB_LAYOUT } from './astra-hab-layout-v104.mjs';
export {HAB_LAYOUT};

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(x,d)=>Number.isFinite(x)?x:d;
export const HAB_CREDIT=Object.freeze({
 name:'HAB – Mars Desert Research Station',creator:'The Mars Society',source:'https://sketchfab.com/3d-models/hab-mars-desert-research-station-5c1f4c9726754652946098616b7614a1',license:'CC BY 4.0',licenseURL:'https://creativecommons.org/licenses/by/4.0/',changes:'User-supplied photogrammetric model, reduced and retextured; fictional walkable wing, lighting and separate animated doors authored for Astra package. The original scan is a visual exhibit, not navigable.'
});
export const HAB_ASSETS=Object.freeze({
 low:{url:'../assets/habitat/habitat-low.glb',bytes:2097468,triangles:61887},
 high:{url:'../assets/habitat/habitat-high.glb',bytes:8190656,triangles:234360}
});
export const HAB_DOORS=Object.freeze(HAB_LAYOUT.doors.map((d,i)=>({...d,id:'hab-hatch-'+(i+1),label:['Outer airlock hatch','Inner pressure hatch','Repair bulkhead','Laboratory bulkhead','Living quarters bulkhead','Overlook bulkhead'][i]})));
export const HAB_ENTRY=Object.freeze([-31,0]);
export const HAB_EXIT=Object.freeze([-34,0]);
export const HAB_BOUNDS=Object.freeze([-34,-2.6,-3,3]);
export const HAB_HEIGHT=3;
export const HAB_RACKS=Object.freeze([
 {id:'oxygen',name:'Suit oxygen locker',x:-31.5,z:-2.31,w:.65,d:.68},
 {id:'water',name:'Stored water ration cabinet',x:-25.50,z:-2.31,w:.65,d:.68},
 {id:'food',name:'Meal ration cabinet',x:-24.82,z:-2.31,w:.65,d:.68},
 {id:'repair-equipment',name:'Suit patch workbench',x:-19.5,z:-2.31,w:2.5,d:.87},
 {id:'science',name:'Field laboratory console',x:-13.5,z:-2.31,w:2.5,d:.87},
 {id:'rest',name:'Crew bunk',x:-7.5,z:-2.31,w:2.30,d:1}
]);
const staticSolids=HAB_LAYOUT.boxes.filter(([n,c,s])=>!(/ floor$| roof$/.test(n))&&c[1]+s[1]/2>.03&&c[1]-s[1]/2<1.87);
export function initHabState(s){
 const old=s.habHatches||{},p=s.habHatchProgress||{};
 s.habHatches=Object.fromEntries(HAB_DOORS.map(d=>[d.id,old[d.id]===true]));
 s.habHatchProgress=Object.fromEntries(HAB_DOORS.map(d=>[d.id,clamp(finite(p[d.id],s.habHatches[d.id]?1:0),0,1)]));
 // If a hand-edited/legacy save opens both pressure doors, keep the inner door shut.
 if(s.habHatches[HAB_DOORS[0].id]||s.habHatchProgress[HAB_DOORS[0].id]>.01){
  s.habHatches[HAB_DOORS[1].id]=false;s.habHatchProgress[HAB_DOORS[1].id]=0;
 }
 return s;
}
export function habDoorProgress(s,id){return clamp(finite(s.habHatchProgress?.[id],s.habHatches?.[id]?1:0),0,1);}
export function stepHabHatches(s,dt){
 if(!s.habHatches||!s.habHatchProgress)initHabState(s);
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const d of HAB_DOORS){const p=habDoorProgress(s,d.id);s.habHatchProgress[d.id]=clamp(p+(s.habHatches[d.id]?dt:-dt),0,1);}
}
export function habDoorCentre(d,p){p=clamp(finite(p,0),0,1);return d.closed.map((v,i)=>v+(d.open[i]-v)*p);}
const hits=(x,z,pad,c,size)=>Math.abs(x-c[0])<size[0]/2+pad&&Math.abs(z-c[2])<size[2]/2+pad;
export function habDoorStates(s){return Object.fromEntries(HAB_DOORS.map(d=>[d.id,habDoorProgress(s,d.id)]));}
export function habRoomAt(x){return HAB_LAYOUT.zones.find(z=>x>=z[1]&&x<=z[2])?.[0]||'Field habitat';}
export function habCanWalk(x,z,pad=.28,doors={}){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(pad))return false;
 // At connected room boundaries only the outer perimeter has a padding margin.
 const half=x<=-4?3:1.05;
 if(x<HAB_BOUNDS[0]+pad||x>HAB_BOUNDS[1]-pad||Math.abs(z)>half-pad)return false;
 if(staticSolids.some(([,c,s])=>hits(x,z,pad,c,s)))return false;
 return !HAB_DOORS.some(d=>hits(x,z,pad,habDoorCentre(d,doors[d.id]===true?1:doors[d.id]),d.size));
}
export function habTarget(c,s){
 const d=HAB_DOORS.map(d=>({d,dist:Math.hypot(c.x-d.closed[0],c.z)})).filter(o=>o.dist<1.35).sort((a,b)=>a.dist-b.dist)[0];
 if(d)return d.d.id;
 return HAB_RACKS.map(r=>({r,dist:Math.hypot(Math.max(0,Math.abs(c.x-r.x)-r.w/2),Math.max(0,Math.abs(c.z-r.z)-r.d/2))})).filter(v=>v.dist<.75).sort((a,b)=>a.dist-b.dist)[0]?.r.id||null;
}
export function requestHabHatch(s,id,c=null){
 if(!s.habHatches||!s.habHatchProgress)initHabState(s);
 const i=HAB_DOORS.findIndex(d=>d.id===id);if(i<0)return {ok:false,message:'Unknown hatch'};
 const d=HAB_DOORS[i],opening=!s.habHatches[id];
 if(opening&&i<=1){const other=HAB_DOORS[1-i].id;if(s.habHatches[other]||habDoorProgress(s,other)>.005)return {ok:false,message:'Pressure interlock: close the other airlock hatch first'};}
 if(!opening&&c&&Math.abs(c.x-d.closed[0])<.45&&Math.abs(c.z)<1.3)return {ok:false,message:'Clear the hatch before closing'};
 s.habHatches[id]=opening;
 return {ok:true,message:d.label+(opening?' opening':' closing')};
}
// Site is the west threshold, not the building centre. The wing extends EAST from it,
// keeping the existing Surveyor start and rover pad clear. Local GLB x=-34 = world site.x.
export const HAB_SITE_OFFSET=34;
export function habWorld(site,x,z){return [site.x+x+HAB_SITE_OFFSET,site.z+z];}
export function habLocal(site,x,z){return [x-site.x-HAB_SITE_OFFSET,z-site.z];}
export function habExternalBlocked(site,x,z,pad=.28){
 const [a,b]=habLocal(site,x,z);
 // Exact room footprint + conservative original irregular scan scenery footprint.
 return (a>-34-pad&&a<-2.6+pad&&Math.abs(b)<3.15+pad) || (a>-4.3-pad&&a<4.3+pad&&Math.abs(b)<4.3+pad);
}
export function habExteriorTarget(site,x,z){const [a,b]=habLocal(site,x,z);return a>=-35.5&&a<=-34.12&&Math.abs(b)<1.15?'hab-enter':null;}
export function habExteriorExit(site){return habWorld(site,-34.8,0);}
// One authored model; caller should reuse root across outside/inside instead of fetching duplicate.
// Existing generic software raster may need BasicMaterial conversion; preserve maps/alpha if doing so.
export async function loadAstraHabitat({loader,decoder,T,quality='low',baseURL=import.meta.url,software=false,lights=true}={}){
 if(!loader?.loadAsync||!decoder||!T?.Box3)throw new TypeError('GLTFLoader, MeshoptDecoder, Three are required');
 loader.setMeshoptDecoder(decoder);
 const lod=quality==='high'&&!software?'high':'low';
 const asset=HAB_ASSETS[lod],url=new URL(asset.url,baseURL).href;
 const gltf=await loader.loadAsync(url),root=gltf.scene;
 if(!root)throw new Error('Astra habitat scene missing');
 const tracks=new Map(),nodes=new Map();
 for(const d of HAB_DOORS){
  const n=root.getObjectByName(d.node),clip=gltf.animations.find(c=>c.name===d.node+'_open');
  const track=clip?.tracks.find(t=>t.name.endsWith('.position'));
  if(!n||!track||!Number.isFinite(clip.duration)||clip.duration<=0)throw new Error('Missing habitat door animation '+d.node);
  const interpolant=track.createInterpolant(new Float32Array(3));
  const start=Array.from(interpolant.evaluate(0)),end=Array.from(interpolant.evaluate(clip.duration));
  if(start.some((v,i)=>Math.abs(v-d.closed[i])>.01)||end.some((v,i)=>Math.abs(v-d.open[i])>.01))throw new Error('Mismatched hatch clip endpoints '+d.node);
  nodes.set(d.id,n);tracks.set(d.id,{interpolant,duration:clip.duration});
 }
 let triangles=0;const interiorLights=[];
 root.traverse(o=>{if(o.isLight){interiorLights.push(o);o.visible=lights&&!software;}if(!o.isMesh)return;
  const g=o.geometry;triangles+=Math.floor((g.index?.count||g.attributes.position.count)/3);
  o.castShadow=!software;o.receiveShadow=!software;
  if(software&&T.MeshBasicMaterial){const cv=m=>new T.MeshBasicMaterial({name:m.name,color:m.color,map:m.map,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,alphaTest:m.alphaTest});o.material=Array.isArray(o.material)?o.material.map(cv):cv(o.material);}
 });
 root.userData.astraHabitat={lod,triangles,credits:HAB_CREDIT,interiorLights,nodes};
 root.userData.setHabHatches=s=>{
  for(const d of HAB_DOORS){const {interpolant,duration}=tracks.get(d.id);nodes.get(d.id).position.fromArray(interpolant.evaluate(duration*habDoorProgress(s,d.id)));}
 };
 root.userData.setHabLightRegion=(x,inside)=>{for(const l of interiorLights)l.visible=lights&&!software&&inside&&Math.abs(l.getWorldPosition(new T.Vector3()).x-root.getWorldPosition(new T.Vector3()).x-x)<8.5;};
 root.userData.setHabHatches({});return root;
}
export function habTerrainGrade(site,x,z,raw){
 const a=x-site.x,b=Math.abs(z-site.z),dist=Math.max(-1.5-a,a-39.5,b-5.5,0);
 if(dist>=2)return raw;
 const t=clamp(dist/2,0,1),blend=t*t*(3-2*t);return -.045+(raw+.045)*blend;
}
export const habOuterOpen=s=>habDoorProgress(s,'hab-hatch-1')>.96;
export function habAccessLane(site,x,z){const [a,b]=habLocal(site,x,z);return a>=-35.5&&a<=-33.4&&Math.abs(b)<.49;}
export function habThreshold(site,x,z){const [a,b]=habLocal(site,x,z);return a>=-34.32&&a<=-33.4&&Math.abs(b)<.49;}
export function drawHabFloorPlan(canvas,s,c,large=false){
 const ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#101318';ctx.fillRect(0,0,w,h);
 const half=large?17:5.6,focus=large?-18.3:clamp(c.x,-32.5,-4.1),sc=Math.min((w-14)/(2*half),(h-20)/7),X=x=>w/2+(x-focus)*sc,Z=z=>h/2+z*sc;
 ctx.save();ctx.beginPath();ctx.rect(4,4,w-8,h-8);ctx.clip();
 for(const [n,a,b,width] of HAB_LAYOUT.zones){ctx.fillStyle='#242b33';ctx.fillRect(X(a),Z(-width/2),(b-a)*sc,width*sc);ctx.strokeStyle='#9ca7b2';ctx.strokeRect(X(a),Z(-width/2),(b-a)*sc,width*sc);
 }
 for(const [,p,d] of staticSolids){ctx.fillStyle='#4a5661';ctx.fillRect(X(p[0]-d[0]/2),Z(p[2]-d[2]/2),d[0]*sc,d[2]*sc);}
 for(const d of HAB_DOORS){const p=habDoorCentre(d,habDoorProgress(s,d.id));ctx.fillStyle=habDoorProgress(s,d.id)>.92?'#c6d8c0':'#e3a166';ctx.fillRect(X(p[0])-.75,Z(p[2]-d.size[2]/2),1.5,d.size[2]*sc);}
 ctx.beginPath();ctx.arc(X(c.x),Z(c.z),Math.max(2.5,sc*.16),0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
 // Room names are a separate annotation layer above the full source footprint.
 // The actual walls, equipment, openings, door states and crew marker never move.
 if(large){
  const font=Math.max(10,Math.min(15,w*.028)),used=[[],[],[]],labels=[];
  ctx.font='600 '+font+'px system-ui';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  for(const [n,a,b] of HAB_LAYOUT.zones){const text=n==='Scan access'?'VIEW':n.toUpperCase(),anchor=X((a+b)/2),measured=ctx.measureText?.(text)?.width,tw=Number.isFinite(measured)?measured:text.length*font*.64;
   if(tw>w-12)continue;const x=clamp(anchor,6+tw/2,w-6-tw/2),box=[x-tw/2,x+tw/2];
   for(let lane=0;lane<used.length;lane++){const y=Z(-3)-11-lane*(font+7);if(y-font<5||used[lane].some(b=>b[0]<box[1]+4&&b[1]>box[0]-4))continue;used[lane].push(box);labels.push({text,x,y,anchor});break;}
  }
  ctx.strokeStyle='#74808b';ctx.lineWidth=1;for(const l of labels){ctx.beginPath();ctx.moveTo(l.x,l.y+3);ctx.lineTo(l.anchor,Z(-3)-2);ctx.stroke();}
  ctx.fillStyle='#edf0f2';for(const l of labels)ctx.fillText(l.text,l.x,l.y);
 }
 ctx.restore();
}

// Full authored footprint for camera lines, including actual exterior framing overhang.
export function habCameraBlocked(site,x,z,pad=.28){const [a,b]=habLocal(site,x,z);return (a>-34.36-pad&&a<-2.59+pad&&Math.abs(b)<3.18+pad)||(a>-4.0-pad&&a<3.93+pad&&Math.abs(b)<4.13+pad);}
export function habCameraLineClear(site,x,z,tx,tz,pad=.25){const distance=Math.hypot(tx-x,tz-z);let n=Math.max(1,Math.ceil(distance/.12));for(let i=1;i<=n;i++){const a=i/n;if(habCameraBlocked(site,x+(tx-x)*a,z+(tz-z)*a,pad))return false;}return true;}
