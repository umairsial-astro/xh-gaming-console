# Astra native compatibility glass blend experiment v292 (UNQUALIFIED)
Base exact .55.151 unqualified commit a7502cfa63c314ff0623db77af8f885c2ed1b116. This is a source-only performance experiment, no main/live change, no browser hardware or mobile FPS claim.

Actual low compatibility renderer source-ready crew FPP showed 313,975 accepted source visor fragments (Antropik curved visor, alpha .072) and 109,477 original Astra glass fragments (alpha .085). Actual seated FPP 308,025+146,353=454,378 of 656,506 accepted fragments. Both are untextured, no fog/depth write; existing generic loop processes irrelevant fog, textures and depth-write machinery on every blend. The narrow kernel keeps existing source PBR shade inputs, ordering, exact alpha blend, clip behavior, depth rejection and counters; only when actual original source material identity and Astra cabin context match, and current draw is untextured, unfogged, no depth writes, no source emission or other layers, valid reciprocal depth and sufficient triangle area. Every other source uses existing path. No optics, geometry, source texture, collision, controls, quality, state or save changes. Exterior and other views are unchanged.

Native actual source-ready bridge E/X pilot/exterior/turn/return, actual crew hatch/corridor, pause/resume, source opacity varied and restored. Fixture uses actual low source models and actual registered source image bytes; native compatibility rendering in a DOM/canvas fixture, not measured hardware. Unit random exact 1200 cases, 393 selected kernel, exact RGBA/depth/receivers/depth summaries and counters; invalid parameters fallback. Actual repeated source-glass timings relative to same-source generic oracle: bridge ~46.5→23.8ms, seated ~94.9→55.5ms, changed gaze ~141.9→100.0ms, pilot returned ~81.4→34.4ms on this host. Whole-frame timings variable; no general FPS or exterior improvement claim.

Original renderer first cold transit draw changes independent cache state: two exact generic renderers already differ by 717 RGBA channels (first byte 263932) during the initial cold transition, exact depth, receiver and visible/fragment counters. No cold-cache runtime change here. Independent actual cold source oracle instead compares generic and candidate on the identical pre-call buffers for 2934 real source calls / 560648 accepted glass fragments across actual transit, crew, pause/resume. Every call exact, both depth and receiver unchanged. Full-frame parity uses both generic-initialized caches, then compares each actual source camera frame exactly. This isolates this candidate from unrelated existing initialization behavior.

Run from game directory:
  node --test tests/astra-clear-glass-v292.test.mjs
  node qa/astra-clear-glass-native-v292.mjs
  node qa/astra-clear-glass-repeat-v292.mjs
  node qa/astra-clear-glass-cold-v292.mjs
  node qa/astra-clear-glass-cold-generic-v292.mjs

Do not merge/deploy without full integration qualification and explicit owner authorization.
