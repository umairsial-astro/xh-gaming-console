# Pluto: source record and scientific limits

This pack uses the user's `pluto.zip`. It contains a nested OBJ/MTL archive and a 5999 × 3000 image. No creator, license, observation date, or image processing description was supplied. The OBJ references a missing Moon material/texture; the Blender build repairs this assignment using the provided Pluto image. This record does not claim that NASA's scientific references establish the image's copyright or provenance.

## Files and coordinate contract

- `pluto.glb`: supplied sphere geometry, recentered and normalized to radius 1, Y-up, no axial tilt. Runtime applies the tilt once. The `Pluto_Surface` node remains opaque.
- `pluto-color-2k.jpg`: equirectangular supplied map, 2048 × 1024. Black gaps become a uniform charcoal no-data mask; no unseen geography is reconstructed. The visual mask is not real black terrain. `pluto-supplied-2k.jpg` preserves the unmodified coverage appearance and `pluto-coverage.png` identifies available pixels.
- `pluto-ice-terrain.glb`: original 240 × 240 metre local reconstruction, Y-up. Nitrogen-rich plain, pits, one margin trough and water-ice fragments. It is not a DEM, measured site, or miniature whole convection-cell field.
- `pluto-cellular-region.glb`: optional 80 × 80 kilometre regional reconstruction. Cell scale is tens of kilometres; vertical relief is under approximately 100 m. Do not rescale it to match the walking patch.
- `pluto.blend`: editable globe, local terrain, regional model, packed globe map, and inspection lighting/camera. Regional and local objects are hidden from the default globe render.
- `source-globe.npz` stores the source OBJ geometry needed by `build_pluto.py`. Run `blender --background --threads 2 --python build_pluto.py` from any directory to rebuild the models and previews.

## Reference data and what it supports

| Primary source | Use in this pack |
| --- | --- |
| [NASA Pluto fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html) | Gravity 0.62 m/s²; approximate pressure 13 microbar = 1.3 Pa; N2-dominated composition; 18 km lower-atmosphere scale height; retrograde spin, day length and obliquity. Its 37.5 K black-body value is explicitly not treated as a measured local surface temperature. |
| [NASA Pluto facts](https://science.nasa.gov/dwarf-planets/pluto/facts/) | Dwarf-planet classification; water-ice bedrock, volatile frosts and nitrogen plains. No rings, vegetation or surface liquid water are added. |
| [NASA: X marks a curious corner](https://www.nasa.gov/missions/x-marks-a-curious-corner-on-plutos-icy-plains/) | Convection cells roughly 16–40 km wide and order-100 m regional relief, margin accumulation of water-ice blocks, and possible sublimation pits. These motivate form and scale, not exact placement. |
| [NASA: 10 discoveries after New Horizons](https://www.nasa.gov/solar-system/five-years-after-new-horizons-historic-flyby-here-are-10-cool-things-we-learned-about-pluto/) | N2 sublimation/condensation-driven circulation and westward climate-model flow; cited approximate maximum 20 mph = 8.94 m/s bounds the visual wind diagnostic. This is not a current wind measurement. |
| [NASA: Pluto at twilight](https://science.nasa.gov/blogs/new-horizons/2015/09/25/pluto-at-twilight/) | Tenuous nitrogen/CO/methane atmosphere and layered organic haze. Haze is separate from ordinary water clouds. |
| [USGS Pluto LORRI–MVIC global mosaic, 300 m](https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m) | Authoritative map inventory: 300 m equirectangular mosaic, reference radius 1188.3 km. The source archive's texture is not silently replaced or attributed to this product. |
| [USGS foundational products for Pluto and Charon](https://fdp.astrogeology.usgs.gov/fdp/pluto/) | DEM and mosaic coverage limits. Broad global products cannot support invented metre-scale local features. |

## Weather treatment

`sampleWeather()` is a bounded, repeatable visual scenario, always `type: representative-simulation` and `live: false`. Its temperature is a volatile-ice surface value, not air temperature. Atmospheric pressure is an approximate reference modified by a simple scale-height expression. The westward wind direction varies illustratively; no global circulation solver is claimed. Surface N2 exchange is a text diagnostic, not a fabricated water-snow animation. Cloud cover, precipitation and dust opacity are zero; weak haze is a separate value.

No numerical local forecast, present atmospheric pressure, actual weather map, measured terrain coordinates, calibrated albedo, complete global image coverage, or current orbital longitude registration is claimed. The local terrain and its ice fragments are original visual reconstruction, informed by morphology but not a surveyed site.

References reviewed 27 December 2026. Scientific reference facts are separate from asset authorship.
