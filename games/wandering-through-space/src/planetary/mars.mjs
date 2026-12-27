/** Mars-specific facts and a deterministic climate illustration.
 * This is NOT a current forecast or a climate solver. All SI quantities carry units.
 * Sources and distinction between measurements/reconstruction are in RESEARCH.md.
 */
export {loadGaleSurveyTerrain as loadSurveyTerrain} from '../mars-gale-survey-v175.mjs';
const asset = name => new URL('../../assets/planetary/mars/' + name, import.meta.url).href;
export const profile = Object.freeze({
  id: 'mars', name: 'Mars', label: 'Mars', classification: 'terrestrial', hasSolidSurface: true,
  globeUrl: asset('globe.glb'), globeTextureUrl: asset('mars-color-2k.jpg'), terrainUrl: new URL('../../assets/mars-gale-local/manifest.json', import.meta.url).href, retainedReconstructionUrl: asset('landscape.glb'),
  additionalTerrainUrls: { olympusExhibit: asset('olympus-mons.glb'), terrainPatch: asset('surface-terrain.glb') },
  radiusKm: 3389.5, gravityMps2: 3.73,
  meanRadiusKm: 3389.5, gravityMS2: 3.73, solarDayHours: 24.6597,
  axialTiltDeg: 25.19, surfacePressurePa: 636, atmosphereScaleHeightKm: 11,
  atmosphere: { carbonDioxidePercent: 95.1, nitrogenPercent: 2.59, argonPercent: 1.94 },
  palette: { ground: '#87634b', basalt: '#3c3733', dust: '#b68a67', sky: '#a08775', twilightNearSun: '#7c9fbd' },
  weather: { mode: 'illustrative', rain: false, ocean: false, dustDevils: true,
    clearWindMS: [2, 7], stormWindMS: [17, 30], clearPressurePa: [400, 870],
    exampleSite: 'Jezero crater', historicalAirTemperatureC: [-83, -22],
    observationEpoch: 'MEDA sols 43–44, 2021-04-03/04', source: 'https://www.jpl.nasa.gov/news/nasas-first-weather-report-from-jezero-crater-on-mars/' },
  surface: { solid: true, type: 'basaltic regolith', geography: 'Measured MOLA global elevation retained; carrier survey uses registered USGS Gale 2m inner and 12m context source; original artistic patch retained separately',
    measuredMapManifestUrl: new URL('../../assets/mars-global-16ppd/manifest.json', import.meta.url).href,
    liquidWater: false, vegetation: false, surfaceColor: '#87634b' },
  terrain: { name:'Gale Crater representative site (not exact rover landing point)', representation:'measured-registered-crop', measured:true, georeferenced:true, latitudeDeg:-4.600006603033128, longitudeDeg:137.40000945256153, footprintM:[1519,1524], sourceEpoch:'MSL Gale merged v3 historical orbital mosaics', climateScenario:{latitudeDeg:-4.600006603033128,longitudeDeg:137.40000945256153,coordinatesAreIllustrativeOnly:false}, roughness: 0.94, metallic: 0, predominant: ['iron-oxide-bearing dust','basaltic rocks','impact ejecta','aeolian dunes','layered sedimentary outcrops'],
    assets: ['landscape.glb','olympus-mons.glb','surface-terrain.glb'],
    provenance: 'USGS Gale DEM 1m and orthomosaic 0.25m v3, retained local 2m posts and walkable 12m context source (coarser rendered mesh with source seam), representative 4.6°S/137.4°E; relative elevation datum −4497.832m. Credit Timothy Parker/Fred J. Calef III; NASA/JPL-Caltech/USGS Astrogeology/UArizona; 100m-class absolute registration. Grayscale optical texture; not exact rover landing location. Earlier artistic meshes remain separate.' },
  mapSources: [
    { title: 'MOLA global shaded relief, 463 m/pixel', url: 'https://astrogeology.usgs.gov/search/map/mars_mgs_mola_global_shaded_relief_463m', kind: 'measured elevation / shaded relief', usedAs: 'global reference; local carrier survey uses USGS Gale DEM/orthomosaic' },
    { title: 'Viking colorized global mosaic, 232 m/pixel', url: 'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m', kind: 'controlled image mosaic', usedAs: 'reference; uploaded globe texture has unverified provenance' }
  ],
  sources: ['https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html','https://science.nasa.gov/mars/facts/','https://science.nasa.gov/solar-system/planets/mars/what-does-a-sunrise-sunset-look-like-on-mars/']
});
export const marsProfile = profile;

/** Smooth periodic, bounded values for visual simulation only. No random jumps. */
export function sampleMarsWeather(seconds, { solHours = null, season = 'summer', storm = 0, latitudeDeg = 18.4 } = {}) {
  const time = Number.isFinite(seconds) ? seconds : 0;
  const hour = solHours == null ? ((time / 3600) % marsProfile.solarDayHours + marsProfile.solarDayHours) % marsProfile.solarDayHours : solHours;
  const phase = hour / marsProfile.solarDayHours * Math.PI * 2;
  const strength = Math.max(0, Math.min(1, storm));
  const dayHeat = (1 + Math.cos(phase - Math.PI * 1.15)) / 2;
  const gust = .5 + .5 * Math.sin(time * .071) * Math.cos(time * .019);
  const clearWind = season === 'fall' ? 5 + 5 * gust : 2 + 5 * gust;
  const windMS = clearWind * (1 - strength) + (17 + 13 * gust) * strength;
  const latCool = Math.min(90, Math.abs(latitudeDeg)) / 90 * 30;
  const temperatureC = -83 + 61 * dayHeat - latCool;
  const pressurePa = 636 * (1 + .12 * Math.sin(phase));
  return { mode: 'illustrative', solarHour: hour, windMS, windHeadingRad: .45 + .25 * Math.sin(time / 96), temperatureC, pressurePa,
    dustOpacity: .015 + .29 * strength, visibilityMeters: 16000 * (1 - strength) + 500 * strength,
    precipitation: 'none', stormsAreScripted: true };
}

/** Light dust only when an atmosphere and surface are active. Uses one Points draw call. */
export function createMarsDust(THREE, { count = 180, radius = 85, height = 10, seed = 237 } = {}) {
  const group = new THREE.Group(); group.name = 'Mars airborne dust';
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
  const n = Math.max(0, Math.min(500, Math.floor(count)));
  const positions = new Float32Array(n * 3);
  for(let i=0;i<n;i++){positions[i*3]=(random()-.5)*radius*2;positions[i*3+1]=.15+random()*height;positions[i*3+2]=(random()-.5)*radius*2;}
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const material = new THREE.PointsMaterial({color:0xb68a67,size:.07,transparent:true,opacity:.13,depthWrite:false,sizeAttenuation:true});
  const points = new THREE.Points(geometry,material); points.frustumCulled=false; group.add(points);
  return { group,
    update(dt, weather, observer) {
      const d = Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
      if(observer) group.position.set(observer.x,0,observer.z);
      const speed = weather.windMS * .6;
      const dx = Math.cos(weather.windHeadingRad)*speed*d, dz = Math.sin(weather.windHeadingRad)*speed*d;
      for(let i=0;i<n;i++){
        const j=i*3; positions[j]+=dx; positions[j+2]+=dz;
        if(positions[j]>radius)positions[j]-=radius*2;if(positions[j]<-radius)positions[j]+=radius*2;
        if(positions[j+2]>radius)positions[j+2]-=radius*2;if(positions[j+2]<-radius)positions[j+2]+=radius*2;
      }
      geometry.attributes.position.needsUpdate=true;
      material.opacity = Math.max(0,Math.min(.28,weather.dustOpacity));
    },
    dispose(){ geometry.dispose(); material.dispose(); group.removeFromParent(); }
  };
}
/** Common planet contract; explicitly an illustrative local cycle, never live weather. */
export function sampleWeather({ timeSeconds = 0, latitudeDeg = 0, longitudeDeg = 0, seed = 237, storm = 0, season = 'summer' } = {}) {
  timeSeconds=Number.isFinite(timeSeconds)?timeSeconds:0;latitudeDeg=Number.isFinite(latitudeDeg)?Math.max(-90,Math.min(90,latitudeDeg)):0;longitudeDeg=Number.isFinite(longitudeDeg)?longitudeDeg:0;storm=Number.isFinite(storm)?Math.max(0,Math.min(1,storm)):0;
  const solarHours = ((timeSeconds / 3600 + longitudeDeg / 360 * profile.solarDayHours) % profile.solarDayHours + profile.solarDayHours) % profile.solarDayHours;
  const w = sampleMarsWeather(timeSeconds, { solHours: solarHours, latitudeDeg, storm, season });
  return { type: 'representative-simulation', live:false, temperatureK: w.temperatureC + 273.15,
    pressurePa: w.pressurePa, windMps: w.windMS, windDirectionDeg: ((w.windHeadingRad * 180 / Math.PI) % 360 + 360) % 360,
    dustOpacity: w.dustOpacity, cloudCover: .04, precipitation: 'none',
    visibilityMeters: w.visibilityMeters, solarHour: solarHours, seed,
    description: storm > .2 ? 'Illustrative Martian dust event' : 'Illustrative dry Martian surface weather',
    observationReference: 'MEDA historical Jezero sols 43–44 (2021); not current measurements' };
}
export default profile;

