/** Venus: sourced global facts; representative weather, never a live forecast.
 * The uploaded orange globe texture is a radar-style visualization. The
 * orbital default is opaque pale clouds; surface radar requires inspection mode.
 */
const asset=name=>new URL('../../assets/planetary/venus/'+name,import.meta.url).href;
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const profile=Object.freeze({
 id:'venus',name:'Venus',label:'Venus',classification:'terrestrial',hasSolidSurface:true,
 radiusKm:6051.8,gravityMps2:8.87,meanRadiusKm:6051.8,gravityMS2:8.87,
 axialTiltDeg:177.36,siderealHours:-5832.6,solarDayHours:2802,
 globeUrl:asset('globe.glb'),globeTextureUrl:asset('venus-cloud-visible-2k.jpg'),
 surfaceTextureUrl:asset('venus-radar-color-2k.jpg'),cloudTextureUrl:asset('venus-cloud-visible-2k.jpg'),
 terrainUrl:asset('tessera-terrain.glb'),terrainFootprintM:[240,240],
 surfacePressurePa:9200000,atmosphereScaleHeightKm:15.9,
 palette:{ground:'#605440',basalt:'#363029',dust:'#a48d61',sky:'#a88d54',cloud:'#e3dac3'},
 atmosphere:{carbonDioxidePercent:96.5,nitrogenPercent:3.5,sulfurDioxidePpm:150,
  cloudComposition:'Sulfuric acid droplets and aerosols',cloudBaseKm:45,cloudTopKm:70,
  cloudRenderAltitudeKm:65,opaqueFromOrbit:true,visibleColor:'pale cream, low contrast',
  surfaceSky:'Diffuse amber illumination through dense atmospheric scattering',
  cloudPatternProvenance:'Original reconstructed visible-light pattern; not a measured cloud map'},
 weather:{mode:'representative-simulation',live:false,surfaceTemperatureK:737,surfacePressurePa:9200000,
  surfaceWindRangeMps:[.3,1],upperCloudWindRangeMps:[80,100],upperCloudWindDirection:'westward',
  rainAtGround:false,acidDropletsAloft:true,lightning:'not synthesized: occurrence remains uncertain',
  diurnalTemperatureRangeK:0,source:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html'},
 surface:{solid:true,type:'basaltic volcanic plains, deformed highlands and tesserae',
  liquidWater:false,vegetation:false,ice:false,surfaceColor:'#605440',
  geography:'Supplied radar-style map; terrain patch is an original non-georeferenced reconstruction',
  textureMeaning:'False-colored radar-style surface view; not visible-light imagery through clouds',
  roughness:.96,metallic:0},
 terrain:{roughness:.96,metallic:0,scale:'240-metre local study',georeferenced:false,
  predominant:['basalt slabs','volcanic plains','cross-cutting tectonic ridges','impact terrain','tessera highlands'],
  provenance:'Original Blender tessera-style terrain. No local surveyed coordinates or elevation claim.'},
 mapSources:[{
  title:'USGS Magellan GTDR global topography v2',
  url:'https://astrogeology.usgs.gov/search/map/venus_magellan_global_topography_4641m',
  dataUrl:'https://planetarymaps.usgs.gov/mosaic/Venus_Magellan_Topography_Global_4641m_v02.tif',
  kind:'Measured radar altimetry DEM',width:8192,height:4096,pixelResolutionM:4641.0589,
  referenceRadiusM:6051000,latitudeType:'planetocentric',longitudeDirection:'east',longitudeDomain:[-180,180],
  elevationUnits:'metres',noData:-32768,retrievalStatus:'HTTP 403; metadata recorded, raster not integrated',
  usedAs:'Scientific reference, not source of this local reconstruction'
 },{
  title:'USGS Magellan C3-MDIR synthetic color mosaic',
  url:'https://astrogeology.usgs.gov/search/map/venus_magellan_global_c3_mdir_synthetic_color_mosaic_4641m',
  kind:'Radar mosaic, synthetic color',usedAs:'Reference for map interpretation; supplied texture provenance remains its GLB author'
 }],
 sources:[
  'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html',
  'https://science.nasa.gov/venus/venus-facts/',
  'https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/New_details_on_venusian_clouds_revealed',
  'https://www.aeronomy.be/en/encyclopedia/acid-rain-venus-evaporates'
 ],
 provenance:{source:'User-provided venus.glb',author:'Akshat',license:'CC BY 4.0',
  url:'https://sketchfab.com/3d-models/venus-d497ce25553447f3b7b679110c85cfa1',
  modifications:'Texture reduced to 2K, supplied sphere normalized; original cloud shell and terrain study added'}
});

/** Surface-level reference. Wind variation/direction are visual simulation.
 * No invented daily surface cooling, rainfall, blue sky, oceans or dust storms.
 * Upper cloud wind is an independent diagnostic, not applied to surface dust.
 */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=60518}={}){
 const t=finite(timeSeconds),lat=clamp(finite(latitudeDeg),-90,90),lon=((finite(longitudeDeg)%360)+360)%360;
 const phase=(finite(seed,60518)>>>0)%997/997*Math.PI*2;
 const wave=.5+.5*Math.sin(t/170+phase)*Math.cos(t/510+lon*Math.PI/180);
 const windMps=.3+.7*wave,windDirectionDeg=((90+12*Math.sin(t/600+phase)+lon*.02)%360+360)%360;
 const directionRad=windDirectionDeg*Math.PI/180;
 const upperCloudWindMps=80+20*(.5+.5*Math.sin(t/3900+lat*Math.PI/90));
 return {type:'representative-simulation',live:false,level:'surface',temperatureK:737,pressurePa:9200000,
  windMps,windDirectionDeg,windDirectionConvention:'meteorological-from; direction is illustrative',
  windVectorEastNorthMps:[-Math.sin(directionRad)*windMps,-Math.cos(directionRad)*windMps],
  dustOpacity:0,cloudCover:1,precipitation:0,precipitationType:'none at surface',
  upperCloudWindMps,upperCloudEastwardMps:-upperCloudWindMps,upperCloudAltitudeKm:65,
  acidRainReachesSurface:false,solarHour:((t/3600+lon/360*profile.solarDayHours)%profile.solarDayHours+profile.solarDayHours)%profile.solarDayHours,
  description:'Dense CO2 atmosphere, gentle surface wind, permanent high cloud cover',
  observationReference:'NASA global surface reference and ESA cloud observations; no current weather feed'};
}
export const venusProfile=profile;
export default profile;
