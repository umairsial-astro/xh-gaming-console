// Viewer-only neutral, historical shape: reuse the exact official Deimos
// source already shipped for the celestial exterior, without a second model.
import * as T from '../vendor/three/three.module.min.js';
import {DEIMOS_SOURCE,loadDeimosSource,disposeDeimosSource} from './deimos-outer-shape-v259.mjs';
const source='https://naif.jpl.nasa.gov/pub/naif/MEX/kernels/dsk/DEIMOS_K005_THO_V02.BDS';
const manifest=new URL('../assets/planetary/deimos/manifest.json',import.meta.url).href;
export const DEIMOS_GUIDE=Object.freeze({
 id:'deimos-thomas-shape',displayBoundRadiusM:8707,name:'Deimos · corrected Viking shape',category:'Astronomy · historical mapped moon relief',
 fact:'Mars moon · Viking-derived 5° grid · model bounds 15.89 × 11.06 × 12.72 km (viewer axes)',
 text:'Rotate the irregular three-dimensional reconstruction of Deimos derived from Viking Orbiter imagery by Peter Thomas. The ESA SPICE Service corrected the original longitude registration in May 2023; NASA/JPL NAIF archives the corrected body-fixed shape. The same original plates appear in this neutral, studio-lit viewer and the historical exterior reference when sufficiently near. These are reconstructed shape measurements, not present-day photographs or a detailed landing map.',
 parts:['Corrected source DSK, 2,522 original vertices and 5,040 triangular plates. Original coarse 5° grid; no estimated surface accuracy is implied by display triangles.',
 'Model radial extent 3.5822–8.7068 km from the original origin, not a sphere or enlarged body. Original metre coordinates X=original X, Y=original Z (north), Z=−original Y.',
 'ESA May 2023 version 0.2 corrects the earlier 180° registration error and west-positive input longitude handling. Physical uncertainty of the old reconstruction is unknown.',
 '91,852-byte shared mesh, original source positions and plate indices preserved; computed neutral surface normals, no synthetic optical detail, no added spacecraft or surface features.'],
 source:'Peter Thomas · NASA Viking / PDS · ESA SPICE Service (corrected 2023) · NASA/JPL NAIF',
 url:source,
 links:[['Original NASA NAIF / ESA DSK',source],['NAIF use and attribution rules','https://naif.jpl.nasa.gov/naif/rules.html'],['Source processing manifest',manifest]],
 note:'Historical coarse reconstructed shape, rights and credit from the official archive. The studio light and neutral color are illustrative; no live pose, optical image, local 3D landing terrain, or new gameplay route. Exact source scale is kept inside the model; camera framing fits the body for inspection. No institutional endorsement.'
});
export async function loadDeimosGuideShape({signal,fetchImpl=globalThis.fetch}={}){
 let root;try{
 root=await loadDeimosSource({signal,fetchImpl});
 if(signal?.aborted)throw Error('Deimos source cancelled');
 root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root);
 const mins=[-8346.2060546875,-5264.77197265625,-6124.9150390625],maxs=[7542.66650390625,5792.359375,6595.10791015625];
 if(b.min.toArray().some((v,i)=>!Number.isFinite(v)||Math.abs(v-mins[i])>.005)||b.max.toArray().some((v,i)=>!Number.isFinite(v)||Math.abs(v-maxs[i])>.005))throw Error('Deimos metre frame mismatch');
 root.name=DEIMOS_GUIDE.name;root.userData.deimosMeasuredShape=Object.freeze({referenceOnly:true,sourceFrame:'IAU_DEIMOS',observedShape:true,measuredTerrain:false,optical:false,live:false,source:DEIMOS_GUIDE.url,sha256:DEIMOS_SOURCE.sha256});
 return root;
 }catch(error){disposeDeimosSource(root);throw error;}
}
export function disposeDeimosGuideShape(root){if(!root?.userData?.deimosMeasuredShape)return false;disposeDeimosSource(root);return true;}
