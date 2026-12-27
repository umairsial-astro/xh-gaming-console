/** Uranus: an opaque atmospheric globe and dark equatorial rings.
 * Reference values are sourced; local weather is bounded illustration, not live
 * observations. An ice giant has no accessible solid surface or landing floor.
 */
const asset=name=>new URL('../../assets/planetary/uranus/'+name,import.meta.url).href;
const finite=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wrap=(n,m)=>((n%m)+m)%m;

const ringBands=[
 ['Zeta',39600,3500,.0045],['6',41838,1.53,.3],['5',42234,2.28,.5],
 ['4',42571,2.33,.3],['Alpha',44718,8.46,.4],['Beta',45661,9.49,.3],
 ['Eta',47176,1.6,.4],['Gamma',47627,2.15,.3],['Delta',48300,4.6,.5],
 ['Lambda',50024,2.3,.1],['Epsilon',51149,58.1,1],
 ['Nu',67300,3800,.0000056],['Mu',97700,17000,.0000085]
].map(([name,radiusKm,widthKm,normalOpticalDepth])=>({
 name,radiusKm,widthKm,innerRadiusKm:radiusKm-widthKm/2,
 outerRadiusKm:radiusKm+widthKm/2,normalOpticalDepth,
 ...(name==='Epsilon'?{normalOpticalDepthRange:[.5,2.3],widthRangeKm:[20,96]}:{})
}));

export const profile=Object.freeze({
 id:'uranus',name:'Uranus',classification:'ice-giant',landable:false,hasSolidSurface:false,opaqueCloudBase:true,
 radiusKm:25362,equatorialRadiusKm:25559,polarRadiusKm:24973,gravityMps2:9.01,
 gravityReference:'Mean gravitational acceleration at the 1-bar atmospheric reference ellipsoid.',
 effectiveEquatorialAccelerationMps2:8.69,axialTiltDeg:97.77,rotationPeriodHours:-17.24,
 solarDayHours:17.24,orbitalPeriodDays:30685.4,
 globeUrl:asset('uranus.glb'),globeTextureUrl:asset('uranus-clouds-2k.jpg'),
 globeNodes:{surface:'Uranus_Cloud_Deck',clouds:null},
 globeGeometry:{equatorialRadius:1,polarRadius:24973/25559,upAxis:'Y',tiltBaked:false},
 atmosphere:{kind:'hydrogen-helium-methane',hydrogenVolumePercent:82.5,heliumVolumePercent:15.2,methaneVolumePercent:2.3,
  compositionNote:'Bulk reference mixing ratios; methane varies with latitude and altitude.',
  minorSpecies:['hydrogen deuteride','ethane'],aerosols:['methane-ice clouds','photochemical haze'],
  scaleHeightM:27700,soundPropagation:true,
  temperatureReferences:[{pressurePa:100000,temperatureK:76},{pressurePa:10000,temperatureK:53}],
  cloudMapEpoch:'Unknown in supplied atlas; neither a current observation nor a calibrated global reflectance map',
  visibleColour:'pale cyan from methane absorption of red light',
  polarHazeNote:'Hubble 2002–2022 observations show seasonal northern polar haze brightening; this asset does not predict a present-day cap.'},
 surface:{solid:false,kind:'no-accessible-solid-surface',materials:[],terrain:null,
  features:['subtle-cloud-bands','methane-haze','seasonal-polar-haze','narrow-dark-equatorial-rings'],
  note:'The visible ellipsoid is an atmosphere. No rocky terrain, water ocean surface, ice floor or landing collider is supplied.'},
 weather:{mode:'representative-simulation',live:false,referencePressurePa:100000,
  validPressureRangePa:[10000,100000],maximumWindMps:250,
  windDirectionConvention:'Meteorological FROM degrees: north=0, east=90. The returned east/north vector is travel direction in the local illustrative cloud frame.',
  zonalConvention:'Positive local east is prograde relative to the cloud-frame spin; negative equatorial jets are retrograde. Not a calibrated IAU longitude map.',
  phenomena:['retrograde-equatorial-flow','prograde-midlatitude-flow','cloud-bands','methane-haze'],
  precipitationNote:'No precipitation rate at depth has been modelled. The returned zero is a rendering setting, not an observational assertion of no condensation.',
  fieldNote:'Synthetic smooth latitude jets within a cited 0–250 m/s envelope; no global measured velocity field or forecast is bundled.'},
 rings:{composition:'dark particles with very faint dusty components',equatorial:true,
  bands:ringBands,additionalDustComponents:['Zeta CC','Zeta C','dust sheet','Alpha-4','Beta-Alpha','Eta C','Delta C','Lambda C'],
  source:'https://pds-rings.seti.org/uranus/uranus_rings_table.html',
  rendering:'Physical radii and representative widths; no width enlargement. Dark double-sided annuli, opacity approximated by 1-exp(-normal optical depth). Subpixel rings can disappear in wide shots.',
  limits:'Circular averages omit ring eccentricities, clumps, precession, particle scattering and time-dependent structure. Dust extensions overlap by design.'},
 mapSources:[
  {name:'User-supplied Uranus atlas',type:'uncalibrated UV atmospheric colour atlas',sourceFile:'uranus.zip: textures/Uv1_uranus1_diff.png',
   observed:null,projection:'Source FBX UVChannel_1; converted to equirectangular',outputSize:[2048,1024],
   role:'Runtime colour detail; pale-cyan artistic normalization, arbitrary prime meridian, unknown source epoch and creator'},
  {name:'Hubble STIS Uranus atmospheric diagnostics',observed:['2002','2012','2015','2022'],
   url:'https://science.nasa.gov/missions/hubble/20-year-hubble-study-of-uranus-yields-new-atmospheric-insights/',
   type:'visible/near-infrared observations and inferred latitude distributions',
   role:'Scientific appearance and seasonal-haze reference; not a current global weather grid or downloaded terrain map',
   credit:'NASA, ESA, Erich Karkoschka (LPL)'},
  {name:'NASA PDS Uranus ring radial inventory',url:'https://pds-rings.seti.org/uranus/uranus_rings_table.html',
   type:'radial dimensions and optical-depth reference',role:'Procedural annular geometry; no solid surface elevation map is applicable'},
  {name:'Webb Uranus NIRCam reference',url:'https://science.nasa.gov/asset/webb/uranus-nircam-image/',observed:'2023-02-06',
   type:'representative-colour infrared image',role:'Ring/structure context only; infrared brightness is not used as natural visible-light colour'}
 ],
 sources:[
  {title:'NASA Uranus fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html',supports:'Radii, atmospheric composition, reference temperatures, gravity, obliquity, rotation and wind envelope'},
  {title:'NASA Uranus facts',url:'https://science.nasa.gov/uranus/facts/',supports:'Ice giant structure, methane colour, wind directions and absence of an accessible solid surface'},
  {title:'NASA PDS Ring-Moon Systems Node',url:'https://pds-rings.seti.org/uranus/uranus_rings_table.html',supports:'Named rings, dust components, radial widths and optical depths'},
  {title:'NASA Uranus ring fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranringfact.html',supports:'Low albedo of classical rings and range of Epsilon optical depth/width'},
  {title:'NASA Hubble twenty-year atmospheric study',url:'https://science.nasa.gov/missions/hubble/20-year-hubble-study-of-uranus-yields-new-atmospheric-insights/',supports:'Latitudinal methane variation and observed seasonal haze changes'}
 ],
 provenance:{archive:'uranus.zip',sourceLicense:'No author or license file accompanied the upload.',
  processing:'Source UV atlas correctly reprojected, saturation/contrast reduced to pale cyan, globe rebuilt at unit equatorial radius. Dense source rings replaced by cited radial annuli; source Miranda omitted. No inherited axial tilt remains.',
  observedLongitudeCalibration:false,observedCloudEpoch:null}
});

/** A finite, bounded illustrative cloud-frame zonal flow, m/s. */
function zonalWind(latitudeDeg){
 const a=Math.abs(latitudeDeg),rad=a*Math.PI/180;
 if(a>=89.95)return 0;
 return (225*Math.exp(-(((a-55)/25)**2))-90*Math.exp(-((a/23)**2)))*Math.pow(Math.cos(rad),.25);
}

/** Pressure-limited atmospheric illustration. 1 bar = 100,000 Pa. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=771,pressurePa=100000}={}){
 const t=wrap(finite(timeSeconds),3155760000),lat=clamp(finite(latitudeDeg),-90,90),lon=wrap(finite(longitudeDeg)+180,360)-180;
 const rad=lat*Math.PI/180,phase=wrap(finite(seed,771)*.61803398875,1)*Math.PI*2;
 const pressure=clamp(finite(pressurePa,100000),10000,100000);
 const reference=53+23*Math.log10(pressure/10000);
 const wave=Math.sin(t/42000+rad*7+lon*.018+phase);
 let east=zonalWind(lat)*(.94+.035*wave),north=2*Math.cos(rad)*Math.sin(t/68000+rad*5+phase);
 const mag=Math.hypot(east,north),factor=Math.min(1,250/Math.max(mag,1e-9));
 east*=factor;north*=factor;
 const speed=Math.hypot(east,north);
 return {type:'representative-simulation',live:false,
  temperatureK:reference+1.2*wave,temperatureReferenceK:reference,
  pressurePa:pressure,referencePressurePa:pressure,
  temperatureMedium:'atmospheric gas at selected 0.1–1 bar reference level',
  windMps:speed,cloudWindMps:east,windDirectionDeg:wrap(Math.atan2(-east,-north)*180/Math.PI,360),
  windVectorEastNorthMps:{east,north},cloudCover:1,dustOpacity:0,
  precipitation:0,precipitationType:'not-modelled-at-depth',precipitationUnit:'mm/h',
  noSolidSurface:true,latitudeDeg:lat,longitudeDeg:lon,
  description:'Illustrative Uranian atmospheric jets and haze. No live observations, forecast, ground pressure or landing surface.'};
}

/** Optional slow differential drift of the continuous atmosphere. Apply after
 * the runtime's axial rotation, without adding another uniform cloud spin.
 */
export function updateVisual(root,timeSeconds=0){
 const mesh=root?.getObjectByName?.('Uranus_Cloud_Deck'),uv=mesh?.geometry?.attributes?.uv;
 if(!uv)return false;
 const seconds=finite(timeSeconds),tick=Math.floor(seconds);
 if(mesh.userData.uranianWindTick===tick)return true;
 mesh.userData.uranianWindTick=tick;
 const base=mesh.userData.uranianOriginalUV??=Float32Array.from(uv.array);
 for(let i=0;i<uv.count;i++){
  // glTF UV conversion is handled by the loader; this module follows its v field.
  const v=base[i*2+1],lat=clamp((v-.5)*180,-90,90);
  const circumference=2*Math.PI*25559000*Math.max(.12,Math.cos(lat*Math.PI/180));
  const shift=wrap(wrap(seconds,3155760000)*zonalWind(lat)*.94/circumference,1);
  uv.setXY(i,base[i*2]+shift,v);
 }
 uv.needsUpdate=true;return true;
}

export default profile;
