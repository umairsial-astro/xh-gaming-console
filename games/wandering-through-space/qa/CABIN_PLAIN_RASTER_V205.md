# Native source compatibility renderer: opaque cabin fast path

This is a software-renderer-only optimization, not a graphics preset or LOD change. It selects the existing interior/exposure depth-tile context once per draw. Large, untextured, unfogged, opaque, depth-writing triangles with finite safe reciprocal depths and no handoff mask use the same barycentric sample positions, interpolation, depth comparison, receiver writes and dirty tiles as the generic method. Textured, transparent, clipped, fogged, small or unsafe inputs fall back to the original generic method. The source geometry, lights, material values, camera, gameplay state and save format are unchanged. The generic `DepthBuffer.prototype.triangle.toString()` was byte-identical before and after the change (SHA-256 `aa1104454188c6fdc6833954ee8bba6e2387b404e7b5da10cff0a5cd1aaf232c`). This is a verification record, not a permanent restriction on legitimate future generic-renderer changes.

## Portable regression (no additional dependencies)

From the game root, run `node --test tests/cabin-plain-raster-v205.test.mjs`. The generic method is the executable oracle. A QA-only subclass counts actual fast-path calls; no deployed runtime or shared prototype is mutated. The deterministic 2,100-triangle sequence exercises 553 selected fast calls and all fallback paths (transparency, textured source, fog, handoff mask, depth-write off, receiver, non-finite/extreme reciprocal depths), comparing exact RGBA bytes, Float32 depth, receiver mask, tile minima/dirty flags, counters and filter budget after each comparison. The test passed 1/1.

## Optional native source benchmark

Run `node qa/cabin-plain-raster-native-v205.mjs` with Node.js and the optional local QA packages `sharp` and `@napi-rs/canvas` available. It uses relative paths from the game checkout and refuses external network requests; dependencies are QA-only, never required by the game. It loads the actual repository station low shell and interior detail GLBs, Astra carrier deck (control/transit/crew/hatches), and actual animated bridge console. The benchmark uses 480×330, five views, stationary and slightly moving cameras, 30 paired frames per view with alternating order; first six frames are warm-up. Health display values change every seven frames in a disposable native mission. The generic oracle is an isolated in-memory import of the current module with only dispatch pointed at the existing generic method, not a duplicate file or a production renderer hook. Mission JSON is unchanged by each draw. Actual RGBA, depth, receiver mask and visible/scanned/fragment/shadow counters must match byte-for-byte on all 300 frames.

Original source comparison (exact 0.10.55.38 source baseline vs final fast-path candidate, median warm-frame ms, one shared-cloud run):

| Source view | Stationary generic → candidate | Moving generic → candidate |
|---|---:|---:|
| Bridge cockpit | 21.61 → 18.12 | 27.27 → 24.95 |
| Transit | 24.13 → 22.28 | 55.44 → 48.45 |
| Crew | 59.25 → 41.48 | 35.53 → 31.87 |
| Garage shell-only sample | 0.49 → 0.48 | 3.08 → 2.62 |
| Exterior | 15.38 → 14.98 | 64.70 → 64.99 |

All 300 source frames were exact. The portable generic-dispatch-only rerun also passed 300/300; bridge 28.52→24.56 /32.52→30.01, transit38.44→29.35 /68.46→62.88, crew26.31→16.65 /21.16→15.85 ms. The garage sample includes original shell geometry, not the complete dock/garage interaction fixture. Cloud scheduling creates substantial timing variance, especially exterior and p90; the exterior keeps the unchanged generic raster loop rather than claiming a speedup. These are native CPU raster times, not live browser/mobile/GPU FPS guarantees. Real gameplay release QA remains separate. Rejected earlier inline and per-triangle-dispatch candidates are not part of this patch.
