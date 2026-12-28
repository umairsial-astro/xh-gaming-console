// Real source-relief visual extension beyond the existing playable collision mesh.
// No invented hills: sampler is the canonical local/global Mars elevation source.
// The near edge samples the exact terrain collision lattice; curvature is a
// distant-only tangent-plane projection and never changes collision elevations.
import * as T from '../vendor/three/three.module.min.js';
import {atlasUV} from './mars-orbit-detail-v123.mjs';
import {galeOpticalXY,galeOpticalEdge,galeCTXUV,galeCTXWeight,galeAtlasWeight} from './mars-gale-optical-frame-v245.mjs';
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
function plan(inner,quality,software,sourceSeam=false){
 // Ring boundaries become progressively wider. The first outer edge remains
 // reasonably dense (19m), and source native MOLA scale dominates by 4–10km.
 const q=software?1.55:quality==='low'?1.15:quality==='high'?.58:.78;
 const rows=[[304,19],...(sourceSeam?[[608,76]]:[]),[1520,76],[3952,152],[8512,304],[16720,608],[33136,1216],[52000,2432]];
 return rows.map(([d,s])=>({bounds:enlarge(inner,d),spacing:s*q}));
}
function colorAt(col,x,z,ny,mapped,remote){
 const w=clamp(smooth(0,1,(.94-ny)/.31)*(.60+.16*terrainTone(x,z)),0,.76),coverage=remote?0:galeCoverage(x,z),tone=mapped?.5:terrainTone(x,z)*(1-coverage)+.5*coverage;
 col.copy(low).lerp(high,tone).lerp(slopeColor,w*.26).multiplyScalar(remote?1:galeMacroBrightness(x,z));applySourceReflectance(col,x,z,!!mapped);return w;
}
function ringMesh(inner,outer,nInner,nOuter,original,{heightAt,coordinateAt,material,mapped,remote=false,accept=null,seamStage=null}){
 const cx=(original[0]+original[2])/2,cz=(original[1]+original[3])/2,cy=heightAt(cx,cz),centerGeo=coordinateAt(cx,cz),positions=[],normals=[],uvs=[],uv2=[],mixes=[],colors=[],indices=[],cache=new Map(),col=new T.Color(),common=new T.Color(),bandWidth=outer[2]-inner[2];
 function point(x,z,spacing){
  const k=x.toFixed(5)+':'+z.toFixed(5);if(cache.has(k))return cache.get(k);
  const y=heightAt(x,z)-curvatureDrop(x,z,cx,cz,original),j=positions.length/3;cache.set(k,j);positions.push(x-cx,y-cy,z-cz);
  const h=(seamStage==='out'||seamStage==='match')&&radialFromInner(x,z,inner)<.00001?.3:Math.max(.3,Math.min(spacing*.35,150)),dx=(heightAt(x-h,z)-heightAt(x+h,z))/(2*h),dz=(heightAt(x,z-h)-heightAt(x,z+h))/(2*h),inv=1/Math.hypot(dx,1,dz);normals.push(dx*inv,inv,dz*inv);
  uvs.push(...localUVPhase(x,z,cx,cz,.448));
  const geo=mapped==='atlas'||mapped==='global'||(mapped==='ctx'&&remote)?coordinateAt(x,z):null,sourceXY=mapped==='atlas'||mapped==='ctx'?galeOpticalXY(x,z,geo,remote):null;
  if(mapped==='atlas'){const q=atlasUV((geo.longitudeDeg+180)/360,(geo.latitudeDeg+90)/180);uv2.push(q.u,q.v);}
  else if(mapped==='global'){const dl=((geo.longitudeDeg-centerGeo.longitudeDeg+180)%360+360)%360-180;uv2.push((centerGeo.longitudeDeg+dl+180)/360,(geo.latitudeDeg+90)/180);}
  else if(mapped==='ctx'){uv2.push(...galeCTXUV(sourceXY));}
  else uv2.push((x*.72+z*.45)/8-Math.floor((cx*.72+cz*.45)/8),y/3.4+.014*(x-z)-Math.floor(.014*(cx-cz)));
  const w=colorAt(col,x,z,inv,mapped,remote),d=sourceXY?galeOpticalEdge(sourceXY):Math.max(Math.abs(x),Math.abs(z));
  let weight=mapped==='global'?.82:mapped==='atlas'?galeAtlasWeight(d):mapped==='ctx'?galeCTXWeight(d):w;
  if(seamStage==='out'){
   // At the real streamed tile edge all optical attributes match the
   // neighboring material; at the outer edge all source groups fade to
   // the same primary source-photo material instead of a new hard seam.
   const fade=smooth(bandWidth*.55,bandWidth,radialFromInner(x,z,inner));weight*=1-fade;
   if(fade>0){colorAt(common,x,z,inv,true,remote);col.lerp(common,fade);}
  }else if(seamStage==='in'||seamStage==='match-in'){
   // The next ring starts from the same primary optical source and blends
   // gradually to the selected regional/global map, before distant direct maps.
   const fade=smooth(0,bandWidth,radialFromInner(x,z,inner));weight=seamStage==='match-in'?weight+(1-weight)*fade:mapped?fade:weight*fade;
   if(seamStage==='in'&&fade<1){colorAt(common,x,z,inv,true,remote);col.lerp(common,1-fade);}
  }
  colors.push(col.r,col.g,col.b);mixes.push(weight);return j;
 }
 function tri(a,b,c){ // ensure +Y-facing triangles regardless of side
  const ax=positions[a*3],az=positions[a*3+2],bx=positions[b*3],bz=positions[b*3+2],cx=positions[c*3],cz=positions[c*3+2];if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0)indices.push(a,b,c);else indices.push(a,c,b);
 }
 for(let side=0;side<4;side++){
  const ni=nInner[side],no=nOuter[side],inIds=[],outIds=[],si=span(inner,side)/ni,so=span(outer,side)/no;
  if(!accept){for(let i=0;i<=ni;i++)inIds.push(point(...sidePoint(inner,side,i/ni),si));for(let j=0;j<=no;j++)outIds.push(point(...sidePoint(outer,side,j/no),so));}
  const I=i=>accept?point(...sidePoint(inner,side,i/ni),si):inIds[i],O=j=>accept?point(...sidePoint(outer,side,j/no),so):outIds[j];
  // Identical triangulation. Partition only the first ring by source
  // ownership; create vertices lazily so the groups add no unused geometry.
  let i=0,j=0;while(i<ni||j<no){if(j===no||(i<ni&&(i+1)/ni<=(j+1)/no)){if(!accept||accept(side,(i+.5)/ni))tri(I(i),O(j),I(i+1));i++;}else{if(!accept||accept(side,i/ni))tri(I(i),O(j),O(j+1));j++;}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(uv2,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(mixes,1));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeBoundingSphere();
 const own=new T.MeshStandardMaterial({vertexColors:true,roughness:material.roughness??1,color:material.color??0xffffff});own.userData.receiverTerrain=true;const mesh=new T.Mesh(g,own);mesh.userData.sourceMaterial=material;mesh.userData.sourceMapped=mapped;mesh.userData.innerRing=inner;mesh.position.set(cx,cy,cz);mesh.name='NASA MOLA distant source relief';mesh.userData.horizonRelief=true;mesh.receiveShadow=false;return mesh;
}
export function installHorizonRelief(ground,{heightAt,coordinateAt,materialFor,extent,distantHeightAt=heightAt,quality='balanced',software=false,revision=()=>0,remote=()=>false,seamMaterialFor=null}){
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
  const bands=plan(b,quality,software,!!seamMaterialFor);let band=0,seamMatchesNext=false;for(const row of bands){
   const bounds=row.bounds,nNext=[0,1,2,3].map(s=>Math.max(8,Math.round(span(bounds,s)/row.spacing)));
   const add=(selection,accept=null,seamStage=null)=>{const mesh=ringMesh(prev,bounds,nPrev,nNext,b,{heightAt:height,coordinateAt,material:selection.material,mapped:selection.mapped,remote:remote(),accept,seamStage});if(!mesh.geometry.index.count){mesh.geometry.dispose();mesh.material.dispose();return;}mesh.userData.horizonBand=band;mesh.userData.directOptical=band>(seamMaterialFor?1:0)&&!!selection.mapped;group.add(mesh);};
   if(band===0&&seamMaterialFor){
    // Outer streamed edge is always aligned to 152m macro cells. For each
    // actual first-ring triangle, choose the source of its adjoining macro
    // tile (sample 1mm inside each edge, never the distant ring center).
    const choices=new Map(),memo=new Map();
    const select=(side,f)=>{const t=Math.max(1e-9,Math.min(1-1e-9,f)),[xx,zz]=sidePoint(prev,side,t),x=xx+(side===3?.001:side===1?-.001:0),z=zz+(side===0?.001:side===2?-.001:0),ix=Math.floor(x/MACRO),iz=Math.floor(z/MACRO),k=ix+':'+iz;
     if(!memo.has(k)){const q=seamMaterialFor([ix*MACRO,iz*MACRO,(ix+1)*MACRO,(iz+1)*MACRO]);memo.set(k,q);choices.set(q.mapped,q);}return memo.get(k).mapped;};
    for(let side=0;side<4;side++){for(let i=0;i<nPrev[side];i++)select(side,(i+.5)/nPrev[side]);for(let i=0;i<=nPrev[side];i++)select(side,i/nPrev[side]);}
    const nextSelection=materialFor(bands[1].bounds,bounds);seamMatchesNext=choices.size===1&&choices.has(nextSelection.mapped);
    for(const q of choices.values())add(q,(side,t)=>select(side,t)===q.mapped,seamMatchesNext?'match':'out');
   }else add(materialFor(bounds,prev),null,band===1&&seamMaterialFor?(seamMatchesNext?'match-in':'in'):null);
   band++;prev=bounds;nPrev=nNext;
  }
  group.userData.triangles=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);group.userData.innerBounds=b;ground.parent?.userData&&(ground.parent.userData.horizonReliefTriangles=group.userData.triangles,ground.parent.userData.horizonSource='NASA MOLA source 3D relief, tangent-plane curvature; USGS collision seam preserved');
  updateVisibility(x,z);return true;
 }
 return {group,update,updateVisibility,dispose(){clear();group.removeFromParent();},get innerBounds(){return inner;}};
}
