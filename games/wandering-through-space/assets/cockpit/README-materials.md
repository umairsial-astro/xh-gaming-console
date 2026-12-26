# Surveyor original material resources

This directory contains original texture authoring sources, procedural PBR maps,
static demonstration instruments and control-label artwork for the Surveyor
cockpit. No source hull artwork, stock images or mission imagery is included.

## Material builder

Inside Blender 4.3 or later:

```python
import sys
sys.path.insert(0, '/path/to/cockpit/source')
from materials import build_materials
materials = build_materials('/path/to/cockpit/textures')
```

Returned keys are `shell_white`, `panel_dark`, `metal`, `rubber`, `fabric`,
`glass`, `emissive_white`, `emissive_amber`, `emissive_cyan`, `screen`, and
`label`. Materials use editable Principled BSDF nodes with glTF-compatible
metallic/roughness, normal and emission inputs. Assign ordinary UV coordinates
to each mesh. Texture scale can be changed by editing the mesh UVs.

Run `bpy.ops.file.pack_all()` before saving the final authoring blend, to embed
all image resources. Material creation does not alter the scene or connect any
game input.

## Texture interpretation

The five original PBR families each have three 512 × 512 PNGs:

| Map | Colour space | Content |
| --- | --- | --- |
| `*_basecolor.png` | sRGB | Surface colour only |
| `*_orm.png` | Linear / Non-Color | R = ambient occlusion (constant 1), G = roughness, B = metallic |
| `*_normal.png` | Linear / Non-Color | OpenGL tangent-space normal, +Y |

No geometric ambient occlusion is baked: the source shader does not invent
creases or contact shadows. Each PBR map has exactly matching outer rows and
columns and can repeat. The intended small-scale tile reference is 0.25 m; it
is an artistic material scale, not a scan or a measured material property.

Glass uses transmission 0.94, roughness 0.065 and IOR 1.46. The glTF exporter
represents transmission and IOR using their standard extensions. The consuming
renderer must support transmission for this appearance. Apply an alpha-based
fallback at integration time if the game's renderer cannot display it.

The label material has alpha coverage. Place label quads slightly above their
mounting face to avoid coplanar depth flicker, and avoid excessive overlapping
transparent quads. Interior fixture materials emit light visually; actual
scene illumination is authored separately by the cockpit builder.

## Display and label atlases

`display_atlas.png` is 2048 × 2048 with six 1024 × 640 panels:
attitude, navigation, power/thermal, environment, communications and systems.
Every panel is marked **DEMO** and **SIMULATED DATA / NO LIVE INPUT**. All
numbers, waveforms, trajectories, status values and layouts are authored
illustrations. They are not measured mission telemetry, guidance software or
live game state.

`labels_atlas.png` is 2048 × 1024 with 64 transparent 256 × 128 cells.
`atlas.json` records each rectangle and its `uv_min`/`uv_max`. Pixel rectangles
start at the image's top-left; the supplied UV bounds use Blender/glTF's
bottom-left convention. Display quads should have aspect ratio 1.6 and label
quads have aspect ratio 2.0. These are atlas crops, so use the supplied UV range
instead of mapping the full image to each screen.

## Editing and rebuilding

From the pack directory, run `python3 source/build_textures.py` with Python, NumPy and Pillow. All texture noise
is deterministic, the instrument artwork is drawn from editable vector-like
commands and text, and the exact typeface files are bundled for regeneration.
The script writes `atlas.json` and `reports/texture_validation.json` in this pack directory.
It does not contact an external image or telemetry service.

## Credits and rights

- Texture formulas, surface palettes, instrument drawings, control-label
  artwork and the Blender node builder were created for X HORIZON's Surveyor
  cockpit task. No third-party photographic or illustrated material was copied.
- DejaVu Sans and DejaVu Sans Mono are third-party font software, preserved
  under their original license in `source/fonts/LICENSE-DejaVu.txt`. The included
  fonts make texture authoring reproducible; no claim of original authorship is
  made for the typefaces.
- The maps are artistic PBR approximations. They do not assert actual flight
  qualification, materials certification or calibrated reflectance.
- This resource pack does not impose a new public redistribution license on
  X HORIZON's original work. The font license remains independently applicable.

## Checks

The texture validation file records decoded dimensions, hashes, sizes and exact
map boundary equality. `reports/material_validation.json` records the actual
materials and embedded images in all eleven final GLBs; the complete cockpit
uses twelve material entries. These checks validate
data and export structure; they do not certify a target device's visual
performance.
