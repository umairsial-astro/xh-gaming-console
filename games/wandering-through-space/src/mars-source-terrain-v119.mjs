// Locally packed measured Gale DEM and orthophoto windows; no runtime external
// downloads or extrapolation. Height values are relative to a declared shared datum.
import * as T from '../vendor/three/three.module.min.js';
export const MARS_TILE_DIRS=Object.freeze({local:'mars-gale-local',context:'mars-gale-context'});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function boundsValid(b){return Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3];}
export function decodeMarsTile(meta,buffer){
 const [w,h]=meta.grid??[];
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||!boundsValid(meta.heightBoundsRelativeM)||!boundsValid(meta.orthoBoundsRelativeM)||!(meta.sampleM>0)||!Number.isFinite(meta.datumElevationM))throw Error('Invalid Mars window metadata');
 const b=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);if(b.byteLength!==4*w*h)throw Error('Invalid Mars window binary length');
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),height=new Float32Array(w*h);for(let i=0;i<height.length;i++){height[i]=d.getFloat32(i*4,true);if(!Number.isFinite(height[i]))throw Error('Invalid elevation sample');}
 const [left,top,right,bottom]=meta.heightBoundsRelativeM;
 function contains(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&x>=left&&x<=right&&z>=top&&z<=bottom;}
 function heightAt(x,z){
  if(!contains(x,z))return null;
  const px=clamp((x-left)/(right-left)*w-.5,0,w-1),py=clamp((z-top)/(bottom-top)*h-.5,0,h-1),ix=Math.floor(px),iy=Math.floor(py),j=Math.min(w-1,ix+1),k=Math.min(h-1,iy+1),fx=px-ix,fy=py-iy;
  return (height[iy*w+ix]*(1-fx)+height[iy*w+j]*fx)*(1-fy)+(height[k*w+ix]*(1-fx)+height[k*w+j]*fx)*fy;
 }
 function uvAt(x,z){const [a,b,c,d]=meta.orthoBoundsRelativeM;if(x<a||x>c||z<b||z>d)return null;return [(x-a)/(c-a),1-(z-b)/(d-b)];}
 return {meta,height,contains,heightAt,uvAt,absoluteElevationAt:(x,z)=>{const q=heightAt(x,z);return q===null?null:q+meta.datumElevationM;}};
}
const defaultTexture=(url,signal)=>new Promise((ok,fail)=>{if(signal?.aborted){fail(new DOMException('Aborted','AbortError'));return;}const abort=()=>fail(new DOMException('Aborted','AbortError'));signal?.addEventListener('abort',abort,{once:true});new T.TextureLoader().load(url,map=>{signal?.removeEventListener('abort',abort);if(signal?.aborted){map.dispose();return;}map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=4;ok(map);},undefined,e=>{signal?.removeEventListener('abort',abort);fail(e);});});
export async function loadMarsTile(kind='local',{base=new URL('../assets/',import.meta.url),fetchImpl=globalThis.fetch,textureLoader=defaultTexture,signal,opticalTier='low'}={}){
 const dir=MARS_TILE_DIRS[kind];if(!dir)throw Error('Unknown Mars window');
 const root=new URL(dir+'/',base),read=async name=>{const r=await fetchImpl(new URL(name,root).href,{signal});if(!r.ok)throw Error('Missing local Mars data: '+name);return r;};
 let texture=null;try{
  const meta=await(await read('manifest.json')).json(),tile=decodeMarsTile(meta,await(await read('height.bin')).arrayBuffer());
  const opticalFile=opticalTier==='high'&&meta.files?.['ortho-high.webp']?'ortho-high.webp':'ortho.webp';
  texture=await textureLoader(new URL(opticalFile,root).href,signal);
  const expected=meta.files?.[opticalFile]?.grid;if(expected&&texture.image&&(texture.image.width!==expected[0]||texture.image.height!==expected[1]))throw Error('Mars source optical dimensions mismatch');
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');return {...tile,texture,opticalFile,opticalPostingM:meta.files?.[opticalFile]?.pixelSizeM??meta.sourceOptical?.pixelSizeM,dispose:()=>texture?.dispose()};
 }catch(err){texture?.dispose();throw err;}
}
// Educational/render-only source patch mesh. Exact sample spacing and relative
// elevations; real optical map is grayscale. Do not use as a fine obstacle model.
export function meshMarsTile(tile,{sceneUnitsPerM=1,segments=48,offsetY=0}={}){
 if(!tile||!(sceneUnitsPerM>0))throw Error('Mars tile required');
 const [a,b,c,d]=tile.meta.heightBoundsRelativeM,[oa,ob,oc,od]=tile.meta.orthoBoundsRelativeM,left=Math.max(a,oa),right=Math.min(c,oc),top=Math.max(b,ob),bottom=Math.min(d,od);
 const n=Math.max(8,Math.min(128,Math.floor(segments))),p=[],uv=[],idx=[];
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){const sx=left+(right-left)*x/n,sz=top+(bottom-top)*y/n,h=tile.heightAt(sx,sz),u=tile.uvAt(sx,sz);p.push(sx*sceneUnitsPerM,h*sceneUnitsPerM+offsetY,sz*sceneUnitsPerM);uv.push(...u);}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=y*(n+1)+x,b=a+1,c=a+n+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tile.texture,color:0xffffff,roughness:1,metalness:0}));m.name='USGS Gale coarse-local elevation / co-registered orthophoto';return m;
}
