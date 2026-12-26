# Mars Gale physical source + near-surface materials, isolated v118

## Runtime files to copy
- src/gale-measured-terrain-v118.mjs
- src/gale-ortho-detail-v118.mjs
- src/surface-physics-core-mars-v118.mjs
- src/surface-physics-machinery-mars-v118.mjs
- src/flight-machinery-mars-v118.mjs
- src/astra-geology-detail-v118.mjs
- src/surface-art-mars-v118.mjs
- src/software-raster-detail-v118.mjs
- src/render-stage-detail-v118.mjs
- optional src/weather-art-mars-detail-v118.mjs (latest Astra Mars sky dependency from atmosphere agent)
- assets/terrain/gale-height-tiles-v118.mjs
- assets/terrain/gale-ortho-luminance-v118.mjs
- assets/terrain/mardi-gale-gravel-v118.mjs
- assets/terrain/mardi-gale-normal-proxy-v118.mjs (GPU only)
- assets/geology/{strata,oxide,crust}-detail-v118.mjs
- assets/geology/dust-mask-v118.mjs (only if optional dust patch used)
- tests/mars-gale-surface-v118.test.mjs
- source manifests/binary/optical data already staged by atmosphere agent under assets/mars-gale-{local,context}/; do not duplicate if root publishes their version.

Do not publish old analog test artifacts surface-art-detail-v118.mjs, weather-art-detail-v118.mjs, ground014-detail-v118.mjs; they predate Mars decision.

## Integration imports
Current real world machinery core:
- import {buildLandscape,configureSurfaceLighting,fitHand} from './surface-art-mars-v118.mjs' (lighting re-export remains v07; root may redirect to atmosphere agent's environment-mars module).
- import current surface API from './surface-physics-machinery-mars-v118.mjs'
- import RenderStage from './render-stage-detail-v118.mjs'
- weather from atmosphere agent weather-art-mars-v119.mjs or optional weather-art-mars-detail-v118.mjs (latest copied sky+source dust mask).
- all existing objects requiring physical terrainHeight (rover, ship/flight, radar/cartography, manual local return) must import from new core/facade or use passed physical terrain function. software-raster-detail-v118 imports same new core for contact shadows.
- copy atmosphere-survival-mars-v119.mjs from atmosphere agent. Mars reference constants from that module.
- no current active edits in stage. Root handles world/menu/index imports and save ID/anchor migration across LOCAL_SPACE.worldId, normalizeMission, and any manual state. Core preserves current mission worldId to avoid losing existing orbital anchors. ENV.id='mars', terrainRevision='mars-gale-v118'; preserve x/z and relative altitude, recalculate ground Y. Existing habitat site remains game-local foundation grading (-.045m) and existing physical obstacle placement.

## Sources and fidelity
- Actual USGS MSL Gale DEM Mosaic 1m source resampled to measured representative 2m and 12m windows: center roughly -4.6° planetocentric latitude (south), +137.4°E, 1536m broad context covers all 1216m playfield; 256m local high detail. Exact projected bounds, datum and credits in source manifests. Both windows 100% valid. World heights bilinear sampled from actual source windows, 12m feather at fine/coarse resolution seam, re-interpolated on existing 512-segment (2.375m physical mesh spacing) mesh so game collisions match render. No invented broad mountain geometry. Habitat foundation and structures remain fictional.
- USGS MSL Gale orthophoto 25cm source resampled at 2m/12m; grayscale optical macro tone sampled at terrain vertices, not exact color. Source details from atmosphere manifests.
- NASA/JPL-Caltech/MSSS Curiosity MARDI PIA16018 Gravel-Covered Martian Surface, actual image captured after touchdown in Gale: https://science.nasa.gov/photojournal/gravel-covered-martian-surface/ . Four shaded 448px source crops, source image posting 0.5mm/pixel (effective optical ground detail ~1.5mm per NASA); de-lit, rotated, edge-feathered and packed to 768px at .448m representative tile span. Repeated material from real image, not location-exact repeated shapes, radiometrically calibrated albedo or measured height. GPU visual-only normal proxy from image luminance (not actual measured surface normals). 
- NASA/JPL-Caltech/MSSS PIA21044 Farewell to Murray Buttes (Image 4), source photo of observed sedimentary rock on lower Mount Sharp: https://science.nasa.gov/photojournal/farewell-to-murray-buttes-image-4/ . Existing slope layer/photo derivative retained, not exact mapped cliff.
- Astra original fictional rock geometry and CC0 textures from user-provided geology assets. Source color/normal/rough maps used to derive neutral CPU microdetail; crust tile alpha edge feather; optional wind-particle mask derives from Astra original ejecta alpha. These objects visually interpret Mars geologic features; not an authored census of the actual Gale site. No generic replacement texture.
- GPU uses original Astra texture PBR normal/rough maps except feathered crust color; CPU uses source-derived detail albedo, exact original geometry and bounded vertex base darkening with no extra pixel pass.

## Verification
node --test tests/mars-gale-surface-v118.test.mjs: 5 tests passed; full measured coverage and bounds, seam, save walking/rover/airborne x/z+altitude, old anchor compatibility, safe startup landing/HAB and obstacle collision, physical raycast, stitched edges, contact term. The old anchor compatibility test should be updated when root migrates worldId jointly.
CPU isolated terrain + geology + dust scenes 600×380, 3 warmup + 10 interleaved paired timings (not full-game FPS). See render/results.json and render/*-final-compare.jpg:
caprock 74.43 → 59.23ms
cracks 60.04 → 55.33ms
near-ground 55.68 → 36.36ms
storm 54.51 → 38.19ms
Speed gains partly from actual flatter measured site and front-to-back opaque rendering; no claim of whole-game mobile real-time performance. Actual browser test required by root.
