/** Saturn reference atmosphere. Clouds and rings are not solid landing terrain.
 * Weather fields are bounded visual scenarios, never current observations.
 */
const asset=name=>new URL('../../assets/planetary/saturn/'+name,import.meta.url).href;
const finite=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=(x,m)=>((x%m)+m)%m;
export const profile=Object.freeze({
 id:'saturn',name:'Saturn',classification:'gas-giant',landable:false,hasSolidSurface:false,opaqueCloudBase:true,
 radiusKm:58232,equatorialRadiusKm:60268,polarRadiusKm:54364,gravityMps2:11.19,
 gravityReference:'Mean gravitational acceleration at the 1-bar reference level; not a solid surface.',
 effectiveEquatorialAccelerationMps2:8.96,axialTiltDeg:26.73,rotationPeriodHours:10.656,orbitalPeriodDays:10755.699,
 globeUrl:asset('saturn.glb'),globeTextureUrl:asset('saturn-clouds-2k.jpg'),ringTextureUrl:asset('saturn-rings-cassini-pia11142-radial.png'),retainedRingReconstructionUrl:asset('saturn-rings-radial-2k.png'),historicalPortraitUrl:asset('cassini-pia06193-portrait.webp'),
 globeNodes:{surface:'Saturn_Cloud_Deck',clouds:'Saturn_Polar_Atmosphere',rings:'Saturn_Rings'},
 globeGeometry:{equatorialRadius:1,polarRadius:54364/60268,upAxis:'Y',tiltBaked:false},
 atmosphere:{kind:'hydrogen-helium',hydrogenVolumePercent:96.3,heliumVolumePercent:3.25,compositionUncertaintyPercent:2.4,
  minorSpecies:['methane','ammonia','ethane','hydrogen deuteride','phosphine'],aerosols:['ammonia ice','water ice','ammonium hydrosulfide'],
  scaleHeightM:59500,temperatureReferences:[{pressurePa:100000,temperatureK:134},{pressurePa:10000,temperatureK:84}],
  soundPropagation:true,cloudLayers:['upper ammonia-ice cloud','ammonium-hydrosulfide layer','deep water clouds'],
  cloudMapEpoch:'Unverified supplied texture; not a current satellite map'},
 surface:{solid:false,kind:'no-accessible-solid-surface',materials:[],terrain:null,
  features:['pale-zonal-cloud-bands','equatorial-jets','north-polar-hexagonal-wave','polar-vortices','episodic-convective-storms'],
  note:'The opaque oblate globe depicts atmospheric appearance. No terrain mesh or landing collider is appropriate.'},
 weather:{mode:'representative-simulation',live:false,referencePressurePa:100000,
  zonalWindReferenceMps:{below30DegLatitude:400,above30DegLatitude:150},
  publishedEquatorialMaximumMps:500,
  windReferenceNote:'The detailed NASA fact sheet gives broad 400/150 m/s envelopes; NASA overview reports equatorial winds reaching 500 m/s. This illustrative scenario stays within the former bounds.',
  windDirectionConvention:'Meteorological FROM degrees, north=0 east=90; east/north travel vector supplied separately.',
  phenomena:['zonal-jets','band-shear','north-polar-hexagonal-jet','polar-vortices','episodic-storms'],
  polarJet:{latitudeDeg:78,illustrative:true,longitudeRegistered:false,epochRegistered:false,node:'Saturn_Polar_Atmosphere'},
  precipitationNote:'Deep atmospheric condensates are not rain onto a solid surface.'},
 rings:{composition:['water ice','rock','dust contaminants'],plane:'equatorial',emissive:false,
  radialReference:'NASA PDS Ring-Moon Systems Node; radii measured from planetary center.',
  bands:[{name:'D',innerRadiusKm:66900,outerRadiusKm:74491},{name:'C',innerRadiusKm:74491,outerRadiusKm:91975},
   {name:'B',innerRadiusKm:91975,outerRadiusKm:117570},{name:'Cassini Division',innerRadiusKm:117570,outerRadiusKm:122050},
   {name:'A',innerRadiusKm:122050,outerRadiusKm:136770},{name:'F',innerRadiusKm:139826,outerRadiusKm:140612}],
  gaps:[{name:'Encke',innerRadiusKm:133423,outerRadiusKm:133745},{name:'Keeler',innerRadiusKm:136487,outerRadiusKm:136522}],
  historicalRadialSource:'PIA11142',rendering:'Thin annuli use Cassini PIA11142 historical RGB radial profile (approximate radius alignment) with representative PDS opacity. Not a calibrated albedo/optical depth map, current view or particle trajectory. Source does not cover D/G/E; F core is illustrative, and changing strands/scattering are not solved.',
  faintOuterRings:{includedInMainMesh:false,names:['G','E','Phoebe'],reason:'Their low optical depths and extended 3D geometry require a separate scattering model; they are not bright solid annuli.'}},
 moons:{manifestUrl:asset('moons.json'),optional:true,defaultEnabled:false,
  names:['Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus','Hyperion','Phoebe','Janus','Epimetheus','Prometheus','Pandora','Atlas','Pan','Helene','Telesto','Calypso','Daphnis','Methone'],
  note:'20 supplied named assets, not the total known moon count. Each is independently normalized; no observed orbit phase or current ephemeris is claimed.'},
 mapSources:[
  {name:'Supplied Saturn cloud appearance',file:'saturn-clouds-2k.jpg',source:'saturn-20-major-moons-8k.zip/textures/8k_saturn..jpg',sourceSize:[4096,2048],outputSize:[2048,1024],type:'unregistered cylindrical appearance texture',observed:null},
  {name:'NASA Cassini polar hexagon reference',url:'https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/',type:'polar atmospheric imagery',role:'Scientific feature reference; exported wave is an illustrative reconstruction, not a georeferenced map'},
  {name:'Cassini PIA11142 historical illuminated ring mosaic',url:'https://science.nasa.gov/photojournal/a-full-sweep-of-saturns-rings/',type:'Observed natural-color RGB source, 26 November 2008',role:'Approximate radial source appearance; PDS band opacity representative, not observed current ring brightness'},
  {name:'Cassini PIA06193 fixed historical portrait',url:'https://science.nasa.gov/photojournal/the-greatest-saturn-portrait-yet/',type:'6 October 2004 natural-color mosaic',role:'Separate fixed viewing direction; no full-sphere cloud texture inferred'},
  {name:'NASA PDS ring radial reference',url:'https://pds-rings.seti.org/saturn/saturn_tables.html',type:'radial bounds and optical-depth tables',role:'Ring geometry and plausible opacity; not an observed complete radial brightness map'}],
 sources:[
  {title:'NASA Saturn fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html',supports:'Radii, gravity conventions, rotation, tilt, composition, pressure-level temperatures and broad wind envelopes'},
  {title:'NASA Saturn facts',url:'https://science.nasa.gov/saturn/facts/',supports:'No true landing surface, cloud-band appearance, equatorial wind maximum and polar wave'},
  {title:'NASA PDS ring reference',url:'https://pds-rings.seti.org/saturn/saturn_tables.html',supports:'Ring boundaries, gaps and optical-depth ranges'},
  {title:'NASA Saturnian satellite fact sheet',url:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',supports:'Named moons and reference semiaxes'},
  {title:'NASA Cassini hexagon in motion',url:'https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/',supports:'North polar atmospheric jet morphology'}],
 provenance:{archive:'saturn-20-major-moons-8k.zip',sourceLicense:'No author/license declaration was present in the supplied archive.',
  processing:'Original sphere and named moon meshes retained. Cloud map bound and downsized to 2K. All source view/axial/orbit transforms and emissive point rings removed. Main rings rebuilt to published radial boundaries.'}
});

/** Finite reference weather at 0.1–1 bar, with illustrative zonal jets. */
export function sampleWeather({timeSeconds=0,latitudeDeg=0,longitudeDeg=0,seed=617,pressurePa=100000}={}){
 const t=finite(timeSeconds),lat=clamp(finite(latitudeDeg),-90,90),lon=wrap(finite(longitudeDeg)+180,360)-180;
 const rad=lat*Math.PI/180,phase=wrap(finite(seed,617)*.61803398875,1)*Math.PI*2;
 const pressure=clamp(finite(pressurePa,100000),10000,100000),reference=84+50*Math.log10(pressure/10000);
 const wave=Math.sin(rad*9+lon*.017+t/24000+phase),envelope=Math.abs(lat)<30?400:150;
 const equator=340*Math.exp(-((lat/18)**2)),bands=95*Math.sin(rad*15)*Math.min(1,Math.abs(lat)/25);
 let east=equator+bands*(.85+.1*wave),north=5*Math.sin(rad*12+t/38000+phase)*Math.cos(rad);
 const polar=Math.exp(-(((lat-78)/2.8)**2));
 east+=polar*70;north+=polar*7*Math.sin(lon*Math.PI/30);
 const mag=Math.hypot(east,north),scale=Math.min(1,envelope/Math.max(1e-9,mag));east*=scale;north*=scale;
 return {type:'representative-simulation',live:false,temperatureK:reference+2.5*wave-3*Math.sin(rad)**2,
  pressurePa:pressure,referencePressurePa:pressure,temperatureMedium:'atmospheric gas at the selected pressure level',
  windMps:Math.hypot(east,north),cloudWindMps:east,windDirectionDeg:wrap(Math.atan2(-east,-north)*180/Math.PI,360),windVectorEastNorthMps:{east,north},
  dustOpacity:0,cloudCover:1,precipitation:0,precipitationType:'not-modelled-at-depth',precipitationUnit:'mm/h',noSolidSurface:true,
  latitudeDeg:lat,longitudeDeg:lon,polarJetInfluence:polar,
  description:'Illustrative Saturnian cloud-level jets at a stated pressure; no forecast, observed orbit state, or surface weather.'};
}

/** Subtle zonal drift in the rotating frame. Main opaque deck always stays visible. */
export function updateVisual(root,timeSeconds=0){
 const mesh=root?.getObjectByName?.('Saturn_Cloud_Deck'),uv=mesh?.geometry?.attributes?.uv;
 if(!uv)return false;
 const seconds=finite(timeSeconds),tick=Math.floor(seconds);
 if(mesh.userData.saturnWindTick===tick)return true;
 mesh.userData.saturnWindTick=tick;const base=mesh.userData.saturnOriginalUV??=(Float32Array.from(uv.array));
 for(let i=0;i<uv.count;i++){
  const v=base[i*2+1],lat=clamp(90-v*180,-90,90),rad=lat*Math.PI/180;
  const east=340*Math.exp(-((lat/18)**2))+80*Math.sin(rad*15)*Math.min(1,Math.abs(lat)/25);
  const circ=2*Math.PI*60268000*Math.max(.12,Math.cos(rad));
  uv.setXY(i,base[i*2]+wrap(seconds*east/circ,1),v);
 }
 uv.needsUpdate=true;return true;
}
export default profile;
