# Historical regression fixture requalification

Base: exact 0.10.55.66 candidate c99c39a3f4f6e08537ad5769d5be5ec7183daa9c, not yet live. Test-only branch; no production modules, assets, gameplay, main, or public deployment changed.

10 historical failures corrected and individually/integrated re-tested:
- Current native manual cruise hold: flight telemetry MANUAL HOLD, control ON and aria-pressed true; actual travel, cancel and pause/resume still tested.
- Current expanded Solar System chart: actual native map matches current source-backed station map at 540/320 px; compact view preserves original local chart 256 px. Ownship source position exact, no mission mutation.
- Ground handoff: clone depth-write follows actual source material; opacity follows actual blend, keep positive depth-writing terrain; two real source locations and eight altitudes each rendered.
- Current 43-model catalog: exact historical 37-entry prefix hash, explicit six authentic appendices, source identities, focus/filter/guide disposal and native mobile/desktop 12 pace options remain verified.
- Four native hovercar/rover cases: current outer shutter interlock holds four ticks on first departure; held craft unchanged; bounded actual 185-tick launch, 241-tick return, valid −58 m airborne saved position exact; unsafe legacy −48 m correctly recovers to −54.5 m preserving charge/yaw. Locked third-person camera and mobile controls remain verified.

Combined targeted 7/7 + 3/3 pass; no game code modified, three remaining historical cases under investigation. This is not a new full green run or physical phone verification.

Remaining three historical cases requalified: native route hatch waits for real deferred source and fresh explicit interaction; bridge controls use actual +X source pilot mount and real X camera with lazy exterior guard; native current Moon return world goes through actual source hatch readiness (including GLTF fixture support), all original physical positions/rooms/stairway and semantic action labels preserved. Targeted 3/3 passed, thus all original 13 historical failing cases have individually/integrated targeted passes; full native rerun pending.

Full combined native regression completed: **968 tests, 968 passed, 0 failed** (259.407 seconds, `node --experimental-vm-modules --test --test-concurrency=4 tests/*.test.mjs qa/*.test.mjs`). The exact .66 runtime remains unchanged; these are recovered tests against current native behavior, not 13 newly repaired production defects. No real-device FPS or new live verification claimed.
