# Independent Eberswalde–Gale HOME roundtrip acceptance (.166)

Exact parent: `3d994f2106185fc407384474d06ccfcba849cbc7`.
QA only: no runtime, version, data, settings, route, asset or control edits.

Run from the game directory:
`node tests/qa-fresh-eberswalde-home-v166.test.mjs`
(optional `WTS_PREVIEW_DIR` for native scanner preview).

**PASS**: fresh ordinary Story entry; HAB deployment and physical finite cassette pickup/stow; manual Surveyor flight using explicitly selected fictional 30× game coordinate pace; actual historical Eberswalde western delta source survey, scan and return to parked Surveyor; physical reboard, finite oxygen and cassette transfers; ordinary HOME selection and visible HUD game heading/range cues for manual return; ordinary landing and physical HAB recovery. No seeded flight/resource/coordinates, automatic steering, teleports or user save.

- Outbound reference arc 8,905.885 game km. Historical CTX source spacing 20.31184 m; displayed native software-low mesh 162.49473 m. Logged source observation approximately −1350 m Mars areoid and 2° displayed mesh gradient, not live sensing.
- Parked Eberswalde: 57.598525% fuel, 0 cabin air, 3.411111% cabin power, crew health 100%. Reboard suit 77.234139%; actual emergency station yielded 100% suit oxygen and debited approximately 4960.926 game seconds from its finite 10800.
- Parked cassette transfer: exactly 14,400 game seconds of cabin air and 80 power points, no fuel creation. Cassette spent; original destination marker remained when HOME selected.
- Return flight: explicit 30× disabled about 31.65 game km before HOME. Actual approach/descent/assisted parking with original controls. Parked 396.096 game m from HOME, 14.62591% fuel, zero cabin air/power, 86.523148% suit oxygen, zero parked clearance; crew health 100%, original hull 37%.
- Physical exit, walked about 397.541 game m back to original HAB entrance and through original outer/inner airlock, both hatches ultimately closed. Final crew health 100%, suit 38.928808% steady while source HAB air decreased to 162084.488 game seconds; HAB power 19.486343%. No automatic resource replenish.
- Final disposable serialized mission retains actual scanner journal, separate HOME and original Eberswalde markers, owner and resources.

Native desktop actual-game source/DOM fixture verification; not a physical handset, hardware FPS benchmark or aerospace simulation. This establishes one fresh supported roundtrip only, not guaranteed all-Mars range. Source-backed scanner measurements are historical and game travel speed/resource timing deliberately fictional. No live publication.
