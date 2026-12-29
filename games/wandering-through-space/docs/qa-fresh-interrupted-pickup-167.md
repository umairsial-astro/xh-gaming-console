# Fresh ordinary ground pickup interruption acceptance (.167)

Exact parent `0df5468360262329cc99b4fb7330073a4b168fe9`; QA-only fixture, no runtime or asset changes.

From game root:
- Desktop FPP: `node tests/qa-fresh-interrupted-pickup-v167.test.mjs`
- Native landscape TPP: `WTS_MOBILE=1 WTS_TPP=1 node tests/qa-fresh-interrupted-pickup-v167.test.mjs`
- Optionally set `WTS_PREVIEW_DIR` to an existing directory for actual game camera/mesh frame renders.

Both paths PASS from actual clean New Story → Skip, no pre-seeded mission, inventory, user save or direct pose/transaction edits. Normal W walking, E pickup, keyboard ESC and actual menu Save/Resume. Landscape switches normally with X. Actual fixture captures game source rig (71 original joints), original existing authored crate (not a new asset), game camera and native compatibility geometry. Native texture-loading stub is deliberately limited, so images are evidence of motion and visibility, not a PBR/visual quality audit or a physical phone benchmark.

- Reached original crate at x4,z−6. Actual glove grip contact distance on interrupted attempt ~0.801 mm; lift visible at ~0.265 game m, 1.95 active seconds. Held W/D/Space throughout reach/lift did not move the actor. Object visible until transaction completion.
- ESC during actual secured carry, then Save to disposable slot 1; no inventory item or recovery flag persisted. Ordinary Resume reopened same game at exact prior position, restored original crate parent/position/quaternion and zero inventory. Camera selection and crew control remained unchanged.
- E retry: 102 carry frames on both configurations; minimum actual original rig glove contact distance 0.969 mm; monotonic box-bottom lift 0.779256 game m, no ground penetration beyond test tolerance. Original physical object persisted throughout actual carry, no early inventory commit. Native renders show crate above surface and character in actual source pose; FPP shows crate in lower field of view, rear TPP exposes carried object and partly occludes gloves behind body. Contact is checked against actual source glove transform rather than claiming fully unobstructed glove screenshots.
- Successful completion removed physical crate from visibility and committed exactly one habitat-kit. Additional E did not duplicate. Ordinary final pause/save slot 2 confirms exactly one inventory item, recovery flag, crew owner. No real user state or production change.

The tested state-interruption symptom did not reproduce on .167. This evidence does not certify every other item, camera angle, physical device or appearance of the original crate.
