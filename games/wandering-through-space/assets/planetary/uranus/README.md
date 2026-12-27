# Uranus atmospheric asset

An editable Blender model and a small runtime GLB built from the supplied `uranus.zip`. The globe is an **opaque atmosphere**, with subtle cyan cloud markings and dark, narrow rings. There is no landing terrain or exposed icy floor.

## Files and integration

- `uranus.glb`: runtime model. The equatorial radius is exactly one unit; polar radius is `24973 / 25559`. glTF uses **Y-up**, with the rings in the equatorial XZ plane.
- `uranus-clouds-2k.jpg`: 2048 × 1024 equirectangular colour map for the model and the common space view.
- `uranus.blend`: editable source with packed texture and a studio preview camera. Blender's native scene is Z-up; export performs the normal glTF axis conversion.
- `uranus-preview.png`: actual Blender render of the saved asset.
- `build_uranus.py`: portable conversion, export and preview script for Blender 4.3 or later.
- `provenance.json`: uploaded source files, SHA-256 and processing record.
- `build-manifest.json`: mesh counts, physical reference dimensions, ring inventory and file size.
- `../../../src/planetary/uranus.mjs`: integration profile, sourced reference values and bounded illustrative weather function.

The main mesh is `Uranus_Cloud_Deck`. The module sets `opaqueCloudBase: true`; disabling optional weather must not hide this mesh. `globeNodes.clouds` is null because there is no independent, removable cloud shell.

**No axial tilt is baked into this asset.** The source FBX had a tilted parent hierarchy, which was removed. The runtime must apply its approximately 97.8° obliquity once to the globe and rings together. Do not normalize the whole asset by its overall bounding box: the faint outer Mu ring extends to roughly 4.15 equatorial radii. The globe itself already has the required unit radius.

## Rebuild

Run from any directory; paths resolve relative to the script:

```bash
blender --background --threads 2 --python /path/to/build_uranus.py
```

To repeat conversion from the original user archive:

```bash
blender --background --threads 2 --python /path/to/build_uranus.py -- --archive /path/to/uranus.zip
```

Add `--skip-render` after the argument separator when only the model is required. No source FBX is required for a rebuild using the checked-in converted map. Preview lighting and exposure are for inspection; they are not a photometric model of sunlight at Uranus.

## What was retained and changed

The uploaded globe's colour image is a **square atlas**, with separate polar regions and an equatorial strip. It was sampled through the actual FBX `UVChannel_1` and baked into equirectangular coordinates. Directly assigning that atlas to a sphere would scramble the poles. The saturated source colour was mixed with pale cyan and its contrast reduced; cloud markings remain visible. This is an artistic visible-light approximation, with no calibrated epoch or prime meridian.

The dense source ring system was replaced by physical-width radial annuli. Thirteen named rings and eight diffuse extensions/components are represented, using the [NASA PDS Ring-Moon Systems Node inventory](https://pds-rings.seti.org/uranus/uranus_rings_table.html). Narrow ring widths are not enlarged for visibility. Several are therefore subpixel in distant views. Classical ring albedos use the low values listed in the [NASA ring fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranringfact.html). Transparency is approximated from normal optical depth; ring eccentricities, precession, azimuthal clumps and particle scattering are not simulated. The unrelated Miranda object in the archive is excluded from this planet asset.

## Atmospheric references and weather limits

The [NASA Uranus fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html) supplies the reference ellipsoid, gravity, rotation and pressure-level temperatures used in the module. The two temperature anchors are **76 K at 100,000 Pa** and **53 K at 10,000 Pa**. Pressure requests are clamped to this interval. Atmospheric mixing-ratio references are hydrogen 82.5%, helium 15.2% and methane 2.3% by volume; they do not imply spatially uniform methane.

`sampleWeather()` supplies finite scalar fields and a travel-direction vector. Its smooth local jets are explicitly illustrative and limited to 250 m/s, with retrograde equatorial flow and prograde midlatitude flow. The source supports this broad direction pattern and maximum envelope; it does **not** provide the procedural latitude curve, instantaneous local wind, or a global forecast. `cloudCover: 1` maintains a continuous atmospheric appearance. `dustOpacity: 0` means no regolith dust effect. `precipitation: 0` disables a ground-rain effect and is not a measured claim about condensation deep in the atmosphere.

The optional `updateVisual()` moves UVs very slowly according to that illustrative zonal flow. The runtime should supply elapsed simulation seconds, keep its normal planet spin, and avoid an additional uniform cloud-spin animation.

## Map references, credits and limitations

The [NASA Uranus overview](https://science.nasa.gov/uranus/facts/) supports the absence of an accessible solid surface and methane's effect on visible colour. No surface DEM or terrain elevation map is applicable to this atmospheric globe.

The [Hubble STIS 2002–2022 comparison](https://science.nasa.gov/missions/hubble/20-year-hubble-study-of-uranus-yields-new-atmospheric-insights/) was visually checked for subtle visible-light banding, polar haze and its distinction from enhanced infrared views. Its credit is NASA, ESA, Erich Karkoschka (LPL). It is a historical diagnostic reference, not an image used as the runtime texture or a present-day weather map. The [Webb February 2023 NIRCam reference](https://science.nasa.gov/asset/webb/uranus-nircam-image/) uses assigned colours for infrared filters; its bright ring appearance is not treated as natural visible-light brightness.

No author or license declaration accompanied the uploaded FBX/textures. Their attribution remains **unknown**; they are not relabelled as NASA imagery or public-domain work. The procedural ring model and rebuild code are newly constructed, with the numerical sources identified above. Reference pages were checked on 27 December 2026.
