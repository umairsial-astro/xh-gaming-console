import {apolloExactFloor} from '../moon-apollo-exact-floor-v204.mjs';
/** Moon assets: source UV atlas globe and measured Apollo 11 NAC terrain derivative. */
const asset=name=>new URL('../../assets/planetary/moon/'+name,import.meta.url).href;
const source=name=>new URL('../../assets/moon-apollo11-local/'+name,import.meta.url).href;
export const profile=Object.freeze({
 id:'moon',name:'Moon',label:'Moon',classification:'rocky satellite',hasSolidSurface:true,landable:true,
 radiusKm:1737.4,equatorialRadiusKm:1738.1,polarRadiusKm:1736,gravityMps2:1.62,
 solarDayHours:29.53*24,siderealHours:655.720,axialTiltDeg:6.68,axialTiltReference:'relative to its orbital plane; renderer supplies orientation once',
 globeUrl:asset('moon.glb'),globeTextureUrl:asset('moon-color-equirectangular.jpg'),
 globeNodes:{surface:'Moon_Surface',clouds:null},atlasTextureUrl:asset('moon-color-atlas.jpg'),atlasNormalTextureUrl:asset('moon-normal-atlas.jpg'),
 terrainUrl:asset('apollo11-terrain.glb'),terrainManifestUrl:asset('terrain-manifest.json'),
 terrainHeightUrl:source('height.bin'),terrainSourceManifestUrl:source('manifest.json'),
 regolithTextureUrl:new URL('../../assets/moon-surface/apollo11-regolith-detail-v140.webp',import.meta.url).href,
 regolithDetail:{periodM:.14,nearM:3,farM:28,kind:'Apollo photograph analogue, not mapped relief',credit:'NASA/Buzz Aldrin AS11-40-5877 / NARA 16685058'},
 provenance:'Supplied moon.zip mesh/atlas; creator, license and source-map longitude/epoch unavailable. Reprojected map is a derivative, not a new observation.',
 surfacePressurePa:0,referenceNightExospherePressurePa:3e-10,atmosphereScaleHeightKm:0,
 atmosphere:{kind:'surface-bounded exosphere',weatherBearing:false,scattering:false,species:['helium','neon','argon','trace hydrogen','trace sodium'],note:'Composition varies. Vacuum approximation is used for flight; the reference nighttime pressure is not a uniform weather field.'},
 palette:{ground:'#888581',sky:'#000000',maria:'#454441',highlands:'#b4b0aa',shadow:'#050505'},
 surface:{solid:true,type:'impact-fragmented regolith over basaltic maria and anorthositic highlands',surfaceColor:'#888581',liquidWater:false,vegetation:false,
  elements:['oxygen','silicon','magnesium','iron','calcium','aluminum','minor titanium'],elementsNote:'Elements occur bound in minerals; this list is not a local abundance map.',
  geography:'Dark basaltic maria, brighter highlands, impact craters, ejecta and rilles; polar cold traps may retain ice.',
  terrainProvenance:'Measured Apollo 11 NAC DTM and orthophoto, 512 m crop, source 2 m posting, visualization resampled at 4 m. Actual crop metadata and datum retained.',
  terrainLatitudeDeg:.6740679942715567,terrainLongitudeDeg:23.472939595666148,
  terrainBoundsM:[-256,-256,256,256],terrainDatumElevationM:-1927.4634704934294,
  iceNote:'No globally white ice layer. Ice evidence concerns suitable cold-trap and other constrained settings.'},
 weather:{mode:'airless thermal illustration',wind:false,rain:false,clouds:false,dustStorms:false,temperatureKind:'regolith surface',surfaceTemperatureRangeK:[95,390],live:false,note:'Representative solar heating only; no air temperature, atmospheric forecast or wind-driven dust is generated.'},
 terrain:{roughness:1,metallic:0,predominant:['regolith','impact breccia','basalt','anorthosite','impact glass'],upAxis:'Y',xDirection:'east',zDirection:'south',units:'metres'},
 mapSources:[
  {title:'Apollo 11 NAC stereo DTM',url:'https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11',kind:'measured local terrain',usedAs:'existing repository crop converted to a Blender mesh'},
  {title:'LRO LOLA global DEM 118 m',url:'https://astrogeology.usgs.gov/search/map/moon_lro_lola_dem_118m',kind:'measured global elevation',usedAs:'reference catalogue; separate existing LOLA gameplay assets remain unchanged'},
  {title:'LRO LOLA–SELENE Kaguya merged DEM 59 m',url:'https://astrogeology.usgs.gov/search/map/moon_lro_lola_selene_kaguya_tc_dem_merge_60n60s_59m',kind:'measured terrain between 60°S and 60°N',usedAs:'reference catalogue only, not downloaded or substituted'}
 ],
 sources:['https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html','https://science.nasa.gov/moon/facts/','https://science.nasa.gov/moon/weather-on-the-moon/','https://science.nasa.gov/moon/lunar-atmosphere/','https://science.nasa.gov/moon/composition/']
});
const finite=(v,d=0)=>Number.isFinite(v)?v:d,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,permanentShadow=false}={}){
 const lat=clamp(finite(latitudeDeg),-90,90)*Math.PI/180,phase=finite(timeSeconds)/(profile.solarDayHours*3600)*Math.PI*2+finite(longitudeDeg)*Math.PI/180;
 const illumination=permanentShadow?0:Math.max(0,Math.cos(phase)*Math.cos(lat));
 const temperatureK=permanentShadow?40:95+295*Math.pow(illumination,.25);
 return {type:'representative-simulation',live:false,temperatureK,tempK:temperatureK,temperatureKind:'regolith surface',pressurePa:0,referenceNightExospherePressurePa:3e-10,
  windMps:0,windDirectionDeg:0,dustOpacity:0,cloudCover:0,precipitation:'none',atmosphericScattering:0,skyColor:'#000000',solarIllumination:illumination,
  description:permanentShadow?'Illustrative polar cold-trap surface temperature; not a measured map.':'Representative surface heating. Air temperature and atmospheric weather do not apply.'};
}
/** Match the exported 128×128-cell Blender terrain triangles, not a flat proxy. */
export function createTerrainSampler(meta,buffer){
 const [w,h]=meta.grid||[],b=buffer instanceof ArrayBuffer?buffer:buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||b.byteLength!==w*h*4)throw new Error('Invalid Moon height grid');
 const data=new DataView(b),v=new Float32Array(w*h);for(let i=0;i<v.length;i++){v[i]=data.getFloat32(i*4,true);if(!Number.isFinite(v[i]))throw new Error('Invalid Moon height value');}
 const [a,b0,c,d]=meta.heightBoundsRelativeM,[oa,ob,oc,od]=meta.orthoBoundsRelativeM;
 const left=Math.max(a,oa),top=Math.max(b0,ob),right=Math.min(c,oc),bottom=Math.min(d,od),N=128;
 if(![a,b0,c,d,oa,ob,oc,od,meta.datumElevationM].every(Number.isFinite)||!(right>left&&bottom>top))throw new Error('Invalid Moon height bounds');
 const sampleSource=(x,z)=>{
  const px=clamp((x-a)/(c-a)*w-.5,0,w-1),py=clamp((z-b0)/(d-b0)*h-.5,0,h-1),i=Math.floor(px),j=Math.floor(py),fx=px-i,fy=py-j;
  return (v[j*w+i]*(1-fx)+v[j*w+Math.min(i+1,w-1)]*fx)*(1-fy)+(v[Math.min(j+1,h-1)*w+i]*(1-fx)+v[Math.min(j+1,h-1)*w+Math.min(i+1,w-1)]*fx)*fy;
 };
 const grid=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)grid[j*(N+1)+i]=sampleSource(left+(right-left)*i/N,top+(bottom-top)*j/N);
 const contains=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=left&&x<=right&&z>=top&&z<=bottom;
 const heightAt=(x,z)=>{
  if(!contains(x,z))return null;const px=(x-left)/(right-left)*N,py=(z-top)/(bottom-top)*N,i=Math.min(N-1,Math.floor(px)),j=Math.min(N-1,Math.floor(py)),fx=px-i,fy=py-j,k=j*(N+1)+i;
  const A=grid[k],B=grid[k+1],C=grid[k+N+1],D=grid[k+N+2];
  return fx+fy<=1?A+(B-A)*fx+(C-A)*fy:D+(C-D)*(1-fx)+(B-D)*(1-fy);
 };
 return {meta,bounds:[left,top,right,bottom],heightAt,contains,grid,width:N+1,height:N+1,absoluteElevationAt:(x,z)=>{const h=heightAt(x,z);return h===null?null:h+meta.datumElevationM;}};
}
export async function loadTerrainSampler({fetchImpl=globalThis.fetch}={}){
 const read=async url=>{const r=await fetchImpl(url);if(!r.ok)throw new Error('Moon terrain source unavailable: '+r.status);return r;};
 const [m,h]=await Promise.all([read(profile.terrainSourceManifestUrl).then(r=>r.json()),read(profile.terrainHeightUrl).then(r=>r.arrayBuffer())]);return createTerrainSampler(m,h);
}
/** Register existing geometry; exact source triangle floor without recenter,
 * terrain rendering or representative solar context changes. */
export function registerApolloGrid(field,root,meta,exportMeta){
 const dem=meta?.sourceDEM,opt=meta?.sourceOptical,center=meta?.centerProjected,grid=meta?.grid;
 const close=(a,b,t=1e-6)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
 const projection=q=>typeof q==='string'&&/SPHEROID\["[^"]+",1737400,0\]/i.test(q)&&q.includes('PARAMETER["standard_parallel_1",1]')&&q.includes('PARAMETER["central_meridian",180]')&&q.includes('PARAMETER["false_easting",0]')&&q.includes('PARAMETER["false_northing",0]');
 const same=(a,b,t=1e-6)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>close(v,b[i],t));
 if(meta?.id!=='moon-apollo11-reference'||!same(center,[-4745702,20440])||!same(grid,[256,256])||meta.sampleM!==2||meta.extentM!==512||!close(meta.datumElevationM,-1927.4634704934294)||
 !projection(dem?.sourceProjection)||!projection(opt?.sourceProjection)||!same(dem.sourceWindow,[1398,8400,256,256])||!same(opt.sourceWindow,[1398,8400,256,256])||!same(dem.projectedBounds,[-4745958,20696,-4745446,20184],.00001)||!same(opt.projectedBounds,[-4745958,20696,-4745446,20184],.00001)||
 !same(meta.heightBoundsRelativeM,[-256,-256,256,256],.00001)||!same(meta.orthoBoundsRelativeM,[-256,-256,256,256],.00001)||meta.files?.['height.bin']?.sha256!=='6460495824c7e90ce5dec33836843e81d093983e4a987ade3f95092c9b6784f2'||
 exportMeta?.upAxis!=='Y'||exportMeta.xDirection!=='east'||exportMeta.zDirection!=='south'||exportMeta.units!=='metres'||!same(exportMeta.boundsM,[-256,-256,256,256],.00001)||!same(exportMeta.visualGrid,[129,129])||exportMeta.visualPostingM!==4||exportMeta.sourcePostingM!==2||!close(exportMeta.datumElevationM,meta.datumElevationM))throw Error('Apollo source registration metadata mismatch');
 const mesh=root?.getObjectByName?.('Moon_Apollo11_Measured_Terrain'),geo=mesh?.geometry,pos=geo?.attributes?.position,uv=geo?.attributes?.uv,mat=mesh?.matrixWorld?.elements;
 if(!pos||pos.count!==129*129||uv?.count!==pos.count||geo.index?.count!==128*128*6||!close(mesh.userData?.datumElevationM,meta.datumElevationM)||mesh.userData?.visualPostingM!==4||mesh.userData?.sourcePostingM!==2||!mat)throw Error('Apollo source mesh mismatch');
 // The existing root was translated only; derive the actual model origin.
 const linear=[1,0,0,0,0,1,0,0,0,0,1,0];
 if(!linear.every((n,i)=>close(mat[i],n,1e-7))||!close(mat[15],1)||![mat[12],mat[13],mat[14]].every(Number.isFinite))throw Error('Apollo source coordinate axes changed');
 const ox=mat[12],oz=mat[14],ry=mat[13];
 if(!Array.isArray(exportMeta.heightRangeRelativeM)||!close(field.bounds.min.x,ox-256,.00001)||!close(field.bounds.max.x,ox+256,.00001)||!close(field.bounds.min.z,oz-256,.00001)||!close(field.bounds.max.z,oz+256,.00001)||!close(field.bounds.min.y,ry+exportMeta.heightRangeRelativeM[0],.00001)||!close(field.bounds.max.y,ry+exportMeta.heightRangeRelativeM[1],.00001))throw Error('Apollo visible footprint mismatch');
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);if(x< -256.00001||x>256.00001||z< -256.00001||z>256.00001||!close(uv.getX(i),(x+256)/512,1e-6)||!close(uv.getY(i),(z+256)/512,1e-6))throw Error('Apollo optical grid orientation mismatch');}
 const R=1737400,deg=180/Math.PI,cos=Math.cos(Math.PI/180);
 const geoAt=(x,z)=>{if(!Number.isFinite(x)||!Number.isFinite(z)||x<field.bounds.min.x||x>field.bounds.max.x||z<field.bounds.min.z||z>field.bounds.max.z)return null;return {latitudeDeg:(center[1]-(z-oz))/R*deg,longitudeDeg:180+(center[0]+x-ox)/(R*cos)*deg};};
 const origin=geoAt(ox,oz);if(!same([origin.longitudeDeg,origin.latitudeDeg],dem.centerLonLat,1e-9)||!same([origin.longitudeDeg,origin.latitudeDeg],opt.centerLonLat,1e-9))throw Error('Apollo source center mismatch');
 const coordinateText=(x,z)=>{const q=geoAt(x,z);return q?Math.abs(q.latitudeDeg).toFixed(4)+'°'+(q.latitudeDeg<0?'S':'N')+' / '+Math.abs(q.longitudeDeg).toFixed(4)+'°'+(q.longitudeDeg<0?'W':'E'):null;};
 // measuredSourceValidated activates a different source-clock path: retain
 // the existing representative clock. Only replace generic floor interpolation.
 const floor=apolloExactFloor(mesh,field);
 Object.assign(field,floor,{geographicSourceValidated:true,geoAt,coordinateText,coordinatePrecision:4,siteName:'Apollo 11 source region',sourceEpoch:'2011 NAC source',sourceLabel:'LROC Apollo 11 · 2 m source / 4 m visible mesh',mapSourceLabel:'2 m source posting · 4 m visible mesh',coordinateTitle:'LROC registered game grid, four decimals (about 3 m display increment), not real position accuracy. Published relative vertical LE 0.77 m; LOLA RMS 1.81 m. Not exact hardware or current conditions.',environmentLabel:'vacuum approximation; representative regolith thermal scenario'});
 return true;
}
export async function registerSurveyField({root,field,fetchImpl=globalThis.fetch}={}){
 const read=async url=>{const r=await fetchImpl(url);if(!r.ok)throw Error('Apollo registration metadata unavailable');return r.json();};
 const [meta,exportMeta]=await Promise.all([read(profile.terrainSourceManifestUrl),read(profile.terrainManifestUrl)]);
 return registerApolloGrid(field,root,meta,exportMeta);
}
export default profile;
