// Historical measured shape exhibit. Separate from game sky contacts/routes.
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
const base='https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/';
const path=name=>new URL('../assets/planetary/phobos/'+name,import.meta.url).href;
export const PHOBOS_SOURCE=Object.freeze({
 low:Object.freeze({url:path('phobos-relief-low.glb'),bytes:163568,sha256:'46df112be17e2120531d30fb27dc73a93237fdccc9ce915a4bf594c31b2e7bba',vertices:4514,triangles:9024}),
 high:Object.freeze({url:path('phobos-relief-high.glb'),bytes:657784,sha256:'93ee81641fe92fcb2ab6bc01563c758d0d29595300f691196afd87ea60fc14a6',vertices:18242,triangles:36480})
});
export const PHOBOS_GUIDE=Object.freeze({
 id:'phobos-willner-shape',displayBoundRadiusM:13924,name:'Phobos · measured irregular shape',category:'Astronomy · historical mapped moon relief',
 fact:'Mars moon · DLR 2014 source shape · body dimensions approx. 26 × 23 × 20 km',
 text:'Examine the irregular shape and broad impact-crater relief of Phobos from the DLR Willner 2014 shape model archived by NASA/JPL NAIF. The original stereo-derived model uses Mars Express HRSC and Viking Orbiter imagery. This viewer retains the source body-fixed axes and metre-scale geometry, showing a neutral gray relief surface under illustrative examination lighting. It is not an optical photograph, live orbital view, or local landing/walking terrain.',
 parts:['2014 NAIF DSK: 137,439 vertices / 274,874 triangular plates. The underlying published stereo DTM reports approximately 100 m grid posting; this is not the browser mesh resolution','Low: 9,024 display triangles at 3.75° intervals; high: 36,480 triangles at 1.875° intervals. Both sample actual source plate surface, not procedural relief.','Compared with all native source vertices: low/high 95th-percentile radial difference ≈58 m /22 m, maximum ≈278 m /198 m. These quantify approximation relative to the model, not physical ground accuracy.','Original body-fixed IAU_PHOBOS reference; displayed right-handed axes X=original X, Y=original Z (north), Z=−original Y, metre units. No fabricated fine relief or optical texture.'],
 source:'DLR Thomas Roatsch, Konrad Willner · Willner, Shi & Oberst (2014) · ESA Mars Express / NASA Viking · NASA/JPL NAIF',
 url:base+'phobos_2014_09_22.cmt',
 links:[['Original NAIF DSK source',base+'phobos_2014_09_22.bds'],['Source study: Phobos shape and topography models',base+'willner_etal_phobos.pdf'],['NAIF use rules','https://naif.jpl.nasa.gov/naif/rules.html'],['Source processing manifest',path('manifest.json')]],
 note:'Original source shape derived from spacecraft stereo imagery. X HORIZON converted sampled source rays into a closed lower-resolution display mesh; no optical color or current weather is inferred. Radial approximation cannot retain overhangs or finer relief. No physical accuracy beyond original source, no landing, route or game collision changes, no institutional endorsement.'
});
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
function disposeRoot(root){if(!root)return;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});root.clear();}
export async function loadPhobosGuideShape({software=false,quality='balanced',signal,fetchImpl=globalThis.fetch,parse=async bytes=>(await new GLTFLoader().parseAsync(bytes,'')).scene}={}){
 const tier=software||quality==='low'?'low':'high',s=PHOBOS_SOURCE[tier];let root;
 try{
  if(signal?.aborted)throw Error('Phobos source cancelled');
  const r=await fetchImpl(s.url,{signal});if(!r.ok)throw Error('Phobos source unavailable');
  const bytes=await r.arrayBuffer();if(bytes.byteLength!==s.bytes||await sha(bytes)!==s.sha256)throw Error('Phobos source integrity mismatch');
  if(signal?.aborted)throw Error('Phobos source cancelled');
  root=await parse(bytes);if(signal?.aborted)throw Error('Phobos source cancelled');
  const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});const mesh=meshes[0],g=mesh?.geometry;
  if(meshes.length!==1||g?.attributes.position.count!==s.vertices||g.index?.count!==s.triangles*3||g.attributes.normal?.count!==s.vertices||g.attributes.uv||mesh.material?.map)throw Error('Phobos source topology / neutral relief mismatch');
  root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root);
  if(!b.min.toArray().every(Number.isFinite)||!b.max.toArray().every(Number.isFinite)||Math.abs(b.min.x+13614.7939453125)>.005||Math.abs(b.max.x-12478.84375)>.005||Math.abs(b.min.z+11527.8056640625)>.005||Math.abs(b.max.z-11796.2421875)>.005||b.min.y>-9300||b.max.y<10100)throw Error('Phobos source metre frame mismatch');
  root.name=PHOBOS_GUIDE.name;root.userData.phobosMeasuredShape=Object.freeze({tier,referenceOnly:true,sourceFrame:'IAU_PHOBOS',observedShape:true,measuredTerrain:false,optical:false,live:false,source:PHOBOS_GUIDE.url});return root;
 }catch(e){disposeRoot(root);throw e;}
}
export function disposePhobosGuideShape(root){if(!root?.userData?.phobosMeasuredShape)return false;disposeRoot(root);return true;}
