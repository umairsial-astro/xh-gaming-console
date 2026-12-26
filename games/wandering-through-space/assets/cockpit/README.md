# Surveyor — original cockpit asset pack

An original, connected single-pilot cockpit authored for X HORIZON. This pack
contains visual assets, editable authoring sources, attachment coordinates and
mechanical animation clips. **It has no game input, flight, telemetry or player
state wiring.** The interactive preview only reviews the assets.

## Release contents and verified budgets

The complete cockpit has **32 control/seat assemblies, 39 independent animation
clips, 53 named anchors and six demonstration displays**. All three LODs retain
the same control, clip and anchor identifiers. Eight reusable standalone modules
are included: seat, toggle, knob, button, guard, joystick, throttle and pedal.

| Complete model | File bytes | Triangles | Exported meshes | Clips | Anchors |
| --- | ---: | ---: | ---: | ---: | ---: |
| LOD0 | 7,809,688 | 54,870 | 133 | 39 | 53 |
| LOD1 | 3,254,448 | 24,234 | 131 | 39 | 53 |
| LOD2 | 1,314,296 | 10,026 | 130 | 39 | 53 |

The native scene retains 727 individually editable meshes, 131 attachment and
assembly empties, two cabin lights and 17 packed original image resources.
Geometry counts describe the assets; they are not measured frame-rate or
renderer draw-call promises. Exact sizes, image budgets and SHA-256 hashes are
recorded in `manifest.json`.

## Files

| Location | Purpose |
| --- | --- |
| `source/surveyor-cockpit.blend` | Editable native scene, individually named parts, packed original textures, real pivots and separate NLA actions. |
| `models/surveyor-cockpit-lod0.glb` | Detailed complete cockpit, ready to load with a glTF 2.0 loader. |
| `models/surveyor-cockpit-lod1.glb` | Reduced bevel/radial geometry and smaller embedded textures. |
| `models/surveyor-cockpit-lod2.glb` | Lightweight geometry and further reduced textures; the same control IDs and anchors. |
| `modules/*.glb` | Individually reusable seat, toggle, rotary knob, pushbutton, safety guard, joystick, throttle and pedal. |
| `controls.json` | Every component, named pivot/clip, attachment anchor, neutral value and authored travel range. |
| `manifest.json` | Actual file sizes, triangle counts, texture budgets, LOD conventions and file hashes. |
| `textures/`, `atlas.json` | Original PBR maps, six static instrument displays, 64 control-label cells and UV regions. |
| `MEASUREMENTS.md`, `reports/` | Source measurements, scope of fit testing and machine-readable validation results. |
| `source/*.py`, `tools/*.py` | Reproducible modeling/material sources and independent validation tools. |
| `index.html`, `viewer/` | Local browser inspection of LODs, animations, anchor positions and assembly isolation. |

## Connected cockpit design

The cockpit includes a continuous forward dashboard and connected side consoles,
six mounted instruments, structural display supports, individual labeled switches
and rotary knobs, illuminated buttons, independent hinged switch guards, two-axis
pilot handgrips with independent triggers, a throttle and two pedals. The physical
seat has rails, a carriage, shell, segmented upholstery, head support, arm rests,
harness webbing, a buckle and separate slide/recline/arm-fold animations.

The floor pan, removable floor tiles, low liners, service conduits and structural
canopy form one connected assembly. Original inner glazing, gaskets, roof ribs,
window posts, floor guides, strip luminaires and two punctual cabin lights are
provided as actual objects. The rear opening remains available for later access
integration.

All displays are **static fictional demonstration art**, clearly labeled DEMO /
SIMULATED DATA / NO LIVE INPUT. Their numerals are not game state or mission data.

## Measured fit and coordinate frame

The dimensional reference is the actual source Surveyor hull at repository commit
`10239d00422069c36f698a294a89f14f349429f5`. Its stored mesh, closed hatch/bay transforms
and current cabin placement were measured; source hashes are in the report.
Coordinates are metres assigned by the existing game, not physical spacecraft
survey measurements.

The original independent pilot-room scene is nominally 1.90 m wide and 2.18 m
high. It is deliberately rendered independently and cannot be used as a literal
interior envelope of the lower, asymmetric exterior shell. This pack therefore
uses a conservative, tapered region within the measured shell: nominal design
envelope deck X `[-0.12, 1.38]`, deck Z `[-4.45, -2.08]`, with the pilot laterally
offset to deck X `+0.65`. **Do not move the live game's old anchors automatically.**

The complete GLBs already use **Surveyor hull-root coordinates**:

```text
hull X = -deck X
hull Y =  deck Y + 1.94
hull Z = -deck Z
```

Add the complete asset under the ship's hull root at identity. Do not apply the
1.94 m deck offset, the 180° deck rotation or the historical hull scale again.
The camera reference `ANCHOR_PilotEye` is approximately `[-0.65, 3.22, 3.24]` m in
that hull frame; all exact exported anchor positions are recorded in `controls.json`.
Use world transforms when reading anchors because the scene contains a mount node.

The native `.blend` authors components in Blender axes X right, +Y forward, Z up;
its mount supplies the source-hull transform. Standalone module GLBs instead use
their own mounting plane as origin, glTF +Y up and -Z forward. The standalone
seat matches the assembled seat's geometry; the assembly mounts it 0.072 m above
the deck reference, so its 0.340 m local cushion height becomes 0.412 m.

### Fit limits that matter for integration

- The reference is an exterior art mesh with openings and nonmanifold edges,
  without a certified inner liner or wall-thickness definition. Validation is a
  dense geometric envelope/surface check, not a pressure-vessel or manufacturing
  analysis. See the actual final measurements in `reports/fit-lod*.json`.
- The new seat/camera/contact anchors are supplied for deliberate integration.
  Full suited-avatar skinning, reach, collision and entry/exit behavior are not
  implemented or certified by this asset pack.
- The existing source hull uses an opaque material; it has no separately named
  transparent window mesh. These original inner windows do not cut or modify
  that source. An integrator must decide whether to hide the exterior for an
  independent cabin view or separate the appropriate outer glazing surfaces.
- This branch adds assets only. Existing Surveyor rendering and gameplay remain
  outside the pack's implementation scope.

## Animation and attachments

Each control has its own mechanical pivot and a separately named clip. The glTF
clips animate transform channels, so there is no runtime dependency on Blender
drivers. Motion keys are aligned to a 30 Hz authoring grid; the exact quantized
times and values are in `controls.json`. Rotation travel values in that authoring
table use Blender's declared local axes; exported glTF rotations are quaternions.

Neutral poses are explicit and are not necessarily the first endpoint of a
sweep. For example, knobs and stick axes are centered at rest even though their
demonstration clips sweep through the full authored range. Preview one clip or
set a clip time without treating it as a game command. Combining animations on
different pivots is available to the eventual host application.

The named anchors include seat mounting, cushion and eye references, left/right
hand contacts, triggers, pedal foot contacts, every switch/button/knob contact,
display surfaces, lights, dashboard and rear access. All three full LODs preserve
the same component, anchor and clip identifiers.

## Browser optimization

The native scene keeps its parts editable. Exported static surfaces are batched
by material and inspection category, while animated geometry remains grouped
under the correct pivots. Normal maps retain UVs, explicit normals and tangents.
The complete GLBs embed their images and use ordinary glTF geometry; they do not
require Draco or a remote decoder.

Only one full LOD should be loaded for a ship at a time. Start with LOD1 on modest
devices; use LOD0 for close inspection and LOD2 for smaller on-screen ships. These
are suggested usage tiers, not device-specific frame-rate promises. Glass uses
`KHR_materials_transmission` / `KHR_materials_ior`; luminaires use emission and
`KHR_lights_punctual`. Reduce or disable the two point lights in constrained
renderers and keep the emissive fixture meshes. The loader must support these
extensions or provide an explicit material fallback.

## Open the asset review from the ZIP

Extract the entire `astra-cockpit.zip` archive into a new folder, keeping its
directory structure. From that extracted folder, run:

```bash
python3 launch-preview.py
```

On Windows, use `python launch-preview.py` if that is the installed Python 3
command. Open the local URL printed in the terminal. The launcher binds only to
`127.0.0.1`, serves the extracted files and stops with Ctrl+C. Use `--port 0` for
an automatically selected free port, or `--open` to open the browser as well.

The archive includes the necessary local Three.js runtime and loaders. Normal
preview use, loading the GLBs and editing the packed `.blend` are standalone;
they do not require the original game, a CDN, network downloads, npm or a build
step. Python 3 is only needed for this convenience server. You can use another
local HTTP server instead. Opening `index.html` directly as `file://` is not
supported by browser module and model-loading rules.

The ZIP's root `README-START-HERE.md` identifies the main model, native source,
documentation and integration limits. The asset directory remains at
`games/wandering-through-space/assets/cockpit/` so that it can be copied into the
matching repository without rewriting viewer imports.

### Open from an existing repository

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://localhost:8000/games/wandering-through-space/assets/cockpit/`.
The preview uses the repository's local Three.js and bundled matching loaders;
it makes no CDN or telemetry request. It offers orbit/pan/zoom, a pilot-eye camera,
LOD selection, canopy/shell visibility, light controls, animation scrubbing and
named-anchor inspection. It does not alter or load the game state.

The viewer scales the two authored cabin-light intensities to 1% for its fixed
studio exposure, so nearby materials and labels remain legible. This is a review
lighting balance only; the original photometric values are retained in every GLB
for the integrator to configure with the host renderer's exposure.

## Verification and its scope

The current three full GLBs and eight modules passed structural, finite-data,
normal/tangent, triangle, texture-reference and animation checks. The full LODs
preserve every authored key time/value and all neutral anchor positions. Actual
mesh motion was checked at all 615 exported animation samples per full LOD;
rotation hinges stay fixed. The separate guard/toggle test performed 7,344
mesh-pair overlap checks across its three component LODs with no intersections.

The completed source-hull fit checks cover 10,085,570 sampled surface points at
rest and through the individual control clips. Current file hashes and
independently recomputed geometry/animation signatures match that retained
evidence. No outside-envelope point or missing ray coverage was reported.
Minimum sampled directional gaps are 19.39, 19.71 and 11.53 mm for LOD0, LOD1 and
LOD2. These directional sample gaps do not establish wall thickness or
watertight containment. See `MEASUREMENTS.md` for the method and limitations.

The native source passed a read-only Blender check of local editable objects,
packed images, component IDs, neutral anchors and all 39 separate NLA actions.
Relevant reports are in `reports/`; their hashes identify the exact checked
assets. Full suited-avatar reach, combined control/seat movement, game physics,
entry/exit and input wiring remain integration tasks.

### Repeat checks on the standalone pack

From this asset directory, with Python 3, NumPy and Pillow available:

```bash
python3 tools/validate_exported_pack.py .
python3 tools/validate_animation_sweeps.py . --output reports/animation_sweeps.json
blender -b -t 2 --python-exit-code 1 --python tools/validate_native_scene.py
blender -b -t 2 --python-exit-code 1 --python tools/validate_guard_clearance.py
```

These checks use the delivered asset data and write reports. To repeat the
**source-hull measurements, helmet-reference check, dense fit checks or the
source-provenance audit**, supply the original `umairsial-astro/xh-gaming-console`
repository at reference commit `10239d00422069c36f698a294a89f14f349429f5` using the
tools' `--repo` option, or run them from that checkout. The ZIP deliberately
omits the third-party reference hull and astronaut meshes. A standalone user can
read the included measurement reports without those source assets.

## Rebuild

### Recreate the delivered previews

The delivered contact sheet uses actual Cycles renders: the existing pilot view
and three compact 48-sample seat, assembly and cutaway views. The cutaway hides
the canopy and selected near-side liner pieces solely to expose the interior.
Review images are denoised with Intel Open Image Denoise; the raw PNGs remain
available. No image-generation model was used for these previews.

From this pack directory, with Blender installed and on your command path:

```bash
blender -b -t 4 --python source/render_review_stills.py
python3 source/compose_previews.py
```

The render-only script reads the native scene and never saves changes to it.
It creates `cockpit-seat-delivery.png`, `cockpit-assembly-delivery.png` and
`cockpit-hero-delivery.png` in `previews/`. The composition script combines these
with the included `cockpit-pilot.png`, writes the four `*-review.jpg` images and
`Astra-Cockpit.jpg`, and records their provenance in
`reports/preview_generation.json`. All paths resolve relative to the scripts.

Python composition requires NumPy and Pillow; the `oidn` Python package is an
optional dependency for denoising. If OIDN is unavailable, the script prints a
clear dependency message. To compose the actual raw renders without that filter:

```bash
python3 source/compose_previews.py --no-denoise
```

The original higher-sample `source/render_previews.py` can regenerate every raw
view, including the pilot, and then save a review camera in the native scene;
the delivered quick workflow above does not perform that source save.

### Rebuild the models

Blender 4.3.2 was used for authoring and export. From this pack directory:

```bash
blender -b -t 2 --python source/build_cockpit.py -- --lod 0 --render --modules
blender -b -t 2 --python source/build_cockpit.py -- --lod 1
blender -b -t 2 --python source/build_cockpit.py -- --lod 2
```

To regenerate the original maps, run `python3 source/build_textures.py` with NumPy
and Pillow installed. The bundled font files make text layout reproducible.
The native file packs its textures, so ordinary editing does not require running
the generators. The generators use the included measured profile and can rebuild
the cockpit on their own; fresh measurement verification still requires the
reference checkout described above. Rebuilding changes delivered files, so rerun
the relevant asset checks and refresh `manifest.json` with
`python3 tools/build_manifest.py` after exports, reports and preview renders are
final. Existing fit reports apply only while their recorded geometry and
animation inputs remain equivalent; geometry changes require a fresh fit run.
Credits and dependency licenses are in `CREDITS.md`.
