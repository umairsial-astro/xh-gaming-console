import {createGaleStoryOptics} from './gale-story-optics-v291.mjs';
import {createRemoteOptical} from './mars-remote-optical-v290.mjs';
import {captureMarsView,planMarsViewTiles,marsViewPlanKey} from './mars-view-stream-v150.mjs';
import {MarsGeometryCache} from './mars-stream-geometry-cache-v145.mjs';
import {activeGroundFrame,activeGroundCoordinates,groundFrameRevision} from './mars-ground-frame-v134.mjs';
import {applySourceReflectance,localUVPhase,attachMarsTerrainBlend,applyMarsSurfaceMaps,SOURCE_SURFACE_PROVENANCE} from './mars-surface-material-v134.mjs';
import {createCTXStreamer,ctxMosaicUV} from './mars-ctx-stream-v129.mjs';
import {galeCoordinates} from './gale-measured-terrain-v118.mjs';
import {GALE_CTX_EDGE,galeOpticalXY,galeOpticalEdge,galeCTXUV,galeCTXWeight,galeAtlasWeight,galeOpticalBounds} from './mars-gale-optical-frame-v245.mjs';
import {atlasUV,GALE_ATLAS} from './mars-orbit-detail-v123.mjs';
import {galeCoverage,galeMacroBrightness} from './gale-ortho-detail-v118.mjs';
import {installAstraGeology} from './astra-geology-precision-v134.mjs';
import {habExternalBlocked} from './astra-habitat-v110.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {terrainTone} from './regional-geology-v091.mjs';
import {REGION_PLAYABLE as REGION} from './gale-wide-height-v126.mjs';
import {installHorizonRelief} from './mars-horizon-relief-v150.mjs';
import {ENV,terrainHeight,terrainHeightFromSource,rawTerrain,SITES} from './surface-physics-core-mars-v118.mjs';
import {texturedMaterial,materialPixels,hash} from './surface-art-v07.mjs';
export {fitHand,configureSurfaceLighting} from './surface-art-v07.mjs';
export const MARDI_TILE_METRES=.448; // 896 source pixels × NASA 0.5mm image scale; effective optical detail is coarser.
const CTX_EDGE=GALE_CTX_EDGE,OLD_EXTENT=11400;
const C=REGION.tileM,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const low=new T.Color(0xb6aa91),high=new T.Color(0xe4d9bf),slopeColor=new T.Color(0xad987b);
// Registered coverage and UV use native Gale coordinates in every chart.
// Whole tile must fit source coverage, not its centre.
export function selectMappedTerrainSource(bounds){
 const [l,t,r,b]=bounds,remote=!!activeGroundFrame(),edge=galeOpticalBounds(bounds,activeGroundCoordinates,remote);
 if(edge<=CTX_EDGE&&edge>608)return 'ctx';
 if(!remote&&edge<=608)return false;
 const points=[[l,t],[l,b],[r,t],[r,b],[(l+r)/2,(t+b)/2]],a=GALE_ATLAS;
 return points.every(([x,z])=>{const q=activeGroundCoordinates(x,z);return Math.min(q.longitudeDeg-a.west,a.east-q.longitudeDeg,q.latitudeDeg-a.south,a.north-q.latitudeDeg)>.05;})?'atlas':'global';
}
export function rockMix(normalY,x,z){const slope=smooth((.94-normalY)/.31),variation=.16*terrainTone(x,z);return clamp(slope*(.60+variation),0,.76);}
export function regionTile(ix,iz,segments=16,{size=C,edgeSegments=16,mapped=false,chunkLocal=false,heightAt=terrainHeight,registeredStoryOptics=false}={}){
 if(![4,8,16].includes(segments))throw new Error('Regional tile resolution must divide 16');
 // Full-resolution tiles are exactly the physical triangles. Every other LOD
 // has the same sixteen-segment outer edge, with stitched coarse interior
 // triangles. No duplicate vertical skirts, coplanar cracks or edge snapping.
 const base=new T.PlaneGeometry(size,size,segments,segments);base.rotateX(-Math.PI/2);const source=base.attributes.position,ids=base.index.array;
 const positions=[],uvs=[],rockUV=[],mixes=[],normals=[],colors=[],indices=[],vertex=new Map(),n=new T.Vector3(),col=new T.Color();
 const x0=ix*size,z0=iz*size,remote=!!activeGroundFrame(),regional=!!mapped&&mapped!=='atlas'&&mapped!=='global',centerGeo=mapped==='global'?activeGroundCoordinates(x0+size/2,z0+size/2):null;
 function add(x,z,y){const key=x.toFixed(6)+':'+z.toFixed(6);if(vertex.has(key))return vertex.get(key);if(y===undefined)y=heightAt(x,z);const i=positions.length/3;vertex.set(key,i);positions.push(chunkLocal?x-x0:x,y,chunkLocal?z-z0:z);if(chunkLocal)uvs.push(...localUVPhase(x,z,x0,z0,MARDI_TILE_METRES));else uvs.push(x/MARDI_TILE_METRES,z/MARDI_TILE_METRES);const geo=mapped==='atlas'||mapped==='global'||(regional&&remote)?activeGroundCoordinates(x,z):null,sourceXY=mapped==='atlas'||regional?galeOpticalXY(x,z,geo,remote):null;if(mapped==='atlas'){const q=atlasUV((geo.longitudeDeg+180)/360,(geo.latitudeDeg+90)/180);rockUV.push(q.u,q.v);}else if(mapped==='global'){const dl=((geo.longitudeDeg-centerGeo.longitudeDeg+180)%360+360)%360-180;rockUV.push((centerGeo.longitudeDeg+dl+180)/360,(geo.latitudeDeg+90)/180);}else if(regional)rockUV.push(...galeCTXUV(sourceXY));else rockUV.push((x*.72+z*.45)/8-(chunkLocal?Math.floor((x0*.72+z0*.45)/8):0),y/3.4+.014*(x-z)-(chunkLocal?Math.floor(.014*(x0-z0)):0));const dx=(heightAt(x-.3,z)-heightAt(x+.3,z))/.6,dz=(heightAt(x,z-.3)-heightAt(x,z+.3))/.6;n.set(dx,1,dz).normalize();normals.push(n.x,n.y,n.z);const w=rockMix(n.y,x,z);const d=sourceXY?galeOpticalEdge(sourceXY):Math.max(Math.abs(x),Math.abs(z));mixes.push(mapped==='global'?.82:mapped==='atlas'?galeAtlasWeight(d):regional?galeCTXWeight(d):w);const coverage=activeGroundFrame()?0:galeCoverage(x,z),tone=mapped?.5:terrainTone(x,z)*(1-coverage)+.5*coverage;col.copy(low).lerp(high,tone).lerp(slopeColor,w*.26).multiplyScalar(activeGroundFrame()?1:galeMacroBrightness(x,z));applySourceReflectance(col,x,z,!!mapped);colors.push(col.r,col.g,col.b);return i;}
 const points=[];for(let i=0;i<source.count;i++){const x=source.getX(i)+(ix+.5)*size,z=source.getZ(i)+(iz+.5)*size;points.push([x,z]);add(x,z);}
 const edge=(a,b)=>{const [ax,az]=points[a],[bx,bz]=points[b],outer=(Math.abs(ax-x0)<1e-6&&Math.abs(bx-x0)<1e-6)||(Math.abs(ax-x0-size)<1e-6&&Math.abs(bx-x0-size)<1e-6)||(Math.abs(az-z0)<1e-6&&Math.abs(bz-z0)<1e-6)||(Math.abs(az-z0-size)<1e-6&&Math.abs(bz-z0-size)<1e-6);const v=[a];if(outer&&segments<edgeSegments){const n=edgeSegments/segments;for(let j=1;j<n;j++)v.push(add(ax+(bx-ax)*j/n,az+(bz-az)*j/n));}return v;};
 for(let i=0;i<ids.length;i+=3){const a=ids[i],b=ids[i+1],c=ids[i+2];if(segments===edgeSegments){indices.push(a,b,c);continue;}const poly=[...edge(a,b),...edge(b,c),...edge(c,a)];if(poly.length===3){indices.push(a,b,c);continue;}const x=(points[a][0]+points[b][0]+points[c][0])/3,z=(points[a][1]+points[b][1]+points[c][1])/3,y=(positions[a*3+1]+positions[b*3+1]+positions[c*3+1])/3,mid=add(x,z,y);for(let j=0;j<poly.length;j++)indices.push(mid,poly[j],poly[(j+1)%poly.length]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('terrainCliffUV',new T.Float32BufferAttribute(rockUV,2));g.setAttribute('terrainMix',new T.Float32BufferAttribute(mixes,1));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);if(registeredStoryOptics&&!mapped&&!remote&&x0<764&&x0+size>-772&&z0<768&&z0+size>-768){const a=new Float32Array(positions.length);for(let i=0;i<positions.length/3;i++){a[i*3]=positions[i*3]+(chunkLocal?x0:0);a[i*3+1]=positions[i*3+2]+(chunkLocal?z0:0);a[i*3+2]=1;}g.setAttribute('galeStoryXZ',new T.BufferAttribute(a,3));}
 g.computeBoundingSphere();base.dispose();return g;
}
function photo(url,color){return new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;resolve(t);},undefined,reject));}
export const attachTerrainBlend=attachMarsTerrainBlend;
export function buildLandscape(scene,quality,software,{onlineCTX=false,deferUntilGround=false,sourceGround=null,initialLOD=[0,0,0],registeredStoryOptics=false}={}){
 const ground=sourceGround||new T.Group();ground.name='Explorable seamless streamed regional heightfield';if(!ground.parent)scene.add(ground);
 // The source group's identity and parent are available to the orbital camera
 // for its original Mars sky/fog continuity, without allocating any hidden
 // elevation geometry, source maps, or geology. First real ground demand
 // materializes the exact normal source path (not a substitute).
 if(deferUntilGround){
  let active=null,disposed=false;
  const empty=new Map();
  const materialize=(x,z,altitude)=>{if(disposed)return null;if(!active)active=buildLandscape(scene,quality,software,{onlineCTX,sourceGround:ground,initialLOD:[x,z,altitude],registeredStoryOptics});return active;};
  return {ground,get tiles(){return active?.tiles||empty;},get horizon(){return active?.horizon||null;},updateLOD(x,z,altitude=0){if(disposed)return;if(active)return active.updateLOD(x,z,altitude);materialize(x,z,altitude);},updateView(camera){return active?.updateView(camera)||false;},dispose(){if(disposed)return;disposed=true;active?.dispose();},ctxStats:()=>active?.ctxStats()||null};
 }
 // All five terrain fallback materials use the exact same generated pixels.
 // Keep independent texture objects and independent byte arrays, generate once.
 let fallbackPixels=materialPixels(256,'regolith');
 const mat=texturedMaterial('regolith',0xece6dc,fallbackPixels);mat.vertexColors=true;mat.userData.receiverTerrain=true;
 const geology=installAstraGeology(scene,terrainHeight,quality,software);let landscapeDisposed=false;const storyOptics=createGaleStoryOptics({material:mat,quality,software,isAlive:()=>!landscapeDisposed&&!!ground.parent,onReady(label){scene.userData.galeRegisteredOptical=label+' registered grayscale change from old macro; optical only';}});
 const mappedMat=texturedMaterial('regolith',0xece6dc,fallbackPixels);mappedMat.vertexColors=true;mappedMat.userData.receiverTerrain=true;let mappedPending=false,mappedLoaded=false;const atlasMat=texturedMaterial('regolith',0xece6dc,fallbackPixels);atlasMat.vertexColors=true;atlasMat.userData.receiverTerrain=true;let atlasPending=false,atlasLoaded=false;const streamMat=texturedMaterial('regolith',0xece6dc,fallbackPixels);streamMat.vertexColors=true;streamMat.userData.receiverTerrain=true;const globalMat=texturedMaterial('regolith',0xece6dc,fallbackPixels);globalMat.vertexColors=true;globalMat.userData.receiverTerrain=true;let globalPending=false,globalLoaded=false;let streamer=null;fallbackPixels=null;
 function requestGlobal(){if(globalPending||globalLoaded||typeof Image==='undefined')return;globalPending=true;const tier=quality==='low'?'low':'high';new T.TextureLoader().load(new URL('../assets/mars-globe/Mars-MDIM21-'+tier+'.webp',import.meta.url).href,t=>{globalPending=false;if(!ground.parent){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.userData.orbitalBilinear=true;attachTerrainBlend(globalMat,t,{optical:true});globalLoaded=true;scene.userData.globalOptical='NASA Viking MDIM2.1 global optical mosaic';},undefined,()=>{globalPending=false;scene.userData.globalOptical='Global optical unavailable; MOLA source retained';});}
 function requestAtlas(){if(atlasPending||atlasLoaded||typeof Image==='undefined')return;atlasPending=true;const tier=quality==='low'?'low':'high';new T.TextureLoader().load(new URL('../assets/mars-orbit/Gale-orbit-atlas-'+tier+'.webp',import.meta.url).href,t=>{atlasPending=false;if(!ground.parent){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.userData.orbitalBilinear=true;attachTerrainBlend(atlasMat,t,{optical:true});atlasLoaded=true;scene.userData.continentalOptical='NASA Viking MDIM21 multiresolution source optical atlas';},undefined,()=>{atlasPending=false;scene.userData.continentalOptical='Source optical unavailable; MOLA elevation retained';});}
 function requestMapped(){if(mappedLoaded||mappedPending||typeof Image==='undefined')return;mappedPending=true;new T.TextureLoader().load(new URL('../assets/mars-continuity/gale-ctx-regional.webp',import.meta.url).href,t=>{mappedPending=false;if(!ground.parent){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.userData.orbitalBilinear=true;attachTerrainBlend(mappedMat,t,{optical:true});mappedLoaded=true;scene.userData.regionOptical='NASA MRO CTX optical (processed tint, 20m/pixel)';},undefined,()=>{mappedPending=false;scene.userData.regionOptical='CTX source unavailable; source elevation still available';});}
 // Temporary exact collision lattice sample cache: only during this synchronous
 // visual rebuild, never used by gameplay physics or retained across source revisions.
 // Grid source coordinates are exact multiples of 2.375m (binary-exact).
 let sourceSamples=null,buildingSource=false;
 const sourceDX=2*ENV.extentM/ENV.terrainSegments,sourceStride=ENV.terrainSegments+1;
 function visualRaw(x,z){
  if(!buildingSource)return rawTerrain(x,z);
  const ix=(x+ENV.extentM)/sourceDX,iz=(z+ENV.extentM)/sourceDX,k=ix*sourceStride+iz;
  if(!Number.isInteger(ix)||!Number.isInteger(iz)||ix<0||iz<0||ix>=sourceStride||iz>=sourceStride||!Number.isSafeInteger(k))return rawTerrain(x,z);
  sourceSamples??=new Map();
  if(sourceSamples.has(k))return sourceSamples.get(k);
  const y=rawTerrain(x,z);if(sourceSamples.size<65536)sourceSamples.set(k,y);
  return y;
 }
 const visualHeight=(x,z)=>terrainHeightFromSource(x,z,visualRaw);
 const horizon=installHorizonRelief(ground,{
 heightAt:visualHeight,distantHeightAt:rawTerrain,
 coordinateAt:activeGroundCoordinates,revision:groundFrameRevision,
 remote:()=>!!activeGroundFrame(),extent:ENV.extentM,quality,software,
 seamMaterialFor(bounds){const mapped=selectMappedTerrainSource(bounds);if(mapped==='ctx')requestMapped();else if(mapped==='atlas')requestAtlas();else if(mapped==='global')requestGlobal();return {mapped,material:mapped==='ctx'?mappedMat:mapped==='atlas'?atlasMat:mapped==='global'?globalMat:mat};},
 materialFor(bounds){
   if(galeOpticalBounds(bounds,activeGroundCoordinates,!!activeGroundFrame())<=CTX_EDGE){requestMapped();return {material:mappedMat,mapped:'ctx'};}
   const [l,t,r,b]=bounds,points=[[l,t],[l,b],[r,t],[r,b],[(l+r)/2,(t+b)/2]];
   const inside=points.every(([x,z])=>{const q=activeGroundCoordinates(x,z),a=GALE_ATLAS;return Math.min(q.longitudeDeg-a.west,a.east-q.longitudeDeg,q.latitudeDeg-a.south,a.north-q.latitudeDeg)>.05;});
   if(inside){requestAtlas();return {material:atlasMat,mapped:'atlas'};}
   requestGlobal();return {material:globalMat,mapped:'global'};
 }
 });
 const tiles=new Map(),geometryCache=new MarsGeometryCache(software?32:48,software?1048576:1572864);let key='',frameRevision=-1,streamNeeded=false,viewState=null,lastLOD=[0,0,0],highMode=false; const MACRO=4*C;
 function applyStreamTile(t,mosaic,material=streamMat){if(t.mapped!=='atlas'&&t.mapped!=='global')return false;const fallback=t.mapped==='global'?globalMat:atlasMat;
  if(t.streamKey===mosaic?.key)return true;
  const geom=t.root.geometry,a=geom.attributes.terrainCliffUV,p=geom.attributes.position;
  if(!mosaic){if(t.streamKey&&t.sourceUV){a.array.set(t.sourceUV);a.needsUpdate=true;t.root.material=fallback;t.streamKey=null;}return false;}
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const geo=activeGroundCoordinates(p.getX(i)+t.root.position.x,p.getZ(i)+t.root.position.z),q=ctxMosaicUV(mosaic.bounds,geo.latitudeDeg,geo.longitudeDeg);if(!q){if(t.streamKey&&t.sourceUV){a.array.set(t.sourceUV);a.needsUpdate=true;t.root.material=fallback;t.streamKey=null;}return false;}uv[i*2]=q[0];uv[i*2+1]=q[1];}
  t.sourceUV??=a.array.slice();a.array.set(uv);a.needsUpdate=true;t.root.material=material;t.streamKey=mosaic.key;return true;
 }
 if(onlineCTX===true&&typeof Image!=='undefined'&&typeof document!=='undefined')streamer=createCTXStreamer({onReady(mosaic){if(!ground.parent){streamer?.dispose();return;}attachTerrainBlend(streamMat,mosaic.texture,{optical:true});if(groundFrameRevision()===frameRevision)for(const t of tiles.values())applyAvailableOptical(t);},onStatus(text){scene.userData.continentalOptical=text;}});
 let offlineMat=null;
 function syncOfflineBase(){if(!offlineMat)return;offlineMat.map=globalMat.map;offlineMat.normalMap=globalMat.normalMap;offlineMat.roughnessMap=globalMat.roughnessMap;offlineMat.normalScale.copy(globalMat.normalScale);offlineMat.color.copy(globalMat.color);offlineMat.roughness=globalMat.roughness;offlineMat.metalness=globalMat.metalness;offlineMat.needsUpdate=true;}
 const offline=typeof Image!=='undefined'?createRemoteOptical({software,quality,onChange(mosaic){
  if(mosaic&&ground.parent){if(!offlineMat){offlineMat=new T.MeshStandardMaterial({vertexColors:true});offlineMat.userData.receiverTerrain=true;}syncOfflineBase();attachTerrainBlend(offlineMat,mosaic.texture,{optical:true});}
  if(ground.parent&&groundFrameRevision()===frameRevision)for(const t of tiles.values())applyAvailableOptical(t);
  if(!mosaic&&offlineMat){offlineMat.terrainCliffMap=null;delete offlineMat.userData.secondaryTerrainMap;offlineMat.dispose();offlineMat=null;}
 }}):null;
 function applyAvailableOptical(t){if(streamer?.current&&applyStreamTile(t,streamer.current))return true;if(offline?.current&&applyStreamTile(t,offline.current,offlineMat))return true;return applyStreamTile(t,null);}
 function updateRemoteOptical(x,z){if(offline)offline.update(activeGroundCoordinates(x,z));}
 function dispose(t,retain=true){ground.remove(t.root);const geometry=t.root.geometry;if(!retain){geometry.dispose();return;}
  // Online CTX optical changes only this UV attribute. Restore the exact
  // canonical source UV before detaching geometry for future use.
  if(t.sourceUV){const uv=geometry.attributes.terrainCliffUV;uv.array.set(t.sourceUV);uv.needsUpdate=true;}
  geometryCache.put(t,geometry);
 }
 function make(v){const chunkLocal=true;const root=new T.Mesh(geometryCache.take(v)||regionTile(v.ix,v.iz,v.res,{size:v.size,edgeSegments:v.size===C?16:64,mapped:v.mapped,chunkLocal,heightAt:visualHeight,registeredStoryOptics}),v.mapped==='atlas'?atlasMat:v.mapped==='global'?globalMat:v.mapped?mappedMat:mat);if(chunkLocal)root.position.set(v.ix*v.size,0,v.iz*v.size);root.receiveShadow=true;ground.add(root);const tile={root,...v,chunkLocal};applyAvailableOptical(tile);return tile;}
 function sourceType(ix,iz,size){return selectMappedTerrainSource([ix*size,iz*size,(ix+1)*size,(iz+1)*size]);}
 function updateLOD(x,z,altitude=0){
  buildingSource=true;
  try{rebuildLOD(x,z,altitude);}finally{buildingSource=false;sourceSamples=null;}
 }
 function rebuildLOD(x,z,altitude=0){
  lastLOD=[x,z,altitude];if(!highMode&&altitude>105)highMode=true;else if(highMode&&altitude<70)highMode=false;const rev=groundFrameRevision();if(rev!==frameRevision){for(const t of tiles.values())dispose(t,false);tiles.clear();geometryCache.clear();key='';streamNeeded=false;highMode=altitude>105;frameRevision=rev;}
  const remote=!!activeGroundFrame();updateRemoteOptical(x,z);geology.root.visible=!remote;if(!remote)geology.update(x,z);else scene.userData.astraGeologyOccluders=[];horizon.update(x,z,altitude,highMode);
  const planOptions={software,extent:ENV.extentM,view:viewState,highMode},k=marsViewPlanKey(x,z,altitude,planOptions);
  // Existing canonical source guard: pump stationary optical retry too.
  if(k===key){if(streamer&&streamNeeded){const geo=activeGroundCoordinates(x,z);streamer.update(geo.latitudeDeg,geo.longitudeDeg);}return;}key=k;
  const plan=planMarsViewTiles(x,z,altitude,planOptions);const want=plan.want;for(const v of want.values())v.mapped=sourceType(v.ix,v.iz,v.size);
  scene.userData.viewStreamFineMacros=plan.visibleInner;scene.userData.viewStreamCoarseInner=plan.coarseInner;
  // Detach first, take needed geometry from the prior bounded cache, THEN
  // retain outgoing geometry. Otherwise a 180° turn can evict all incoming
  // cached meshes before they are reused.
  const retired=[];for(const [id,t] of tiles)if(!want.has(id)||want.get(id).res!==t.res||want.get(id).mapped!==t.mapped){ground.remove(t.root);retired.push(t);tiles.delete(id);}
  for(const [id,v] of want)if(!tiles.has(id))tiles.set(id,make(v));
  for(const t of retired)dispose(t);if(registeredStoryOptics&&[...tiles.values()].some(t=>t.root.geometry.attributes.galeStoryXZ))storyOptics.request();
  if([...want.values()].some(v=>v.mapped==='ctx'))requestMapped();if([...want.values()].some(v=>v.mapped==='atlas'))requestAtlas();if([...want.values()].some(v=>v.mapped==='global'))requestGlobal();streamNeeded=[...want.values()].some(v=>v.mapped==='atlas'||v.mapped==='global');if(streamNeeded&&streamer){const geo=activeGroundCoordinates(x,z);streamer.update(geo.latitudeDeg,geo.longitudeDeg);}
  scene.userData.terrainGeometryCache=geometryCache.stats();scene.userData.refinedTiles=[...tiles.values()].filter(t=>t.size===C&&t.res===16).length;scene.userData.regionTiles=tiles.size;scene.userData.regionMacroTiles=[...tiles.values()].filter(t=>t.size===MACRO).length;scene.userData.regionExtent=ENV.extentM*2;scene.userData.groundFrameRevision=frameRevision;scene.userData.terrainSeams='shared 2.375m edge lattice; chunk-local geometry in continental region; near 38m / distant 152m';scene.userData.terrainSource=remote?'NASA global MOLA4 / native 14.8km, interpolated source ground; no mapped individual rocks':'USGS measured local; NASA MOLA 463m Gale / 1.85km continental / 14.8km broad (interpolated)';
 }
 function updateView(camera){const next=captureMarsView(camera,viewState);if(!next)return false;const changed=next.token!==viewState?.token;viewState=next;if(changed){updateLOD(...lastLOD);return true;}return false;}
 scene.userData.terrainViewUpdate=updateView;
 updateLOD(...initialLOD);
 if(typeof Image!=='undefined'){(async()=>{try{const g=await photo((await (software?import('../assets/terrain/mardi-gale-cpu-detail-v134.mjs'):import('../assets/terrain/mardi-gale-detail-v134.mjs'))).default,true),r=await photo((await import('../assets/terrain/cliff-albedo-v063.mjs')).default,true);if(!ground.parent){g.dispose();r.dispose();return;}const materials=[mat,mappedMat,atlasMat,streamMat,globalMat];applyMarsSurfaceMaps(materials,{albedo:g,software});syncOfflineBase();attachTerrainBlend(mat,r);storyOptics.install();scene.userData.surfaceTexture=SOURCE_SURFACE_PROVENANCE.micro;scene.userData.surfaceReflectance=SOURCE_SURFACE_PROVENANCE.macro;scene.userData.cliffTexture='NASA/JPL-Caltech/MSSS PIA21044 Murray Buttes · source-photo material, not mapped exact cliff';if(!software){const [normal,roughness]=await Promise.all([photo((await import('../assets/terrain/mardi-gale-normal-proxy-v118.mjs')).default,false),photo((await import('../assets/terrain/mardi-gale-rough-proxy-v134.mjs')).default,false)]);if(!ground.parent){normal.dispose();roughness.dispose();return;}applyMarsSurfaceMaps(materials,{albedo:g,normal,roughness,software:false});syncOfflineBase();}}catch{if(!mat.terrainCliffMap)scene.userData.surfaceTexture='procedural fallback; source texture unavailable';}})();}
 return {ground,tiles,horizon,updateLOD,updateView,dispose(){landscapeDisposed=true;storyOptics.dispose();if(scene.userData.terrainViewUpdate===updateView)delete scene.userData.terrainViewUpdate;geometryCache.clear();horizon.dispose();offline?.dispose();offlineMat?.dispose();streamer?.dispose();},ctxStats:()=>streamer?.stats()||null};
}
