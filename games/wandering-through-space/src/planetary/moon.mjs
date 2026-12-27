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
export default profile;
