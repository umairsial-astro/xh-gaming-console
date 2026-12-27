# Astra expansion · 0.10.53.5

## Playing this build

New Game starts beside the pilot station. Press E or tap Activate Astra pilot. Use Flight Computer or N to select a star system and a destination. Engage autopilot turns the carrier, lights its boosters and approaches the target. The radar recomputes bearings and range from simulated positions. Select Manual, steer with A/D or pitch with the arrows to cancel the course. Use W/S for thrust and Space to brake. Touch controls are on the bottom rail. The flight computer uses a bearing chart when WebGL2 is unavailable.

Choose a planet in the flight computer to inspect its gravity, mass, orbital period, rotation and axial tilt. In WebGL, select Hide weather to inspect its base map when in sight. Show weather restores the animated layers. The Venus surface is a reconstruction. The giant planets show atmospheric bands even with overlays hidden. The fallback chart retains the data and radar. Map credits opens the source list.

When the straight path crosses a catalog body, the flight computer shows Avoiding and the crew watch shows Detour. If a proposed step would still cross the boundary, Astra cuts thrust and displays Clearance hold. Hold S or the S Rev button to back away, or choose a destination and engage again.

Local bridge returns to the Mars scene. A committed course keeps advancing on the bridge and throughout the crew hall, corridors and suites. Leave the pilot seat when local motion has stopped, then use Crew hall or H. Walking and looking around leave autopilot engaged. The corner radar tracks simulated bearings relative to the ship. The gold point marks the destination. Distance, burn phase and remaining time update alongside it. On arrival the display changes to Station keeping. The target and ship move together until manual release. Manual carrier thrust cancels a course. Mission pause, maps, inventory and hidden tabs suspend route advancement. The local Mars position and deep space position use separate frames. Save slots retain the flight computer's state. Arrival provides a close orbital view, with no new surface landings.

While walking on Astra, press H or tap Crew hall. Four corner lifts serve 25 rooms each. Approach a door and use E or the highlighted action. Move to the locker to equip a suit, helmet and oxygen. Each room has one kit per mission. Return through the door or use Esc to leave the deck. Follow the center line to the front bay door to reach the existing hovercar. Boarding, launch and return use the native garage controls. The game streams one room at a time. To pause in place, press P or tap Pause. Resume returns you to the same spot and viewing direction. Choose Save mission and a slot before closing the game to keep that location for another session. Return and Esc still leave the crew deck and clear the saved deck position from the current mission. Previously written slots stay unchanged until overwritten.

## Scientific and artistic limits

- The 70 targets include the Sun, eight planets, Pluto, 46 moons, five sample regions and three nearby stars with six planets. The main belt, Jupiter L4 and L5 Trojans, Kuiper belt and hypothetical Oort cloud are representative volumes. Their display extents and particle densities are illustrative.
- The flight computer treats each star, planet and moon as a reference sphere, including estimated radii. It checks straight segments relative to the body’s sampled motion. The extra 1 km guard, 1.25 km hold altitude and body-relative controls during the first 100 km of escape are fictional. Survey volumes remain traversable. These checks cover manual and automatic flight in the computer, including background routes. They do not model terrain, atmospheres, rings, individual swarm particles, impacts or landings.
- Planet positions use the existing NASA/JPL mean element model for 1800–2050. Satellite positions use fixed mean orbital elements. Reported radii and ranges use km. Rendering compresses depth and imposes a minimum angular size on the target. The game uses fictional slipstream speeds, simplified station keeping and a simulated radar.
- See [planet and star sources](../assets/astronomy/CREDITS.md), [JPL satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) and [satellite physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/). Nearby planet entries include links to the NASA Exoplanet Catalog in the data module. Their phases, surface art, climates and some radii are illustrative. Tidal locking is approximated for satellites. Unsupported spin periods default to an illustrative day.
- Existing Earth, Mars, Moon, Jupiter and atmospheric assets retain their credits. The Sun, Mercury, Venus, Saturn, Uranus and Neptune use [licensed Solar System Scope reconstructions](../assets/astronomy/ORBITAL-MAPS.md) with enhanced colors and artistic fills. Pluto, other moons and distant systems use procedural art. Cloud drift, shear and dust are illustrative. This build has no real-time weather feed.
- The wing and solar retrofit is original indexed geometry in both hull detail levels. Roof power follows the positive vertical component of the simulated Mars sunlight during local piloting. Fictional game masses and a normal inelastic impulse transfer momentum during Surveyor contact. Carrier damping resumes after impact. Brief vacuum debris flashes represent energetic contacts. The ship does not break apart.

## Release instructions for continuing work

1. Read main and any newer changes before starting. Preserve active work and unrelated branches. Assign non-overlapping modules to agents. One integrator owns the game entry point, version and release.
2. Reproduce each problem. Test the active imported modules and existing save slots. Smoke test desktop and landscape touch entry, both render paths, pause, restore and teardown. Run npm test from this directory. Record actual failures and rerun affected checks after repairs. Avoid committing generated previews.
3. Push passing increments to the dedicated branch by fast-forward and update the open PR. Main and live publication require explicit approval after the earlier review block. Check the Pages version and module availability after an authorized release. Record what a player can actually do and remaining limitations. Stop on a conflicting change, reconcile it and repeat the tests. Never force push.

## Remaining work in priority order

1. Unify the carrier, survey craft and hovercar across local and deep-space frames. Preserve return anchors, active flight, moving radar contacts and saves while unifying power budgets. The crew clock now advances navigation independently of the suspended local world. Add continuous spatial transitions at destinations. Extend the stellar flight computer’s high-speed checks to local transitions and non-spherical obstacles.
2. Connect the streamed rooms through animated lift cabins and sliding doors. Model wearable gear on the avatar, add functional equipment, improve lighting and validate traversal through all 100 rooms. Preserve the existing hovercar launch sequence.
3. Replace illustrative maps with licensed measured data where available. Expand named small bodies, satellites, dwarf planets and other known systems with dated sources. Separate real coordinates from sampled populations. Add terrain and location-dependent atmospheric weather to individual worlds where supported, and distinct gas giant flight limits.
4. Expand impact response across vehicles and debris with contact normals, energy-dependent damage, angular momentum, breakup, lighting and vacuum-safe audio. Benchmark mobile memory, loading and frame time at each stage.


## 0.10.53.1 verification record · 27 December 2026

- Reproduced a frozen course after entering Crew hall. Two seconds of walking advanced the prior course timer by zero. The crew renderer now ticks the same navigation state once per visible frame, separately from avatar motion. Only a committed course or station lock runs in the background. Free manual flight stays in the computer.
- Added a four-Hz readout and shared bearing projection for the crew display, computer radar and fallback chart. Bearings use the carrier heading, independent of the crew camera. Ring distance represents angle from straight ahead. Physical range appears in the text.
- Verified every catalog course through mid-flight save, load, arrival and a single arrival notice. Checked the Mars return anchor, pilot override, walking input, overlay and hidden-tab guards, paused state, radar bearings and moving contacts.
- In desktop keyboard and 844 × 390 touch emulation using the compatibility renderer, flew from Mars toward Proxima Centauri, left the computer, exited the pilot seat, walked in the hall, reached station keeping, reopened the computer and released autopilot. The readout disappeared on manual release.
- An initial full WebGL desktop keyboard attempt timed out entering the pilot seat under concurrent load. The full WebGL retest using the interaction button and keyboard passed from launch through return and manual release. A separate WebGL hall test reached Earth and confirmed cleanup. No physical phone performance claims.
- Full regression run on this revision passed 532 of 532 tests with no skips. Staged for PR #1 only.


## 0.10.53.2 verification record · 27 December 2026

- The previous crew renderer stored room and camera coordinates in local variables only. A versioned mission field now records the active hall, corridor or suite, wing, position, yaw and pitch. This uses the existing browser save slots and recovery mechanism. No separate autosave or server storage was introduced.
- Pause retains the pose through renderer teardown. Explicit deck exits clear it. Older saves use the native ship position. Invalid rooms, mismatched wings, blocked coordinates and incompatible vehicle ownership cannot restore a deck over an active pilot or hovercar.
- The slot and interrupted-session tests round-trip all 100 suites, four corridors and the hall. They check the flight computer route, return anchor and issued gear. The browser test uses a seeded Suite 100 save to check both pause and a fresh page load, taking a kit once, and a subsequent save after leaving the deck.
- To repeat the browser checks with Python Playwright and Chromium, run `python qa/crew-resume-v162.py keys`, `python qa/crew-resume-v162.py touch` and `python qa/crew-resume-v162.py gl` in the game directory. Each run uses a temporary browser profile and a loopback server.
- Desktop WebGL, desktop compatibility mode and 844 × 390 touch emulation passed the Suite 100 scenario. A physical phone was not tested. Full regression run passed 535 of 535 tests with zero skips. Staged on PR #1 only.


## 0.10.53.3 verification record · 27 December 2026

- Reproduced a manual crossing through Mars at 300,000 game km/s in a single 0.1 s step. The new sweep detects the first entry even when both endpoints are clear. A moving Mars could immediately overtake reverse thrust after the stop. A departure now tracks the body locally before returning to free flight.
- An initial route sweep caught three false stops. A turn around Jupiter ran into the departure moon on Callisto to Adrastea and Thebe to Adrastea or Metis. Guidance now checks the diversion itself for another obstacle, with a maximum of four turns per step. The final sweep still stops any unsafe motion.
- The focused tests cover both directions, a moving center, sub-metre closure, misses, a long interstellar chord, near-side hold, reverse thrust, saved diversion, crew warnings and all three moon departures.
- Run `node qa/flight-routes-v163.mjs` and repeat with `--moving`. Starting at 00:00 UTC on 27 December 2026, all 4,900 ordered pairs including same-body commands reached station keeping in both passes. At 0.25 s per step, 437 fixed-position routes and 440 moving routes needed a diversion. This check covers a single starting epoch.
- `python qa/flight-clearance-v163.py` opens the flight computer directly with a seeded manual approach. Desktop Chromium WebGL at 960 × 540 and touch emulation with the fallback chart at 844 × 390 both stopped at Mars, reversed via keyboard or touch, coasted, boosted to Earth, reached station keeping and closed without page errors. The first software WebGL run timed out waiting for Earth during a concurrent test run. The repeat passed with a longer wall-clock allowance and the same flight simulation. No physical phone or full launch performance was measured.
- Full `npm test` passed 545 of 545 tests with zero skips. Staged for PR #1 only.


## 0.10.53.5 verification record · 27 December 2026

- PR #1 merged with approval at 45b4403. Pages served the 0.10.53.3 entry and flight clearance module. During preparation of the planetary update, main advanced to 3a3d36d (0.10.53.4). Integration restarted from that exact tree to retain its six 2K maps, drift model, credits, data and tests. The earlier parallel prototype was set aside.
- The eight planet profiles add mass from the existing JPL catalog. A weather switch reveals the underlying map without removing the planet's rings or stopping its rotation. Mars now uses a separate dust density mask instead of reusing the ice-cloud image. Mercury remains airless. The licensed solar illustration does not show current solar activity.
- Main belt rocks occupy separated annuli. The two Jupiter Trojan groups form curved swarms. Kuiper groups include inclined icy bands. The hypothetical Oort sample spans a sphere. These are deterministic, exaggerated illustrations with three instanced meshes each. No particle represents a specific measured orbit.
- The views remain orbital. This increment does not add landable terrain, measured weather time series or a census of every Solar System body.
- With Playwright and Chromium, `python qa/planet-views-v164.py` checked WebGL rendering for all eight planet maps, Sun, Moon and all five regions on desktop and 844 × 390 touch emulation. Both exercised the Venus weather switch, Mercury and Kuiper controls and exit. A separate WebGL-disabled mobile check selected all planets and regions, engaged Oort and returned to manual. No physical phone performance claim.
- The integrated regression run passed 549/549 tests with no skips. After refining the NASA-sourced region descriptions, 25 focused tests and the mobile chart check passed. Named Trojan members are examples only, not tracked individual objects.
