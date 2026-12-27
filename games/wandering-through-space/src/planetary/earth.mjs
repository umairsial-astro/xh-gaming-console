/** Earth asset and climate configuration. Supplied globe; measured Ruby Beach local survey; illustrative weather, not a forecast. */
export {loadRubySurveyTerrain as loadSurveyTerrain} from "../earth-ruby-survey-v169.mjs";
const asset = name => new URL(`../../assets/planetary/earth/${name}`, import.meta.url).href;
const TAU = Math.PI * 2;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const finite = (n, fallback = 0) => Number.isFinite(Number(n)) ? Number(n) : fallback;
const wrap = (n, range) => ((n % range) + range) % range;

export const profile = Object.freeze({
  id: 'earth', name: 'Earth', type: 'terrestrial', landable: true,
  radiusKm: 6371, equatorialRadiusKm: 6378.137, polarRadiusKm: 6356.752,
  gravityMps2: 9.80665, axialTiltDeg: 23.44, rotationPeriodHours: 23.9345,
  orbitalPeriodDays: 365.256,
  globeUrl: asset('earth.glb'),
  terrainUrl: asset('ruby-beach/earth-ruby-beach.glb'),
  terrainManifestUrl: asset('ruby-beach/manifest.json'),
  retainedReconstructionUrl: asset('terrain.glb'),
  terrainFootprintM: [320, 320],
  globeTextureUrl: asset('earth-color.jpg'),
  cloudTextureUrl: asset('earth-clouds.png'),
  roughnessTextureUrl: asset('earth-roughness.png'),
  reliefTextureUrl: asset('earth-relative-relief.jpg'),
  mapSamplesUrl: asset('earth-map-samples.json'),
  globeNodes: { surface: 'Earth_Surface', clouds: 'Earth_Clouds' },
  globeGeometry: { equatorialRadius: 1, polarRadius: 6356.752 / 6378.137, upAxis: 'Y', tiltBaked: false },
  atmosphere: {
    kind: 'nitrogen-oxygen', pressurePa: 101325, scaleHeightM: 8434,
    composition: [{ species: 'N2', fraction: .78 }, { species: 'O2', fraction: .21 }, { species: 'Ar/CO2/others', fraction: .01 }],
    scatteringColor: [0.35, 0.58, 1], rayleigh: true,
    cloudLayers: [{ node: 'Earth_Clouds', nominalAltitudeKm: 10.2, material: 'water-droplets/ice', mapEpoch: 'unspecified supplied composite' }],
    soundPropagation: true
  },
  surface: {
    kind: 'rock-ocean-ice-biosphere', oceanFraction: .71,
    materials: ['liquid-water', 'silicate-rock', 'soil', 'sand', 'water-ice', 'vegetation'],
    features: ['continental-coastlines', 'ocean-basins', 'mountain-belts', 'deserts', 'forests', 'polar-ice'],
    palette: { ocean: '#061625', vegetation: '#365232', desert: '#ae9670', snow: '#e4edf0' },
    geography: 'Supplied equirectangular optical map; continents and oceans preserved.',
    elevation: 'Supplied global relative-relief JPEG remains uncalibrated, never metres. A separate measured local USGS 3DEP survey is available.',
    localTerrain: 'Measured 320 × 320 m Ruby Beach coastal patch, WGS84 UTM10N, USGS 3DEP bare-earth heights and registered USDA NAIP 2017-08-26 aerial colour. No bathymetry, live imagery or reconstructed 3D vegetation claimed. The prior illustrative terrain remains retained as a separate non-default asset.'
  },
  terrain: {
    name: 'Ruby Beach, Olympic National Park, Washington', units: 'meters', upAxis: 'Y', footprintM: [320, 320],
    representation: 'measured-registered-crop', measured: true, georeferenced: true,
    latitudeDeg: 47.7094139527276, longitudeDeg: -124.41553303528,
    safeStart: [-50, 0, 0], sourceEpoch: 'USDA NAIP 2017-08-26; USGS 3DEP LiDAR 2017–2019 archive',
    predominant: ['measured bare-earth sand and coastal bluff; photographed vegetation and surf are aerial texture only'],
    source: 'USGS 3DEP WA Olympic Peninsula LiDAR 2017 B17 raster 40916 + USDA NAIP raster 207897, exact UTM10N crop. Source manifest records acquisition, CRS, NAVD88 datum and exact export URLs.',
    roughness: .92, metallic: 0, groundNodes: ['EARTH_RUBY_BEACH_MEASURED_320M'], nonGroundNodes: [],
    collision: 'Validated exact displayed source triangle grid with conservative dry-land guard interpreted from historical optical imagery. Outside crop and wet/sea areas are blocked; no measured bathymetry.',
    climateScenario: {latitudeDeg: 47.7094139527276, longitudeDeg: -124.41553303528, coordinatesAreIllustrativeOnly: false, note:'Measured terrain location selects a representative coastal game weather scenario, not actual weather.'},
    weatherEffects: { illumination: 'Game solar phase and cloud attenuation; no embedded lights or current weather.', cloudShadow: {enabled:true,lowCloudOpacityMax:.42}, rain: {uses:'sampleWeather precipitation in mm/h'} },
    limits: ['Only this measured 320 m crop is available.', 'No surveyed 3D canopy, cars, buildings or bathymetry; aerial texture is historical and ground view is 1 m imagery.', 'Conservative dry-ground guard is a gameplay restriction, not a measured tide or scientific shoreline.']
  },
  weather: {
    mode: 'representative-simulation', live: false,
    phenomena: ['water-clouds', 'rain', 'snow', 'latitude-dependent-winds', 'diurnal-temperature-cycle'],
    windDirectionConvention: 'Meteorological degrees from true north: 90 means wind from the east.',
    cloudMotion: 'Illustrative drift of a supplied composite, not a current satellite animation.',
    limitation: 'This compact climate-like model is not a numerical weather forecast. Latitude, longitude and time drive repeatable visual variation.'
  },
  mapReferences: [
    { name: 'NASA Blue Marble Next Generation', url: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/', role: 'Reference for global optical maps and monthly 2004 composites; does not establish authorship of the uploaded map.' },
    { name: 'USGS SRTM', url: 'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-digital-elevation-shuttle-radar-topography-mission-srtm', role: 'Calibrated SRTM catalogue reference; local measured crop instead uses USGS 3DEP.' }
  ],
  sources: [
    { title: 'USGS 3DEP 1 meter DEM', url: 'https://data.usgs.gov/datacatalog/data/USGS%3A77ae0551-c61e-4979-aedd-d797abdcde0e', supports: 'Actual measured Ruby Beach terrain source, public domain' },
    { title: 'USDA NAIP via USGS', url: 'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-aerial-photography-national-agriculture-imagery-program-naip', supports: 'Actual historical orthorectified aerial colour, public domain' },
    { title: 'NASA Earth facts', url: 'https://science.nasa.gov/earth/facts/', supports: 'Surface water, atmospheric composition and physical appearance' },
    { title: 'NASA Earth fact sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html', supports: 'Radii, obliquity, rotation and standard gravity' },
    { title: 'NOAA global atmospheric circulation', url: 'https://www.noaa.gov/jetstream/global/global-atmospheric-circulations', supports: 'Three circulation cells and broad wind belts' },
    { title: 'NOAA trade winds', url: 'https://oceanservice.noaa.gov/facts/tradewinds.html', supports: 'East-to-west tropical trade winds' },
    { title: 'NASA cloudy Earth', url: 'https://science.nasa.gov/earth/earth-observatory/cloudy-earth-85843/', supports: 'Spatial cloud patterns, ocean cloud cover and midlatitude frontal systems' },
    { title: 'NPS rocky coast landforms', url: 'https://www.nps.gov/articles/rocky-coast-landforms.htm', supports: 'Rocky headlands, cliffs and protected pocket beaches as terrain references' },
    { title: 'NPS Olympic coastal forest', url: 'https://www.nps.gov/olym/learn/nature/coastal-forest.htm', supports: 'Coastal conifers, ferns, wind-shaped crowns and driftwood as biome references' }
  ],
  provenance: { archive: 'earth-8k.zip', license: 'No license or author declaration accompanied this user-supplied archive. NASA/NOAA references support facts, not attribution of the uploaded texture.', processing: 'Blender 4.3.2: original Earth mesh retained; original high-density atmosphere and Moon excluded; texture downsampling and dielectric PBR conversion.' }
});

/**
 * Repeatable, location-aware illustrative weather. Wind is a schematic circulation,
 * with local waves, not a claim about actual conditions at this longitude/date.
 * All numeric outputs are finite for untrusted or omitted input values.
 */
export function sampleWeather({timeSeconds = 0, latitudeDeg = 0, longitudeDeg = 0, seed = 713, altitudeM = 0, ocean = false} = {}) {
  const seconds = finite(timeSeconds);
  const latDeg = clamp(finite(latitudeDeg), -90, 90);
  const lat = latDeg * Math.PI / 180;
  const lonDeg = wrap(finite(longitudeDeg) + 180, 360) - 180;
  const seedPhase = wrap(finite(seed, 713) * .61803398875, 1) * TAU;
  const dayPhase = wrap(seconds / 86400 + lonDeg / 360, 1) * TAU;
  const season = Math.sin(seconds / (365.242 * 86400) * TAU - Math.PI / 2);
  const synoptic = Math.sin(seconds / (5.2 * 86400) * TAU + lonDeg * .044 + seedPhase);
  const wave = Math.sin(seconds / (2.8 * 86400) * TAU - lonDeg * .022 + lat * 3 + seedPhase);
  const absoluteLat = Math.abs(latDeg);
  const altitude = clamp(finite(altitudeM), -450, 20000);
  const humidityBand = .25 + .32 * Math.exp(-Math.pow(absoluteLat / 17, 2)) + .32 * Math.exp(-Math.pow((absoluteLat - 52) / 15, 2));
  const cloudCover = clamp(humidityBand + .18 * synoptic + .08 * wave + (ocean ? .12 : 0), .02, .99);
  const temperatureK = clamp(302 - 55 * Math.sin(Math.abs(lat)) ** 1.2 + 12 * Math.sin(lat) * season + (ocean ? 2 : 5) * Math.cos(dayPhase - Math.PI) - .0065 * altitude + 2 * synoptic, 180, 330);
  const pressurePa = (101325 - 1400 * synoptic - 500 * cloudCover) * Math.exp(-altitude / 8434);
  const hemisphere = latDeg >= 0 ? 1 : -1;
  const windFrom = absoluteLat < 30 ? (hemisphere > 0 ? 45 : 135) : absoluteLat < 60 ? (hemisphere > 0 ? 225 : 315) : (hemisphere > 0 ? 45 : 135);
  const windDirectionDeg = wrap(windFrom + 22 * wave, 360);
  const windMps = clamp(2.5 + (absoluteLat > 30 && absoluteLat < 65 ? 4 : 1.8) + 3.2 * (.5 + .5 * synoptic) + Math.min(altitude / 1300, 9), .2, 28);
  const precipitation = cloudCover > .69 ? Math.max(0, (cloudCover - .69) * 12 * (.5 + .5 * wave)) : 0;
  const angle = windDirectionDeg * Math.PI / 180;
  return {
    temperatureK, pressurePa, windMps, windDirectionDeg,
    windVectorEastNorthMps: { east: -Math.sin(angle) * windMps, north: -Math.cos(angle) * windMps },
    dustOpacity: 0, cloudCover, precipitation,
    precipitationUnit: 'mm/h', precipitationType: precipitation > .02 ? temperatureK < 273.15 ? 'snow' : 'rain' : 'none',
    type: 'representative-simulation', live: false,
    relativeHumidity: clamp(.30 + .64 * cloudCover + (ocean ? .08 : 0), .1, .99),
    visibilityKm: clamp(45 * (1 - .65 * cloudCover) / (1 + precipitation), 2, 50),
    latitudeDeg: latDeg, longitudeDeg: lonDeg, altitudeM: altitude,
    note: 'Visual climate scenario; no current meteorological observations are used.'
  };
}

/** Equirectangular optical/relief sampling; values are not geodetic elevations. */
export function sampleMap(grid, latitudeDeg, longitudeDeg) {
  if (!grid || grid.width !== 128 || grid.height !== 64 || !Array.isArray(grid.relief) || !Array.isArray(grid.rgb) || !Array.isArray(grid.oceanReflectance)) return null;
  const x = Math.floor(wrap(finite(longitudeDeg) + 180, 360) / 360 * grid.width);
  const y = Math.min(grid.height - 1, Math.floor((90 - clamp(finite(latitudeDeg), -90, 90)) / 180 * grid.height));
  const i = y * grid.width + x;
  return { relativeRelief: grid.relief[i] / 255, oceanReflectance: grid.oceanReflectance[i] / 255, rgb: grid.rgb.slice(i * 3, i * 3 + 3), units: 'relative only' };
}

/** Representative temperate scenario at registered Ruby Beach; not real/current weather. */
export function sampleTerrainWeather(options = {}) {
  const scenario = profile.terrain.climateScenario;
  const weather = sampleWeather({
    latitudeDeg: scenario.latitudeDeg, longitudeDeg: scenario.longitudeDeg,
    ...options
  });
  // Maritime moderation for this illustrative mild coastal biome. These tuning
  // values are not a climatological station record or a measured temperature.
  const time = finite(options.timeSeconds);
  const season = Math.sin(TAU * time / (365.242 * 86400) - Math.PI / 2);
  const longitude=finite(options.longitudeDeg,scenario.longitudeDeg);
  const diurnal = Math.cos(TAU * (time / 86400 + longitude/360) - Math.PI);
  const synoptic = Math.sin(TAU * time / (5.2 * 86400) + 1.73);
  const temperatureK = 283.5 + 4.7 * season + 1.1 * diurnal + 1.4 * synoptic;
  return { ...weather, temperatureK,
    precipitationType: weather.precipitation > .02 ? 'rain' : 'none',
    scenarioOnly: true, locationRegistered: true,
    note: 'Representative temperate coastal weather at registered Ruby Beach. No dated observations or current forecast.' };
}

export default profile;
