# Earth: supplied globe, referenced environment

## What is included

`earth.glb` retains the uploaded Earth's globe mesh and its correctly separate cloud mesh, normalized to an equatorial radius of one. glTF exports with Y up; axial tilt is not baked. The surface is an oblate spheroid using NASA's equatorial and polar radii. The source Moon and two unnecessarily dense atmosphere meshes are excluded. The model contains 9,804 vertices and 19,600 triangles in two meshes, with embedded 2K optical/cloud maps and a dielectric roughness map. `earth.blend` is the optimized editable source. There is no audio.

The runtime profile lives at `src/planetary/earth.mjs`. `sampleWeather` supplies repeatable location/time-dependent **representative** climate conditions for visual effects: tropical easterlies, midlatitude westerlies, polar easterlies, clouds, rain/snow, diurnal temperature changes and altitude pressure falloff. Its wind direction follows the meteorological **from** convention. The east/north vector is already converted to motion direction. The precipitation number uses millimeters per hour.

These are illustrative values. No current weather API, live satellite animation or forecasting model is connected. Do not relabel them as measured or live.

## Geography and map limitations

The supplied diffuse map is an equirectangular global image; major continents, islands, oceans and ice are preserved. `earth-map-samples.json` makes a compact 128 by 64 optical/relative-relief grid available to the runtime. Its upper-left corner is longitude −180°, latitude +90°. Longitude wraps; latitude clamps. `sampleMap` returns relative relief and color, never meters.

The uploaded displacement JPEG does not identify an elevation datum or height transfer function. It is kept as relative relief only and is not used to invent a calibrated Earth DEM. Exact local geography still requires real regional DEM tiles. NASA Blue Marble and USGS SRTM are recorded as references and suitable data sources; they are not misrepresented as newly downloaded datasets in this pack.

The separate cloud composite has no acquisition date in the archive. Any animated drift is a visualization; a single rigid shell cannot reproduce individual weather systems or full atmospheric circulation.

## Registered local survey (Ruby Beach)

The current optional local survey uses [ruby-beach/earth-ruby-beach.glb](ruby-beach/earth-ruby-beach.glb), a **measured 320 × 320 m** Ruby Beach, Washington bare-earth crop. USGS 3DEP LiDAR raster 40916, dated 2017–2019 catalog range, provides NAVD88 elevations with 1 m requested posting; USDA NAIP raster 207897 supplies orthorectified 1 m historical aerial colour dated 2017-08-26. Native gameplay mesh spacing is 4 m and physical collision uses precisely its verified triangles. No datum recentering; actual registered initial location and in-game coordinates are recorded, with explicit water and out-of-crop guards. Actual source credits, source URLs/hashes, data quality and limitations: [manifest](ruby-beach/manifest.json) and [credits](ruby-beach/CREDITS.md).

This is a measured terrain base, **not** a complete surveyed photorealistic scene. Trees, cars, surf and above-ground objects exist only in historical orthophoto imagery, not measured 3D geometry. Near ground 1 m imagery is visibly low resolution. No bathymetry, current tide or live weather. The prior illustrative biome is retained independently, but not loaded as a fallback when the measured source is missing.

## Retained original coastal reconstruction (not the default survey)

`terrain.glb` adds an original **320 × 320 m** temperate coastal reconstruction. Its Y-up coordinates use meters. It contains rolling soil/rock hills, two low rocky headlands around a sand cove, a shallow creek, shoreline water, wave foam, 20 branched conifers, 48 weathered rocks, grasses, fern understory and driftwood. The geometry and its microdetail textures are original procedural work. The file is approximately **1.25 MB**, with **36,589 triangles including all placed instances**. Repeated trees and rock variants share meshes; grass and ferns are batched.

`terrain.blend` is the editable source; `build_terrain.py` recreates it without external assets. Run:

```bash
blender --background --factory-startup --disable-autoexec --python build_terrain.py -- --output .
```

The `--preview <path.png>` option renders an inspection view. Cameras and lights are added after export, so they do not enter the game asset. `terrain-manifest.json` records counts, materials, seed, data status, collision semantics and behavior metadata.

This is a biome reconstruction, **not a surveyed real place**. No latitude/longitude is assigned to its ground. A search of the existing repository found measured Mars/Moon data but no calibrated Earth DEM. The USGS 3DEP service was checked as a potential small regional DEM source; its metadata download returned HTTP 502. No missing measurements were invented. NPS [rocky-coast landforms](https://www.nps.gov/articles/rocky-coast-landforms.htm) and [coastal forest](https://www.nps.gov/olym/learn/nature/coastal-forest.htm) references support the combination of headlands, protected beaches, wind-shaped conifers, ferns and driftwood. The individual plants and rock shapes are reconstructed, not species/field surveys.

### Collision and weather hooks

- `Terrain_Ground`, rocks and driftwood provide visible collision triangles. Ground ends at the shoreline. The offshore seabed is decorative, so excluding it prevents the sea from becoming a walking floor.
- `Water_Surface`, `Water_Stream`, `Seabed_Decorative`, foam and all foliage have `extras.collision=false`. Tree trunks also have `collision=false` for ground sampling and provide `obstacleRadiusM` separately; a native heightfield alone is not a trunk-cylinder obstacle system.
- The named `Survey_Start` empty sits in a gentle natural clearing. Before any runtime recentering, its glTF position is approximately `[-5, 3.8052, 0]`.
- `sampleTerrainWeather()` is available for a representative temperate scenario. Its scenario latitude is an input to the climate illustration, not a georeference for the terrain. Existing `sampleWeather()` remains unchanged for global callers.
- Profile/manifest metadata describes sunlight ownership, cloud attenuation, rain wetting, rain drift, bounded plant sway and water ripples. The asset contains the static initial geometry; those animated weather effects remain the runtime's responsibility. No emissive terrain, embedded lights or baked fictional storm is supplied.

## Primary scientific references, checked 2026-12-27

- [NASA Earth fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html): equatorial radius 6,378.137 km; polar radius 6,356.752 km; mean radius 6,371 km; obliquity 23.44°; sidereal rotation 23.9345 h. The standard gravity constant is 9.80665 m/s².
- [NASA Earth facts](https://science.nasa.gov/earth/facts/): ocean fraction approximately 71%; near-surface atmospheric composition approximately 78% nitrogen, 21% oxygen and 1% other gases.
- [NOAA global atmospheric circulations](https://www.noaa.gov/jetstream/global/global-atmospheric-circulations): Hadley, Ferrel and polar circulation cells; broad pressure and wind belts. Actual local weather varies with geography and atmospheric evolution.
- [NOAA trade winds](https://oceanservice.noaa.gov/facts/tradewinds.html): tropical prevailing winds generally move east to west and toward the equatorial belt.
- [NASA Cloudy Earth](https://science.nasa.gov/earth/earth-observatory/cloudy-earth-85843/): satellite-derived cloud distribution, ocean cloudiness and midlatitude frontal patterns.
- [NASA Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/): monthly optical composites from 2004, useful as a reference for seasonal global appearance. Referencing this source does not prove that the uploaded image came from it.
- [USGS SRTM archive](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-digital-elevation-shuttle-radar-topography-mission-srtm): elevation tiles have a defined vertical datum (EGM96), meter units and geographic coordinates. This is the standard required before calling local terrain measured.

## Source attribution and rebuild

Input: the user's `earth-8k.zip`, including `source/Theia prime 1d.blend` and its texture folder. No license, author name or acquisition timestamp accompanied the archive. Preserve that provenance. Scientific references above support the environment facts, not ownership or authorship of the supplied image/model.

1. Extract the supplied archive to an isolated directory; do not execute scripts inside it.
2. Run `python3 prepare_textures.py --source <extracted>/textures --output <derived>`. Pillow and NumPy are needed.
3. Run `blender --background --factory-startup --disable-autoexec --python build_earth.py -- --source '<extracted>/source/Theia prime 1d.blend' --textures <derived> --output <derived>`.
4. Copy the output files into this directory. Blender 4.3.2 was used for the delivered pack. Its optional Draco library was unavailable, so the exported GLB uses normal uncompressed glTF geometry and works without a Draco decoder.

Validation: inspected geometry bounds, two mesh/node names, materials with a separate alpha-blended cloud shell, finite weather values across latitudes/time samples, wrapped map lookup, and resolution of every asset URL.
