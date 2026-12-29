# Unqualified cold Astra bridge Surveyor cockpit demand experiment

Exact parent: 0.10.55.167, commit `0df5468360262329cc99b4fb7330073a4b168fe9`; tree `a8204585ce6a069ed842ee1f610ee07a39e9042f`.

## Scope

The original fresh orbital Astra startup creates a synthetic local Surveyor flight return anchor. The inherited constructor's syncCabin sees the anchor's piloting flag and creates a second, inactive ground Surveyor interior when the actual walking owner and camera are on the carrier bridge. The actual docked cabin later uses a distinct original interior. This requests `assets/cockpit/models/surveyor-cockpit-lod2.glb` (1,314,296 bytes) and retains its inactive authored geometry/textures before any cockpit gameplay.

Use the existing strict fresh software FPP bridge deferral predicate, excluding the independent Astra Mars ground and crew chapters. Do not create the dormant source during orbital bridge/exterior exploration. When the crew explicitly opens the Surveyor access or enters its cabin for a legitimate local dispatch, prepare the same ground source through the existing local-source gate without reparenting the active camera/astronaut. The separate actual docked cabin still loads normally. Explicit undock and orbital recovery require genuine ground source readiness; on failure, preserve owner/position and allow explicit retry. Existing source cockpit borrowing/restoration on manual flight/return remain unchanged. No mission/schema/settings/quality, imagery, geometry, navigation or release imports/version pins change.

## Actual native qualification

Node native DOM/source fixture, actual source models, meshes and compatibility renderer; not hardware browser/GPU/phone FPS. A fixed fixture clock makes exact baseline and candidate renders comparable. Fresh ordinary New Game -> E pilot -> X exterior -> X/E crew -> actual walk through bridge/transit/crew/dock, hatch/stairs, enter original Surveyor cabin and pilot-side aisle -> explicit E undock -> first manual cockpit -> explicit assisted R return to preserved game surface anchor at x/z=0 and altitude=170 m. No saved slots or user settings.

Both paths matched RGBA SHA256, Float32 depth SHA256, receiver SHA256 and scanned/visible/fragments/shadowed counters at six checkpoints. Baseline source GLBs request phases: new bridge, actual docked cabin. Candidate: local dispatch demand, actual docked cabin. No third request on manual transition and return. The exact same prepared source cabin is borrowed into manual space and restored to the original local ground scene.

Initial logical unique geometry/material texture traversal, deduplicated by source object/image identity over the active and retained scene roots (not process memory):
- bridge: 1,314 -> 520 unique geometries, 55,857,152 -> 48,058,368 logical decoded RGBA bytes, 13,857,056 -> 12,109,302 logical geometry attribute/index bytes.
- exterior: 1,317 -> 523 unique geometries, 87,019,520 -> 79,220,736 logical RGBA bytes, 14,969,962 -> 13,222,208 logical geometry bytes.
- cold request removed from bridge/exterior: exact 1,314,296-byte cockpit GLB, later requested on real local demand. These are asset/logical memory measurements, not guaranteed browser network transfer or RAM savings. Native wall timings vary with shared host contention; no FPS/startup-speed claim.

Controlled first source HTTP 503 then delayed retry: docked cabin source remains independently ready. Attempted explicit undock during delay does not change owner/position/camera. Source completion does not auto-undock. Explicit subsequent E enters exact original manual source and returns to the preserved ground anchor. Six render signatures also match held .167.

Focused original startup gate, hover exterior source action, rover source and Surveyor cockpit disposal tests passed 4/4. Original story/saved/other chapter source routes are not changed by this fresh-only predicate.

## Reproduce

From game directory with existing native QA dependencies installed:

```sh
WTS_TIER=low WTS_VERIFY_167_RENDER=1 node --import ./qa/cold-source-load-hook-v306.mjs qa/cold-surveyor-cockpit-demand-v306.mjs
WTS_TIER=low WTS_VERIFY_167_RENDER=1 WTS_COCKPIT_FAULT=1 node --import ./qa/cold-source-load-hook-v306.mjs qa/cold-surveyor-cockpit-demand-v306.mjs
node --test --test-concurrency=1 tests/surveyor-cockpit-lifecycle-v243.test.mjs tests/rover-cabin-demand-source-v239.test.mjs tests/astra-startup-source-gate-v174.test.mjs tests/hover-pilot-exterior-demand-v210.test.mjs
```

The optional `WTS_VERIFY_167_RENDER` flag asserts the exact six immutable .167 source frame signatures, not a permanent visual freeze for unrelated future art changes. In later builds run without it to test lifecycle/owner/first-frame readiness. This is an unqualified experiment; main/live are unchanged.
