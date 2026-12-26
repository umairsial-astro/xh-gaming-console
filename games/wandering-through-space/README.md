# Wandering Through Space
X HORIZON Gaming Console — an unreleased civilian deep-space survival game.

Development entry: https://umairsial-astro.github.io/xh-gaming-console/games/wandering-through-space/

Version 0.4 builds on a playable 152 m × 152 m fictional crash site after a three-shot visual cinematic. The player can walk, sprint, jump, look around in first/third person, view a local map, examine the backpack and life-support readings, recover and deploy emergency shelter, refill from a finite oxygen reserve, inspect the damaged craft, pause and save to three local browser slots. The model encyclopedia includes a decimated NASA EMU reference and original 3D concept models and in-place information exclusively inside Options. The crash site includes original textured regolith, fog, jointed avatar, adaptive views and nonmusical suit-internal breathing/steps. The scene uses local Three.js WebGL2 with explicit lower-fidelity CPU fallback. The global galaxy, real planetary terrains, interiors, rover driving and flight are not built yet; do not treat this as a finished release. The unknown world is intentionally fictional, with its chosen environment parameters documented in src/surface-physics.mjs. Simulation is educational gameplay, not operational guidance.

Local static hosting from repo root: `python3 -m http.server 8000` then /games/wandering-through-space/. Use HTTP, not file://. No database, paid service or external runtime CDNs. Desktop: WASD/arrow keys, mouse or drag look, Space jump, Shift sprint, E interact, I backpack, M map, Esc pause. Touch devices: left joystick or directional buttons, drag surface on right to look, Run/Jump/Interact/Map/Backpack/Pause buttons.

Run `node --test games/wandering-through-space/tests/*.test.mjs` from repository root. See BUILD_PLAN.md for test evidence, priorities and release gates; assets/CREDITS.md for source provenance. Keep the catalog empty until a mature end-to-end build passes desktop and mobile tests.
