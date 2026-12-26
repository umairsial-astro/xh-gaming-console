# ASTRA · Planetary Atmosphere Pack

Original browser-ready sky, cloud, scattering, lighting and particle assets for X HORIZON. The ten presets cover **Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, the Moon and Titan**. All art and numerical textures were created for this pack. No NASA or ESA image is included.

The scientific references constrain which phenomena belong on each world. **The texture pixels, colors, cloud shapes, opacity, exposure and animation parameters are authored game approximations, not measured mission data.** See `SCIENTIFIC_BASIS.md` for evidence and limits, `SOURCES.json` for source URLs, and `PROVENANCE.json` for per-asset origin.

## Contents

| Folder/file | Contents and use |
| --- | --- |
| `panoramas/` | Equirectangular sky maps for low and high observer contexts, day and twilight, with 2048 × 1024 desktop and 1024 × 512 mobile variants. A shared black sky is used for Mercury and the Moon. |
| `panoramas/synthetic-stars-*.webp` | Full-sphere synthetic star panoramas in both resolution tiers. No real constellations or catalog positions; unsuitable for navigation. |
| `layers/` | Six periodic alpha-density cloud maps in 1024² and 512² variants: terrestrial low cumulus and high cirrus, thin Martian ice cloud, Venus opaque deck, Titan methane-cloud shape and giant-planet bands. |
| `particles/` | Four small mathematical alpha kernels for dust, ballistic grains, storm wisps and ice, plus an original transparent illustrated dust puff in 512² and 256² variants. |
| `luts/` | Ten day/night ramps and a normalized Rayleigh/Henyey–Greenstein phase-function texture. |
| `presets.json` | Ten world profiles, suitable cloud layers, particle policies, sky paths, star gating and explicit limitations. |
| `manifest.json` | Every texture’s dimensions, byte count, checksum, color-space expectation, RGBA8 memory cost, provenance and source IDs. |
| `atmosphere.mjs` | Dependency-free loader, panorama coordinates, approximate lighting weights, exposure/star rules and particle-policy helpers. |
| `shaders/atmosphere.glsl` | Small GLSL ES 3.00 include for phase functions, coordinates and sky/star compositing. |
| `index.html` | Standalone browser preview; serve this folder over HTTP. |

## Scientific and artistic boundaries

| Preset | Included interpretation | Explicit constraints |
| --- | --- | --- |
| Mercury / Moon | Black visible sky; optional exposure-controlled stars; local ballistic dust kernel | No ordinary atmospheric haze, cloud deck, wind or drifting dust storm. A contact event is required for ballistic dust. |
| Earth | Blue daytime sky, pale horizon, warm twilight; separate low water-cloud and high ice-cloud density | Color and cloud placement are authored. Layer heights are relative drawing order, not measured kilometers. |
| Mars | Rust-toned daytime approximation; blue enhancement localized near the setting Sun; thin ice clouds and optional dust | No default Earth-like dense liquid-water cumulus. Dust opacity and sky color are not calibrated rover measurements. |
| Venus | Dense warm haze and opaque cloud deck | Low-context stars and crisp solar disc are disabled. High context means conceptually above the obscuring deck. |
| Titan | Warm organic-haze interpretation and methane-cloud shapes | Low-context stars and crisp solar disc are disabled. No claim of exact natural-color radiometry or vertical composition. |
| Jupiter / Saturn | Layered banded-cloud concept | Atmospheric/cloud-top views only; no land, walkable ground or regolith surface. Saturn’s rings are omitted because observer geometry was not specified. |
| Uranus / Neptune | Muted blue-green atmospheric concepts with shared cloud density | Atmospheric/cloud-top views only. Methane absorption does not fix exact RGB. Neptune’s storms are fictional and undated; no permanent/current Great Dark Spot is asserted. |

“High” and “low” have two separate meanings here: `observer: high/low` selects conceptual views above versus within/below the principal haze region, while `tier: desktop/mobile` selects texture resolution. Neither observer context claims a calibrated physical altitude. Above-haze panoramas are not geometric orbit renders.

The starfield is intentionally catalog-free. A black sky does not by itself justify bright stars beside sunlit terrain: keep daylight star gain zero by default, and enable a high star exposure only when your scene’s exposure/adaptation supports it. Stars remain occluded by low-context Venus/Titan haze and by cloud alpha. There are no baked stars in daytime sky maps.

## Minimal integration

```js
import { loadAtmosphere, lightingState, particlePolicy } from './assets/atmosphere/atmosphere.mjs';

const pack = await loadAtmosphere('./assets/atmosphere/', 'mars', {
  tier: 'mobile', observer: 'low', includeStars: true,
});
const light = lightingState(pack.world, {
  sunElevation: -2, observer: pack.observer, exposure: 1,
});
// Upload pack.textures to your renderer; use light.dayWeight and twilightWeight.
// Rotate the panorama about +Y so its u=0.5 meridian follows your solar azimuth.
// Honor pack.world.walkable_ground, light.crispSunAllowed and light.starGain.
const dust = particlePolicy(pack.world, 'atmospheric_dust');
// Spawn drifting dust only if dust.enabled && dust.windCoupled.
// Call pack.dispose() when the world changes, after taking ownership of GPU copies.
```

The module returns data and bitmap handles; it deliberately does not modify the game’s camera, scene graph, render loop or global lighting. The existing game must explicitly select a world and connect these values. Do not assume including the folder changes production behavior.

### Coordinates, color and alpha

- The panoramas use standard 2:1 equirectangular coordinates: `u = atan2(x,z)/(2π)+0.5`, `v = 0.5−asin(y)/π`. The solar meridian is `u=0.5`; zenith is `v=0`, horizon is `v=0.5`. Horizontal edges match exactly and pole rows are uniform.
- Sky panoramas contain only the upper hemisphere. The lower half is a black sentinel owned by terrain/planet rendering; the GLSL include masks directions below the horizon. The star panorama spans the full sphere. Render stars below the geometric horizon only when an appropriate orbital scene has no occluding planet/terrain.
- Color panoramas and the illustrated dust puff use sRGB display values. Decode exactly once, using an sRGB GPU texture or the supplied transfer function. Procedural density maps encode **linear alpha** with white RGB and straight, unassociated alpha.
- PNG phase/lighting LUTs contain **linear data bytes**. Disable sRGB interpretation and interpolate the x axis only. Sample row centers to avoid mixing unrelated rows.
- Cloud density maps repeat in both axes. Particle sprites clamp to edge and have transparent padding. The illustrated puff has at most 1/255 alpha residue at a few edge pixels; the supplied `astraSpriteAlpha()` helper suppresses this sub-visible edge and preserves the soft interior. Mathematical particle kernels have exactly zero boundary alpha. Premultiply alpha only if your compositor expects it, consistently across upload and blending.
- A density pattern reused across worlds describes only shape. It does not transfer Earth cloud chemistry to a giant planet. World presets carry the interpretation.

### Lookup tables

The phase LUT’s x axis is `μ = cos(scattering angle)` from −1 to +1. Row 0 is normalized Rayleigh phase, `3(1+μ²)/(16π)`. Row 1 is normalized Henyey–Greenstein phase with authored `g=0.76`. Multiply sampled values by the per-row `decode_multiplier` in the manifest if you need their analytic phase values. This is an illustrative phase lookup, **not** a measured radiance table, full scattering transport solution or implementation of Bruneton–Neyret multiple scattering. Use the GLSL formula when 8-bit LUT quantization is insufficient.

Each day/night ramp spans solar elevation −90° to +90° across x. Rows contain ambient RGB/gain, direct RGB/gain, haze RGB/gain and low-context star gate. Colors and gains are authored. The runtime helper offers similar explicit controls; it is not a promise of exact photometric matching to the 8-bit tables. Directional gain is zero below the horizon. Airless presets have zero atmospheric ambient and haze.

## Browser performance

Use `mobile` by default on constrained devices. Load only the selected world and current observer context; the loader deduplicates the shared airless textures, limits cloud layers to one on mobile/two on desktop, and avoids loading stars behind an opaque low sky. It fetches two sky phases for smooth interpolation, not the entire catalog. Close unused `ImageBitmap`s and release GPU textures on world changes.

All 97 encoded texture assets together occupy about **1.65 MB decimal**. Download size is not GPU memory. The manifest reports each texture’s uncompressed RGBA8 allocation; the validation report lists each active world/context selection. Budget hints are 12 MiB mobile and 48 MiB desktop before mipmaps. A full mip chain adds about one third, and retaining both CPU bitmap and GPU texture can temporarily double allocations. For skyboxes that fill the screen, mipmaps may be unnecessary; use renderer-appropriate filtering. Verify on target hardware before setting a frame-rate promise.

The validated loader’s largest active selection is about 81.5 kB of textures / 7.01 MiB RGBA8 on mobile and 364.9 kB / 32.01 MiB on desktop, before mipmaps. Download figures and `pack.downloadBytes` count selected texture payloads only; budget separately for the manifest/preset JSON and HTTP overhead, normally cached between selections.

Particle limits of 96 mobile/384 desktop are conservative configuration hints, not measured hardware benchmarks. Avoid large overlapping transparent quads, which can cost more than their file sizes suggest. Use soft depth fading in the host renderer where available. Ballistic dust on an airless world must be emitted locally and integrated under gravity with no wind force; the pack supplies appearance and policy, not a dynamics simulation.

## Preview, rebuild and verification

Serve the folder using your normal development server, then open `index.html`. The preview is for visual inspection and does not alter the game. The reusable module has no runtime dependencies and no external CDN requests.

```sh
python3 tools/validate_assets.py
node tools/test_runtime.mjs
```

The validation checks actual decoded files, dimensions, hashes, horizontal seams, pole rows, alpha padding, source/provenance coverage, world policies and active texture budgets. `VALIDATION.json` records results and scope. These checks do not claim real-device GPU performance or scientific radiometric fidelity.

The optional original analytical builder requires Python, NumPy, SciPy and Pillow:

```sh
python3 tools/build_assets.py
```

It deterministically rebuilds mathematical texture data and authored sky approximations. It retains and catalogs the already generated illustrated dust WebP files; it cannot regenerate identical imagegen artwork. The original art was generated as a transparent image and only resized/re-encoded for delivery. Its brief and conversion are recorded in provenance. No protected or external photo was used.

## Rights and credits

Original assets and code were created for X HORIZON with AI-assisted authoring. This pack adds no public redistribution license and does not change the repository’s existing terms. The sources are bibliographic scientific references only; no agency image or logo was copied, and no NASA/ESA endorsement is implied. If later substituting mission imagery, independently verify each item’s credit and license: NASA hosting can include third-party material, and ESA imagery is not uniformly public domain. Keep that asset’s exact license and modification notices with its provenance.
