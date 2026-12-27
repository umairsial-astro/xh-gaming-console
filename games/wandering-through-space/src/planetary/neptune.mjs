/** Neptune: opaque atmospheric globe; no reachable solid terrain.
 * Reference values are sourced; weather and advection are illustrative, not live.
 */
const asset=name=>new URL('../../assets/planetary/neptune/'+name,import.meta.url).href;
const finite=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(v,m)=>((v%m)+m)%m;
export const profile=Object.freeze({
 id:'neptune',name:'Neptune',classification:'ice-giant',landable:false,hasSolidSurface:false,opaqueCloudBase:true,
 radiusKm:24622,equatorialRadiusKm:24764,polarRadiusKm:24341,gravityMps2:11.27,
 gravityReference:'Mean gravitational acceleration at the 1-bar atmospheric level, not a solid surface.',
 effectiveEquatorialAccelerationMps2:11.00,axialTiltDeg:28.32,rotationPeriodHours:16.11,solarDayHours:16.11,orbitalPeriodDays:60189.018,
 rotationReference:'Voyager 2 radio/magnetic rotation convention; clouds rotate differentially.',
 globeUrl:asset('neptune.glb'),globeTextureUrl:asset('neptune-equirectangular-2k.jpg'),atlasTextureUrl:asset('neptune-clouds-2k.jpg'),
 globeTextureProjection:'north-up-equirectangular',globeTextureSize:[2048,1024],
 atlasTextureProjection:'source-mesh-UV-atlas',
 globeNodes:{surface:'Neptune_Cloud_Deck',clouds:null},
 globeGeometry:{equatorialRadius:1,polarRadius:24341/24764,upAxis:'Y',tiltBaked:false},
 atmosphere:{kind:'hydrogen-helium-methane',
  compositionVolumePercent:{hydrogen:80.0,helium:19.0,methane:1.5},
  compositionUncertaintyPercentagePoints:{hydrogen:3.2,helium:3.2,methane:0.5},
  compositionNote:'Independently rounded observational estimates with uncertainties; not an exact normalized recipe.',
  minorSpecies:['hydrogen deuteride','ethane'],aerosols:['methane ice','deeper ammonia/water-bearing condensates'],
  cloudCoverMeaning:'Optically opaque atmospheric disk, not measured fractional methane-cloud coverage.',
  scaleHeightRangeM:[19100,20300],temperatureReferences:[{pressurePa:100000,temperatureK:72},{pressurePa:10000,temperatureK:55}],
  soundPropagation:true,cloudMapEpoch:'Unknown supplied artistic atlas; dark spot is a historical-style feature, not present-day tracking.',
  appearance:'Pale greenish blue with a little more blue than Uranus. Supplied enhanced blue imagery is softened for display, without spectral calibration.'},
 interior:{inferred:true,materials:['water-rich dense fluid','methane','ammonia','rocky core'],landable:false},
 surface:{solid:false,kind:'no-accessible-solid-surface',materials:[],terrain:null,
  features:['zonal-cloud-bands','variable-methane-ice-clouds','transient-dark-vortices'],
  note:'Visible ellipsoid is an atmospheric reference level. Interior ice-rich fluid and a possible rocky core do not provide a landable surface.'},
 weather:{mode:'representative-simulation',live:false,referencePressurePa:100000,
  windSpeedEnvelopeMps:[0,580],
  windDirectionConvention:'Meteorological FROM degrees, north=0 and east=90; east/north travel vector is also supplied.',
  phenomena:['rapid-zonal-winds','methane-ice-companion-clouds','transient-vortices'],
  precipitationNote:'No rainfall onto ground. Deep precipitation is outside this display model.',
  darkSpot:{presentInSuppliedMap:true,epoch:null,coordinatesCalibrated:false,
   note:'Voyager 2 Great Dark Spot in 1989 had vanished by 1994. Supplied dark mark is not asserted to be the current or original storm.'}},
 rings:{composition:'very dark dust and larger particles',reference:'Historical approximate radii and normal optical depths; brightness depends on geometry.',
  bands:[{name:'Galle',innerRadiusKm:40900,outerRadiusKm:42900,normalOpticalDepth:0.0001},
   {name:'LeVerrier',innerRadiusKm:53160,outerRadiusKm:53240,normalOpticalDepth:0.01},
   {name:'Lassell',innerRadiusKm:53200,outerRadiusKm:57200,normalOpticalDepth:0.0001},
   {name:'Arago',innerRadiusKm:57160,outerRadiusKm:57240,normalOpticalDepth:null},
   {name:'Adams',innerRadiusKm:62925.5,outerRadiusKm:62940.5,normalOpticalDepthRange:[0.01,0.1]}],
  arcs:['Courage','Liberte','Egalite','Fraternite'],
  rendering:'Faint narrow dark annuli at approximate reference radii. Widths under 100 km use an 80 km illustrative value; current arc longitudes are not mapped.'},
 mapSources:[
  {name:'Neptune orbital equirectangular derivative',type:'north-up 2048x1024 equirectangular image',role:'Orbital shader and standard sphere appearance',
   source:'Actual supplied cloud mesh and pale atlas',method:'Blender radial ray intersection and barycentric source UV interpolation',
   coordinates:'Matches Three sphere and GLB local axes; planetary zero longitude is unregistered',observed:null,accuracy:'Projection-correct derivative of uncalibrated source art'},
  {name:'User supplied Neptune.usdz atmosphere atlas',type:'artistic UV atlas',role:'Actual globe appearance input',observed:null,
   coordinates:'Atlas UVs; no geographic registration or time metadata supplied',accuracy:'Illustrative, not a calibrated colour or meteorology map'},
  {name:'Voyager 2 Neptune encounter and Hubble storm lifecycle',url:'https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/',type:'multi-epoch imagery',role:'Scientific storm evolution reference; no current weather grid extracted'},
  {name:'Irwin et al. 2024 colour reconstruction',url:'https://doi.org/10.1093/mnras/stad3761',type:'spectrally constrained colour research',role:'Pale colour reference only; this asset is not the published calibrated reconstruction'}],
 sources:[
  {title:'NASA Neptune fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html',supports:'Reference radii, gravity, rotation, atmosphere, temperatures and broad wind speed envelope'},
  {title:'NASA Neptune facts',url:'https://science.nasa.gov/neptune/neptune-facts/',supports:'No solid surface, methane clouds, enhanced old imagery and transient dark storms'},
  {title:'NASA Neptunian rings fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/nepringfact.html',supports:'Approximate historical ring radii, widths, optical depths and arcs'},
  {title:'NASA Hubble tracks Neptune storms',url:'https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/',supports:'1989 Great Dark Spot and Dark Spot 2 disappeared before Hubble observations in 1994'},
  {title:'Oxford primary research: Neptune and Uranus colours',url:'https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0',supports:'Both planets are pale greenish blue; old Neptune composites often over-enhanced blue'}],
 provenance:{archive:'Neptune.usdz',sourceAuthor:'Nestaeric',sourceLicense:'CC-BY-4.0, embedded USD customLayerData; independent upstream authorship audit not performed.',sourceURL:'https://sketchfab.com/3d-models/neptune-2a6f9ccc5c724a709912774caa197b77',
  processing:'Supplied globe mesh and UV atlas converted through Blender; pale-blue illustrative tone balance, optimized geometry, reference flattening and faint replacement rings. Source atlas preserved separately; separate full-coverage equirectangular map reprojected from actual mesh/UVs for orbital rendering.'}
});

/** Smooth bounded atmospheric scenario at 0.1–1 bar; inputs use SI except degrees. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=613,pressurePa=100000}={}){
 const t=clamp(finite(timeSeconds),-1e12,1e12),lat=clamp(finite(latitudeDeg),-90,90),lon=wrap(finite(longitudeDeg)+180,360)-180;
 const phase=wrap(finite(seed,613),997)*Math.PI*2/997,rad=lat*Math.PI/180;
 const pressure=clamp(finite(pressurePa,100000),10000,100000),reference=55+17*Math.log10(pressure/10000);
 const wave=Math.sin(t/32000+rad*7+lon*.013+phase);
 // Broad retrograde low-latitude / prograde high-latitude schematic, not a measured jet map.
 let east=(-390+620*Math.sin(rad)**2)*(.94+.045*wave),north=5*Math.cos(rad*6+t/58000+phase)*Math.cos(rad);
 const mag=Math.hypot(east,north),scale=Math.min(1,580/Math.max(mag,1e-9));east*=scale;north*=scale;
 return {type:'representative-simulation',live:false,temperatureK:reference+1.2*wave-.5*Math.sin(rad)**2,
  pressurePa:pressure,referencePressurePa:pressure,temperatureMedium:'atmospheric gas at selected pressure level',
  windMps:Math.hypot(east,north),cloudWindMps:east,windDirectionDeg:wrap(Math.atan2(-east,-north)*180/Math.PI,360),
  windVectorEastNorthMps:{east,north},dustOpacity:0,cloudCover:1,precipitation:0,
  precipitationType:'not-modelled-at-depth',precipitationUnit:'mm/h',noSolidSurface:true,
  latitudeDeg:lat,longitudeDeg:lon,
  description:'Illustrative Neptune atmospheric jets at a reference pressure; no current weather observations or solid surface.'};
}
// Original supplied atlas has separate polar islands. Uniform UV drift would cross
// those islands, so it is intentionally omitted; rotate the globe once at runtime.
export default profile;
