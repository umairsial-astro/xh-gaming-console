# Mars environment evidence — 27 December 2026

## Runtime choices

Mars remains a rocky world with dust-covered and exposed basaltic terrain, aeolian dunes, impact landforms, layered outcrops and polar ice. No present-day lakes, liquid-water rain, vegetation, or thick Earth-like cloud cover are added. The uploaded patches are useful visual assets, but neither their scale nor their geographic registration is established. Their browser derivatives are visual reconstructions, **not measured local terrain**.

### Physical and atmospheric constants

NASA's NSSDCA fact sheet supplies radius 3389.5 km (volumetric mean), mean surface gravity 3.73 m/s², solar day 24.6597 hours, tilt 25.19°, mean-radius reference pressure 636 Pa, and atmospheric scale height 11 km. Its atmospheric volume fractions are 95.1% CO₂, 2.59% N₂ and 1.94% Ar. Viking-site winds are 2–7 m/s in summer, 5–10 m/s in fall and 17–30 m/s in dust storms. These are contextual ranges, not global forecasts.

Source: [NASA Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html), updated 19 May 2025, accessed 27 December 2026.

### Weather bounds and sky

The illustrative local temperature cycle uses MEDA's Jezero measurements of −83 to −22°C on sols 43–44 (3–4 April 2021) as a named historical example. Those sols also recorded gusts of about 10 m/s. Weather in the game is a deterministic illustration: it is **not live telemetry**, and scripted storms do not claim to predict real storms.

Source: [NASA/JPL first weather report from Jezero](https://www.jpl.nasa.gov/news/nasas-first-weather-report-from-jezero-crater-on-mars/), 6 April 2021.

The daytime dusty sky is muted yellow/orange. Blue twilight is concentrated near the setting Sun; making the entire sky blue would misrepresent Mars. Fine suspended dust is used, not opaque smoke.

Source: [NASA: Sunrises and sunsets on Mars](https://science.nasa.gov/solar-system/planets/mars/what-does-a-sunrise-sunset-look-like-on-mars/).

## Map catalog

| Product | Interpretation | Use in this delivery |
|---|---|---|
| [USGS Mars MGS MOLA shaded relief, 463 m/pixel](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_global_shaded_relief_463m) | Map derived from laser altimetry; relief shading is not natural surface colour | Reference catalog; not a source for these uploaded meshes |
| [USGS/NASA Ames Viking colorized global mosaic, 232 m/pixel](https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m) | Controlled colorized image mosaic; positional accuracy estimated about one pixel | Reference catalog; original 12 GB raster not bundled |
| [USGS I-2782 topographic map](https://pubs.usgs.gov/imap/i2782/) | MOLA elevations relative to Martian areoid; known accuracy and datum | Reference for major relief, not used to claim exact local geology |

USGS labels the Viking product public domain and without use restrictions. The user's supplied globe texture has not been proven identical to that map, so it must not be represented as an authenticated NASA/USGS map.

## Asset processing

Blender 4.3.2 imported each user-supplied glTF/GLB, retained UVs and materials, reduced heavy meshes to approximately 24,000 triangles, capped textures at 2048 pixels on the longest side, and exported GLB plus editable `.blend`. Terrain materials are rough and nonmetallic. Coordinates are centered and normalized to a practical local patch size; this is not real Olympus Mons scale. The Olympus model is appropriate for a map exhibit/distant relief model, **not a 160 m tall life-size mountain**. See `build-report.json` for individual triangle and byte counts.

The source script and mesh assets are intended for lazy loading so only the chosen nearby terrain patch is present in the detailed scene. Orbital maps and local patches serve different scales.

## Existing measured terrain preserved

The repository already contains a registered MOLA 16-pixel/degree dataset in `assets/mars-global-16ppd/`. Its manifest identifies PDS product MEGT90N000EB.IMG, 5760 × 2880 source cells, 0.0625° posting and 3,396,190 m reference radius. This work does not alter those files or the existing geographic elevation sampler. The new terrain meshes are supplemental local visual assets, not replacements for that dataset.

## Rebuilding

Run `blender -b --threads 2 --python build_mars_assets.py -- --inputs /path/to/original/uploads --output /path/to/output`. Requires the original four Mars uploads. The resulting `.blend` files contain packed textures and remain editable without the source archive.
