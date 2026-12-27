// Optional Atlas-only educational visualization, never a flight contact or scientific map.
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster} from './software-raster-source-occlusion-v149.mjs';
const URL_MODEL=new URL('../assets/astronomy/ceres-vtad/ceres-vtad-educational.glb',import.meta.url).href;
export const CERES_VTAD_SOURCE=Object.freeze({credit:'NASA Visualization Technology Applications and Development (VTAD)',page:'https://science.nasa.gov/resource/ceres-3d-model/',classification:'Educational visualization; not a registered HAMO optical map, measured physical shape, current orbital appearance or walkable terrain.',sha256:'266a93c813effc54db266f6628d457239ca6471b90aff967a83fc90f9361a4cd',bytes:1021556});
const WIDTH=256,HEIGHT=256;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
function disposeRoot(root){const maps=new Set();root?.traverse(o=>{if(!o.isMesh)return;o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){for(const v of Object.values(m))if(v?.isTexture)maps.add(v);m.dispose();}});for(const t of maps){t.dispose();t.image?.close?.();}root?.removeFromParent();}
export function createCeresVtadView(root){
 let mesh;const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});mesh=meshes[0];const g=mesh?.geometry,m=mesh?.material;
 if(meshes.length!==1||g.attributes.position.count!==10603||g.index.count!==61524||g.attributes.uv.count!==10603||!m?.map||m.map.flipY!==false)throw Error('NASA Ceres source model topology or UV mismatch');
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3());if(size.x<945||size.x>947||size.y<872||size.y>875||size.z<945||size.z>947)throw Error('NASA Ceres source model bounds mismatch');
 // Normalize only the display transform, not original mesh or physical claim.
 const group=new T.Group();group.add(root);root.position.sub(centre);group.scale.setScalar(2/size.x);
 m.map.userData.sourceTopUV=true;m.map.userData.orbitalBilinear=true;
 const scene=new T.Scene();scene.add(group);scene.userData.sunDirection=new T.Vector3(-.35,.6,1).normalize();scene.userData.sky={day:1};
 const camera=new T.PerspectiveCamera(34,1,.05,50);camera.position.set(0,0,4.65);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 let closed=false;const raster=new SoftwareRaster();
 function render({yaw=0,pitch=0,data=new Uint8ClampedArray(WIDTH*HEIGHT*4)}={}){if(closed)throw Error('Ceres exhibit closed');data.fill(0);for(let i=3;i<data.length;i+=4)data[i]=255;group.rotation.set(pitch,yaw,0,'YXZ');scene.updateMatrixWorld(true);raster.draw(scene,camera,{data,width:WIDTH,height:HEIGHT},WIDTH,HEIGHT);return data;}
 return {render,dispose(){if(closed)return;closed=true;disposeRoot(root);scene.clear();},group,mesh,width:WIDTH,height:HEIGHT};
}
export async function loadCeresVtadExhibit({signal,fetchImpl=globalThis.fetch,parse=async bytes=>(await new GLTFLoader().parseAsync(bytes,'')).scene}={}){
 let root;try{const response=await fetchImpl(URL_MODEL,{signal});if(!response.ok)throw Error('NASA Ceres educational model unavailable');const bytes=await response.arrayBuffer();if(bytes.byteLength!==CERES_VTAD_SOURCE.bytes||await digest(bytes)!==CERES_VTAD_SOURCE.sha256)throw Error('NASA Ceres exhibit integrity mismatch');if(signal?.aborted)throw Error('Ceres exhibit cancelled');
  root=await parse(bytes);if(signal?.aborted)throw Error('Ceres exhibit cancelled');
  if(root.getObjectByName('cylindrically_mapped_sphere')?.material?.map?.image?.width!==1024)throw Error('NASA Ceres reduced source texture dimensions mismatch');return createCeresVtadView(root);
 }catch(error){if(root)disposeRoot(root);throw error;}
}
export function mountCeresVtadExhibit(host){
 const controller=new AbortController();let view=null,closed=false,yaw=0,pitch=0;
 const status=document.createElement('p');status.textContent='Loading the original NASA educational model…';status.setAttribute('role','status');host.append(status);
 const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;canvas.style.cssText='position:static;width:100%;height:auto;max-width:256px;aspect-ratio:1;display:block;background:#000;touch-action:auto';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Original NASA VTAD Ceres educational visualization. Relative exhibit view; use rotation and tilt buttons. Not true orbital appearance.');canvas.hidden=true;host.append(canvas);
 const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:4px';row.hidden=true;host.append(row);
 const ctx=canvas.getContext('2d'),paint=()=>{if(!closed&&view&&ctx){const d=ctx.createImageData(WIDTH,HEIGHT);view.render({yaw,pitch,data:d.data});ctx.putImageData(d,0,0);}};
 for(const [label,dy,dp] of [['Rotate left',-.4,0],['Rotate right',.4,0],['Tilt up',0,.25],['Tilt down',0,-.25],['Reset',0,0]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{if(!dy&&!dp){yaw=0;pitch=0;}else{yaw+=dy;pitch=Math.max(-1.35,Math.min(1.35,pitch+dp));}paint();},{signal:controller.signal});row.append(b);}
 loadCeresVtadExhibit({signal:controller.signal}).then(v=>{if(closed){v.dispose();return;}view=v;if(!ctx)throw Error('Canvas unavailable');canvas.hidden=false;row.hidden=false;status.textContent='NASA VTAD model • display normalized, historical illustration only. No geographic coordinates or route changed.';paint();}).catch(e=>{if(!closed){view?.dispose();view=null;canvas.hidden=true;row.hidden=true;status.textContent='Original NASA educational model unavailable. The dated locator and reference facts are unchanged.';}});
 return ()=>{if(closed)return;closed=true;controller.abort();view?.dispose();view=null;status.remove();canvas.remove();row.remove();};
}
