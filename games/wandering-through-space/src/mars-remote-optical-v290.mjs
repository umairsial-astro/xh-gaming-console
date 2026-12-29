// Bounded historical source-only optics, not new mapped terrain or weather.
import * as T from '../vendor/three/three.module.min.js';
import REGIONS from '../assets/mars-remote-optical-v290/index.mjs';
export const REMOTE_OPTICAL=Object.freeze(REGIONS.map(Object.freeze));
const base=new URL('../assets/mars-remote-optical-v290/',import.meta.url);
const inside=(r,g)=>g&&Number.isFinite(g.latitudeDeg+g.longitudeDeg)&&g.longitudeDeg>=r.bounds.west&&g.longitudeDeg<=r.bounds.east&&g.latitudeDeg>=r.bounds.south&&g.latitudeDeg<=r.bounds.north;
export const remoteOpticalAt=g=>REMOTE_OPTICAL.find(r=>inside(r,g))||null;
export function createRemoteOptical({quality='low',software=false,loadTexture=url=>new T.TextureLoader().loadAsync(url),onChange=()=>{}}={}){
 const tier=software||quality==='low'?'low':'high';let current=null,wanted=null,pending=null,disposed=false,failed=null;
 const clear=()=>{const old=current;current=null;if(old){onChange(null);old.texture.dispose();}};
 function update(g){
  if(disposed)return;const r=remoteOpticalAt(g);if(r?.id===wanted?.id&&(current||pending||failed===r?.id))return;
  wanted=r;const ticket={};pending=ticket;failed=null;clear();if(!r){pending=null;return;}
  const source=r.files[tier];Promise.resolve().then(()=>{if(disposed||pending!==ticket)return null;return loadTexture(new URL(source.file,base).href);}).then(texture=>{
   if(!texture)return;if(disposed||pending!==ticket){texture.dispose();return;}
   if(texture.image?.width!==source.dimensions[0]||texture.image?.height!==source.dimensions[1]){texture.dispose();throw Error('Regional source optical dimensions mismatch');}
   texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.anisotropy=4;texture.userData.orbitalBilinear=true;texture.userData.remoteCtxSource={id:r.id,postingM:source.postingM};texture.needsUpdate=true;
   current={key:'remote-optical:'+r.id+':'+tier,bounds:r.bounds,texture};pending=null;onChange(current);
  }).catch(()=>{if(pending===ticket){pending=null;failed=r.id;}});
 }
 return {update,get current(){return current;},get pending(){return !!pending;},dispose(){if(disposed)return;disposed=true;pending=null;wanted=null;clear();}};
}
