import * as T from '../vendor/three/three.module.min.js';
import {queueSourceImage} from './source-array-decode-v151.mjs';
// Original artwork for registered original author-created sleep room only.
// Existing GLB positions, normals, indices, source UVs, color/palette and
// collision are retained. Separate second UV channel is added on demand.
const roles=new Map([
 ['Dark graphite structural coating',{chart:0,normal:.25}],
 ['Ceramic white panel',{chart:1,normal:.23}],
 ['Blue insulation shell',{chart:2,normal:.25}],
 ['Brushed titanium',{chart:3,normal:.42}],
 ['Soft slate woven textile',{chart:4,normal:.58}],
 ['Flax thermal quilt',{chart:5,normal:.60}]
]);
const gates={low:{triangles:5692,meshes:6,verts:5760,faces:2748,hash:0xe4f6f498},high:{triangles:23432,meshes:74,verts:23232,faces:11608,hash:0xeb22b4e1}};
const records=new WeakMap(),enc=new TextEncoder(),NO=Promise.resolve(false),YES=Promise.resolve(true);
const url=n=>new URL('../assets/carrier-sleep-pbr-v292/'+n,import.meta.url).href;
const defaultLoad=u=>queueSourceImage(()=>new Promise((ok,fail)=>new T.TextureLoader().load(u,ok,undefined,fail)));
function verify(room){const d=room?.userData,g=gates[d?.sourceTier];if(!d?.sleepChamber||!g||d.triangles!==g.triangles||room.name!=='Astra source sleep chamber 01')return null;let h=2166136261,verts=0,faces=0;const entries=[],all=[],add=a=>{for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;};let valid=true;
 room.traverse(o=>{if(!o.isMesh)return;all.push(o);const m=o.material,q=roles.get(m?.name);if(!q||/^Open_pocket/.test(o.name))return;const a=o.geometry?.attributes,i=o.geometry?.index;if(!a?.position||!a.normal||!a.uv||!i||a.uv1||m.map||m.normalMap||m.roughnessMap||m.metalnessMap||Array.isArray(m)){valid=false;return;}
  add(enc.encode(o.name+'\0'+m.name+'\0'));for(const x of [a.position.array,a.normal.array,a.uv.array,i.array,new Float64Array([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()])])add(x);verts+=a.position.count;faces+=i.count/3;entries.push({o,q,m});
 });
 return valid&&h===g.hash&&verts===g.verts&&faces===g.faces&&entries.length===g.meshes?{entries,all,software:d.sourceTier==='low'}:null;
}
function addChartUV(room,entries){room.updateWorldMatrix(true,true);const inverse=room.matrixWorld.clone().invert(),v=new T.Vector3();for(const e of entries){const a=e.o.geometry.attributes,uv=new Float32Array(a.uv.count*2),matrix=inverse.clone().multiply(e.o.matrixWorld),chart=e.q.chart;for(let i=0;i<a.uv.count;i++){let u=a.uv.getX(i),w=a.uv.getY(i);if(chart>=4){v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);u=(v.x+16.35+.10*(v.y-.57))/2.2;w=(v.z+2.76+.17*(v.y-.57))/.97;}if(!Number.isFinite(u+w)||u<-.0001||u>1.0001||w<-.0001||w>1.0001)throw Error('Original sleep chart out of fit');uv[i*2]=((chart%4)*512+8.5+495*T.MathUtils.clamp(u,0,1))/2048;uv[i*2+1]=(Math.floor(chart/4)*512+8.5+495*T.MathUtils.clamp(w,0,1))/1024;}e.uv=new T.BufferAttribute(uv,2);}
}
function configure(t,srgb){t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.channel=1;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.userData.sourceTopUV=true;t.needsUpdate=true;return t;}
export function requestAstraSleepRoomPBR(room,{load=typeof Image==='undefined'?null:defaultLoad,clock=performance.now()}={}){if(!room||room.userData?.sourceTier!=='high'||!load)return NO;let r=records.get(room);if(r?.retired)return NO;if(r?.map)return YES;if(r?.pending)return r.pending;if(r&&clock<r.retryAt)return NO;
 if(!r){const checked=verify(room);if(!checked)return NO;r={...checked,retired:false,pending:null,map:null,retryAt:0};records.set(room,r);for(const m of new Set(r.entries.map(e=>e.m)))m.addEventListener('dispose',()=>{r.retired=true;});}
 const names=['albedo-2048.webp','normal-2048.webp','rough-metal-2048.webp'],size=[2048,1024];const p=Promise.allSettled(names.map(n=>Promise.resolve().then(()=>load(url(n))))).then(all=>{const good=all.filter(x=>x.status==='fulfilled').map(x=>x.value);if(r.retired||all.some(x=>x.status==='rejected')||good.some(t=>!t?.isTexture||t.image?.width!==size[0]||t.image?.height!==size[1])){for(const t of new Set(good))t?.dispose?.();throw Error('Original sleep room PBR artwork unavailable');}
  // Verify original geometry/material refs again before editing; a late room
  // source or independently changed scene never receives mismatched artwork.
  const still=verify(room);if(!still||still.entries.some((e,i)=>e.o!==r.entries[i].o||e.m!==r.entries[i].m)){for(const t of new Set(good))t.dispose();throw Error('Original sleep room source changed');}
  try{addChartUV(room,r.entries);}catch(e){for(const t of new Set(good))t.dispose();throw e;}
  const maps=good.map((t,i)=>configure(t,i===0)),chosen=new Set(r.entries.map(e=>e.o)),materials=new Map();
  // The door leaf/grip share original polymer/titanium source materials.
  // Clone only the selected room surfaces for those two; doors retain exact
  // existing source objects. Every other original material stays owned by
  // its original room and is never detached from the source scene.
  for(const {o,q,m,uv}of r.entries){let out=materials.get(m);if(!out){out=r.all.some(z=>!chosen.has(z)&&z.material===m)?m.clone():m;materials.set(m,out);out.userData={...out.userData,sleepRoomPBRV292:true};out.map=maps[0];if(!r.software){out.normalMap=maps[1];out.normalScale.set(q.normal,q.normal);out.roughnessMap=out.metalnessMap=maps[2];}out.needsUpdate=true;}o.material=out;o.userData.sleepRoomPBRV292=true;o.geometry.setAttribute('uv1',uv);}
  r.map=maps[0];return true;
 }).catch(()=>{if(!r.retired)r.retryAt=Math.max(clock,performance.now())+10000;return false;}).finally(()=>{if(r.pending===p)r.pending=null;});return r.pending=p;
}
export function requestAstraSleepRoomPBRWhenVisible(world,deck){const v=world?.m?.carrierVisit,room=deck?.userData?.astra?.sleepChamber;if(!room||room.userData?.sourceTier!=='high'||world.software!==false||world.settings?.quality!=='high'||!v||v.mode!=='carrier'||world.disposed||world._inputLoading||world.overlay||globalThis.document?.hidden||!(world.stage?.lastDrawAt>0))return false;
 // Existing measured sleep doorway x=-13.975 and actual chamber footprint.
 const nearDoor=Math.abs(v.x+13.975)<=1.25&&v.z>=-.92&&v.z<=.35,inside=v.x>=-16.8&&v.x<=-10.4&&v.z<-.65&&v.z>=-2.92;if(!nearDoor&&!inside)return false;const r=records.get(room);if(r?.map||r?.pending||r?.retired||r&&performance.now()<r.retryAt)return false;requestAstraSleepRoomPBR(room);return true;
}
