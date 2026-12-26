import {galeCoverage,galeMacroBrightness} from './gale-ortho-detail-v118.mjs';
import {installAstraGeology} from './astra-geology-detail-v118.mjs';
import {habExternalBlocked} from './astra-habitat-v110.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {REGION,terrainTone} from './regional-geology-v091.mjs';
import {ENV,terrainHeight,SITES} from './surface-physics-core-mars-v118.mjs';
import {texturedMaterial,hash} from './surface-art-v07.mjs';
export {fitHand,configureSurfaceLighting} from './surface-art-v07.mjs';
export const MARDI_TILE_METRES=.448; // 896 source pixels × NASA 0.5mm image scale; effective optical detail is coarser.
const C=REGION.tileM,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const low=new T.Color(0xb6aa91),high=new T.Color(0xe4d9bf),slopeColor=new T.Color(0xad987b);
export function rockMix(normalY,x,z){const slope=smooth((.94-normalY)/.31),variation=.16*terrainTone(x,z);return clamp(slope*(.60+variation),0,.76);}
export function regionTile(ix,iz,segments=16){
 if(![4,8,16].includes(segments))throw new Error('Regional tile resolution must divide 16');
 // Full-resolution tiles are exactly the physical triangles. Every other LOD
 // has the same sixteen-segment outer edge, with stitched coarse interior
 // triangles. No duplicate vertical skirts, coplanar cracks or edge snapping.
 const base=new T.PlaneGeometry(C,C,segments,segments);base.rotateX(-Math.PI/2);const source=base.attributes.position,ids=base.index.array;
 const positions=[],uvs=[],rockUV=[],mixes=[],normals=[],colors=[],indices=[],vertex=new Map(),n=new T.Vector3(),col=new T.Color();
 const x0=ix*C,z0=iz*C;
 function add(x,z,y=terrainHeight(x,z)){const key=x.toFixed(6)+':'+z.toFixed(6);if(vertex.has(key))return vertex.get(key);const i=positions.length/3;vertex.set(key,i);positions.push(x,y,z);uvs.push(x/MARDI_TILE_METRES,z/MARDI_TILE_METRES);rockUV.push((x*.72+z*.45)/8,y/3.4+.014*(x-z));const dx=(terrainHeight(x-.3,z)-terrainHeight(x+.3,z))/.6,dz=(terrainHeight(x,z-.3)-terrainHeight(x,z+.3))/.6;n.set(dx,1,dz).normalize();normals.push(n.x,n.y,n.z);const w=rockMix(n.y,x,z);mixes.push(w);const coverage=galeCoverage(x,z),tone=terrainTone(x,z)*(1-coverage)+.5*coverage;col.copy(low).lerp(high,tone).lerp(slopeColor,w*.26).multiplyScalar(galeMacroBrightness(x,z));colors.push(col.r,col.g,col.b);return i;}
 const points=[];for(let i=0;i<source.count;i++){const x=source.getX(i)+(ix+.5)*C,z=source.getZ(i)+(iz+.5)*C;points.push([x,z]);add(x,z);}
 const edge=(a,b)=>{const [ax,az]=points[a],[bx,bz]=points[b],outer=(Math.abs(ax-x0)<1e-6&&Math.abs(bx-x0)<1e-6)||(Math.abs(ax-x0-C)<1e-6&&Math.abs(bx-x0-C)<1e-6)||(Math.abs(az-z0)<1e-6&&Math.abs(bz-z0)<1e-6)||(Math.abs(az-z0-C)<1e-6&&Math.abs(bz-z0-C)<1e-6);const v=[a];if(outer&&segments<16){const n=16/segments;for(let j=1;j<n;j++)v.push(add(ax+(bx-ax)*j/n,az+(bz-az)*j/n));}return v;};
 for(let i=0;i<ids.length;i+=3){const a=ids[i],b=ids[i+1],c=ids[i+2];if(segments===16){indices.push(a,b,c);continue;}const poly=[...edge(a,b),...edge(b,c),...edge(c,a)];if(poly.length===3){indices.push(a,b,c);continue;}const x=(points[a][0]+points[b][0]+points[c][0])/3,z=(points[a][1]+points[b][1]+points[c][1])/3,y=(positions[a*3+1]+positions[b*3+1]+positions[c*3+1])/3,mid=add(x,z,y);for(let j=0;j<poly.length;j++)indices.push(mid,poly[j],poly[(j+1)%poly.length]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(rockUV,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(mixes,1));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeBoundingSphere();base.dispose();return g;
}
function photo(url,color){return new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;resolve(t);},undefined,reject));}
export function attachTerrainBlend(material,cliff){
 // Texture is a direct material property as well, so generic disposal releases it.
 material.terrainCliffMap=cliff;material.userData.secondaryTerrainMap=cliff;
 material.onBeforeCompile=shader=>{shader.uniforms.terrainCliffMap={value:material.terrainCliffMap};shader.vertexShader='attribute vec2 terrainCliffUV; attribute float terrainMix; varying vec2 vTerrainCliffUV; varying float vTerrainMix;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvTerrainCliffUV=terrainCliffUV; vTerrainMix=terrainMix;');shader.fragmentShader='uniform sampler2D terrainCliffMap; varying vec2 vTerrainCliffUV; varying float vTerrainMix;\n'+shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', 'vec3 cliffSample=texture2D(terrainCliffMap,vTerrainCliffUV).rgb; sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,cliffSample,clamp(vTerrainMix,0.0,1.0)); diffuseColor *= sampledDiffuseColor;'));};
 material.customProgramCacheKey=()=> 'wts-continuous-terrain-v092';material.needsUpdate=true;return material;
}
export function buildLandscape(scene,quality,software){
 const ground=new T.Group();ground.name='Explorable seamless streamed regional heightfield';scene.add(ground);
 const mat=texturedMaterial('regolith',0xece6dc);mat.vertexColors=true;mat.userData.receiverTerrain=true;
 const geology=installAstraGeology(scene,terrainHeight,quality,software);
 const tiles=new Map();let key='';
 function dispose(t){ground.remove(t.root);t.root.geometry.dispose();}
 function make(ix,iz,res){const root=new T.Mesh(regionTile(ix,iz,res),mat);root.receiveShadow=true;ground.add(root);return {root,res};}
 function updateLOD(x,z){
  geology.update(x,z);
  const tx=Math.floor(x/C),tz=Math.floor(z/C),k=tx+':'+tz;if(k===key)return;key=k;const radius=software?5:7,want=new Map(),lim=ENV.extentM/C;
  for(let iz=tz-radius;iz<=tz+radius;iz++)for(let ix=tx-radius;ix<=tx+radius;ix++){if(ix< -lim||ix>=lim||iz< -lim||iz>=lim)continue;const d=Math.max(Math.abs(ix-tx),Math.abs(iz-tz));want.set(ix+':'+iz,{ix,iz,res:d<=1?16:d<=2?8:4});}
  for(const [id,t] of tiles)if(!want.has(id)||want.get(id).res!==t.res){dispose(t);tiles.delete(id);}
  for(const [id,v] of want)if(!tiles.has(id))tiles.set(id,make(v.ix,v.iz,v.res));
  scene.userData.refinedTiles=[...tiles.values()].filter(t=>t.res===16).length;scene.userData.regionTiles=tiles.size;scene.userData.regionExtent=ENV.extentM*2;scene.userData.terrainSeams='shared sixteen-segment edges';
 }
 updateLOD(0,0);
 if(typeof Image!=='undefined'){(async()=>{try{const g=await photo((await import('../assets/terrain/mardi-gale-gravel-v118.mjs')).default,true),r=await photo((await import('../assets/terrain/cliff-albedo-v063.mjs')).default,true);if(!ground.parent){g.dispose();r.dispose();return;}mat.map?.dispose();mat.map=g;mat.color.set(0xf2e2ce);attachTerrainBlend(mat,r);scene.userData.surfaceTexture='NASA/JPL-Caltech/MSSS PIA16018 · imaged Gale gravel, de-lit tiled game material';scene.userData.cliffTexture='NASA/JPL-Caltech/MSSS PIA21044 Murray Buttes · source-photo material, not mapped exact cliff';if(!software){const normal=await photo((await import('../assets/terrain/mardi-gale-normal-proxy-v118.mjs')).default,false);if(!ground.parent){normal.dispose();return;}mat.normalMap?.dispose();mat.normalMap=normal;mat.roughness=.95;mat.roughnessMap=null;mat.normalScale.set(.44,.44);mat.needsUpdate=true;}}catch{if(!mat.terrainCliffMap)scene.userData.surfaceTexture='procedural fallback';}})();}
 const stoneMat=new T.MeshStandardMaterial({color:0x978875,roughness:1});for(let i=0;i<(software?35:90);i++){const x=(hash(i,175)-.5)*100,z=(hash(i,183)-.5)*100;if(habExternalBlocked(SITES.hab,x,z,.65)||Math.hypot(x,z)<1.5||Object.values(SITES).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1.7))continue;const a=.035+hash(i,9)**3*.12,o=new T.Mesh(new T.IcosahedronGeometry(1,0),stoneMat);o.scale.set(a*1.2,a*.45,a);o.position.set(x,terrainHeight(x,z)+a*.19,z);o.rotation.y=hash(i,12)*Math.PI*2;scene.add(o);}
 return {ground,tiles,updateLOD};
}
