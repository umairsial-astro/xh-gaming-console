# Moon asset pack — provenance and scientific limits

## Assets and integration

`moon.glb` retains the mesh and UV layout from the user-supplied `moon.zip`. It is normalized to equatorial radius 1, Blender Z-up converted to glTF Y-up, with no baked axial tilt. The polar/equatorial ratio is 1736/1738.1. `Moon_Surface` is the only rendered node. Source triangles are subdivided once and projected back to the sphere for a smoother silhouette. An atlas normal map supplies apparent fine relief; it is not measured elevation.

The supplied color, roughness and normal maps are 2048×2048 atlas images, with separate polar islands. **They must not be wrapped directly onto an ordinary equirectangular sphere.** `moon-color-equirectangular.jpg` is an atlas-to-sphere ray reprojection of that same source, for the space-view renderer. Row zero is north. Longitude follows `atan2(z,-x)/(2π)` in glTF coordinates. Its geographic meridian registration and observation epoch were not provided. Do not present it as a contemporary, calibrated LROC map.

The uploaded archive contains no author, license or source-image metadata. The pack preserves that uncertainty; it does not attribute the uploaded globe to NASA. Derivatives are based on user-supplied material. Retain the original archive and obtain its upstream license before redistributing beyond the user's authorized project.

`moon.blend` is the editable globe. `build_moon.py` rebuilds from the source zip using Blender 4.3+, with system Python/Pillow for JPEG compression. It makes no network requests.

## Measured local terrain

`apollo11-terrain.glb` is a separate measured-data derivative of the repository's existing `assets/moon-apollo11-local/` crop. The node is `Moon_Apollo11_Measured_Terrain`. Coordinates are metres: X east, Y relative elevation, Z south. The 512 m footprint and original datum, −1927.4634704934294 m relative to the lunar 1737.4 km reference sphere, are preserved. The actual crop center is 0.6740679943°N, 23.4729395957°E. The original 256×256 height grid has 2 m postings. The GLB samples it into a 129×129 vertex grid, about 4 m spacing, using the existing bilinear source convention. No height exaggeration is applied.

The original optical crop is converted to JPEG; its prior percentile display stretch is retained. Brightness contains observation illumination and is not calibrated albedo. Existing source metadata documents native relative LE 0.77 m and LOLA RMS 1.81 m. A terrain sample is not an exact location of individual rocks, footprints or surviving Apollo hardware.

`createTerrainSampler` / `loadTerrainSampler` in the module reproduce the GLB's triangle heights for walking collision. Samples outside the crop return `null`. `terrain-manifest.json` stores the precise bounds and source links. The existing native Moon sortie, height binary, orthophoto, collision geometry and measured global LOLA pipeline are unchanged. The profile also exposes the existing credited NASA/Buzz Aldrin AS11-40-5877 regolith-detail texture (NARA 16685058). Its 0.14 m repeat is an approximate photograph-scale analogue, not measured local relief; the existing native Moon shader applies it only at close range. The exported terrain GLB itself retains the orthophoto alone.

Credit: NASA/GSFC/Arizona State University, LRO/LROC team; Henriksen et al. (2016), Apollo 11 NAC DTM and M150368601 orthophoto. Original repository source pages:

- [Apollo 11 NAC stereo DTM](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11)
- [M150368601 orthophoto](https://data.lroc.im-ldi.com/lroc/view_rdr_product/NAC_DTM_APOLLO11_M150368601_2M)

## Physical and environmental references

The [NASA Moon Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) gives mean radius 1737.4 km, equatorial radius 1738.1 km, polar radius 1736 km, surface gravity 1.62 m/s², sidereal rotation 655.720 hours and synodic period 29.53 days. These refer to different radius and period definitions; the module keeps them distinct. It also lists a historical nighttime exosphere pressure of 3×10⁻¹⁵ bar (3×10⁻¹⁰ Pa) and an equatorial surface temperature range of 95–390 K. The renderer uses vacuum pressure 0 as an explicit approximation.

[NASA Moon facts](https://science.nasa.gov/moon/facts/) and [Weather on the Moon](https://science.nasa.gov/moon/weather-on-the-moon/) explain the sharp heating and cooling of the regolith, the lack of terrestrial atmospheric weather, and cold polar shadows. `sampleWeather` is a bounded solar-heating illustration, not a thermal inertia solver, forecast or measurement. Its `temperatureK` is **surface temperature**, not air temperature. The optional 40 K permanently shadowed setting is illustrative, not a cold-trap map. Wind, clouds, precipitation and wind-driven dust storms stay zero. Solar wind is a particle stream, not atmospheric wind. No space-weather events are predicted.

[NASA's lunar atmosphere description](https://science.nasa.gov/moon/lunar-atmosphere/) identifies mainly helium, neon and argon with trace species. [Moon composition](https://science.nasa.gov/moon/composition/) describes mineral fragments, basaltic maria, brighter highlands, impact glass and regolith. Species and minerals in the profile are qualitative categories, not geolocated abundance maps.

## Map catalogue, not silently substituted imagery

- [USGS LRO LOLA global DEM 118 m](https://astrogeology.usgs.gov/search/map/moon_lro_lola_dem_118m): 256 pixels/degree, elevations above a 1737.4 km sphere; track gaps may be interpolated. This is a reference to measured global data, not the resolution of the supplied globe.
- [USGS LOLA–Kaguya merged DEM 59 m](https://astrogeology.usgs.gov/search/map/moon_lro_lola_selene_kaguya_tc_dem_merge_60n60s_59m): covers 60°S–60°N. The higher-resolution catalogue product was not downloaded or claimed to exist in this asset pack.

Research checked 27 December 2026. Reference pages describe measurements and products with their own observation dates; the environment is not live.

### Registered local survey game grid

The shared Moon surface survey reads the existing source and export manifests on demand. It validates the unchanged native Moon_Apollo11_Measured_Terrain geometry, source axes and north-up optical coordinates, and converts its existing translated game X/Z into the declared lunar spherical equirectangular source projection (radius 1,737,400 m, 1° standard parallel, 180° central meridian, projected center −4,745,702 m E / 20,440 m N). The map and HUD display the resulting four-decimal game-grid latitude/longitude, with approximately 3 m display increments, not accuracy or real player location. The published vertical relative LE 0.77 m and LOLA RMS 1.81 m pertain to the source, not horizontal accuracy. Source posting 2 m; mesh spacing 4 m. No exact historical hardware marker or present conditions inferred. The existing rendered mesh, recenter, sampled collision and representative solar context remain unchanged. Registration is omitted if the manifests or visible source mesh fail validation.
