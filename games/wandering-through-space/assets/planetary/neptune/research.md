# Neptune atmosphere and asset notes

Research checked: 27 December 2026. The playable asset is an atmospheric globe. Neptune has no reachable solid surface, and no landing terrain, surface collider, rock field or sea-level weather is attached to it.

## Model and appearance

The actual uploaded `Neptune.usdz` supplies the cloud mesh and its UV atlas. Its embedded USD metadata credits **Nestaeric** and declares **CC BY 4.0**. The source is [Neptune on Sketchfab](https://sketchfab.com/3d-models/neptune-2a6f9ccc5c724a709912774caa197b77); creator profile: [Nestaeric](https://sketchfab.com/Nestaeric). These declarations are retained in `source-metadata.json`, the GLB extras and the Blender file. This is not an independent audit of every upstream image used by the original creator.

The source has 30,720 globe triangles, strong blue colour, a stylized dark mark and a very dense decorative ring system. The derivative preserves the actual sphere mesh and atlas UV islands, retains the 30,720 cloud triangles to preserve the separate atlas islands, removes the presentation tilt, normalizes equatorial radius to 1 and applies the reference polar/equatorial ratio. It replaces the decorative ring particles with five faint annuli at approximately NASA fact-sheet radii. The globe material is opaque, nonmetallic and rough; there is no rocky bump/displacement layer.

The original 2048 × 2048 atlas is retained as `neptune-original-atlas-2k.jpg`. `neptune-clouds-2k.jpg` is a pale blue display adaptation of that atlas, retaining its relative markings. Its RGB balancing is **illustrative and not spectrally or photometrically calibrated**. Original enhanced blue imagery must not be treated as natural colour.

Primary author research published in 2024 finds Neptune and Uranus are similar pale greenish-blue colours, with Neptune slightly bluer. Older Neptune Voyager composites were often stretched in blue and contrast to show atmospheric structure. The published calibration used HST/STIS and VLT/MUSE spectra; this asset does not reproduce that calibration. [Oxford primary research report](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0), [Irwin et al., MNRAS, DOI 10.1093/mnras/stad3761](https://doi.org/10.1093/mnras/stad3761).

## Reference physical values

| Quantity | Value | Meaning |
| --- | ---: | --- |
| Equatorial radius | 24,764 km | At 1 bar |
| Polar radius | 24,341 km | At 1 bar |
| Volumetric mean radius | 24,622 km | Used as mean size metadata |
| Mean gravity | 11.27 m/s² | At 1 bar; no solid surface |
| Effective equatorial acceleration | 11.00 m/s² | Includes rotational effect |
| Rotation | 16.11 h | Voyager magnetic/radio reference; cloud motion differs |
| Axial tilt | 28.32° | Applied by runtime once, not baked into asset |
| Sidereal orbital period | 60,189.018 days | Distinct from tropical period |
| Reference gas temperature | 72 K at 100,000 Pa; 55 K at 10,000 Pa | Pressure-specific, not a single surface temperature |
| Atmospheric wind envelope | 0–580 m/s | Broad literature range; not a global field |
| Atmospheric composition by volume | H₂ 80.0 ± 3.2%, He 19.0 ± 3.2%, CH₄ 1.5 ± 0.5% | Independently rounded estimates; not an exact recipe summing to 100% |

Source: [NASA NSSDCA Neptune fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html), including its atmosphere and magnetic-coordinate rotation notes. `sampleWeather()` interpolates between the two temperature reference levels in log pressure and adds a small explicitly simulated perturbation. The wind field uses bounded, smooth illustrative broad jets; it does not claim to reconstruct observed values at a queried location or date.

Methane absorbs red light; reflected/scattered sunlight and atmospheric aerosols produce Neptune's visible appearance. Methane-ice clouds and fast winds belong to an atmosphere, not an icy land surface. The deep interior contains hot dense fluid rich in water, methane and ammonia over a heavier core. [NASA Neptune facts](https://science.nasa.gov/neptune/neptune-facts/).

## Storms and time

The Voyager 2 Great Dark Spot of 1989 was gone when Hubble observed the planet in 1994. Dark vortices form and disappear; companion bright clouds can evolve separately. The uploaded dark mark has no verified epoch or longitude and is retained only as a historical-style artistic feature. It must never be labeled a current tracked Great Dark Spot. The module returns `live: false` for every weather sample. `cloudCover: 1` preserves the optically opaque atmospheric disk; it is not an observation that methane clouds cover every point. [NASA Hubble storm lifecycle](https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/).

The source UV atlas contains polar islands, so blindly offsetting the whole texture in longitude would corrupt the poles. This implementation deliberately has no UV-advection hook. Rotate the globe once using the normal parent rotation. A future measured atmospheric map would need a documented epoch, projection and coordinate convention before latitudinal advection is added.

## Rings

The render uses dark and faint annuli, with no rocky debris field and no bright Saturn-style ring plate. Inner/outer radii are derived from approximate historical ring figures, in km from Neptune's center:

| Ring | Render radial range | Reference normal optical depth |
| --- | ---: | ---: |
| Galle | 40,900–42,900 | ~0.0001 |
| LeVerrier | 53,160–53,240 | ~0.01 |
| Lassell | 53,200–57,200 | ~0.0001 |
| Arago | 57,160–57,240 | Unspecified here |
| Adams | 62,925.5–62,940.5 | ~0.01–0.1 |

Source: [NASA NSSDCA Neptunian rings fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/nepringfact.html). Its old ring reference equatorial radius is 24,766 km; the asset uses the updated planet reference radius of 24,764 km. The entries are approximate and historical. NASA's overview and old fact-sheet ring widths/radii differ; this package explicitly follows the old table for reproducible visualization and does not claim current metrology. Less-than-100-km widths use an illustrative 80 km value. Arago opacity is an artistic faint visibility value, not a measured optical depth. The GLB alpha is approximately `1 - exp(-tau)` for a simple opacity cue, not a complete scattering solution. Fine rings can be subpixel or nearly invisible in ordinary light, which is intentional. Adams ring arc names are retained as metadata, but their current positions are not fabricated.

## Map inventory and limits

`map-inventory.json` is the machine-readable inventory. There is no Neptune terrain DEM: an atmospheric image cannot be used as land elevation. There is also no downloadable live global 3D wind grid in this package. Source links are references; the only sampled texture is the user's actual supplied art.

`globeTextureUrl` points to `neptune-equirectangular-2k.jpg`, a separate **2048 × 1024 north-up equirectangular** derivative suitable for the orbital shader and standard longitude/latitude spheres. `atlasTextureUrl` points to `neptune-clouds-2k.jpg`, the original-UV display atlas used by the unchanged GLB. These two images have different projections and are not interchangeable. GLB exports Y-up, with a unit equatorial radius; Blender stores the equivalent Z-up model. The maximum ring radius is about 2.542 globe radii. The runtime should scale by the globe's declared radius, not normalize the entire ring bounding box to one sphere radius. The opaque cloud deck is always visible even when optional atmospheric effects are disabled.

## Orbital map reprojection

`reproject_neptune.py` casts a radial ray from the center into the actual supplied globe mesh for **every destination pixel center**, then interpolates that intersected triangle's original atlas UVs. This avoids the missing polar regions caused by planar rasterization of singular longitude coordinates. There is no invented polar cap, blurred fill or extrapolated gap patch. Atlas colour is interpolated in linear light and re-encoded as sRGB JPEG. The pale illustrative colour adaptation itself is unchanged.

Image row zero is north (source Blender +Z, exported glTF +Y). For top-origin pixel coordinates `u, v`, the corresponding glTF direction is `(-cos(2πu) sin(πv), cos(πv), sin(2πu) sin(πv))`. This matches `space-view-v168.mjs`: `u = atan(n.z, -n.x)/(2π)` with wrapping and north-up vertical sampling. No rotation offset or extra axial tilt is required. Source-art longitude has not been registered to an astronomical prime meridian.

`projection-report.json` records complete ray coverage, source-art landmarks, the unchanged GLB checksum and rendered comparisons. `neptune-projection-preview.png` compares the original mesh/atlas against the reprojected map on a separately constructed standard sphere, including the supplied cloud mark and both poles. The generated image carries the same source attribution and uncertainty as the atlas.

## Rebuild

Python extraction prerequisites: `usd-core`, `numpy`, `Pillow`. Blender build: Blender 4.3 or compatible, glTF export enabled. The tested Blender build lacks a USD importer, so the small portable extraction script uses OpenUSD directly; it does not require a Blender USD add-on.

```sh
python prepare_neptune.py --input /path/to/Neptune.usdz --out /path/to/neptune
blender --background --factory-startup --threads 2 --python build_neptune.py -- --out /path/to/neptune --render
blender --background --factory-startup --threads 2 --python reproject_neptune.py -- --out /path/to/neptune --preview
```

The committed `source-globe.json.gz` and texture files already contain the extracted input, so the first Blender command rebuilds the GLB and editable `.blend` without the USDZ. The second Blender command rebuilds only the separate orbital map and optional projection-check preview; it leaves the GLB and `.blend` unchanged. The repository entry point `asset-tools/reproject-neptune-v168.py` wraps that same projection script. The preview uses neutral illustrative lighting, not Neptune's true solar irradiance. Main texture is ≤2048 pixels on either axis. GLB export excludes lamps and cameras. `build-report.json` records the output geometry and file size.
