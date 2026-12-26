// Real source-relief visual extension beyond the existing playable collision mesh.
// No invented hills: sampler is the canonical local/global Mars elevation source.
// The near edge samples the exact terrain collision lattice; curvature is a
// distant-only tangent-plane projection and never changes collision elevations.
import * as T from '../vendor/three/three.module.min.js';
import {atlasUV} from './mars-orbit-detail-v123.mjs';
import {terrainTone} from './regional-geology-v091.mjs';
import {galeCoverage,galeMacroBrightness} from './gale-ortho-detail-v118.mjs';
import {applySourceReflectance,localUVPhase,attachMarsTerrainBlend} from './mars-surface-material-v134.mjs';
const R=3396190,C=38,MACRO=152,STEP=2.375;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const low=new T.Color(0xb6aa91),high=new T.Color(0xe4d9bf),slopeColor=new T.Color(0xad987b);
export const HORIZON_FAR_M=52000;
export function horizonCameraFar(wx,altitude=0){
 const vis=Number.isFinite(wx?.visibilityM)?wx.visibilityM:8000;
 // More than 3.5 visibility distances gives negligibly contrasted edge with
 // existing attenuation. Camera far never cuts the actual nearby chunks.
 const range=clamp(vis*4.8,4200,HORIZON_FAR_M);
 return Math.ceil(Math.hypot(range,Math.max(0,altitude))+500);
}
function enlarge(b,d){return [b[0]-d,b[1]-d,b[2]+d,b[3]+d];}
function sidePoint(b,side,t){const [x0,z0,x1,z1]=b;return side===0?[x0+(x1-x0)*t,z0]:side===1?[x1,z0+(z1-z0)*t]:side===2?[x1-(x1-x0)*t,z1]:[x0,z1-(z1-z0)*t];}
function span(b,side){return side%2===0?b[2]-b[0]:b[3]-b[1];}
function radialFromInner(x,z,b){return Math.max(0,b[0]-x,x-b[2],b[1]-z,z-b[3]);}
export function curvatureDrop(x,z,cx,cz,inner){
 const d=Math.hypot(x-cx,z-cz),dist=radialFromInner(x,z,inner);
 // Stable form of R*(1-cos(d/R)); avoid cancellation for metre-scale d.
 return 2*R*Math.sin(d/(2*R))**2*smooth(0,1200,dist);
}
export function nearBoundsFor(x,z,altitude,software,extent,highMode=altitude>80){
 const mx=Math.floor(x/MACRO),mz=Math.floor(z/MACRO),radius=highMode?(software?4:5):(software?2:3);
 return [Math.max(-extent,(mx-radius)*MACRO),Math.max(-extent,(mz-radius)*MACRO),Math.min(extent,(mx+radius+1)*MACRO),Math.min(extent,(mz+radius+1)*MACRO)];
}
function plan(inner,quality,software){
 // Ring boundaries become progressively wider. The first outer edge remains
 // reasonably dense (19m), and source native MOLA scale dominates by 4–10km.
 const q=software?1.55:quality==='low'?1.15:quality==='high'?.58:.78;
 const rows=[[304,19],[1520,76],[3952,152],[8512,304],[16720,608],[33136,1216],[52000,2432]];
 return rows.map(([d,s])=>({bounds:enlarge(inner,d),spacing:s*q}));
}
function colorAt(col,x,z,ny,mapped,remote){
 const w=clamp(smooth(0,1,(.94-ny)/.31)*(.60+.16*terrainTone(x,z)),0,.76),coverage=remote?0:galeCoverage(x,z),tone=mapped?.5:terrainTone(x,z)*(1-coverage)+.5*coverage;
 col.copy(low).lerp(high,tone).lerp(slopeColor,w*.26).multiplyScalar(remote?1:galeMacroBrightness(x,z));applySourceReflectance(col,x,z,!!mapped);return w;
}
function ringMesh(inner,outer,nInner,nOuter,original,{heightAt,coordinateAt,material,mapped,remote=false}){
 const cx=(original[0]+original[2])/2,cz=(original[1]+original[3])/2,cy=heightAt(cx,cz),centerGeo=coordinateAt(cx,cz),positions=[],normals=[],uvs=[],uv2=[],mixes=[],colors=[],indices=[],cache=new Map(),col=new T.Color();
 function point(x,z,spacing){
  const k=x.toFixed(5)+':'+z.toFixed(5);if(cache.has(k))return cache.get(k);
  const y=heightAt(x,z)-curvatureDrop(x,z,cx,cz,original),j=positions.length/3;cache.set(k,j);positions.push(x-cx,y-cy,z-cz);
  const h=Math.max(.3,Math.min(spacing*.35,150)),dx=(heightAt(x-h,z)-heightAt(x+h,z))/(2*h),dz=(heightAt(x,z-h)-heightAt(x,z+h))/(2*h),inv=1/Math.hypot(dx,1,dz);normals.push(dx*inv,inv,dz*inv);
  uvs.push(...localUVPhase(x,z,cx,cz,.448));
  if(mapped==='atlas'){const geo=coordinateAt(x,z),q=atlasUV((geo.longitudeDeg+180)/360,(geo.latitudeDeg+90)/180);uv2.push(q.u,q.v);}
  else if(mapped==='global'){const geo=coordinateAt(x,z),dl=((geo.longitudeDeg-centerGeo.longitudeDeg+180)%360+360)%360-180;uv2.push((centerGeo.longitudeDeg+dl+180)/360,(geo.latitudeDeg+90)/180);}
  else if(mapped==='ctx'){uv2.push((x+12017.01875570187)/(14031.432304344808+12017.01875570187),1-(z+12179.098006741804)/(13869.353053304874+12179.098006741804));}
  else uv2.push((x*.72+z*.45)/8-Math.floor((cx*.72+cz*.45)/8),y/3.4+.014*(x-z)-Math.floor(.014*(cx-cz)));
  const w=colorAt(col,x,z,inv,mapped,remote),d=Math.max(Math.abs(x),Math.abs(z));colors.push(col.r,col.g,col.b);mixes.push(mapped==='global'||mapped==='atlas'?.82:mapped==='ctx'?.78*smooth(608,788,d):w);return j;
 }
 function tri(a,b,c){ // ensure +Y-facing triangles regardless of side
  const ax=positions[a*3],az=positions[a*3+2],bx=positions[b*3],bz=positions[b*3+2],cx=positions[c*3],cz=positions[c*3+2];if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0)indices.push(a,b,c);else indices.push(a,c,b);
 }
 for(let side=0;side<4;side++){
  const ni=nInner[side],no=nOuter[side],inIds=[],outIds=[],si=span(inner,side)/ni,so=span(outer,side)/no;
  for(let i=0;i<=ni;i++)inIds.push(point(...sidePoint(inner,side,i/ni),si));for(let j=0;j<=no;j++)outIds.push(point(...sidePoint(outer,side,j/no),so));
  // Stitch unequal ring subdivisions using ordered normalized edge progress.
  let i=0,j=0;while(i<ni||j<no){if(j===no||(i<ni&&(i+1)/ni<=(j+1)/no)){tri(inIds[i],outIds[j],inIds[i+1]);i++;}else{tri(inIds[i],outIds[j],outIds[j+1]);j++;}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(uv2,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(mixes,1));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeBoundingSphere();
 const own=new T.MeshStandardMaterial({vertexColors:true,roughness:material.roughness??1,color:material.color??0xffffff});own.userData.receiverTerrain=true;const mesh=new T.Mesh(g,own);mesh.userData.sourceMaterial=material;mesh.userData.sourceMapped=mapped;mesh.userData.innerRing=inner;mesh.position.set(cx,cy,cz);mesh.name='NASA MOLA distant source relief';mesh.userData.horizonRelief=true;mesh.receiveShadow=false;return mesh;
}
export function installHorizonRelief(ground,{heightAt,coordinateAt,materialFor,extent,distantHeightAt=heightAt,quality='balanced',software=false,revision=()=>0,remote=()=>false}){
 if(!ground||!heightAt||!coordinateAt||!materialFor)throw Error('Horizon source configuration incomplete');
 const group=new T.Group();group.name='Streamed NASA MOLA 3D distant relief';ground.add(group);let key='',inner=null;
 // Keep the exact collision triangle sampler at the source seam. Beyond the
 // 19m tie-in, query the actual continuous source elevation directly rather
 // than four interpolated collision-grid source queries at every visual vertex.
 const height=(x,z)=>{if(Math.abs(x)>extent||Math.abs(z)>extent)return distantHeightAt(x,z);const d=inner?radialFromInner(x,z,inner):0;if(d<=STEP*2)return heightAt(x,z);const raw=distantHeightAt(x,z);if(d>=STEP*8)return raw;const exact=heightAt(x,z);return exact+(raw-exact)*smooth(STEP*2,STEP*8,d);};
 function clear(){for(const mesh of [...group.children]){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}}
 function syncMaterial(mesh){
  const src=mesh.userData.sourceMaterial,m=mesh.material;
  const secondary=src.terrainCliffMap;
  const direct=mesh.userData.directOptical&&!!secondary;
  const map=direct?secondary:src.map;if(m.map!==map){m.map=map;m.needsUpdate=true;}
  if(direct&&mesh.geometry.attributes.uv!==mesh.geometry.attributes.terrainCliffUV)mesh.geometry.setAttribute('uv',mesh.geometry.attributes.terrainCliffUV);
  m.color.copy(src.color);m.roughness=src.roughness??1;
  // No normal mapping at kilometre distances; share only genuine source color maps.
  if(!direct&&secondary&&m.terrainCliffMap!==secondary)attachMarsTerrainBlend(m,secondary,{optical:!!mesh.userData.sourceMapped});
 }
 function updateVisibility(x,z,density=ground.parent?.fog?.density||.00032){
  // Fade fully obscured remote layers into the directional sky instead of
  // drawing a solid pale silhouette at the single constant fog color.
  const vis=Math.sqrt(-Math.log(.02))/Math.max(.000025,density);
  for(const mesh of group.children){
   syncMaterial(mesh);const b=mesh.userData.innerRing,d=Math.max(0,Math.min(x-b[0],b[2]-x,z-b[1],b[3]-z));
   const opacity=1-smooth(.58*vis,1.85*vis,d),transparent=opacity<.998;
   mesh.visible=opacity>.008;mesh.material.opacity=opacity;
   if(mesh.material.transparent!==transparent){mesh.material.transparent=transparent;mesh.material.depthWrite=!transparent;mesh.material.needsUpdate=true;}
  }
 }

 function update(x,z,altitude=0,highMode=altitude>80){
  const b=nearBoundsFor(x,z,altitude,software,extent,highMode),id=b.join(':')+':'+revision();if(key===id){updateVisibility(x,z);return false;}key=id;inner=b;clear();
  let prev=b,nPrev=[0,1,2,3].map(s=>Math.max(1,Math.round(span(prev,s)/STEP)));
  let band=0;for(const row of plan(b,quality,software)){
   const bounds=row.bounds,nNext=[0,1,2,3].map(s=>Math.max(8,Math.round(span(bounds,s)/row.spacing))),selection=materialFor(bounds,prev);
   const mesh=ringMesh(prev,bounds,nPrev,nNext,b,{heightAt:height,coordinateAt,material:selection.material,mapped:selection.mapped,remote:remote()});mesh.userData.directOptical=band++>0&&!!selection.mapped;group.add(mesh);prev=bounds;nPrev=nNext;
  }
  group.userData.triangles=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);group.userData.innerBounds=b;ground.parent?.userData&&(ground.parent.userData.horizonReliefTriangles=group.userData.triangles,ground.parent.userData.horizonSource='NASA MOLA source 3D relief, tangent-plane curvature; USGS collision seam preserved');
  updateVisibility(x,z);return true;
 }
 return {group,update,updateVisibility,dispose(){clear();group.removeFromParent();},get innerBounds(){return inner;}};
}
