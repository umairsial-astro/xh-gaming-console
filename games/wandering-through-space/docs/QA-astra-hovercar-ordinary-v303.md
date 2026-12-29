# Ordinary Astra bridge to hovercar garage and return — .55.167 native QA

Exact parent `0df5468360262329cc99b4fb7330073a4b168fe9`. Test-only evidence, no runtime, source asset, or release changes.

## Reproduce

From an exact game checkout with the existing native QA dependencies (sharp, @napi-rs/canvas, Python lxml, and existing node-gltf-shim):

```sh
node tests/astra-hovercar-ordinary-v303.mjs
# Optional private render output:
mkdir -p qa/hovercar-ordinary-v303
WTS_QA_OUTPUT=qa/hovercar-ordinary-v303 node tests/astra-hovercar-ordinary-v303.mjs
```

The isolated fixture uses the actual production HTML, menu, source loaders, native compatibility renderer, input bindings, realistic fixed tick production simulation, and decoded source assets. It provides a reproducible DOM/RAF fixture, not an actual browser or mobile/PC hardware benchmark. All actions begin with the ordinary New Game menu and actual key/drag events. No seeded world position, direct state mutations, actual user saves, settings changes, or real-world spacecraft operational claim.

## Passing evidence

- Initial bridge owner astra-walk, actor (11.2, −1.73). No initial hovercar allocation, as intended by source deferral.
- Ordinary held S/D keys walked the original connected source interior via explicit E Hatch_3, Hatch_2, Hatch_1, and Garage_Hatch. Each door reached progress 1, and active collision was checked every walk frame. Final garage actor position (−30.1975, 7.1875), visible prompt “E · Board civilian hovercar.” Original textured Lionsharp source mesh 39,389 triangles, native parked source berth (−30.2,0,9.2); existing original asset provenance unchanged.
- E starts actual (explicit, assisted game) garage departure, not manual physical trajectory. Existing shutter collision verified throughout sampled frames. End at (−56, 0.6, 9.2), owner hovercar. Shutter remains outside craft's clearance during closing.
- Production W motion accepted 6m over 60 supplied 16.7ms frames. W+B accepted 24.4m over next 60; boost boolean true, actual original blue exhaust visually present. Release clears boost.
- D rotated game heading from −1.570796 to −2.270796 radians. Subsequent W changed both local X and Z to (−90.989053, 5.334694). Space and Shift changed altitude .6→2.6→1.6. Battery charge decreased; no free replenishment.
- Ordinary pointer drag changed camera position from [−85.788126,4.4,9.715374] to [−87.565539,4.688,11.210028], over 2m displacement independent of unchanged game craft pose and heading. X correctly remains exterior-only per actual game context; no implemented hovercar cockpit is claimed. Native 480×330 source renders visually inspected: original landed mesh, active chase and blue boost, independently moved side camera, and original garage upon return.
- Escape Pause and Resume: exactly preserved mode, hovercar pose/charge, owner, elapsed clock (1482 simulated seconds at tested pause), and return anchor; no paused movement or phantom delay banked. Existing actual source geometry reloads before resume.
- E explicit assisted return reached original garage berth (−30.2,0,9.2), owner astra-walk, valid walking exit beside the craft (−33.4,7.2). Persistent and actual charge both 99.44508333333307%. Source car still visible at berth; same original Surveyor anchor and same carrier station position, exact empty storage. Exit 0, all assertions passed.

This proves the current native bounded fictional hovercar workflow, not real vehicle dynamics, unrestricted travel, first-person cockpit, automatic interstellar movement, or physical-device FPS. No defect requiring runtime change was reproduced. No user save, live website, or main branch was altered.
