# Controlled mobile viewport regression (test only)
Baseline: exact .77 game runtime, unchanged in this follow-up.

- Actual public .69 desktop 1363×936 ordinary ground bridge/pilot HUD computed coordinates/alt/speed/pads visible, X and E controls, map, 110×44 inputs, Close44×44, marker (10,−5), full celestial atlas and return, no user settings or saves changed.
- The browser integration cannot emulate/resize the viewport and a local Chromium binary is not available. Actual mobile browser layout/keyboard/phone device performance are not certified.
- Portable native test: WTS_TOUCH_WIDTH=667 or 844 node --experimental-vm-modules --test tests/ground-viewport-audit-v233.test.mjs. Existing exact .77 frame and DOM fixture, real source ground/craft and original touch listeners. Portrait rotation gate remains enforced even with keyboard-shortened dimensions; landscape restores. Focused marker input while shortened to174px viewport retains focus and no pause, commits real X/Z marker with no movement, restore height/close. Actual touch flight/landing/ramp return, held-input rotation pause/resume, same DOM orbital boost restoration. Native lifecycle not actual mobile keyboard rendering.
- No production CSS, runtime, source asset, version, save or settings changes; no new proven defect.
