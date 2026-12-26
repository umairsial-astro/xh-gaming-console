// Actual non-playable lunar source horizon joined to the true 512m NAC crop.
// No new imagery or invented hills. Coarse LOLA4 samples remain coarse; the
// first narrow band blends only crop-edge color into WAC for a clean source seam.
import * as T from '../vendor/three/three.module.min.js';
import {decodeHeightPNG,sampleElevation} from './astra-planets-v104.mjs';
import {attachMarsTerrainBlend} from './mars-surface-material-v134.mjs';
import {decodeMarsTile} from './planet-site-source-v121.mjs';
import {moonGeo,MOON_SORTIE} from './moon-sortie-state-v139.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const MOON_HORIZON=Object.freeze({edgeM:256,edgePostingM:2,outerM:65536,cameraFarM:100000,sourcePostingM:Math.PI*MOON_SORTIE.radiusM/720,colorBlendM:4,heightBlendM:1300});
// Preserve original crop exactly at boundary. This source-resolution seam
// is visualization only, never used as local walk/flight collision.
const edgeSample=(tile,x,z)=>tile.heightAt(clamp(x,-255.9999,255.9999),clamp(z,-255.9999,255.9999));
const edgeUV=(tile,x,z)=>tile.uvAt(clamp(x,-255.9998,255.9998),clamp(z,-255.9998,255.9998));
export function moonHorizonHeight(tile,grid,x,z,context=null){
 const r=Math.max(Math.abs(x),Math.abs(z)),outside=Math.max(0,r-256),edge=edgeSample(tile,x,z);if(outside<=0)return edge;
 const geo=moonGeo(x,z),global=sampleElevation(grid,geo.latitudeDeg,geo.longitudeDeg)-tile.meta.datumElevationM;
 const radial=Math.hypot(x,z),drop=2*MOON_SORTIE.radiusM*Math.sin(radial/(2*MOON_SORTIE.radiusM))**2*smooth(0,128,outside);
 if(context){const cx=clamp(x,-1023.9999,1023.9999),cz=clamp(z,-1023.9999,1023.9999),h=context.heightAt(cx,cz);
  if(r<=1024)return edge+(h-edge)*smooth(0,16,outside)-drop;
  return h+(global-h)*smooth(0,MOON_HORIZON.heightBlendM,r-1024)-drop;
 }
 return edge+(global-edge)*smooth(0,MOON_HORIZON.heightBlendM,outside)-drop;
}
// Low-frequency actual NAC reflectance values only, with crater texture
// eliminated by area averaging. The field is an explicitly illustrative
// albedo analogue beyond the measured crop; no exact crater is copied or
// claimed to exist there, and all terrain elevations remain true LOLA.
export function moonNACReflectanceField(texture){
 const image=texture?.image,N=16,field=new Float32Array(N*N).fill(1);if(!image)return field;
 let data=image.data,w=image.width,h=image.height;
 try{if(!data&&typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=N;canvas.height=N;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,N,N);data=ctx.getImageData(0,0,N,N).data;w=h=N;}}catch{return field;}
 if(!data||!(w>0&&h>0))return field;
 const stride=data.length>=w*h*4?4:3;let avg=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let n=0,v=0;const x0=Math.floor(i*w/N),x1=Math.max(x0+1,Math.floor((i+1)*w/N)),y0=Math.floor(j*h/N),y1=Math.max(y0+1,Math.floor((j+1)*h/N));for(let y=y0;y<Math.min(y1,h);y++)for(let x=x0;x<Math.min(x1,w);x++){const k=(y*w+x)*stride;v+=(data[k]+data[k+1]+data[k+2])/3;n++;}field[j*N+i]=n?v/n:125;avg+=field[j*N+i];}
 avg/=N*N;for(let i=0;i<field.length;i++)field[i]=clamp(Math.pow(field[i]/Math.max(1,avg),2.2),.72,1.28);return field;
}
const frac=x=>x-Math.floor(x);
function fieldAt(field,x,z){const N=16,u=frac(x)*N,v=frac(z)*N,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=(i+1)%N,l=(j+1)%N;return (field[j*N+i]*(1-a)+field[j*N+k]*a)*(1-b)+(field[l*N+i]*(1-a)+field[l*N+k]*a)*b;}
export function moonReflectanceModulation(field,x,z,distance){
 const a=fieldAt(field,x/580,z/580),b=fieldAt(field,(x*.81+z*.59)/947,(z*.81-x*.59)/947),variation=(.66*a+.34*b-1);
 return 1+clamp(variation,-.17,.17)*smooth(4,180,distance)*(1-smooth(2600,12500,distance));
}
function sidePoint(r,s,t){return s===0?[-r+2*r*t,-r]:s===1?[r,-r+2*r*t]:s===2?[r-2*r*t,r]:[-r,r-2*r*t];}
export function makeMoonSourceHorizon(tile,grid,texture,{software=false,quality='balanced',context=null}={}){
 // Native 2m crop perimeter exactly. Increasing source-resolution spacing
 // outside it; LOLA native ~7.6km, no pretend local physical data.
 const radii=context?[256,260,320,512,768,1024,1032,2048,4096,8192,16384,26000,42000,65536]:[256,260,320,512,1024,2048,4096,8192,16384,26000,42000,65536],segments=context?[256,32,64,64,64,64,16,16,16,16,16,16,16,16]:[256,32,64,32,24,16,16,16,16,16,16,16],ps=[],uv=[],edgeUVs=[],mix=[],colors=[],contextUV=[],contextMix=[],indices=[],vertex=new Map(),nearIndices=[],field=moonNACReflectanceField(context?.texture||tile.texture);let splitIndex=0;
 const add=(x,z)=>{const key=x.toFixed(5)+':'+z.toFixed(5);if(vertex.has(key))return vertex.get(key);const i=ps.length/3;vertex.set(key,i);const h=moonHorizonHeight(tile,grid,x,z,context),geo=moonGeo(x,z),distance=Math.max(Math.abs(x),Math.abs(z))-256;ps.push(x,h,z);uv.push((geo.longitudeDeg+180)/360,(geo.latitudeDeg+90)/180);edgeUVs.push(...edgeUV(tile,x,z));mix.push(1-smooth(0,MOON_HORIZON.colorBlendM,distance));const color=moonReflectanceModulation(field,x,z,distance-(context?768:0));colors.push(color,color,color);if(context){contextUV.push(...context.uvAt(clamp(x,-1023.9998,1023.9998),clamp(z,-1023.9998,1023.9998)));contextMix.push(1-smooth(0,8,Math.max(Math.abs(x),Math.abs(z))-1024));}if(distance<.0001)nearIndices.push(i);return i;};
 function tri(a,b,c){const ax=ps[a*3],az=ps[a*3+2],bx=ps[b*3],bz=ps[b*3+2],cx=ps[c*3],cz=ps[c*3+2];if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0)indices.push(a,b,c);else indices.push(a,c,b);}
 for(let band=0;band<radii.length-1;band++){for(let side=0;side<4;side++){
  const ni=segments[band],no=segments[band+1],a=[],b=[];
  for(let j=0;j<=ni;j++)a.push(add(...sidePoint(radii[band],side,j/ni)));
  for(let j=0;j<=no;j++)b.push(add(...sidePoint(radii[band+1],side,j/no)));
  let i=0,j=0;while(i<ni||j<no){if(j===no||(i<ni&&(i+1)/ni<=(j+1)/no)){tri(a[i],b[j],a[i+1]);i++;}else{tri(a[i],b[j],b[j+1]);j++;}}
 }if(context&&radii[band+1]===1024)splitIndex=indices.length;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(edgeUVs,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(mix,1));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 // Match actual near-source derivative at the exact crop seam, avoiding a
 // discontinuity from averaging into the coarse exterior bands.
 const n=g.attributes.normal;
 for(const i of nearIndices){const x=ps[i*3],z=ps[i*3+2],l=clamp(x-2,-255.9999,255.9999),r=clamp(x+2,-255.9999,255.9999),t=clamp(z-2,-255.9999,255.9999),b=clamp(z+2,-255.9999,255.9999),dx=(edgeSample(tile,l,z)-edgeSample(tile,r,z))/(r-l),dz=(edgeSample(tile,x,t)-edgeSample(tile,x,b))/(b-t),v=Math.hypot(dx,1,dz);n.setXYZ(i,dx/v,1/v,dz/v);}
 n.needsUpdate=true;g.computeBoundingSphere();
 // Same receiver and lighting approximation as native NAC ground. Primary
 // WAC source; only 4m material join samples clamped actual crop EDGE color.
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.userData.orbitalBilinear=true;
 tile.texture.wrapS=tile.texture.wrapT=T.ClampToEdgeWrapping;tile.texture.needsUpdate=true;tile.texture.userData.orbitalBilinear=true;
 const mat=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.98,metalness:0,vertexColors:true,side:T.FrontSide});mat.userData.receiverTerrain=true;attachMarsTerrainBlend(mat,tile.texture);
 if(context){
  context.texture.colorSpace=T.SRGBColorSpace;context.texture.wrapS=context.texture.wrapT=T.ClampToEdgeWrapping;context.texture.userData.orbitalBilinear=true;context.texture.needsUpdate=true;
  function subset(start,end,inner){
   const newGeo=new T.BufferGeometry(),remap=new Map(),verts=[],ids=[];for(let i=start;i<end;i++){const old=indices[i];let j=remap.get(old);if(j===undefined){j=verts.length;verts.push(old);remap.set(old,j);}ids.push(j);}
   const attrs={position:[ps,3],normal:[n.array,3],uv:[inner?contextUV:uv,2],terrainCliffUV:[inner?edgeUVs:contextUV,2],terrainMix:[inner?mix:contextMix,1],color:[colors,3]};
   for(const [name,[arr,size]] of Object.entries(attrs)){const dst=new Float32Array(verts.length*size);for(let i=0;i<verts.length;i++)for(let j=0;j<size;j++)dst[i*size+j]=arr[verts[i]*size+j];newGeo.setAttribute(name,new T.BufferAttribute(dst,size));}newGeo.setIndex(ids);newGeo.computeBoundingSphere();return newGeo;
  }
  const innerMat=new T.MeshStandardMaterial({map:context.texture,color:0xffffff,roughness:.98,metalness:0,vertexColors:true,side:T.FrontSide});innerMat.userData.receiverTerrain=true;attachMarsTerrainBlend(innerMat,tile.texture);
  attachMarsTerrainBlend(mat,context.texture);
  const group=new T.Group(),innerMesh=new T.Mesh(subset(0,splitIndex,true),innerMat),outerMesh=new T.Mesh(subset(splitIndex,indices.length,false),mat);innerMesh.name='NASA LROC 2.048km measured context / non-playable 4m visual source';outerMesh.name='NASA LOLA4 global source horizon / non-playable';group.add(innerMesh,outerMesh);g.dispose();group.name='NASA measured LROC context and LOLA distant 3D relief';group.userData.moonSourceHorizon=true;group.userData.source='NASA LROC original NAC DTM/M150368601 2.048km measured context (4m resample); 512m exact collision unchanged; beyond context, LOLA4/WAC coarse source, edge-color seam and low-pass reflectance analogue not mapped detail';group.userData.triangles=indices.length/3;group.userData.boundaryVertices=nearIndices.length;return group;
 }
 const mesh=new T.Mesh(g,mat);mesh.name='NASA LOLA coarse visual horizon / stitched actual LROC datum seam, non-playable';mesh.userData.moonSourceHorizon=true;mesh.userData.source='NASA LRO LOLA4 global DEM, NASA LROC WAC natural-color; 4m edge-color transition; low-pass NAC reflectance analogue, not mapped geographic detail';mesh.userData.triangles=indices.length/3;mesh.userData.boundaryVertices=nearIndices.length;return mesh;
}
export async function loadMoonContext({fetchImpl=globalThis.fetch,textureLoader,signal}={}){
 const base=new URL('../assets/moon-apollo11-context/',import.meta.url),read=async name=>{const r=await fetchImpl(new URL(name,base).href,{signal});if(!r.ok)throw Error('LROC actual context '+name+' unavailable');return r;};
 const meta=await(await read('manifest.json')).json(),tile=decodeMarsTile(meta,await(await read('height.bin')).arrayBuffer());let tex;
 try{tex=await textureLoader(new URL('ortho.webp',base).href,signal);if(signal?.aborted)throw Error('Aborted');return {...tile,texture:tex,dispose:()=>tex?.dispose()};}catch(e){tex?.dispose();throw e;}
}
export async function loadMoonHorizonSources({fetchImpl=globalThis.fetch,textureLoader,signal,quality='balanced'}={}){
 const base=new URL('../assets/planets/',import.meta.url),results=await Promise.allSettled([
  fetchImpl(new URL('Moon-height.png',base).href,{signal}).then(r=>{if(!r.ok)throw Error('LOLA source unavailable');return r.arrayBuffer();}).then(decodeHeightPNG),
  textureLoader(new URL('Moon-'+(quality==='low'?'low':'high')+'.webp',base).href,signal),
  loadMoonContext({fetchImpl,textureLoader,signal})
 ]);
 if(signal?.aborted||results.slice(0,2).some(x=>x.status==='rejected')){if(results[1].status==='fulfilled')results[1].value?.dispose();if(results[2].status==='fulfilled')results[2].value?.dispose();throw Error(signal?.aborted?'Aborted':results.find(x=>x.status==='rejected')?.reason?.message||'Distant Moon source unavailable');}
 return {grid:results[0].value,texture:results[1].value,context:results[2].status==='fulfilled'?results[2].value:null,contextError:results[2].status==='rejected'?results[2].reason?.message:null,dispose(){results[1].value?.dispose();results[2].value?.dispose();}};
}
