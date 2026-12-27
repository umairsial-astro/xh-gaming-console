/** Jupiter: reference atmospheric levels and a bounded illustrative wind field.
 * Gas giant cloud tops are not solid terrain. No current meteorology is implied.
 */
const asset=name=>new URL('../../assets/planetary/jupiter/'+name,import.meta.url).href;
const finite=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(v,m)=>((v%m)+m)%m;
export const profile=Object.freeze({
 id:'jupiter',name:'Jupiter',classification:'gas-giant',landable:false,hasSolidSurface:false,opaqueCloudBase:true,
 radiusKm:69911,equatorialRadiusKm:71492,polarRadiusKm:66854,gravityMps2:25.92,
 gravityReference:'Mean gravitational acceleration at the 1-bar reference level; not a landing surface.',
 effectiveEquatorialAccelerationMps2:23.12,axialTiltDeg:3.13,rotationPeriodHours:9.9250,solarDayHours:9.9259,orbitalPeriodDays:4332.589,
 globeUrl:asset('jupiter.glb'),globeTextureUrl:asset('jupiter-clouds-2k.jpg'),
 opticalBumpTextureUrl:asset('jupiter-optical-bump-2k.jpg'),
 globeNodes:{surface:'Jupiter_Cloud_Deck',clouds:null},
 globeGeometry:{equatorialRadius:1,polarRadius:66854/71492,upAxis:'Y',tiltBaked:false},
 atmosphere:{kind:'hydrogen-helium',hydrogenVolumePercent:89.8,heliumVolumePercent:10.2,
  minorSpecies:['methane','ammonia','hydrogen deuteride','ethane','water'],aerosols:['ammonia ice','water ice','ammonium hydrosulfide'],
  scaleHeightM:27000,temperatureReferences:[{pressurePa:100000,temperatureK:165},{pressurePa:10000,temperatureK:112}],
  soundPropagation:true,cloudLayers:['upper ammonia-ice cloud','ammonium-hydrosulfide layer','deeper water clouds'],
  cloudMapEpoch:'Unknown in supplied texture; not a current satellite map'},
 surface:{solid:false,kind:'no-accessible-solid-surface',materials:[],terrain:null,
  features:['alternating-cloud-belts-and-zones','Great-Red-Spot','small-storm-ovals','polar-cyclones'],
  note:'The rendered ellipsoid represents atmospheric appearance. No rocky floor, regolith or landing collider belongs here.'},
 weather:{mode:'representative-simulation',live:false,referencePressurePa:100000,
  zonalWindReferenceMps:{below30DegLatitude:150,above30DegLatitude:40},
  windDirectionConvention:'Meteorological FROM degrees, north=0 and east=90; east/north travel vector also supplied.',
  phenomena:['zonal-jets','belt-zone-shear','vortices','deep-convective-clouds'],
  precipitationNote:'Deep water/ammonia precipitation is not represented as rain onto a solid surface.',
  greatRedSpot:{presentInSuppliedMap:true,approximateDisplayLatitudeDeg:-22,displayLongitudeDeg:-48,
   coordinatesCalibrated:false,note:'Texture feature only: longitude and epoch are unverified; this is not a current System III storm position.'}},
 rings:{composition:'fine dark dust',reference:'normal optical depth, not visible brightness',
  bands:[{name:'Halo',innerRadiusKm:89400,outerRadiusKm:123000,normalOpticalDepth:3e-6},
   {name:'Main',innerRadiusKm:123000,outerRadiusKm:128940,normalOpticalDepth:5e-6},
   {name:'Amalthea',innerRadiusKm:128940,outerRadiusKm:181350,normalOpticalDepth:1e-7},
   {name:'Thebe',innerRadiusKm:181350,outerRadiusKm:221900,normalOpticalDepth:1e-7}],
  rendering:'Very faint annuli; no Saturn-like bright rings. Forward scattering and halo volume are not solved.'},
 mapSources:[{name:'Hubble OPAL Jupiter map, 19 January 2015',url:'https://esahubble.org/images/heic1522a/',
  observed:'2015-01-19 02:00–12:30 UT',sourceSize:[3600,1598],type:'cylindrical atmospheric image composite',
  role:'Scientific map reference; existing repository retains its credited OPAL map. Does not establish authorship of supplied texture.'},
  {name:'NASA/JPL Juno cylindrical jets',url:'https://www.nasa.gov/missions/juno/nasas-juno-finds-jupiters-winds-penetrate-in-cylindrical-layers/',type:'gravity-inferred wind structure',role:'Reference, not a fetched 3D velocity grid'}],
 sources:[
  {title:'NASA Jupiter fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html',supports:'Radii, rotation, reference gravity, atmospheric composition, pressure-level temperatures and broad wind envelopes'},
  {title:'NASA Jupiter facts',url:'https://science.nasa.gov/jupiter/jupiter-facts/',supports:'Gas giant structure, cloud bands, storms and polar cyclones'},
  {title:'NASA Jovian ring fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupringfact.html',supports:'Ring radial ranges and normal optical depths'},
  {title:'NASA/JPL Jovian jets',url:'https://www.nasa.gov/missions/juno/nasas-juno-finds-jupiters-winds-penetrate-in-cylindrical-layers/',supports:'Deep wind structure and distinction from the visible cloud level'}],
 provenance:{archive:'realistic-jupiter.zip',sourceLicense:'No author or license declaration accompanied upload.',
  processing:'Supplied FBX mesh normalized and flattened to reference polar/equatorial ratio; 4K supplied cloud images resized to 2K. No displacement of a rocky surface.'}
});

/** Smooth visual scenario at 0.1–1 bar. Values are finite and explicitly not forecasts. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=541,pressurePa=100000}={}){
 const t=finite(timeSeconds),lat=clamp(finite(latitudeDeg),-90,90),lon=wrap(finite(longitudeDeg)+180,360)-180;
 const phase=wrap(finite(seed,541)*.61803398875,1)*Math.PI*2,rad=lat*Math.PI/180;
 const pressure=clamp(finite(pressurePa,100000),10000,100000);
 const reference=112+53*Math.log10(pressure/10000);
 const wave=Math.sin(t/18000+rad*13+lon*.016+phase);
 // An envelope and alternating broad jets, not a measured wind-speed map.
 const envelope=Math.abs(lat)<30?150:40;
 let east=envelope*Math.sin(rad*17+.4)*(.80+.08*wave),north=4*Math.cos(rad*11+t/45000);
 // A smooth anticyclonic display vortex where the supplied map shows the GRS.
 const dx=wrap(lon+48+180,360)-180,dy=lat+22;
 const vortex=Math.exp(-((dx/13)**2+(dy/7)**2));
 east+=vortex*(-dy/7)*45;north+=vortex*(dx/13)*45;
 const mag=Math.hypot(east,north),scale=Math.min(1,envelope/Math.max(mag,1e-9));east*=scale;north*=scale;
 const speed=Math.hypot(east,north),direction=wrap(Math.atan2(-east,-north)*180/Math.PI,360);
 return {type:'representative-simulation',live:false,temperatureK:reference+3*wave-2*Math.sin(rad)**2,
  pressurePa:pressure,referencePressurePa:pressure,temperatureMedium:'atmospheric gas at selected pressure level',
  windMps:speed,cloudWindMps:east,windDirectionDeg:direction,windVectorEastNorthMps:{east,north},
  dustOpacity:0,cloudCover:1,precipitation:0,precipitationType:'not-modelled-at-depth',precipitationUnit:'mm/h',
  noSolidSurface:true,latitudeDeg:lat,longitudeDeg:lon,greatRedSpotInfluence:vortex,
  description:'Illustrative Jovian cloud-level jets and vortex; no current observations or surface weather.'};
}

/** Optional slow differential cloud advection in the rotating planet frame.
 * Source UVs remain immutable; this is an illustrative zonal drift, not a forecast.
 * Call after normal planet rotation; do not also apply uniform cloud spin.
 */
export function updateVisual(root,timeSeconds=0){
 const mesh=root?.getObjectByName?.('Jupiter_Cloud_Deck'),uv=mesh?.geometry?.attributes?.uv;
 if(!uv)return false;
 const seconds=finite(timeSeconds),tick=Math.floor(seconds);
 if(mesh.userData.jovianWindTick===tick)return true;
 mesh.userData.jovianWindTick=tick;
 const base=mesh.userData.jovianOriginalUV??=(Float32Array.from(uv.array));
 for(let i=0;i<uv.count;i++){
  const v=base[i*2+1],lat=clamp((v-.5)*180,-90,90),rad=lat*Math.PI/180;
  const envelope=Math.abs(lat)<30?150:40;
  const east=envelope*Math.sin(rad*17+.4)*.8;
  const circumference=2*Math.PI*71492000*Math.max(.12,Math.cos(rad));
  const shift=wrap(seconds*east/circumference,1);
  uv.setXY(i,base[i*2]+shift,v);
 }
 uv.needsUpdate=true;return true;
}
export default profile;
