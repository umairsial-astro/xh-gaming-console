# Astra expansion · 0.10.53.1

## Playing this build

New Game starts beside the pilot station. Press E or tap Activate Astra pilot. Use Flight Computer or N to select a star system and a destination. Engage autopilot turns the carrier, lights its boosters and approaches the target. The radar recomputes bearings and range from simulated positions. Select Manual, steer with A/D or pitch with the arrows to cancel the course. Use W/S for thrust and Space to brake. Touch controls are on the bottom rail. The flight computer uses a bearing chart when WebGL2 is unavailable.

Local bridge returns to the Mars scene. A committed course keeps advancing on the bridge and throughout the crew hall, corridors and suites. Leave the pilot seat when local motion has stopped, then use Crew hall or H. Walking and looking around leave autopilot engaged. The corner radar tracks simulated bearings relative to the ship. The gold point marks the destination. Distance, burn phase and remaining time update alongside it. On arrival the display changes to Station keeping. The target and ship move together until manual release. Manual carrier thrust cancels a course. Mission pause, maps, inventory and hidden tabs suspend route advancement. The local Mars position and deep space position use separate frames. Save slots retain the flight computer's state. Arrival provides a close orbital view, with no new surface landings.

While walking on Astra, press H or tap Crew hall. Four corner lifts serve 25 rooms each. Approach a door and use E or the highlighted action. Move to the locker to equip a suit, helmet and oxygen. Each room has one kit per mission. Return through the door or use Esc to leave the deck. Follow the center line to the front bay door to reach the existing hovercar. Boarding, launch and return use the native garage controls. The game streams one room at a time and returns saved players to their original ship location.

## Scientific and artistic limits

- The 70 targets include the Sun, eight planets, Pluto, 46 moons, five sample regions and three nearby stars with six planets. The main belt, Jupiter L4 and L5 Trojans, Kuiper belt and hypothetical Oort cloud are representative volumes. Their display extents and particle densities are illustrative.
- Planet positions use the existing NASA/JPL mean element model for 1800–2050. Satellite positions use fixed mean orbital elements. Reported radii and ranges use km. Rendering compresses depth and imposes a minimum angular size on the target. The game uses fictional slipstream speeds, simplified station keeping and a simulated radar.
- See [planet and star sources](../assets/astronomy/CREDITS.md), [JPL satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) and [satellite physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/). Nearby planet entries include links to the NASA Exoplanet Catalog in the data module. Their phases, surface art, climates and some radii are illustrative. Tidal locking is approximated for satellites. Unsupported spin periods default to an illustrative day.
- Existing Earth, Mars, Moon, Jupiter and atmospheric assets retain their credits. Other globes use original procedural art. Cloud drift is a visual effect. This build has no real-time weather feed.
- The wing and solar retrofit is original indexed geometry in both hull detail levels. Roof power follows the positive vertical component of the simulated Mars sunlight during local piloting. Fictional game masses and a normal inelastic impulse transfer momentum during Surveyor contact. Carrier damping resumes after impact. Brief vacuum debris flashes represent energetic contacts. The ship does not break apart.

## Release instructions for continuing work

1. Read main and any newer changes before starting. Preserve active work and unrelated branches. Assign non-overlapping modules to agents. One integrator owns the game entry point, version and release.
2. Reproduce each problem. Test the active imported modules and existing save slots. Smoke test desktop and landscape touch entry, both render paths, pause, restore and teardown. Run npm test from this directory. Record actual failures and rerun affected checks after repairs. Avoid committing generated previews.
3. Push passing increments to the dedicated branch by fast-forward and update the open PR. Main and live publication require explicit approval after the earlier review block. Check the Pages version and module availability after an authorized release. Record what a player can actually do and remaining limitations. Stop on a conflicting change, reconcile it and repeat the tests. Never force push.

## Remaining work in priority order

1. Unify the carrier, survey craft and hovercar across local and deep-space frames. Preserve return anchors, active flight, moving radar contacts and saves while unifying power budgets. The crew clock now advances navigation independently of the suspended local world. Add continuous spatial transitions at destination and checks against high-speed intersections.
2. Connect the streamed rooms through animated lift cabins and sliding doors. Persist deck location, model wearable gear on the avatar, add functional equipment, improve lighting and validate traversal through all 100 rooms. Preserve the existing hovercar launch sequence.
3. Replace illustrative maps with licensed measured data where available. Expand named small bodies, satellites, dwarf planets and other known systems with dated sources. Separate real coordinates from sampled populations. Add terrain and location-dependent atmospheric weather to individual worlds where supported, and distinct gas giant flight limits.
4. Expand impact response across vehicles and debris with contact normals, energy-dependent damage, angular momentum, breakup, lighting and vacuum-safe audio. Benchmark mobile memory, loading and frame time at each stage.


## 0.10.53.1 verification record · 27 December 2026

- Reproduced a frozen course after entering Crew hall. Two seconds of walking advanced the prior course timer by zero. The crew renderer now ticks the same navigation state once per visible frame, separately from avatar motion. Only a committed course or station lock runs in the background. Free manual flight stays in the computer.
- Added a four-Hz readout and shared bearing projection for the crew display, computer radar and fallback chart. Bearings use the carrier heading, independent of the crew camera. Ring distance represents angle from straight ahead. Physical range appears in the text.
- Verified every catalog course through mid-flight save, load, arrival and a single arrival notice. Checked the Mars return anchor, pilot override, walking input, overlay and hidden-tab guards, paused state, radar bearings and moving contacts.
- In desktop keyboard and 844 × 390 touch emulation using the compatibility renderer, flew from Mars toward Proxima Centauri, left the computer, exited the pilot seat, walked in the hall, reached station keeping, reopened the computer and released autopilot. The readout disappeared on manual release.
- An initial full WebGL desktop keyboard attempt timed out entering the pilot seat under concurrent load. The full WebGL retest using the interaction button and keyboard passed from launch through return and manual release. A separate WebGL hall test reached Earth and confirmed cleanup. No physical phone performance claims.
- Full regression run on this revision passed 532 of 532 tests with no skips. Staged for PR #1 only.
