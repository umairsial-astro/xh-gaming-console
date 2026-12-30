# Original Mars story — ordinary HAB day/night and finite survival QA (.55.168)

Exact corrected parent `d4bf532e505974860ec8eeeb89306403e5708e6f`. Runtime tested from original .168 `0b8a75690740309e4171fc0c14946477418fad21`; recursive remote tree comparison confirms every runtime, source asset, HTML, vendor and native shim blob byte-identical, with only unrelated cockpit-handoff-v182.test.mjs changed. Separate QA-only evidence; no runtime, version, source asset, settings, user save or deployment changes.

## Reproduce

From the exact game checkout with existing native test dependencies: Python lxml, Node sharp and @napi-rs/canvas, existing node-gltf-shim.

```sh
node tests/gale-story-survival-v304.mjs
# Optional private local render output
mkdir -p qa/gale-survival-v304
WTS_QA_OUTPUT=qa/gale-survival-v304 node tests/gale-story-survival-v304.mjs
```

Production HTML/menu/source models and input bindings are exercised. Ordinary menu Original Mars story + Skip intro, look & W/E actions, production input and fixed simulation ticks; no direct clock, player or damage mutation, no save-slot writes. DOM/RAF fixture, not real handset or GPU benchmark. Explicit implemented bunk confirmation advances one simulation hour, using the same existing finite tick/resource system. The camera screenshots are sampled native 480×330 compatibility frames. Mars terrain and weather references are distinct: historical measured Gale geometry, HYG source star catalogue, approximate Mars mean solar time and simulated representative weather, **not actual current observations**.

## Passed central scenario

- Fresh story actual physical crate pickup, walk, deploy HAB, ordinary entry through source outer airlock. Source inner pressure hatch interlock and closure, open connected repair/laboratory/living doors, walk to actual bunk. Crew owner throughout.
- Day outside at 10.6298 LMST, 235.96K (−37°C HUD), 911.87Pa, wind3.91m/s, dust0.01304, 97.31655% suit oxygen. Daylight factor1; health/suit/helmet100.
- Actual bunk UI initially inspected then cancelled without time change. Eight explicit one-hour confirmations, each exactly 3600 game seconds, exactly 3600 cabin air seconds debited and finite power debit; suit oxygen unchanged at96.983796%. At final rest clock18.68705 LMST, day factor0, cabin air147816.488s, power86.5931%, thermal0.
- Real walking back through the same doors and ordinary airlock open/cross. Outside at18.91398 LMST, day factor0, 189.716K(−83°C), 1032.596Pa,4.78586m/s simulated blowing dust, visible source night catalogue ready. Ordinary look-away from the actual HAB exterior showed warm brown daylight sky versus dark warm-dust night with sparse catalogue star points. Native top-center 160×90 viewport sample mean RGB135.19/107.74/87.21 day vs29.57/27.56/25.81 night, approximate display luma112.10→27.86, **not photometry**. Day capture partly obscured in foreground by nearby geometry; no claim of complete landscape view.
- Actual local map open freezes position, time, player supplies, environmental state and owner exactly until close.
- 60 gameplay seconds of ordinary stationary night EVA represents 1800 accepted game seconds. At19.4006 LMST:190.1098K (−83°C),1031.337Pa,4.23363m/s, thermal21.81705% (visible22%), suit99.36305%, helmet99.994787%, oxygen88.457063%, exposure2328 game seconds (previous528). No artificial collision or damage injection. Health100; sheltered HAB air/power unchanged while outside.
- Re-entered actual HAB, pressure hatches operated explicitly. Thermal reduced naturally to4.95784% in shelter; player suit99.359899%. Walked to original equipment rack, E actual backpack, chose physical Pack patch animation, finite stock4→3 and backpack+1, then explicit Use consumed same packed patch, suit restored to100%, helmet unchanged. Subsequent thermal3.66674%, suit oxygen88.30427%; no free health or oxygen.
- Crew owner remains crew; no orbital transfer or user storage writes. Final exact repeated native run exited0, all assertions passed. No reproduced defect requiring production changes.

This verifies one ordinary local source-backed fictional environment/repair loop. It does not establish real Mars weather, unrestricted whole-planet surface fidelity, actual spacesuit safety, or hardware frame rates.
