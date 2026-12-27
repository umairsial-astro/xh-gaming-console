/** Pluto is a dwarf planet. Source images + clearly labelled local reconstruction. */
const asset=name=>new URL('../../assets/planetary/pluto/'+name,import.meta.url).href;
const finite=(n,d=0)=>Number.isFinite(n)?n:d,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=(n,m)=>(n%m+m)%m;
export const profile=Object.freeze({
 id:'pluto',name:'Pluto',label:'Pluto · dwarf planet',classification:'dwarf planet',landable:true,hasSolidSurface:true,
 radiusKm:1188.3,gravityMps2:.62,equatorialRadiusKm:1188.3,polarRadiusKm:1188.3,
 axialTiltDeg:119.51,siderealHours:-153.2928,solarDayHours:153.2820,
 globeUrl:asset('pluto.glb'),globeTextureUrl:asset('pluto-color-2k.jpg'),coverageTextureUrl:asset('pluto-coverage.png'),
 globeNodes:{surface:'Pluto_Surface',clouds:null},globeGeometry:{equatorialRadius:1,polarRadius:1,upAxis:'Y',tiltBaked:false},
 terrainUrl:asset('pluto-ice-terrain.glb'),regionalTerrainUrl:asset('pluto-cellular-region.glb'),terrainFootprintM:[240,240],
 surfacePressurePa:1.3,atmosphereScaleHeightKm:18,
 atmosphere:{kind:'tenuous nitrogen atmosphere with methane, carbon monoxide and organic haze',pressurePa:1.3,pressureEpoch:'approximate reference; not a current measurement',nitrogenPercent:99,methanePercent:.5,carbonMonoxidePercent:.05,scaleHeightKm:18,
  cloudLayers:[],opaqueFromOrbit:false,haze:'Thin suspended organic particles; most visible in backlit limb observations',scatteringColor:[.30,.46,.72],soundPropagation:'Extremely weak atmospheric coupling; no added wind audio'},
 palette:{ground:'#cbc1aa',waterIce:'#8e8276',organicResidue:'#6e4e42',sky:'#030508',haze:'#6685ad'},
 surface:{solid:true,type:'nitrogen/methane/carbon-monoxide frost over water-ice terrain',liquidWater:false,vegetation:false,
  geography:'Astra outer view uses official NASA/JHUAPL/SwRI PIA11707 historical processed MVIC colour with conservative charcoal no-data. Separate Guide globe retains supplied partial mosaic; local ice terrain is not georeferenced.',
  features:['nitrogen ice plains','water-ice mountains and fragments','sublimation pits','convection-cell margins','methane frost','reddish organic residues'],
  missingCoverage:'Charcoal regions are no-data masks, not intrinsically black terrain. The original supplied black coverage gaps are preserved in a separate mask.',
  cellularScale:'Observed convection cells are roughly 16–40 km wide; the 240 m walking patch represents a small margin fragment, not miniature cells.',
  materials:['solid N2','solid CH4','solid CO','H2O ice','organic haze deposits'],roughness:.92,metallic:0},
 terrain:{georeferenced:false,roughness:.92,metallic:0,extentM:240,
  predominant:['pitted nitrogen-ice plain','one cell-margin trough','water-ice fragments'],
  provenance:'Original Blender reconstruction informed by New Horizons morphology; no elevation raster or claimed geographic coordinates.',
  regionalExtentM:80000,regionalNote:'Separate optional 80 km cellular illustration uses 16–40 km cell scale; not a measured DEM.'},
 weather:{mode:'representative-simulation',live:false,referenceBlackbodyTemperatureK:37.5,factSheetSurfaceRangeK:[24,38],referencePressurePa:1.3,
  windReferenceMaxMps:8.94,windDirection:'Predominantly westward model winds; local numerical directions are illustrative',
  waterRain:false,waterSnow:false,lightning:false,dustStorms:false,ordinaryClouds:false,
  volatileCycle:'N2 sublimation/condensation is represented as a thermal diagnostic; no invented precipitation animation.'},
 mapSources:[
  {title:'NASA New Horizons Pluto Color Map PIA11707',url:'https://science.nasa.gov/photojournal/pluto-color-map/',kind:'historical processed MVIC colour, uneven coverage',usedAs:'Astra outer source map, 1024×512 or 2048×1024, conservative ~78–79% sphere source-coverage estimate; charcoal gaps are not actual terrain, illustrative spin, no elevation or live data'}, 
  {title:'USGS Pluto New Horizons LORRI–MVIC global mosaic 300 m',url:'https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m',dataUrl:'https://planetarymaps.usgs.gov/mosaic/Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif',referenceRadiusKm:1188.3,pixelResolutionM:300,projection:'equirectangular',role:'Map catalogue reference; not downloaded or substituted for supplied image'},
  {title:'USGS foundational data products: Pluto and Charon',url:'https://fdp.astrogeology.usgs.gov/fdp/pluto/',role:'Measured terrain coverage and map inventory; global DEM does not resolve this invented 240 m patch'}
 ],
 sources:[
  'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  'https://science.nasa.gov/dwarf-planets/pluto/facts/',
  'https://www.nasa.gov/missions/x-marks-a-curious-corner-on-plutos-icy-plains/',
  'https://www.nasa.gov/solar-system/five-years-after-new-horizons-historic-flyby-here-are-10-cool-things-we-learned-about-pluto/',
  'https://science.nasa.gov/blogs/new-horizons/2015/09/25/pluto-at-twilight/'
 ],
 provenance:{archive:'pluto.zip',author:'Not declared',license:'No author/license declaration in the uploaded archive. Scientific references do not establish ownership of the supplied texture.',
  processing:'Source OBJ sphere retained and normalized; broken Moon material assignment corrected to supplied equirectangular Pluto map; 2K texture and coverage mask; original Blender terrain.'}
});
/** Historical/reference climate illustration. Not a forecast or a circulation solver. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=11883,altitudeM=0,darkTerrain=false}={}){
 const t=wrap(finite(timeSeconds),1e11),lat=clamp(finite(latitudeDeg),-90,90),lon=wrap(finite(longitudeDeg)+180,360)-180,phase=t/(profile.solarDayHours*3600)*Math.PI*2+lon*Math.PI/180;
 const illumination=Math.max(0,Math.cos(phase)*Math.cos(lat*Math.PI/180)),variation=Math.sin(t/20000+wrap(finite(seed),997)/997*Math.PI*2),temperatureK=clamp(34+3.2*illumination+.4*variation+(darkTerrain?5:0),30,48);
 const pressurePa=clamp((1.3+.08*variation)*Math.exp(-clamp(finite(altitudeM),-4000,80000)/18000),.01,2),windMps=clamp(.5+4.4*illumination+1.5*(.5+.5*variation),.2,8.94),windDirectionDeg=wrap(90+18*Math.sin(phase*.37+lat*Math.PI/180),360),a=windDirectionDeg*Math.PI/180;
 return {type:'representative-simulation',live:false,temperatureK,temperatureKind:'volatile-ice surface',pressurePa,windMps,windDirectionDeg,windDirectionConvention:'meteorological-from; illustrative westward flow',windVectorEastNorthMps:{east:-Math.sin(a)*windMps,north:-Math.cos(a)*windMps},
  dustOpacity:0,cloudCover:0,precipitation:0,precipitationType:'none',hazeOpacity:.025+.008*(.5+.5*variation),solarIllumination:illumination,volatileExchange:illumination>.35?'sublimation tendency':'condensation tendency',
  note:'Reference N2 atmosphere and thermal cycle; no live observations, global climate solution, Earth-like rain, water snow, or dust storm.'};
}
export default profile;
