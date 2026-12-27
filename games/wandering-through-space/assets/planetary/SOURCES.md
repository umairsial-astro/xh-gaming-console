# Planetary sources, mapping and credits

**X HORIZON · version 168 · 27 December 2026**

This catalogue covers the eight planets, the Moon and dwarf planet Pluto. It records which views use uploaded artwork, which local terrain uses measured data, and which environments are reconstructed. **All weather is a reference-based visual simulation: `live: false`.** No current satellite weather feed or local forecast is connected.

## Models and surface coverage

File links below are relative to `games/wandering-through-space/assets/planetary/`. The native radii describe the exported globe before game scaling: **equatorial / polar**, with equatorial radius normalized to 1. Mean planetary radii are physical reference values in kilometres, linked to NASA's individual fact sheets.

| Body | Mean radius, km | Native globe radii | Orbital model | Local terrain and evidence |
| --- | ---: | --- | --- | --- |
| [Mercury](https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html) | 2,439.7 | 1 / 1 | [mercury/globe.glb](mercury/globe.glb) | [mercury/terrain.glb](mercury/terrain.glb): uploaded relief resampled to 160 m game width; source units and geographic registration unverified. |
| [Venus](https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html) | 6,051.8 | 1 / 1 | [venus/globe.glb](venus/globe.glb) | [venus/tessera-terrain.glb](venus/tessera-terrain.glb): original 240 × 240 m tessera reconstruction. |
| [Earth](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) | 6,371 | 1 / 0.996647 | [earth/earth.glb](earth/earth.glb) | [earth/terrain.glb](earth/terrain.glb): original 320 × 320 m coastal biome; no assigned real location. |
| [Mars](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) | 3,389.5 | 1 / 1 | [mars/globe.glb](mars/globe.glb) | [mars/landscape.glb](mars/landscape.glb): uploaded artistic patch at 180 m game width. Existing measured MOLA data remains separate. |
| [Jupiter](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html) | 69,911 | 1 / 0.935126 | [jupiter/jupiter.glb](jupiter/jupiter.glb) | Atmospheric observation only; no accessible solid landing surface. |
| [Saturn](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html) | 58,232 | 1 / 0.902038 | [saturn/saturn.glb](saturn/saturn.glb) | Atmospheric observation only; no accessible solid landing surface. |
| [Uranus](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html) | 25,362 | 1 / 0.977073 | [uranus/uranus.glb](uranus/uranus.glb) | Atmospheric observation only; no accessible ice floor or solid landing surface. |
| [Neptune](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html) | 24,622 | 1 / 0.982919 | [neptune/neptune.glb](neptune/neptune.glb) | Atmospheric observation only; no accessible solid landing surface. |
| [Moon](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) | 1,737.4 | 1 / 0.998792 | [moon/moon.glb](moon/moon.glb) | [moon/apollo11-terrain.glb](moon/apollo11-terrain.glb): **measured 512 × 512 m Apollo 11 region crop**, 2 m source posting, approximately 4 m mesh spacing. |
| [Pluto](https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html) | 1,188.3 | 1 / 1 | [pluto/pluto.glb](pluto/pluto.glb) | [pluto/pluto-ice-terrain.glb](pluto/pluto-ice-terrain.glb): original 240 × 240 m ice-margin reconstruction. |

The models are Y-up; axial tilt is applied separately. Rings extend beyond the body radius. Venus's cloud shell has native radius 1.01074; Earth's cloud shell has equatorial radius 1.0016. None of these model units is a kilometre before scaling.

Additional supplied studies are [Mercury's labelled topography exhibit](mercury/topography-exhibit.glb), [Mars's Olympus Mons model](mars/olympus-mons.glb) and [Mars's second surface patch](mars/surface-terrain.glb). Their display scales do not establish measured geographic dimensions. Pluto's separate [80 km regional illustration](pluto/pluto-cellular-region.glb) preserves kilometre-scale cell morphology and is not the walking patch. Saturn's [20 optional supplied moon models](saturn/moons.json) are an asset selection, not a count of all known Saturnian moons.

## Maps, weather and primary references

| Body | Mapping coverage and interpretation | Environment reference |
| --- | --- | --- |
| Mercury | Global appearance texture is a Solar System Scope reconstruction. Uploaded enhanced colours and elevation colours are retained in labelled alternatives. [USGS MESSENGER DEM](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m) is a catalogue reference, not the source of a calibrated local patch. | Regolith heating illustration; no atmospheric wind, rain, cloud or dust storm. [NASA facts](https://science.nasa.gov/mercury/facts/). |
| Venus | Supplied radar-style global surface texture; pale visible cloud cover is reconstructed. [USGS Magellan topography](https://astrogeology.usgs.gov/search/map/venus_magellan_global_topography_4641m) is referenced but not incorporated into local terrain. | Dense CO₂ atmosphere, gentle surface winds and separately described fast cloud-level flow. No ground rain. [ESA cloud observations](https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/New_details_on_venusian_clouds_revealed). |
| Earth | Supplied global optical/cloud composites; acquisition dates unverified. Relative-relief JPEG lacks elevation calibration. The local coast follows [NPS landform](https://www.nps.gov/articles/rocky-coast-landforms.htm) and [coastal-forest](https://www.nps.gov/olym/learn/nature/coastal-forest.htm) references. | Representative clouds, wind belts, temperature and precipitation. [NOAA circulation](https://www.noaa.gov/jetstream/global/global-atmospheric-circulations); no current forecast. |
| Mars | Uploaded globe and artistic patches are distinct from the existing [MOLA manifest](../mars-global-16ppd/manifest.json): 16 pixels/degree global grid, about 3,705 m posting, with source interpolation. [NASA PDS MOLA archive](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html). | Dust/wind scenarios use reference conditions. The cited [MEDA example](https://www.jpl.nasa.gov/news/nasas-first-weather-report-from-jezero-crater-on-mars/) is Jezero sols 43–44, April 2021, not today's weather. |
| Jupiter | Supplied cylindrical cloud composite; epoch and storm longitude unverified. [Hubble OPAL 2015](https://esahubble.org/images/heic1522a/) is a separate map reference, not inferred upload authorship. | Bounded cloud-level jets at 0.1–1 bar; no solid ground or ground rainfall. [NASA/Juno wind structure](https://www.nasa.gov/missions/juno/nasas-juno-finds-jupiters-winds-penetrate-in-cylindrical-layers/). |
| Saturn | Unregistered supplied cloud map; ring geometry follows [PDS radial tables](https://pds-rings.seti.org/saturn/saturn_tables.html). Fine ring texture and polar hexagon are illustrative. | Reference atmospheric jets at 0.1–1 bar. [Cassini hexagon observations](https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/) do not supply a current storm map. |
| Uranus | Supplied atlas reprojected into a full equirectangular texture; pale cyan is an illustrative colour adjustment. Prime meridian and epoch remain unregistered. [PDS rings](https://pds-rings.seti.org/uranus/uranus_rings_table.html). | Reference jets/haze at 0.1–1 bar. [Hubble's multi-epoch study](https://science.nasa.gov/missions/hubble/20-year-hubble-study-of-uranus-yields-new-atmospheric-insights/) informs seasonal appearance. |
| Neptune | Supplied atlas reprojected with complete pixel/polar coverage; geographic longitude and epoch unverified. Pale colour adjustment is not a calibrated spectral reconstruction. | Reference jets at 0.1–1 bar. The supplied dark mark is not identified as a current storm. [NASA storm lifecycle](https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/). |
| Moon | Uploaded global atlas is unregistered. The local [LROC NAC DTM](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11) crop is measured near 0.674068°N, 23.472940°E. Its orthophoto brightness includes observation lighting. | Airless regolith heating; no atmospheric weather. [NASA lunar weather](https://science.nasa.gov/moon/weather-on-the-moon/). Measurement coverage ends at the local crop boundary. |
| Pluto | Partial supplied mosaic; [pluto/pluto-coverage.png](pluto/pluto-coverage.png) preserves missing coverage. **Charcoal areas mean no data, not black terrain.** [USGS mapping catalogue](https://fdp.astrogeology.usgs.gov/fdp/pluto/) does not validate invented metre-scale detail. | Reference nitrogen atmosphere, weak haze and volatile thermal cycle; no water rain/snow or dust storm. [NASA ice-cell morphology](https://www.nasa.gov/missions/x-marks-a-curious-corner-on-plutos-icy-plains/). |

## Attribution and declared licenses

The following model credits carry **[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)** declarations retained with their derivatives. Changes include browser optimization, texture resizing and model normalization; local relief may be resampled. Full component credits remain in the linked records.

| Asset component | Creator and source | Credit record |
| --- | --- | --- |
| Mercury uploaded globe / relief / default appearance map | [Anthony Yanez](https://sketchfab.com/3d-models/mercury-0a7a8958d49944f1aef057951daa8fd3) / [GeoLan 3D](https://sketchfab.com/3d-models/mercury-surface-topography-76125a9375774766b52d8aba148b63ed) / [Solar System Scope, INOVE](https://www.solarsystemscope.com/textures/) | [mercury/CREDITS.md](mercury/CREDITS.md) |
| Venus uploaded globe | [Akshat](https://sketchfab.com/3d-models/venus-d497ce25553447f3b7b679110c85cfa1) | [venus/README.md](venus/README.md) |
| Mars landscape / Olympus Mons / surface terrain | [David Vacas Madrid](https://sketchfab.com/3d-models/mars-landscape-83f6f32b0a694f939cd16bf04f5565ef) / [SebastianSosnowski](https://sketchfab.com/3d-models/mars-olympus-mons-53679864b41a43b0ae0459ce99d6adf0) / [Alexei Tiong](https://sketchfab.com/3d-models/mars-surface-terrain-model-28632892cc554bce9369637ed583af41) | [mars/CREDITS.md](mars/CREDITS.md) |
| Neptune uploaded globe | [Nestaeric](https://sketchfab.com/3d-models/neptune-2a6f9ccc5c724a709912774caa197b77); declaration from embedded upload metadata | [neptune/ATTRIBUTION.md](neptune/ATTRIBUTION.md) |

**Measured-data credits:** Apollo 11 terrain/orthophoto — NASA/GSFC/Arizona State University, LRO/LROC team; Henriksen et al. (2016). MOLA — NASA MGS MOLA Science Team, David E. Smith (GSFC), NASA PDS Geosciences Node. Their source credits and measurement limits remain with the datasets.

**No author/license declaration accompanied these uploads:** `earth-8k.zip`, `mars-8k.zip`, `moon.zip`, `realistic-jupiter.zip`, `saturn-20-major-moons-8k.zip`, `uranus.zip` and `pluto.zip`. Their license status remains unknown. Original local reconstructions and integration work are identified separately in each body's records. NASA, ESA, USGS, NOAA and NPS references support scientific facts and named datasets; they do not establish that those agencies authored or endorsed uploaded artwork.

The [machine-readable catalogue](manifest-v168.json) records exact repository paths, native scales, coverage, reference weather, declared credits and links for all ten bodies.
