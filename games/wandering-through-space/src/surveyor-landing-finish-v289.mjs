import * as T from '../vendor/three/three.module.min.js';
import {queueSourceImage} from './source-array-decode-v151.mjs';
// Original decorative game finish ONLY on the sixteen existing authored
// landing-support pieces, not on the supplied JazOone source hull or hatch.
const records=new WeakMap(),NO=Promise.resolve(false),YES=Promise.resolve(true);
const path=n=>new URL('../assets/surveyor-landing-finish-v289/'+n,import.meta.url).href;
const loadDefault=url=>queueSourceImage(()=>new Promise((ok,fail)=>new T.TextureLoader().load(url,ok,undefined,fail)));
const spec={pad:{metal:.35,rough:.61},mount:{metal:.47,rough:.48},strut:{metal:.76,rough:.35},brace:{metal:.72,rough:.39}};
function role(o){const g=o.geometry,p=g?.parameters;if(g?.type==='BoxGeometry'&&p.width===.76&&p.height===.20&&p.depth===.87)return'pad';if(g?.type==='BoxGeometry'&&p.width===.42&&p.height===.26&&p.depth===.47)return'mount';if(g?.type==='CylinderGeometry'&&p.radiusTop===.16&&p.radiusBottom===.16&&p.radialSegments===9)return'strut';if(g?.type==='CylinderGeometry'&&p.radiusTop===.065&&p.radiusBottom===.065&&p.radialSegments===9)return'brace';return null;}
function fittedUV(o,r){const a=o.geometry.attributes.uv,n=o.geometry.attributes.normal,uv=new Float32Array(a.count*2);for(let i=0;i<a.count;i++){const y=n.getY(i),k=r==='pad'?(y>.5?0:y<-.5?1:2):r==='mount'?3:Math.abs(y)>.5?5:r==='strut'?4:6;uv[i*2]=(k%4)*.25+.004+.242*a.getX(i);uv[i*2+1]=Math.floor(k/4)*.5+.004+.492*(1-a.getY(i));}return new T.BufferAttribute(uv,2);}
export function prepareSurveyorLandingFinish(group,software){if(!group||records.has(group)||group.children.length!==16)return false;const parts=[],counts={pad:0,mount:0,strut:0,brace:0};for(const o of group.children){const r=role(o);if(!o.isMesh||!r||!o.geometry.attributes.uv||!o.geometry.attributes.normal||o.material.map)return false;counts[r]++;parts.push({o,r,uv:fittedUV(o,r)});}if(Object.values(counts).some(n=>n!==4))return false;
 const mats=new Map();for(const {o,r,uv}of parts){if(!mats.has(r))mats.set(r,{m:r==='mount'?o.material.clone():o.material,...spec[r]});const m=mats.get(r).m;m.userData={...m.userData,surveyorLandingFinishV289:r};o.material=m;o.geometry.setAttribute('uv',uv);}
 const record={materials:[...mats.values()],software:!!software,retired:false,pending:null,map:null,retryAt:0};
 // Existing source owner disposeTree gathers each of these source maps once.
 // Only a late, unattached texture is disposed by the optional loader itself.
 for(const {m}of record.materials)m.addEventListener('dispose',()=>{record.retired=true;});
 records.set(group,record);return true;
}
function configure(t,srgb){t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.userData.sourceTopUV=true;t.needsUpdate=true;return t;}
export function requestSurveyorLandingFinish(group,{load=typeof Image==='undefined'?null:loadDefault,clock=performance.now()}={}){const r=records.get(group);if(!r||r.retired||!load||clock<r.retryAt)return NO;if(r.map)return YES;if(r.pending)return r.pending;const size=r.software?512:1024,names=r.software?['albedo-512.webp']:['albedo-1024.webp','normal-1024.webp','rough-metal-1024.webp'];const p=Promise.allSettled(names.map(n=>Promise.resolve().then(()=>load(path(n))))).then(all=>{const good=all.filter(q=>q.status==='fulfilled').map(q=>q.value);if(r.retired||all.some(q=>q.status==='rejected')||good.some(t=>!t?.isTexture||t.image?.width!==size||t.image?.height!==size)){for(const t of new Set(good))t?.dispose?.();throw Error('Original landing support finish unavailable');}
 const maps=good.map((t,i)=>configure(t,i===0));for(const {m,rough,metal}of r.materials){m.color.set(0xffffff);m.map=maps[0];m.roughness=rough;m.metalness=metal;if(!r.software){m.normalMap=maps[1];m.normalScale.set(.58,.58);m.roughnessMap=m.metalnessMap=maps[2];}m.needsUpdate=true;}r.map=maps[0];return true;
 }).catch(()=>{if(!r.retired)r.retryAt=Math.max(clock,performance.now())+10000;return false;}).finally(()=>{if(r.pending===p)r.pending=null;});return r.pending=p;}
export function requestSurveyorLandingWhenVisible(group){const r=records.get(group);if(!r||r.retired||r.map||r.pending||globalThis.document?.hidden)return false;let live=false;for(let q=group;q;q=q.parent){if(q.visible===false)return false;if(q.isScene)live=true;}if(!live)return false;requestSurveyorLandingFinish(group);return true;}
