# Astra Mars/Moon resource integration v104
Verified source/origin/coordinates, not a full planetary travel or environment implementation. No main-project edits. The existing unidentified crash site stays fictional. The existing game has neither GLTFLoader nor MeshoptDecoder; this compact runtime uses the *provided* 16-bit PNG and WebP files directly, making a one-body mesh with the same 288/72 longitude LODs, physical spherical-radius-relative relief and correct coordinate convention. No canvas elevation conversion, no third-party fetch at runtime.

## Deployment files
- `src/astra-planets-v104.mjs`
- `assets/planets/{Mars-height.png,Mars-high.webp,Mars-low.webp,Moon-height.png,Moon-high.webp,Moon-low.webp,HRSC-perspective-high.webp,HRSC-perspective-low.webp,sources.json,README.md}`
- `src/astra-planets-test.mjs` (native source comparison portion uses original package; keep as standalone QA or omit that loop in runtime tests).

Total asset payload ~3.5 MiB. Current-body network payload (not including small code): Mars low 1,338,719 bytes/high 1,398,017 bytes; Moon low 1,569,784 bytes/high 2,043,876 bytes. Grid is 2,073,600 bytes decoded. High ~41,905 vertices/82,368 triangles; low ~2,701/5,040. Actual GLB high/low are 1,307,240/118,940 bytes and both bodies bundled, compressed geometry requires EXT_meshopt_compression plus KHR_mesh_quantization / KHR_lights_punctual. Native raw products, .blend, preview PNGs and GLB package retained as authoring/archive, not requested by runtime. This avoids loading both worlds at once, but actual compressed GLB vertex payload was not decoded here. GLB header, required extensions, node identities, buffer references and supplied QA inspected; exact source grid derivatives independently verified.

## Integration API
```js
import {createPlanetResources,planetResource,HRSC_REFERENCE,hrscReferenceURL} from './astra-planets-v104.mjs';
const planetary = createPlanetResources(); // retain per scene/transition controller

// Call on a CONFIRMED game transition only. NOT on every frame or hover.
const current = await planetary.load(mission.worldId,{
  systemId: mission.systemId, quality: software || mobile ? 'low':'high',
  radius: displayRadius // display units; physical radius always stored separately
});
if(current){
  scene.add(current.mesh);  // position/rotation are scene's responsibility
  const surface = current.createLocalSampler(landingLatDeg,landingLonDeg);
  // surface.heightAt(x,z) returns relative METRES, +x east +z south
  // Add absolute originElevationM only for telemetry.
  // Set a body-aware environment profile BEFORE actual landing/governed travel.
}
// During teardown or change to another system:
planetary.clear();
```
Unknown IDs such as `unknown-world-01` and any system other than `solar-system` return null and perform **no** planetary fetch. `clear()` disposes old geometry/material/texture and interrupts pending load; generation guard prevents stale data crossing systems. Default WebP texture is loaded with browser TextureLoader; no browser/WebGL validation of this module in this subagent's assignment. Loader API permits test injection.

The resource data describe scale and geography, not live air temperature, wind or damage. Keep atmospheric simulations separated from geographic products. Real airless lunar surface needs no atmospheric wind or acoustic transmission; real Mars needs its own atmospheric model. Do not show the unknown site's fictional values as Mars/Moon data.

Sampling uses native 4-pixels-per-degree, about 14.8 km Mars / 7.58 km lunar equatorial cell spacing. Coarse DEM cannot define boulders, footstep-scale geology, crater rims or walkable terrain in a 100 m local area; any procedural fine detail must explicitly be labeled fictional. Bilinear interpolation is a smooth gameplay approximation, not navigation grade. The geodesic conversion handles local metres without degrees-as-metres errors; note pole longitude is singular. Globe poles use zero displacement as in supplied model; equal-radius demo GLBs are illustrative but actual radiusM is present for correctly scaled system view.

## Source/credits
- NASA MGS MOLA team/David E. Smith/GSFC, MOLA PDS MEGDR 4ppd. [Official PDS source](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html). Mars textures are **synthetic elevation colors**, not observed optical surface color. MOLA label shows planetocentric east-positive IAU2000, original longitude 0–360E, areoid-based topography; measured 1997–2001, bins interpolated where empty.
- NASA LRO LOLA, NASA GSFC SVS/Ernie Wright (USRA), processed NASA/GSFC/ASU LROC WAC natural-color mosaic. [Official CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/). Lunar heights relative to radius 1737.4km, native floating km rounded to metre. [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) applies, no NASA logo/endorsement.
- ESA/DLR/FU Berlin/G. Michael, [Mars in color as never seen before](https://www.geo.fu-berlin.de/en/geol/fachrichtungen/planet/presse/2023_20th_anniversary/index.html), image 2, rescaled/re-encoded WebP. [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) expressly confirmed source page; image derivatives retain share-alike, visible credit and modification notice. This is a perspective reference, NOT equirectangular. Only load if user opens reference panel; never apply it as Mars spherical color map.
- Native IMG, LBL, TIFF SHA256s match supplied source manifest. All 1,036,800 Mars derived heights exactly match native signed source values after seam roll; all 1,036,800 lunar heights exactly match rounded native TIFF. Native LROC and ESA originals not included in zip, so WebP derivation cannot be independently pixel-compared or original-image hash verified from package. Exact ESA source attribution confirmed independently.

## Test evidence
Node tests passed: both decoded ranges, integer center coordinates, dateline wrap, pole bounds, metre geodesics, local origin, high/low mesh positions/normal winding/index counts, source-native Mars comparison, correct lazy isolation request counts, old resource disposal, stale pending response guard, unknown-world no fetch. Python independently verified both PNG pixel conversions. Browser runtime and physical GPU rendering not run in this subagent; do not claim live verification.
