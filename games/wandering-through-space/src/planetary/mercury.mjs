import {NATHAIR_SOURCE,loadNathairSurveyTerrain} from '../mercury-nathair-survey-v170.mjs';
/** Mercury: a rocky, effectively airless world. No atmospheric weather is invented. */
const asset=name=>new URL('../../assets/planetary/mercury/'+name,import.meta.url).href;
export const profile=Object.freeze({
  id:'mercury',name:'Mercury',label:'Mercury',classification:'terrestrial',hasSolidSurface:true,
  radiusKm:2439.7,gravityMps2:3.70,solarDayHours:4222.6,siderealHours:1407.6,axialTiltDeg:.034,
  globeUrl:asset('globe.glb'),globeTextureUrl:asset('mercury-natural-2k.jpg'),normalTextureUrl:asset('mercury-normal-2k.jpg'),
  enhancedTextureUrl:asset('mercury-color-2k.jpg'),terrainUrl:asset('nathair-facula/terrain-low.glb'),unregisteredTerrainUrl:asset('terrain.glb'),
  topographyExhibitUrl:asset('topography-exhibit.glb'),
  surfacePressurePa:0,pressureUpperBoundPa:5e-10,atmosphereScaleHeightKm:0,
  atmosphere:{kind:'surface-bounded exosphere',weatherBearing:false,scattering:false,
    species:['oxygen','sodium','hydrogen','helium','potassium','magnesium','calcium'],
    note:'Species densities vary with time and place. Solar wind is a particle flow from the Sun, not surface weather wind.'},
  palette:{ground:'#77736e',sky:'#000000',brightEjecta:'#b8b5b0',shadow:'#0a0a0a'},
  surface:{solid:true,type:'impact-cratered silicate rock and regolith',surfaceColor:'#77736e',liquidWater:false,vegetation:false,
    geography:'Impact basins, smooth volcanic plains, lobate scarps, bright hollows and permanently shadowed polar cold traps.',
    terrainProvenance:'Optional measured Nathair Facula survey: NASA PDS 60 m nominal registered source, actual 14.44 km crop, source-aligned grayscale MESSENGER reflectance. Original supplied 160 m unregistered relief retained separately; no geographical claim for that asset.',
    naturalAppearance:'Neutral grey/brown reconstruction; uploaded blue/orange globe map is enhanced colour, not naked-eye colour.',
    topographyAppearance:'Uploaded relief colours encode elevation; retained only in the separate topography exhibit, never used as ordinary surface albedo.',
    polarIce:'Water ice is confined to suitable permanently shadowed polar regions; do not spread white frost over the lit globe.'},
  weather:{mode:'airless thermal illustration',wind:false,rain:false,clouds:false,dustStorms:false,
    surfaceTemperatureRangeK:[93.15,703.15],pressureUpperBoundPa:5e-10,
    note:'No air temperature, forecast or wind field exists here. Temperature is an illustrative regolith day/night cycle.'},
  terrain:{roughness:.96,metallic:0,latitudeDeg:NATHAIR_SOURCE.latitudeDeg,longitudeDeg:NATHAIR_SOURCE.longitudeDeg,sourceLabel:NATHAIR_SOURCE.name,sourceSpacingM:60,source:NATHAIR_SOURCE.source,registered:true,predominant:['impact regolith','silicate rock','crater ejecta','volcanic plains','lobate scarps','bright hollows']},
  mapSources:[
    {title:'NASA PDS Nathair Facula Topography and Photometric Cube Data',url:NATHAIR_SOURCE.doi,kind:'registered regional elevation and aligned reflectance',usedAs:'optional surveyed terrain; actual 60m native / 120m decimated mesh, no invented metre-scale detail'},
    {title:'USGS Mercury MESSENGER Global DEM 665 m',url:'https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m',kind:'measured global elevation',usedAs:'reference catalogue; not substituted for uploaded mesh'},
    {title:'USGS Mercury MDIS Global Color Mosaic 665 m',url:'https://astrogeology.usgs.gov/search/map/mercury_messenger_mdis_global_color_mosaic_665m',kind:'multispectral map',usedAs:'reference; enhanced colours require a labelled view'},
    {title:'USGS Topographic Map of Mercury, SIM 3404',url:'https://pubs.usgs.gov/sim/3404/sim3404_sheet2_.pdf',kind:'published map',usedAs:'reference for coverage and elevation limitations'}
  ],
  sources:['https://science.nasa.gov/mercury/facts/','https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html','https://science.nasa.gov/solar-system/planets/mercury/mercurys-strange-hollows/']
});
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
/** Bounded representative surface heating, not a thermal inertia or orbital solver. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=0,permanentShadow=false}={}){
  const t=finite(timeSeconds),lat=Math.max(-90,Math.min(90,finite(latitudeDeg))),lon=finite(longitudeDeg);
  const phase=t/(profile.solarDayHours*3600)*Math.PI*2+lon*Math.PI/180;
  const illuminated=permanentShadow?0:Math.max(0,Math.cos(phase)*Math.cos(lat*Math.PI/180));
  const temperatureK=permanentShadow?95:93.15+610*Math.pow(illuminated,.25);
  return {type:'representative-simulation',temperatureK,temperatureKind:'regolith surface',pressurePa:0,
    pressureUpperBoundPa:5e-10,windMps:0,windDirectionDeg:0,dustOpacity:0,cloudCover:0,precipitation:'none',
    skyColor:'#000000',atmosphericScattering:0,solarIllumination:illuminated,seed,
    description:'Airless surface: no atmospheric wind or precipitation. Thermal values are representative.'};
}
export const loadSurveyTerrain=loadNathairSurveyTerrain;
export default profile;
