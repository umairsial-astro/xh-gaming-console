# Surveyor cockpit: measured source fit

## Reference and coordinate frames

The authoritative fit reference is the existing `jazoone-ship-cut-high-v103.mjs` geometry at commit `10239d00422069c36f698a294a89f14f349429f5`. Its quantized positions already use the Surveyor root coordinate frame; do not apply the older `SHIP_SCALE = 1.15` a second time. Decoded closed hatch and bay parts receive their stored pivots before measurement.

The game uses Y-up, with dimensions assigned in metres. The existing carrier cabin has its own deck frame. Ignoring the ship's later world placement, its transform is:

`hull[x,y,z] = [-deck.x, deck.y + 1.94, -deck.z]`

Source: `carrier-art-v117-dock.mjs` (`makeCabin`) and the matching hull placement. The cabin forward direction is negative deck Z; the hull nose points towards positive hull Z. A Blender authoring transform that preserves deck coordinates on glTF export is `blender[x,y,z] = [deck.x, -deck.z, deck.y]`.

## What was measured

- All high-detail hull triangles and the two closed articulated skins were decoded from the existing assets. The resulting source bounds are approximately **6.3138 × 4.2579 × 13.3224 m** in X/Y/Z. This includes exterior features; it is not cabin volume.
- The 0.0003 m stored position step is preserved. Quantized mesh measurements should not be presented as engineering tolerances or real vehicle dimensions.
- Double-sided ray/triangle intersection finds local ceiling, floor and side surfaces. The report retains raw intersections so source details and thin overlapping surfaces are inspectable.
- No walls have an authored engineering thickness. The imported model is an exterior art asset. Therefore measured usable regions are geometric fitting envelopes for this game asset, not measured real-world pressure-vessel interiors.

## Why the original cabin box cannot be reused as a measured interior

`SHIP_DECK` declares a pilot area 1.90 m wide, 2.18 m tall, from deck Z -4.60 to -2.05. It is a separately authored room, not a shell measurement. At the existing deck-to-hull transform, source roof heights on deck X=0 are about 1.42 m at Z=-3.20, 1.32 m at Z=-3.60 and 1.28 m at Z=-4.60. The declared 2.18 m cabin therefore extends beyond the source exterior if the rooms are overlaid literally. The current carrier view explicitly hides the opaque exterior hull while inside this separate cabin; this is an intentional independent-view arrangement rather than evidence of visible clipping in that mode.

The source nose/cabin is asymmetric around the gameplay origin. Translating the new pilot station laterally to **deck X=+0.65 m** places it under the broader source roof. The proposed detailed asset is consequently a low, seated cockpit, not a full-height stand-up room.

## Recommended asset layout

Use the source cross-sections in `reports/measurement-report.json` for a tapered original liner. The recommended cockpit span is deck Z **-4.45 to -2.08 m**, with an initial width envelope deck X **-0.12 to +1.38 m**. A floor top of deck Y **+0.06 m** avoids the asymmetric forward underside. All final surfaces still require exact fit checks; isolated cross-sections alone do not prove clearance between stations.

The measured stations are included at Z=-2.08, -2.60, -3.20, -3.80, -4.25 and -4.45. The 25 mm liner inset was an initial authoring target, not the final minimum clearance. The final canopy uses the conservative profile in `reports/safe-roof-profile.json`: the minimum source roof over the full sampled cockpit length and a ±30 mm X band, a 30 mm inset, and a further 0.5 mm margin at the seven constrained profile knots. These are authored fitting allowances, not wall thickness recovered from the model. The achieved sampled directional gaps are recorded in the final fit results below.

The existing fitted seat heights can be retained after the lateral offset: cushion top deck Y=0.412 m, nominal eye Y=1.28 m. The reference helmet proxy spanning X=0.40–0.90 and Z=-3.60–-3.00 has a top of Y=1.52 m. A 117-point source scan finds a lowest roof of 1.651684 m over that proxy, giving 131.7 mm of vertical separation. This proxy is not a test of the actual astronaut mesh or of a human range of motion.

Preserve a rear access opening in the new asset. Its new anchor is supplied separately from the legacy centered pilot-door; the host integration must deliberately reconcile the shifted, shorter cockpit with the older room. Do not alter the existing player, seat or door anchors as part of the asset pack.

## Glazing and integration

The high-detail reference is one opaque source hull material with UV-mapped details, rather than independently named transparent window meshes. The original glazing in the cockpit pack can have physical glass materials and distinct window anchors, but adding it inside an opaque source shell does not automatically create a view through the exterior. The eventual host integration may need to separate the corresponding source window faces or use an interior-only view. This pack does not modify the hull.

The source hull remains a fit reference only. It is not bundled into the original cockpit `.blend` or GLBs. The new furnishing, glass, control and seating geometry is original. Retain the existing JazOone/SpaceShip CC BY 4.0 attribution in the measurement credits without implying that the source hull was newly authored.

## Reproduce the measurements

From the repository root, run `python3 games/wandering-through-space/assets/cockpit/tools/measure_source.py --output /tmp/surveyor-measurement-report.json`. Python and NumPy are required. The script reads only the existing source assets and writes the report to the requested path. It never downloads or redistributes the source hull. Compare the `source_files` SHA-256 records if the project has changed.

## Supplemental existing helmet reference

The actual existing Antropik helmet and visor were also evaluated in memory using the repository's `seated` action at time zero, with the actor translated to deck `[0.65, 0, -3.55]` and yaw pi. Five nominal head poses were checked: neutral, yaw ±0.7 rad and pitch ±0.35 rad. Across 20,390 vertex samples, the smallest vertical gap to the authored seven-knot roof curve minus a 23 mm inner frame radius is **119.1 mm**. The actual neutral helmet top is deck Y=1.4263 m; the highest of those five poses is 1.4373 m.

This supplements, rather than replaces, the explicitly broad helmet proxy used in initial layout. It does not test first-person camera shell realignment, all action times or combinations of seat adjustment and body movement. The measured result and source-file hashes are in `reports/helmet-clearance-reference.json`; reproduce with `node games/wandering-through-space/assets/cockpit/tools/check_helmet_reference.mjs --output /tmp/helmet-reference.json`. Source astronaut geometry is not copied into the cockpit pack.

## Final exported asset fit

The final three GLBs were checked independently from the Blender authoring scene. Every unique vertex, triangle centroid and edge midpoint was checked at rest. Animated descendant meshes were checked at every exported keyframe and at quarter intervals between keys. The combined runs contain **10,085,570 sampled surface points**, with all 39 clips represented in each LOD. They found no point outside the tested roof/floor/side envelopes and no missing source-ray coverage. Minimum sampled directional gaps are 19.39 mm, 19.71 mm and 11.53 mm for LOD0, LOD1 and LOD2 respectively. These are directional ray gaps, not certified wall clearances.

The source art mesh is not watertight, so these results describe dense geometric envelope checks rather than proof of closed-volume containment. Final tangent normalization changed shading data after the sweeps. An independent comparison verified identical positions, topology, all mesh world transforms and animation values. Two punctual lights and their empty mount anchors were then lowered below the canopy. Only four non-mesh, non-animated leaf Y translations changed; raw BIN bytes and all mesh world matrices remained identical. The fit reports retain original and final binary hashes, with stage-specific proofs in `reports/fit-geometry-equivalence.json` and `reports/fit-light-equivalence.json`.
