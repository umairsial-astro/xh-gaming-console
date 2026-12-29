import * as T from '../vendor/three/three.module.min.js';
import {queueSourceImage} from './source-array-decode-v151.mjs';
// Original artwork for registered original author-created sleep room only.
// Existing GLB positions, normals, indices, source UVs, color/palette and
// collision are retained. Separate second UV channel is added on demand.
const roles=new Map([
 ['Dark graphite structural coating',{chart:0,normal:.25,factors:[.035,.044,.049,.34,.32]}],
 ['Ceramic white panel',{chart:1,normal:.23,factors:[.52,.55,.56,.46,0]}],
 ['Blue insulation shell',{chart:2,normal:.25,factors:[.085,.133,.16,.52,.12]}],
 ['Brushed titanium',{chart:3,normal:.42,factors:[.31,.35,.39,.31,.91]}],
 ['Soft slate woven textile',{chart:4,normal:.58,factors:[.078,.119,.135,.88,0]}],
 ['Flax thermal quilt',{chart:5,normal:.60,factors:[.31,.34,.33,.89,0]}]
]);
const gates={high:{triangles:23432,meshes:74,verts:23232,faces:11608,hash:0xeb22b4e1}};
const records=new WeakMap(),deckRooms=new WeakMap(),enc=new TextEncoder(),NO=Promise.resolve(false),YES=Promise.resolve(true);
const url=n=>new URL('../assets/carrier-sleep-pbr-v292/'+n,import.meta.url).href;
const defaultLoad=(u,eligible)=>queueSourceImage(()=>eligible()?new Promise((ok,fail)=>new T.TextureLoader().load(u,ok,undefined,fail)):Promise.reject(Error('Sleep source cancelled before decode')));
function verify(room){const d=room?.userData,g=gates[d?.sourceTier];if(!d?.sleepChamber||!g||d.triangles!==g.triangles||room.name!=='Astra source sleep chamber 01')return null;let h=2166136261,verts=0,faces=0;const entries=[],all=[],add=a=>{for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;};let valid=true;
 room.traverse(o=>{if(!o.isMesh)return;all.push(o);const m=o.material,q=roles.get(m?.name);if(!q||/^Open_pocket/.test(o.name))return;const factors=m?.isMeshStandardMaterial?[...m.color.toArray(),m.roughness,m.metalness]:[];if(factors.length!==5||factors.some((v,i)=>!Number.isFinite(v)||Math.abs(v-q.factors[i])>1e-7)||m.emissive.getHex()!==0||m.emissiveIntensity!==1||m.opacity!==1||m.transparent||m.side!==T.DoubleSide||m.normalScale.x!==1||m.normalScale.y!==-1){valid=false;return;}const a=o.geometry?.attributes,i=o.geometry?.index;if(!a?.position||!a.normal||!a.uv||!i||a.uv1||m.map||m.normalMap||m.roughnessMap||m.metalnessMap||Array.isArray(m)){valid=false;return;}
  add(enc.encode(o.name+'\0'+m.name+'\0'));for(const x of [a.position.array,a.normal.array,a.uv.array,i.array,new Float64Array([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()])])add(x);verts+=a.position.count;faces+=i.count/3;entries.push({o,q,m});
 });
 const unique=new Set(entries.map(e=>e.o.geometry));
 if(unique.size!==entries.length||all.some(o=>!entries.some(e=>e.o===o)&&unique.has(o.geometry)))return null;
 return valid&&h===g.hash&&verts===g.verts&&faces===g.faces&&entries.length===g.meshes?{entries,all}:null;
}
function addChartUV(room,entries){room.updateWorldMatrix(true,true);const inverse=room.matrixWorld.clone().invert(),v=new T.Vector3();for(const e of entries){const a=e.o.geometry.attributes,uv=new Float32Array(a.uv.count*2),matrix=inverse.clone().multiply(e.o.matrixWorld),chart=e.q.chart;for(let i=0;i<a.uv.count;i++){let u=a.uv.getX(i),w=a.uv.getY(i);if(chart>=4){v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);u=(v.x+16.35+.10*(v.y-.57))/2.2;w=(v.z+2.76+.17*(v.y-.57))/.97;}if(!Number.isFinite(u+w)||u<-.0001||u>1.0001||w<-.0001||w>1.0001)throw Error('Original sleep chart out of fit');uv[i*2]=((chart%4)*512+8.5+495*T.MathUtils.clamp(u,0,1))/2048;uv[i*2+1]=(Math.floor(chart/4)*512+8.5+495*T.MathUtils.clamp(w,0,1))/1024;}e.uv=new T.BufferAttribute(uv,2);}
}
function configure(t,srgb){t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.channel=1;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.userData.sourceTopUV=true;t.needsUpdate=true;return t;}

// Every optional material is private to this one room. Original geometry,
// material references and palettes are reinstated before ordinary disposal.
function unapply(r){
 const active=r.active;if(!active)return;
 r.active=null;
 for(const e of active.entries){
  if(e.o.material===e.out)e.o.material=e.m;
  if(e.o.geometry===e.geometry&&e.geometry.attributes.uv1===e.uv){
   // Three must see uv1 during disposal to free its WebGL buffer; original
   // unique geometry/attribute arrays are still valid for the next draw.
   e.geometry.dispose();e.geometry.deleteAttribute('uv1');
  }
  delete e.o.userData.sleepRoomPBRV292;
 }
 for(const m of new Set(active.entries.map(e=>e.out)))m.dispose();
 for(const t of active.maps)t.dispose();
}
export function releaseAstraSleepRoomPBR(room,{retire=false}={}){
 const r=records.get(room);if(!r)return false;
 if(r.wanted||retire){r.wanted=false;r.generation++;}
 if(retire)r.retired=true;
 unapply(r);return true;
}
const names=['albedo-2048.webp','normal-2048.webp','rough-metal-2048.webp'];
export function astraSleepRoomPBRPending(room){const r=records.get(room);return r?.pending||Promise.resolve(!!r?.active);}
function requestAstraSleepRoomPBR(room,{load,clock,eligible}){
 if(!load||!eligible())return false;
 let r=records.get(room);
 if(!r){r={generation:0,pending:null,active:null,wanted:false,retired:false,retryAt:0};records.set(room,r);}
 if(r.retired||r.active||r.pending||clock<r.retryAt)return false;
 const source=verify(room);if(!source){r.retryAt=clock+10000;return false;}
 r.wanted=true;const generation=++r.generation;
 const alive=()=>r.wanted&&!r.retired&&r.generation===generation&&eligible();
 const p=Promise.allSettled(names.map(n=>Promise.resolve().then(()=>alive()?load(url(n),alive):Promise.reject(Error('Sleep source request cancelled'))))).then(all=>{
  const good=all.filter(x=>x.status==='fulfilled').map(x=>x.value),dispose=()=>{for(const t of new Set(good))t?.dispose?.();};
  if(!alive()||all.some(x=>x.status==='rejected')||new Set(good).size!==3||good.some(t=>!t?.isTexture||t.image?.width!==2048||t.image?.height!==1024)){dispose();if(alive())r.retryAt=performance.now()+10000;return false;}
  const still=verify(room);if(!still||still.entries.some((e,i)=>e.o!==source.entries[i].o||e.m!==source.entries[i].m)){dispose();r.retryAt=performance.now()+10000;return false;}
  let active=null;
  try{
   addChartUV(room,still.entries);
   const maps=good.map((t,i)=>configure(t,i===0)),materials=new Map(),entries=[];
   active={maps,entries};
   for(const {o,q,m,uv} of still.entries){
    let out=materials.get(m);
    if(!out){out=m.clone();materials.set(m,out);out.map=maps[0];out.normalMap=maps[1];out.normalScale.set(q.normal,q.normal);out.roughnessMap=out.metalnessMap=maps[2];out.userData={...out.userData,sleepRoomPBRV292:true};out.needsUpdate=true;}
    entries.push({o,m,out,uv,geometry:o.geometry});
   }
   if(!alive()){r.active=active;unapply(r);return false;}
   r.active=active;
   for(const {o,out,uv,geometry} of entries){o.material=out;geometry.setAttribute('uv1',uv);o.userData.sleepRoomPBRV292=true;}
   return true;
  }catch(e){if(active){r.active=active;unapply(r);}else dispose();if(alive())r.retryAt=performance.now()+10000;return false;}
 }).finally(()=>{if(r.pending===p)r.pending=null;});
 r.pending=p;return true;
}
function eligibleRoom(world,deck,room){
 const v=world?.m?.carrierVisit,source=deck?.userData?.astra;
 if(!room||room.visible!==true||source?.disposed||source?.sleepChamber!==room||!room.parent||room.userData?.sourceTier!=='high'||world.software!==false||world.stage?.mode!=='webgl2'||world.settings?.quality!=='high'||world.m?.vehicleControl?.owner!=='astra-walk'||v?.mode!=='carrier'||world._carrierView?.deck!==deck||world.disposed||world._inputLoading||world.overlay||globalThis.document?.hidden||!(world.stage?.lastDrawAt>0))return false;
 const nearDoor=Math.abs(v.x+13.975)<=1.25&&v.z>=-.92&&v.z<=.35,inside=v.x>=-16.8&&v.x<=-10.4&&v.z<-.65&&v.z>=-2.92;
 return !world.groundCrewPose?.()&&(nearDoor||inside);
}
export function syncAstraSleepRoomPBR(world,deck,{load=typeof Image==='undefined'?null:defaultLoad,clock=performance.now()}={}){
 if(!deck)return false;
 const source=deck.userData?.astra,room=source?.sleepChamber,previous=deckRooms.get(deck);
 if(previous&&previous!==room){releaseAstraSleepRoomPBR(previous,{retire:true});deckRooms.delete(deck);}
 if(!room)return false;
 const eligible=()=>eligibleRoom(world,deck,room);
 if(!eligible()){releaseAstraSleepRoomPBR(room);return false;}
 const requested=requestAstraSleepRoomPBR(room,{load,clock,eligible});if(requested)deckRooms.set(deck,room);return requested;
}

export function releaseAstraSleepDeckPBR(deck){if(!deck)return;const room=deckRooms.get(deck);if(room)releaseAstraSleepRoomPBR(room,{retire:true});deckRooms.delete(deck);releaseAstraSleepRoomPBR(deck.userData?.astra?.sleepChamber,{retire:true});}
