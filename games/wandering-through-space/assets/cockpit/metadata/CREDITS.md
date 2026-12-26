# Credits and provenance

## Original cockpit work

Created for **X HORIZON — Surveyor**, 26 December 2026, using ChatGPT/Astra-assisted
original modeling, procedural surface authoring and technical instrument drawing.

The dashboard, consoles, seat, rails, harness, displays and their mounts, controls,
canopy structure, inner glazing, luminaires and animation curves were authored
for this task. There are no downloaded cockpit meshes, stock spacecraft interiors,
mission photographs, logos from another spacecraft or sampled recordings in this
pack. The PBR textures are original deterministic mathematical surfaces rather
than scans of third-party materials. All six instrument layouts and all label
graphics are original. Their contents are fictional demonstration values.

The source models and maps remain editable through the native `.blend` and the
Python generators. This file does not grant a new public redistribution license
for X HORIZON's original pack or change an existing repository license.

## Existing hull: dimensional reference only

The existing **[JazOone / SpaceShip](https://sketchfab.com/3d-models/spaceship-8dc6c42edd9e4ddeb9283bd5f47701fc)** hull already present in the user's Surveyor
project was used solely to measure the fitting envelope. The pack does not claim
that exterior as original work and does not include a copied hull mesh or its
textures in the new GLBs or native authoring scene. Its own provenance and rights
remain with the existing source project, which credits the hull under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Reference repository: `umairsial-astro/xh-gaming-console`.
Reference commit: `10239d00422069c36f698a294a89f14f349429f5`.
Exact source paths, hashes, coordinate transforms, topology limitations and
measurement methods are included in `reports/measurement-report.json` and
`MEASUREMENTS.md`. Generated section plots visualize these measurements; they
are not illustrations of a different spacecraft.

The existing **[Antropik / astronaut](https://sketchfab.com/3d-models/astronaut-482bf87662fd4b378bcb3a2931d59ca3)** mesh and seated clip were also evaluated in
memory for five nominal helmet/visor clearance poses. No astronaut mesh, texture
or animation is included in the new cockpit assets. That reference's existing
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) credit and source hashes are preserved in
`reports/helmet-clearance-reference.json`. This limited comparison is not a full
avatar integration or a new astronaut asset.

## Separately licensed dependencies

| Dependency | Usage | License location |
| --- | --- | --- |
| Three.js r180, Three.js contributors | Existing renderer; matching `GLTFLoader.js` and `BufferGeometryUtils.js` in the local preview. | `viewer/vendor/LICENSE.three.txt`; repository `vendor/three/LICENSE`. |
| DejaVu Sans and DejaVu Sans Mono | Typeface software used by the original instrument and label drawings; bundled for repeatable regeneration. | `source/fonts/LICENSE-DejaVu.txt`. |
| Blender 4.3.2 | Authoring, native file generation, glTF export and review renders. Blender itself is not bundled. | See the Blender project's software licensing. |
| Intel Open Image Denoise 1.4.3, through the `oidn` 0.2.1 Python binding | Optional noise reduction of actual rendered preview stills; no geometry, textures or game runtime dependency. The software is not bundled. | The installed Python binding declares Apache-2.0; [binding source and license](https://github.com/sxysxy/OIDN-python). |

The contact sheet is composed with Pillow and NumPy using the bundled DejaVu
fonts. Its views are renders of the delivered cockpit, with explicit cutaway
visibility for inspection, not generated concept artwork. The raw renders are
preserved alongside denoised review images. Hashes and processing details are in
`reports/preview_generation.json`.

The preview loader files were retrieved from the official Three.js repository,
tag `r180`, paths `examples/jsm/loaders/GLTFLoader.js` and
`examples/jsm/utils/BufferGeometryUtils.js`. The loader's relative utility import
was changed to `./BufferGeometryUtils.js` for this local directory layout.

## Technical format references

- [Blender 4.3 glTF import/export manual](https://docs.blender.org/manual/en/4.3/addons/import_export/scene_gltf2.html)
- [Khronos KHR_materials_transmission](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_transmission)
- [Khronos KHR_materials_ior](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_ior)
- [Khronos KHR_lights_punctual](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_lights_punctual)

These are format references, not sources of cockpit geometry or artwork.
