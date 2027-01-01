import * as T from '../vendor/three/three.module.min.js';
// Original authored fictional exterior material, on exact existing compact
// body, garage margins, shoulder and aft visual surfaces. This is not a
// recovered supplied-model map, an altered hull, or operational engineering.
const RECORDS=new WeakMap(),W=1024,charts=[[-35.5,19.3,-.7,7.4],[-35.5,19.3,-7.2,7.2],[-12,12,-.7,11.6],[10.3,19.3,-.4,7.4],[-33.55,16,0,1]],bands=[[0,224],[224,128],[352,192],[544,160],[704,320]],specs=new Map([
 ['a22574f7','Central lower enclosure open mouth skin'],['ac9568b9','Central keel contrasting edge bands'],['fe0d5124','Separate authored garage outside skin'],
 ...['4e6aaf5b','6ddf5e9f','3b43f757','2cec7a1f','2fb39b57','5b9e307f'].map(x=>[x,'Garage glazing surround']),
 ...['0df7d608','f6f5952e'].map(x=>[x,'Forward side shoulder / existing viewport remains clear']),
 ['f44e6451','Continuous main dock upper shoulder'],['e9873753','Main dock recessed storage pocket lining'],['2eeeb66e','Sculpted port aft body transition'],['600357f0','Sculpted starboard aft body transition'],['52076ebc','Port main dock integrated outer jamb'],['e90a08c2','Central two-bay seam jamb'],['7a1645a4','Garage integrated upper surround'],['3603c8c7','Garage recessed storage pocket lining'],['0d82ac6e','Garage starboard integrated outer jamb'],['4fa53e1c','Continuous dock and garage lower apron'],['5776646b','Swept satin exterior shoulder'],['9a19f336','Graphite visual seam strip']
]);
const clamp=v=>Math.max(0,Math.min(1,v));

const fairStations=[[-33.55,7.0,3.1],[-33.2,9.35,7.3],[-31.0,12.60,11.5],[-29,12.63,12.3],[-24,12.63,12.3],[-21,12.63,12.3],[-19.8,13.0,12.3],[-18.8,14.05,12.3],[-17.0,15.1,12.3],[-14.5,15.1,12.3],[-10.0,15.1,12.3],[-6.0,15.1,12.3],[-3.28,15.1,12.3],[-1.25,15.1,12.3],[.2,13.85,12.3],[1.6,12.63,12.3],[3,12.63,12.3],[7.0,12.63,12.0],[10.8,12.60,11.2],[13.2,10.1,8.1],[16.0,7.0,2.8]];
const profile=[[0,0],[2.05,0],[6.8,.02],[7.95,.08],[8.6,.35],[9.25,.68],[10.0,1.35],[10.8,2.3],[11.55,3.5],[12.3,5.6],[10.8,5.85],[0,5.85],[-10.8,5.85],[-12.3,5.6],[-11.55,3.5],[-10.8,2.3],[-10.0,1.35],[-9.25,.68],[-8.6,.35],[-7.95,.08],[-6.8,.02],[-2.05,0]];
const sy=(top,drop)=>drop<=1.35?Math.max(6.55,top-drop):T.MathUtils.lerp(Math.max(6.55,top-1.35),6.55,(drop-1.35)/(5.85-1.35));
const arc=[0];for(let i=1;i<=11;i++)arc.push(arc[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],sy(12.63,profile[i][1])-sy(12.63,profile[i-1][1])));const fullArc=arc.at(-1);
function fairUV(x,y,z){const s=fairStations.find(a=>Math.abs(a[0]-x)<.0001);if(!s)return null;let j=-1;for(let i=0;i<profile.length;i++){const t=profile[i];if(Math.abs(sy(s[1],t[1])-y)<.0001&&Math.abs(t[0]*s[2]/12.3-z)<.0001){j=i;break;}}if(j<0)return null;return uvFor(4,x,arc[Math.min(j,22-j)]/fullArc,0);}
function fingerprint(g){let h=2166136261;for(const a of [g?.attributes.position?.array,g?.attributes.normal?.array,g?.index?.array]){if(!a)return null;for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;}return h.toString(16).padStart(8,'0');}
function uvFor(chart,x,y,z){let a,b;if(chart===0){a=x;b=y;}else if(chart===1){a=x;b=z;}else if(chart===2){a=z+.035*(x+35.5);b=y+.028*(x+35.5);}else if(chart===3){a=x+.012*(Math.abs(z)-7);b=y+.018*(Math.abs(z)-7);}else{a=x;b=y;}
 const [l,r,d,t]=charts[chart],[offset,height]=bands[chart];return [(4+1016*clamp((a-l)/(r-l)))/W,(offset+4+(height-8)*clamp((b-d)/(t-d)))/W];}
function chartFor(n){return Math.abs(n.y)>=Math.max(Math.abs(n.x),Math.abs(n.z))?1:Math.abs(n.x)>Math.abs(n.z)?2:0;}
export function prepareBodyPBR(hull,{software=true}={}){
 if(!hull||RECORDS.has(hull))return false;const root=hull.getObjectByName('Astra compact central lower visual enclosure');if(!root)return false;
 const entries=[],seen=new Set(),mats=new Map();root.traverse(o=>{if(!o.isMesh||o.geometry.attributes.uv)return;entries.push(o);});const fair=hull.getObjectByName('Astra continuous crew enclosure visual');for(const o of fair?.children||[])if(o.isMesh&&['Swept satin exterior shoulder','Graphite visual seam strip'].includes(o.name)&&o.geometry.attributes.uv?.array.every(x=>x===0))entries.push(o);if(entries.length!==specs.size)return false;
 const staged=[];
 for(const o of entries){const g=o.geometry,key=fingerprint(g),p=g.attributes.position,n=g.attributes.normal;if(!key||specs.get(key)!==o.name||seen.has(key)||!['XH compact lower satin artwork','XH compact graphite artwork','XH new swept satin enclosure artwork','XH new graphite enclosure art'].includes(o.material?.name)||o.material.map)return false;seen.add(key);
  const uv=new Float32Array(p.count*2),put=(i,k)=>uv.set(uvFor(k,p.getX(i),p.getY(i),p.getZ(i)),i*2);
  if(o.name==='Swept satin exterior shoulder'||o.name==='Graphite visual seam strip'){for(let i=0;i<p.count;i+=3){const flat=Math.abs(p.getX(i)-p.getX(i+1))<.0001&&Math.abs(p.getX(i)-p.getX(i+2))<.0001;for(let j=0;j<3;j++){const k=i+j,q=flat?uvFor(2,p.getX(k),p.getY(k),p.getZ(k)):fairUV(p.getX(k),p.getY(k),p.getZ(k));if(!q)return false;uv.set(q,k*2);}}}
  else if(o.name.startsWith('Central lower')||o.name.startsWith('Central keel')){for(let i=0;i<p.count;i+=3){const k=chartFor(new T.Vector3().fromBufferAttribute(n,i));for(let j=0;j<3;j++)put(i+j,k);}}
  else if(o.name==='Separate authored garage outside skin'){for(let i=0;i<p.count;i+=4){const k=chartFor(new T.Vector3().fromBufferAttribute(n,i));for(let j=0;j<4;j++)put(i+j,k);}}
  else{const k=o.name==='Garage glazing surround'?0:o.name.startsWith('Forward side shoulder')?3:2;for(let i=0;i<p.count;i++)put(i,k);}
  staged.push([o,new T.BufferAttribute(uv,2),key]);
 }
 for(const [o,uv]of staged){let mat=mats.get(o.material);if(!mat){const m=o.material.clone();m.userData={...m.userData,stationBodyPBRV275:true};mat={m,rough:m.roughness,metal:m.metalness,normalScale:m.normalScale.clone()};mats.set(o.material,mat);}o.material=mat.m;o.geometry.setAttribute('uv',uv);}
 RECORDS.set(hull,{software:!!software,materials:[...mats.values()],entries:staged.map(([o,uv,key])=>({geometry:o.geometry,uv,key})),baked:false,map:null,lease:null,released:false,pending:null,retryAt:0});return true;
}
const record=deck=>RECORDS.get(deck?.userData?.stationV168?.hull||deck),url=name=>new URL('../assets/station-v168/body-pbr-v275/'+name,import.meta.url).href;
const defaultLoad=path=>new Promise((ok,fail)=>new T.TextureLoader().load(path,ok,undefined,fail));const shared=new Map(),YES=Promise.resolve(true),NO=Promise.resolve(false);
function config(t,srgb){t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.userData.sourceTopUV=true;if(srgb)t.userData.orbitalBilinear=true;t.needsUpdate=true;return t;}
function acquire(software,load){let s=shared.get(software);if(!s){s={refs:0,retired:false,maps:null};shared.set(software,s);const names=software?['albedo-512.webp']:['albedo-1024.webp','normal-1024.webp','rough-metal-1024.webp'],size=software?512:1024;
 s.promise=Promise.allSettled(names.map(name=>Promise.resolve().then(()=>load(url(name))))).then(results=>{
  const good=results.filter(r=>r.status==='fulfilled').map(r=>r.value),bad=results.find(r=>r.status==='rejected');
  if(bad||good.some(t=>!t?.isTexture||t.image?.width!==size||t.image?.height!==size)){for(const t of new Set(good))t?.dispose?.();throw bad?.reason||Error('Original Astra body material data unavailable');}
  if(s.retired){for(const t of new Set(good))t.dispose();throw Error('Body material owner retired');}
  s.maps=good.map((t,i)=>config(t,i===0));return s.maps;
 }).catch(e=>{if(shared.get(software)===s)shared.delete(software);throw e;});}
 s.refs++;let done=false;return{promise:s.promise,release(){if(done)return;done=true;if(--s.refs===0){s.retired=true;if(shared.get(software)===s)shared.delete(software);for(const t of new Set(s.maps||[]))t.dispose();s.maps=null;}}};
}
// Software shading evaluates these fixed surface UVs at vertices. Bake the
// exact original 1024 atlas G/B samples instead of loading a 4 MB image and
// sampling it on every moving frame. Exact UV + geometry identity guard;
// if the data is unavailable/mismatched retain the existing albedo-only tier.
function uvFingerprint(a){let h=2166136261;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;return h.toString(16).padStart(8,'0');}
function bindBodyVertexRoughMetal(r,table){
 if(!r.software||!table||r.entries.length!==23)return false;
 const staged=[];
 try{for(const {geometry,uv,key}of r.entries){const data=table[key];if(!data||data[0]!==uv.count||data[1]!==uvFingerprint(uv.array)||geometry.attributes.uv!==uv||fingerprint(geometry)!==key)return false;
  const values=Uint8Array.from(atob(data[2]),v=>v.charCodeAt(0));if(values.length!==uv.count*2)return false;staged.push([geometry,new T.BufferAttribute(values,2)]);
 }}catch{return false;}
 for(const [geometry,attribute]of staged)geometry.setAttribute('stationBodyRoughMetal',attribute);r.baked=true;return true;
}
export function requestBodyPBR(deck,{load=typeof document==='undefined'?null:defaultLoad,now=performance.now()}={}){
 const r=record(deck);if(!r||r.released||!load||now<r.retryAt)return NO;if(r.map)return YES;if(r.pending)return r.pending;const lease=acquire(r.software,load);r.lease=lease;
 const source=r.software?import('../assets/station-v168/body-pbr-v275/rough-metal-vertices-v331.mjs').then(m=>m.BODY_VERTEX_ROUGH_METAL).catch(()=>null):Promise.resolve(null);
 const p=Promise.all([lease.promise,source]).then(([maps,table])=>{if(r.released||r.lease!==lease)return false;const baked=bindBodyVertexRoughMetal(r,table);for(const {m}of r.materials){m.map=maps[0];if(baked)m.userData.stationBodyVertexSource=true;if(!r.software){m.normalMap=maps[1];m.normalScale.set(.65,.65);m.roughnessMap=m.metalnessMap=maps[2];m.roughness=m.metalness=1;}m.needsUpdate=true;}r.map=maps[0];return true;}).catch(()=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.released)r.retryAt=Math.max(now,performance.now())+10000;}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});return r.pending=p;
}
export function releaseBodyPBR(deck){const r=record(deck);if(!r||r.released)return;r.released=true;if(r.baked)for(const {geometry}of r.entries)geometry.deleteAttribute('stationBodyRoughMetal');r.baked=false;for(const {m,rough,metal,normalScale}of r.materials){delete m.userData.stationBodyVertexSource;m.map=m.normalMap=m.roughnessMap=m.metalnessMap=null;m.roughness=rough;m.metalness=metal;m.normalScale.copy(normalScale);m.needsUpdate=true;}r.map=null;r.lease?.release();r.lease=null;}
