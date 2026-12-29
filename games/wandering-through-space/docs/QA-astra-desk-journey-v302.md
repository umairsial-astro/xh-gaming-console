# Astra physical desk to Jupiter — native QA, .55.166

Parent: `3d994f2106185fc407384474d06ccfcba849cbc7` (0.10.55.166). This is a test-only artifact, not a game release and not a real spacecraft flight model.

## Reproduction

Run from the existing game checkout:

```sh
node tests/astra-desk-journey-v302.mjs
# Optional private local render evidence, if desired:
mkdir -p qa/desk-journey-v302
WTS_QA_OUTPUT=qa/desk-journey-v302 node tests/astra-desk-journey-v302.mjs
```

Use the existing Node native GLTF shim and installed fixture dependencies (sharp, @napi-rs/canvas, Python lxml). This tests the production HTML/menu/runtime, ordinary keyboard inputs and actual decoded source assets in the native compatibility renderer. It supplies an isolated DOM/device/event-loop fixture and a fixed Date.now reference, not a real browser or actual device. No direct route engage/state seeding, storage writes, settings changes or real-world guidance. Different fresh mission creation dates may slightly change distances. The optional RGB captures use 480×330 software frames. Frame timestamps are supplied to the production update function; they are not a device FPS benchmark.

## Observed passing run

- Ordinary fresh New Game begins on the original bridge at (11.2, −1.73), owner astra-walk. Remote N is denied. Holding D for 113 accepted native movement ticks leads to (11.2, 1.000833), with visible “E · Use navigation desk.” E opens actual desk dialog.
- Explicit game-only Accelerated demo selection of Jupiter, 100000 game km/s with fictional 100× compression. Go closes dialogue; no automatic owner transfer. Actual accepted path advances ~4,000,000 game km before walking; A back to seat raises this to ~22,871,000 while owner remains astra-walk. E explicitly enters pilot, the active route continues.
- In the cockpit, actual independent target angle ~19.4806°; X initially indicates original hovercar source loading (no premature exterior transition); explicit X after readiness gives actual exterior, ~12.6051° target angle. Jupiter is only 53.9 arcseconds angular diameter at ~534,673,919 km range: appropriately tiny, not a missing or enlarged object. Historical Cassini source becomes resident.
- D during the course cancels the autopilot, zeroes route velocity in the game, retains astra-pilot owner. No automatic departure/entry or transfer. An explicit N and new Go start the remaining course. Pause and Resume preserve exact game position, distance, velocity and elapsed simulation clock (141 game elapsed seconds at tested pause), no banked hidden interval.
- Midcourse 218,000,000 game km covered; range ~316,673,919 km, displayed 1.52 arcminute diameter. X independently switches cockpit/exterior while route remains active.
- Completed remaining route: 534,408,257.137 game km, position [−595264028.4612198, 11114360.355134768, −531148580.025782] game km in shared game frame; station keeping at 265,661.8 km mean-center range, zero velocity. Angular radius 0.266294017rad (~30.515° diameter), checked exactly against existing game's body radius/range. Both actual cockpit and exterior CPU renderings were visually inspected; Jupiter is recognizable and clearly textured. Game sample illuminated fraction 0.998303, not a real current observation.
- Actual 2048px registered Jupiter Cassini PIA07782 historical December 2000 cloud mosaic: NASA/JPL/Space Science Institute, [official NASA source](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/). Historical appearance, not live weather.
- Postarrival D/A changes visible camera-relative target direction 12.6051° → 47.9656° → 16.5595°, steering-only position unchanged. Owner remains astra-pilot with exact original Surveyor return anchor.
- Observed 14 local asset reads, 83 texture requests, zero detailed local planetary-terrain files; user settings and save storage remain byte-identical/empty in fixture. No source/runtime changes required. Actual native run exited 0 and every assertion passed.

These are simulated game coordinates, an explicitly selected compressed game pace, and native compatibility QA, not real trajectories, real spacecraft capability, real observations, browser/mobile hardware performance, or proof of continuous landing everywhere.
