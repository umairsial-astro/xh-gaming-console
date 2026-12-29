// Existing published 2 m Gale source; independent carrier survey, not original story chart.
import * as T from '../vendor/three/three.module.min.js';
import {makeGaleContextCollision} from './gale-context-collision-v177.mjs';
import {loadMarsTile} from './mars-source-terrain-v119.mjs';
import {attachMoonRegolith as attachSourceLuminance} from './moon-regolith-material-v140.mjs';
import {GALE_SURVEY_RADIUS_M as R,GALE_SURVEY_PROJECTED as PROJ,GALE_SURVEY_DATUM_M as DATUM,GALE_SOURCE} from './gale-survey-source-v218.mjs';
export {GALE_SOURCE};const RAD=Math.PI/180,LAT=PROJ[1]/R,COS=Math.cos(LAT);
export function createGaleSurvey(tile,{software=false,quality='balanced',context=null}={}){
 const m=tile?.meta,dem=m?.sourceDEM,opt=m?.sourceOptical;
 if(m?.id!=='mars-gale-reference-local'||m.sampleM!==2||m.extentM!==256||m.grid?.join()!=='128,128'||tile.height?.length!==16384||m.centerProjected?.join()!==PROJ.join()||m.datumElevationM!==DATUM||dem?.validFraction!==1||opt?.validFraction!==1||!tile.texture)throw Error('Gale registered source mismatch');
 const [l,t,r,b]=m.heightBoundsRelativeM,ob=m.orthoBoundsRelativeM;
 if(Math.abs(r-l-256)>1e-7||Math.abs(b-t-256)>1e-7||ob?.join()!=='-128,-128,128,128'||Math.abs(l+127.5072139762342)>1e-7||Math.abs(t+127.92481056199176)>1e-7)throw Error('Gale source bounds mismatch');
 const stride=software||quality==='low'?2:1,n=126/stride+1,dx=stride*2*COS,dz=stride*2,x0=(l+1)*COS,z0=t+1,positions=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),indices=new Uint32Array((n-1)*(n-1)*6),grid=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,s=j*stride*128+i*stride,px=l+1+i*stride*2,z=z0+j*dz,y=tile.height[s];if(!Number.isFinite(y)||y<-4||y>7)throw Error('Gale source elevation invalid');positions.set([px*COS,y,z],k*3);grid[k]=y;const q=tile.uvAt(px,z);if(!q)throw Error('Gale source optical registration mismatch');uv.set(q,k*2);}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;indices.set([a,c,b,b,c,d],(j*(n-1)+i)*6);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 // Source monochrome imagery remains unchanged (not claimed true colour, not relit albedo).
 tile.texture.userData.orbitalBilinear=true;
 const mat=new T.MeshStandardMaterial({map:tile.texture,color:0xe6c5a2,roughness:1,metalness:0});
 mat.userData.receiverTerrain=true;
 const root=new T.Group(),mesh=new T.Mesh(geo,mat);mesh.name='GALE_REGISTERED_USGS';root.add(mesh);root.updateMatrixWorld(true);root.name='Gale Crater source survey';
 const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 // Exact float32 rendered vertex positions and same diagonal; no bilinear collision.
 function heightAt(x,z){if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;
 const i=Math.max(0,Math.min(n-2,Math.floor((x-x0)/dx))),j=Math.max(0,Math.min(n-2,Math.floor((z-z0)/dz))),a=j*n+i,b=a+1,c=a+n,d=c+1;
 const u=(x-positions[a*3])/(positions[b*3]-positions[a*3]),v=(z-positions[a*3+2])/(positions[c*3+2]-positions[a*3+2]);if(u+v<=1)return grid[a]+u*(grid[b]-grid[a])+v*(grid[c]-grid[a]);return grid[d]+(1-u)*(grid[c]-grid[d])+(1-v)*(grid[b]-grid[d]);}
 function geoAt(x,z){const y=heightAt(x,z);if(!Number.isFinite(y))return null;return {latitudeDeg:(PROJ[1]-z)/R/RAD,longitudeDeg:(PROJ[0]+x/COS)/R/RAD,elevationM:DATUM+y,datumRadiusM:R};}
 const safe=(x,z)=>{const y=heightAt(x,z);return Number.isFinite(y)&&[[3,0],[-3,0],[0,3],[0,-3],[2.3,2.3],[-2.3,2.3],[0,2.3]].every(([a,b])=>Math.abs(heightAt(x+a,z+b)-y)<.5)?{x,y,z}:null;};
 let start=null;for(let radius=0;radius<=80&&!start;radius+=5)for(let angle=0;angle<8&&!start;angle++)start=safe(radius*Math.cos(angle*Math.PI/4),radius*Math.sin(angle*Math.PI/4));
 if(!start)throw Error('Gale return beacon has no verified stable source footprint');
 const spacing=stride*2,sourceLabel='Gale Crater · NASA/USGS · '+spacing+' m '+(stride===1?'retained':'decimated')+' mesh · historical grayscale optical '+(tile.opticalPostingM??opt.pixelSizeM)+' m/post / representative Mars hue';
 const field={bounds,size,resolution:n,grid,heightAt,geoAt,start,sourceLabel,sourceSpacingM:2,displaySpacingM:spacing,siteName:GALE_SOURCE.name,sourceEpoch:'MSL Gale merged v3 historical orbital mosaics',environmentLabel:'Representative Martian weather, not current observations; not rover touchdown',coordinatePrecision:4,measuredSourceValidated:true};
 if(context){
  const surround=makeGaleContext(context,geo,n,{software,quality}),collision=makeGaleContextCollision(surround,bounds);
  root.add(surround);surround.userData.sourceVisualOnly=false;surround.userData.sourcePlayableContext=true;
  const localBounds=bounds.clone(),allBounds=collision.bounds.clone().union(localBounds),allSize=allBounds.getSize(new T.Vector3());
  const combinedHeight=(x,z)=>{const y=heightAt(x,z);return Number.isFinite(y)?y:collision.heightAt(x,z);};
  const combinedGeo=(x,z)=>{const y=combinedHeight(x,z);if(!Number.isFinite(y))return null;return {latitudeDeg:(PROJ[1]-z)/R/RAD,longitudeDeg:(PROJ[0]+x/COS)/R/RAD,elevationM:DATUM+y,datumRadiusM:R};};
  // The map samples actual rendered triangle floors; never reuses the former
  // small local grid with the new expanded map bounds.
  const mapN=128,mapGrid=new Float32Array(mapN*mapN);
  for(let j=0;j<mapN;j++)for(let i=0;i<mapN;i++){const x=allBounds.min.x+i/(mapN-1)*allSize.x,z=allBounds.min.z+j/(mapN-1)*allSize.z;const y=combinedHeight(x,z);if(!Number.isFinite(y))throw Error('Gale playable context has a floor gap');mapGrid[j*mapN+i]=y;}
  Object.assign(field,{localBounds,localResolution:n,bounds:allBounds,size:allSize,resolution:mapN,grid:mapGrid,heightAt:combinedHeight,geoAt:combinedGeo,contextSourceExtentM:1536,contextPlayableExtentM:[allSize.x,allSize.z],contextCollision:collision,sourceLabel:sourceLabel+' + '+(context.opticalPostingM??context.meta.sourceOptical.pixelSizeM)+' m/post context optical; 12 m elevation source ('+Math.ceil(collision.maxRadialSpacingM)+' m max radial display spacing)',environmentLabel:field.environmentLabel+' · source context walkable; no terrain outside measured crop'});
 }
 return {root,field,measured:true,sourceLabel:field.sourceLabel};
}
// Actual coarse registered context ring. A narrow
// interpolated seam has exact high-resolution source edges; no overlapping
// surfaces or invented relief. The survey wrapper validates exact collision.
export function makeGaleContext(tile,local,n,{software=false,quality='balanced'}={}){
 const m=tile?.meta;if(m?.id!=='mars-gale-reference-context'||m.sampleM!==12||m.extentM!==1536||m.grid?.join()!=='128,128'||tile.height?.length!==16384||m.centerProjected?.join()!==PROJ.join()||m.datumElevationM!==DATUM||m.sourceDEM?.validFraction!==1||m.sourceOptical?.validFraction!==1||!tile.texture)throw Error('Gale context source mismatch');
 const [hl,ht,hr,hb]=m.heightBoundsRelativeM,[ol,ot,or,ob]=m.orthoBoundsRelativeM,outer=[Math.max(hl+6,ol)*COS,Math.max(ht+6,ot),Math.min(hr-6,or)*COS,Math.min(hb-6,ob)];
 const lp=local.attributes.position.array,ln=local.attributes.normal.array,edge=[];
 for(let i=0;i<n-1;i++)edge.push([i,i/(n-1),0]);for(let j=0;j<n-1;j++)edge.push([j*n+n-1,1,j/(n-1)]);
 for(let i=n-1;i>0;i--)edge.push([(n-1)*n+i,i/(n-1),1]);for(let j=n-1;j>0;j--)edge.push([j*n,0,j/(n-1)]);
 const N=edge.length,steps=software||quality==='low'?20:40,P=new Float32Array((steps+1)*N*3),UV=new Float32Array((steps+1)*N*2),I=new Uint32Array(steps*N*6);
 for(let j=0;j<=steps;j++)for(let i=0;i<N;i++){
  const [k,u,v]=edge[i],x0=lp[k*3],y0=lp[k*3+1],z0=lp[k*3+2],x1=outer[0]+u*(outer[2]-outer[0]),z1=outer[1]+v*(outer[3]-outer[1]),t=j/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,d=Math.hypot(x-x0,z-z0),dc=tile.heightAt(x/COS,z),ref=tile.heightAt(x0/COS,z0),q=tile.uvAt(x/COS,z);
  if(!Number.isFinite(dc)||!Number.isFinite(ref)||!q)throw Error('Gale context sample outside source');
  const fade=Math.min(1,d/28),smooth=fade*fade*(3-2*fade),y=j===0?y0:dc+(y0-ref)*(1-smooth);
  P.set([x,y,z],(j*N+i)*3);UV.set(q,(j*N+i)*2);
  if(j<steps){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,e=b+N;I.set([a,b,c,b,e,c],(j*N+i)*6);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(UV,2));g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();
 for(let i=0;i<N;i++){const k=edge[i][0];g.attributes.normal.array.set(ln.subarray(k*3,k*3+3),i*3);}g.attributes.normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 tile.texture.userData.orbitalBilinear=true;const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:tile.texture,color:0xe6c5a2,roughness:1,metalness:0}));mesh.name='GALE_REGISTERED_VISUAL_CONTEXT_12M';mesh.userData.sourceVisualOnly=true;mesh.userData.innerVertices=N;mesh.userData.seamInterpolatedM=28;return mesh;
}
// Reuse the game's neutral source-photo luminance multiplier (shared renderer
// path, originally used for lunar regolith). This is actual NASA MARDI Gale
// imagery as an analogue, NOT its mapped microtopography or an invented rock.
async function addGalePhotoDetail(prepared,software,textureLoader){
 const data=(await(software?import('../assets/terrain/mardi-gale-cpu-detail-v134.mjs'):import('../assets/terrain/mardi-gale-detail-v134.mjs'))).default;
 const micro=await(textureLoader?textureLoader(data):new Promise((ok,fail)=>new T.TextureLoader().load(data,ok,undefined,fail)));
 const mesh=prepared.root.children[0],g=mesh.geometry,p=g.attributes.position.array,U=new Float32Array(p.length/3*2),mix=new Float32Array(p.length/3);
 for(let i=0;i<mix.length;i++){U[i*2]=p[i*3]/.448;U[i*2+1]=p[i*3+2]/.448;const b=mesh.geometry.boundingBox,x=p[i*3],z=p[i*3+2],d=Math.min(x-b.min.x,b.max.x-x,z-b.min.z,b.max.z-z),f=Math.min(1,Math.max(0,d/6));mix[i]=f*f*(3-2*f);}
 g.setAttribute('terrainCliffUV',new T.BufferAttribute(U,2));g.setAttribute('terrainMix',new T.BufferAttribute(mix,1));
 attachSourceLuminance(mesh.material,micro);prepared.field.environmentLabel+=' · NASA MARDI near-detail photo analogue (not mapped)';prepared.field.microSource='NASA/JPL-Caltech/MSSS PIA16018, 0.448m tiled derivative; source luminance modulation only, not local observed rock geometry';
 return prepared;
}
export async function loadGaleSurveyTerrain({software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader,releaseModel}={}){
 let tile,context;try{tile=await loadMarsTile('local',{opticalTier:!software&&quality==='high'?'high':'low',fetchImpl,...(textureLoader?{textureLoader}:{})});context=await loadMarsTile('context',{fetchImpl,...(textureLoader?{textureLoader}:{})});const prepared=createGaleSurvey(tile,{software,quality,context});try{return await addGalePhotoDetail(prepared,software,textureLoader);}catch{return prepared;}}catch(e){tile?.dispose();context?.dispose();throw e;}
}
