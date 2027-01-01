# Wandering Through Space — production plan
Status: public development build 0.10.55.121 (owner-approved and verified); isolated 0.10.55.144 native-qualified (Gale exterior ambient scope; .144 not approved). No game catalog card until release gates are met.

Current verified progress (26 December): source-backed Mars and Moon terrain, bounded MOLA16 region streaming, original source astronaut/Surveyor/rover/HAB/Astra, independent local manual controls and physical connected deck/dock access, 6 planetary source observations, real solar clocks and catalog star field, source-only audio, touch-only current gameplay controls and a direct development link. These are not a complete game or a global high-resolution DEM. Physical-phone/GPU end-to-end verification, complete original narrative and expanded planetary/stellar locations, quality review and final catalog publication remain pending. See the latest README version notes for exact scope and tested limits.
## Product vision
Survival-led civilian space exploration from a fictional research mission on Earth to a lost astronaut at the edge of an uncharted world. Full story, independent local saves, PC and touch controls, first/third person, habitat/ship/rover, resource management, scientific map and traversal. Keep known astronomy distinct from fiction.

## Milestones (implement and test in order)
- [x] M0 game folder, menu UI, phase-1 local state and save slots, settings UI, three-scene story, early scientific guide and development checkpoint.
- [~] M1 scene runtime (first 3D renderer/cinematic/guide implemented, playable world and input still pending): WebGL2/appropriate engine, error fallback, fixed-step render loop, device quality profiles, orientation/touch + keyboard controls, inactivity pause, leak tests, native/proportional lighting.
- [ ] M2 crash site: 1.8 m astronaut and proportional fictional Surveyor, deterministic metre-based terrain, walk/jump/looks/FPP/TPP, collision, actual HUD and hover/pickup interaction, close-field LOD. No placeholder primitive claim of photorealism. Establish original 3D models and textured materials with origins/licences; test real device GPU.
- [ ] M3 known-object data and maps: verified NASA/JPL Horizons/planet fact tables and ESA Gaia astrometry; convert units into versioned SI catalog, preserve frame/epoch/uncertainty. Milky Way overview, stellar neighbourhood, system map and terrain map are independent coordinate spaces. Show user marker and distances; mark/bookmark, click expand. Avoid invented exact locations; display catalog completeness and simulated/unobserved areas. Use separate files per region, fetch only current region + sparse galaxy index.
- [ ] M4 planetary surfaces: mapped Earth/Moon/Mars use verified licensed imagery/DEM tiles where coverage exists, with explicit resolution. Model other known worlds only to level supported by observations; gas giants are atmospheric exploration, no fake ground. Unknown worlds procedural and labeled; atmospheric, light, temperature and gravity ranges sourced or fictional specified, not invented measured properties. Terrain tile streaming, LOD seams and deterministic origin shifts.
- [ ] M5 survival: sol count tied to local solar day (with configurable game clock acceleration), health, suit/helmet, oxygen, energy/thermal and consumables, safe game abstraction of physical systems, inventory/backpack, equipped-hand view, condition/missing equipment warnings, field guide; limited supplies deplete deterministically. Sim model is educational, not a real EVA procedure. Local save migration/regression tests.
- [ ] M6 actual hab, ship/rover spaces: enter and leave through doors, modeled interior, usable resource storage and instruments with inventoried functions, repair/build loop, life-support replenishment, rover operation and deployment to feasible targets. Civilian craft only.
- [ ] M7 flight/exploration: known objects and physical distance displays, sparse galaxy catalog, non-intercept civilian navigation; gravity/lighting/temperature/atmosphere, time advancement and fictional warp convention clear. Entry/exit presentation and environmental hazards approximate atmospheric phenomena rather than engineering guidance. Actual transitions preserve state and load/unload assets. No real weapon, guidance, targeting or attack functionality.
- [ ] M8 art and audio: original or licensed object models/textures, original non-musical SFX and adjustable audio; avoid copyrighted music. Add appropriate natural astronomical visualizations (e.g. pulsar, supernova) labeled measured vs illustrative. Resource/asset licensing registry and quality tiers.
- [ ] M9 final QA: actual desktop + real touch/mobile device with GPU, FPP/TPP, map, survival, habitat, rover, interiors, flight, local save/restore all end-to-end; deterministic simulation fixtures and no severe bugs, frame time budgets and memory measurements, no unsupported science claims. Verify stable deployed game. Only then register card in games/catalog.json; verify Live Odoo console Play → game → quit/back.
## Physical and rendering architecture
Use metres/kg/seconds/K/Pa for simulation, double-precision JS numbers with explicit epoch and reference frame for astronomical positions; never submit galactic distances to GPU floats directly. Separate galactic coordinates (pc), system coordinates (AU display), near-surface local ENU metres. Floating origin recenters render space without changing physical position. Camera and astronaut/ship scales remain actual within local scenes; if map symbol sizes are exaggerated, label them. Orbital approximate elements are not “live ephemeris”; use verified epoch/resolution and measured/approximate/fictional tags. Full Milky Way cannot be known object-by-object; Gaia catalog has observational limits. Stars and unobserved terrain may be procedural but must be identified. A black hole cannot be escaped from inside the event horizon; the narrative displacement outside it and warp are explicitly fiction.
## Streaming budget
GitHub Pages free published site size limit 1 GB and soft bandwidth 100 GB/month. Do not upload 3–4 GB or paid storage without user approval. Launch shell target <= 1 MB compressed before initial world, target first world <= 20 MB compressed, subsequent region-specific assets on-demand; cap typical simultaneous decoded textures/geometry and monitor actual memory, avoid eager galaxy asset downloads. Texture tiers and mipmaps, KTX2/WebP where supported, GLB mesh compression where feasible with pinned local decoders, object/material instancing, small draw-call count, streamed DEM/terrain chunks, deterministic local generation, abort stale requests, dispose GPU buffers/maps and listeners on region transitions. Aim 60 FPS desktop/30 FPS mobile on real hardware, not claim benchmarks without tests; dynamic render scale and quality modes preserve world physics.
## Save/versioning
Namespace xh.wandering-through-space.v1. Three user-chosen local slots, explicit overwrite confirmation, JSON version + timestamp. No real account data, calls to external server, analytics or database; local storage may be partitioned by embedded browser. Preserve old saves across builds via tested migrations, document if incompatible. Catalog is unchanged until complete.
## Sources (initial, no third-party assets copied yet)
- NASA Planetary Fact Sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/ ; notes https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html
- NASA Spacewalk Spacesuit Basics: https://www.nasa.gov/centers-and-facilities/johnson/spacewalk-spacesuit-basics/ ; pressure garment and PLSS overview.
- NASA Black Holes: https://science.nasa.gov/universe/black-holes/ ; event horizon boundary.
- ESA Gaia mission: https://www.esa.int/articles/about-us/directorates/science/frequently-asked-questions-about-gaia ; retrieve exact catalog releases, epoch, and quality flags before publishing data.
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits .
- For assets record exact source, creator, terms, derivations, and usage; NASA insignia/logos restricted, no assumption all NASA-linked media are public domain. Use original menu canvas/CSS art.
## Build log
2026-12-26: 0.1.0 folder, core local state/menu/story. Opening story intentionally ends in a development checkpoint. No actual 3D world, HUD, physiology or gameplay claims yet. Do not publish card.

2026-12-26 12:44 PKT: user rejected generic interface and text-only prologue; focus exclusively on this game, pause every other task; move 3D object/equipment library inside Options, actual models and in-place information only, no guide in play. Revised art direction carbon/ivory/copper, 3D mesh-rendered visual cinematic with authentic NASA Earth and black-hole imagery, original Surveyor crash environment and three scenes timed to subtitles. Vendored Three.js r180 MIT (~720 KB JS), geometry viewer for 8 original models, WebGL2 with CPU mesh-rasterization fallback (no claim of GPU fidelity in software); scene-loaded assets, cleanup on exit. Credits under assets/CREDITS.md. Tests 9/9 Node so far; live 0.2 deployment/visual tests pending. New menu entry src/menu-v02.mjs and styles-v02.css, index switched; old 0.1 assets retained for cached development pages only. Do not use old index story text or separate Field Guide button. Next implement actual local metre-scale walkable world, collision, fixed-step input, FPP/TPP and HUD survival, then map, habitat, resources and other milestones. No catalog card.

2026-12-26 13:00 PKT: Pages build #32 for e5f17bd passed. Live desktop 1363×936 verified four main menu buttons, local NASA-authored globe texture loaded 1024 px, Options-only eight-item library with visible 3D astronaut/Surveyor/Earth, rotation and reset controls, visual story progresses to crash checkpoint without guide. Cloud browser uses software rendering; actual GPU quality and phone-device performance still pending. A CPU near-plane terrain projection artifact was observed and reproduced by math fixture; fix included in 0.3.

2026-12-26 13:06 PKT: 0.3 first playable local crash world implementation. Physics in SI; flat initial spawn, deterministic triangular ground matching the visual mesh; local fictional environment with g=3.92 m/s², 238 K, 780 Pa, 91,200 s sol, 30× simulation clock; 152 m region, 1.55 m/s walk, fictional 3.6 m/s sprint, jump under gravity, collision and bounded local coordinates. FPP/TPP camera, keyboard/mouse and touch joystick/arrows, pause, backpack, finite oxygen consumption and refill, recover a kit and deploy a habitat (exterior only), local mini-map and expanded metre grid, current objective. Old 0.1 checkpoint saves migrate to local world, positions and resources persist. Near-plane clipping fixes terrain appearing behind camera and still uses explicit compatibility rendering. 19/19 Node tests passed including ten new terrain, movement, jumping, collision, recovery/deployment, oxygen, save, look and clipping fixtures. Live 0.3 integration still pending. Remaining: actual interiors/rover operation, map expansion to physically sourced catalog and markers, real textures/terrain, improved astronaut and assets, craft travel, audio/performance QA; no catalog card. Prioritize play-loop desktop/mobile live regression before calling any milestone complete.

13:09 PKT: Live 0.3 desktop 1363×936 (software compatibility) confirmed WASD coordinate movement, kit recovery, inventory, map expanded/closed, habitat deployment, O2 refill from 93% to 100%, pause/save slot 1, quit/reload/load restored coordinate 9 E/9 N, Sol 1 and deployed shelter. Rendering bug visible in live compatibility view: broad projected terrain covered the scene despite fixed geometry fixture. Local mocked-canvas test using current clipped renderer showed center pixel hits the ship, sky pixel no polygon. Likely an older cached unversioned renderer module survived the navigation; versioned all changed module paths in 0.3.1 to force coherent bundle. Also replaced overlapping local map text with a color legend and added unlisted responsive viewport QA harness at qa/mobile.html. Actual 0.3.1 deployment and responsive tests pending; don't count visual defect fixed until screenshot passes.

13:13 PKT: Pages #34 (9a1f44b) fixed 0.3 render artifact on fresh desktop software renderer. 390×844 emulated iframe: joystick 1.7 s reached 0 E/3 N; backpack/map opened and closed; options FPP→TPP and mobile arrows persisted; arrow movement reached 2 E/3 N. 360×740 and landscape screenshots. Landscape touch controls threshold and portrait handheld clipping/joystick spacing need corrections. User explicitly requested less cartoonish and more realistic detail, views and sounds; prioritize art before additional mechanics.

13:22 PKT: 0.4 introduces original tileable detailed mineral regolith albedo + synthesized normal maps, real perspective UV affine texture projection for Canvas compatibility, continuous eroded radial escarpment mesh, irregular stones, atmospheric depth fog, real GPU key-light shadow setup, close-material wear and hull access-panel detail, original jointed 1.80 m EVA figure with movement-distance gait, adaptive handheld meter placement and third-person camera clearance, corrected portrait/landscape layout. Original nonmusical diegetic suit breathing and steps generated through Web Audio based on actual speed, grounding, oxygen and sprint; gesture activation, master volume/sound toggle, pause and scene cleanup. NASA-authored EMU original geometry decoded offline, decimated to 14,081 triangles (509 KB text module), all insignia textures removed, loaded exclusively on selecting Options' reference library. Surface avatar remains independently authored. Crash cinematic now shares local terrain/ship art. 28/28 automated tests including original textures/repeat, terrain smoothness, affine mapping, portrait fit, avatar rig, audio lifecycle/gait, actual NASA LOD and previous survival/save/render cases. Screenshot/audio/real hardware validation pending; avoid claims of photorealism or audible output until tested. No public card.

13:24–13:25 PKT: Live 0.4 desktop compatibility mode screenshot showed textured terrain, continuous hills, hull details and detailed held meter; W hold moved 0 E/0 N to 0 E/3 N. TPP and mute saved; D moved 1 E/3 N. Real NASA reference loaded but unwelded simplification/one-sided renderer produced visible fragmented surfaces; TPP lost one leg due CPU triangle budget counted before visibility culling; portrait meter visible but overlapped RUN/JUMP, landscape touch visible but Jump grazed backpack; terrain repeating sine ripples looked artificial. No app console errors. 0.4.1 repairs: CPU cap now counts drawn visible triangles after culling, separate scanned limit; double-sided back normals; weld NASA mesh prior to decimation to 18,000 triangles/9,167 vertices, blank decals and double-side, smaller 312 KB lazy module; richer irregular nonperiodic mineral detail and fractured ridge layers, lower fog opacity, darker contact shading; reposition portrait instrument above action buttons and more landscape spacing; audio state/step counters on development DOM for observable browser verification. 28 automated tests; live 0.4.1 pending. Still compatibility renderer, not final realism or verified physical GPU.

13:28–13:29 PKT: Live 0.4.1 Pages #36 all jobs succeeded. Desktop compatibility W2s ->0E/3N, audio running/3 step events; TPP both legs rendered and mute/0 events. NASA welded reference visible with gold visor, garment and backpack rather than fragmented triangles. 390×844 portrait now meter separate from buttons, landscape Jump separate from backpack. No app console errors. Actual GPU/touch physical device and audible output still untested.

13:37 PKT: 0.5 upgrades source-derived NASA MARDI PIA16018 analog regolith albedo 512² and synthetic normal (not a terrain measurement), 64 tile meshes with distance-based geometric refinement at aligned collision-grid subdivisions and shared edge normals, local asset lazy load and fallback, measured browser draw time/FPS diagnostics, camera-relative thin atmospheric sky and physically plausible solar direction over fictional local day, lighting/fog changing with modeled solar time and shadow map on WebGL plus analytic soft contact shadows in compatibility. Original Surveyor redesigned smooth lofted civilian 10.8m cabin with curved cockpit, weathered panel texture, access hatch/ladder, realistic landing pads, solar array cell detail and roof equipment; library shows same model. FPP rounded handheld and gloved grip now show actual in-game temperature, pressure and suit oxygen readings on a physical instrument screen; no info panel. Loading note for NASA EMU source explicitly distinguishes temporary concept fallback. **35/35 Node tests passed** including local clock, night, shadow analytic, shared tile boundary (same collision heights), LOD, hull envelope, meter values and actual compressed WebP source/normal modules. Live visual, audio and actual GPU validation pending. User goal remains realistic game, this is an incremental development revision, not final realism.

13:39–13:40 PKT: Live 0.5.0 desktop Canvas compatibility showed source-photo material loaded, 10:30 LOCAL clock and moving sun; first reveal new ship and gloved meter. However compatibility was measured only **3.1 FPS / ~309 ms per draw** with 16,077 visible triangles and 28,994 scanned, so unacceptable; observed screen partially covered by body polygons, white/dark triangular overlap on hull (separate thermal/cockpit patches), and angular ground shadow proxy. TPP near player both legs okay; paused. 0.5.1 fixes: continuous partitioned, shared-normal single hull surface with actual per-region meshes instead of overlapping patches; physically separated four-bar true meter frame and final CPU screen layer; CPU fallback lower tessellation and smaller balanced canvas, distant/small textured triangles color sample instead of repeated CanvasPattern transformations, terrain-first rendering with projected gradient-based soft shadow decals beneath objects, GPU tessellation/refinement remains unchanged. 35 Node tests still passing; live performance/visual regressions must be verified before calling stage complete.

13:45–13:52 PKT: User requested live demo; version 0.5.1 opening and playable crash site verified and handed off on demonstration tab (do not modify user's tab). User disliked generic textures, cartoonish astronaut, spacecraft, gray/black HUD and poor map, requested distinct graphical HUD like GTA Vice City for health/equipment, real jump and action icons. User liked black hole visual; preserve NASA visual, future flight transition must be fictional outside event horizon (not a real exit from within one).

13:57 PKT: 0.6 rebuilds game UI in original vibrant petrol-teal palette with physiological colors, SVG health/suit/helmet/O2 and action pictograms, original meter graphic, circular heading-up radar based on actual local fictional height field, contours, site markers and line to objective, expanded north-up tappable waypoint persisted through mission save. Original game screen assets, not GTA copies. NASA Z2 actual source model adapted as playable suit: welded, decimated to 14,000 triangles, 1.82m visual scale, actual baked 1024 color and normal maps with agency/flag/credits stripe removed, body localization and weighted joint rotation pose, original fictional gait. The astronaut fallback loads while actual mesh asynchronously initializes; actual mode is diagnosable. 38/38 tests including heading transforms, waypoint state, Z2 geometry and pose. Ship/art/material overhaul remains next; 0.6 actual screenshot, performance, mobile and pose fidelity tests pending. No catalog release.

14:02 PKT: Live 0.6.0 on desktop confirmed actual NASA Z2 mesh/texture (TPP), life support colored HUD and graphical held meter, movement W 2s → 0 E / 2 N, audio running with 2 footstep events; FPP and mute option persisted, audio muted / 0 events. Actual waypoint click set 32 E / −25 N and clear removed it. 390×844 portrait and 844×390 landscape show controls, separate radar/joystick, FPP instrument visible; landscape instrument grazes sprint button. Expanded map's site labels overlapped. Software TPP measured ~2.9 FPS / 318–329 ms, FPP ~3.5 FPS / 178 ms; triangular seams visible on spacecraft and astronaut despite actual source model. No claim final appearance. Actual physical hardware WebGL validation still pending.

14:06 PKT: 0.6.1 replaces depth-sorted Canvas compatibility surface raster with reciprocal-depth z-buffer, perspective-correct UV interpolation and smooth per-vertex lighting. Software actual Three scene offline image shows removed triangular seams on the hull, correct depth and smoother material, but ship **shape** still needs major redesign; no claims of final visual quality. Desktop compatibility raster 760px balanced, 1000 high, 560 low; GPU path unchanged. Real CC0 ambientCG Ground014 photo-scanned gravel near surface with 1.7m UV scale, original normal/roughness for GPU, NASA gravel analog used for distant hills. Map label clutter removed in favor of existing legend, clicks outside surveyed square ignored; moved landscape FPP instrument up, slot number moved away from caption. 42/42 Node tests include exact depth ordering, seam-free adjacent textured triangles, near clipping and actual Three sphere rendering. Need live deployment verification, actual texture load, visual and FPS evidence for new renderer; future ship design and authentic cinematic model still pending. No catalog release.

14:08–14:11 PKT: live 0.6.1 verified exact new depth-buffer renderer and ambientCG ground material on desktop FPP (~5.8 FPS/175ms) and TPP (~4.7 FPS/229ms) in software, actual NASA Z2 source texture loaded, smooth occlusion without old triangular seams, keyboard movement and audio state verified; map margin ignored, waypoint 35 E / -25 N set then cleared. Mobile QA cache key fixed (Pages #41), exact portrait ~11.5 FPS/85.8ms and landscape ~9.5 FPS/114.8ms software; meter/action buttons clear. These are compatibility metrics, not hardware-GPU results. Art still incomplete; user updated.

14:19 PKT: 0.6.2 replaces old airship shape with original modular crewed Surveyor MK II (approx. 6.3 m width at feet, 6.16 m high), four feet, broad deck, tapered panelled pressure cabin, insulated skirt, multi-pane glazing, actual access hatch/ladder visual, lockers, folded panel blankets, antenna and layered exterior. Original weathered hull atlas with SURVEYOR/X HORIZON markings; curated ambientCG CC0 Foil002 and MetalPlates001 original PBR procedural materials (not a photo scan), software foil prelit from its normal atlas. Visual source NASA Moon to Mars conceptual lander and Apollo model references, no engineering use or actual NASA spacecraft designation. Ground aligned to local fictional terrain; collision radius and camera clearance reflect new radial footprint. Existing saves overlapping footprint relocated only as necessary without changing inventory or oxygen. Cinematic and Options guide use same new ship, crash shot lazily loads Z2 source avatar and guards against retired model; old black-hole plate unchanged. Z2 CPU mesh 5,499 triangles vs 14,000 GPU with same real texture/scale. New raster texture mip-pyramid reduces far surface aliasing, map legend and icon matches actual new craft. **49/49 tests** include all earlier plus model envelope, four feet, real cabin window, collision in 4 directions, saved position migration, actual LOD pitch, mipmaps and library. Pending actual live visual inspection, cinematic, desktop/mobile and performance checks. No catalog card.

14:22 PKT: live 0.6.2 Pages #42 succeeded. Earth shot new loaded ship materials 28.4 FPS/22ms CPU; NASA SVS black-hole image retained (18.1 FPS/~39ms), crash shot actual Z2 source loaded (11.9 FPS/~140ms). Playable surface actual new ship/material and ground photo: desktop FPP ~10.2 FPS/136ms, TPP ~8.4 FPS/119ms (previous TPP ~4.7), W 2.1 s -> 0 E/3 N, sound state/4 events, further W -> 0 E/8 N; Inspect displayed hull integrity 37%. Options guide authentic Z2 and same Surveyor inspected, rotation and defaults worked. Exact mobile 390×844 ~14.4 FPS/78ms, 844×390 ~11.3 FPS/94ms, icons, meter, joystick/map present. No actual GPU/mobile touchscreen verification. User's separate demo tab untouched. Still incomplete visual quality, notably minimal ground contact shadow and plain ridges.

14:25 PKT: 0.6.3 replaces gravel-on-distant-hills look with actual NASA PIA21044 cross-bedded rock photograph analog, compressed 768px WebP source with derived illustrative normal (GPU only), vertical UV mapping, more eroded strata landform and varied stones. Near Ground014 retained. New depth-aware CPU contact shading reconstructs exact world position only on visible receiver pixels, not foreground player or equipment, including cinematic crash site. No change to actual local collision heights, black-hole imagery, controls or ship shape. 53/53 tests including receiver depth order, shadow decay and foreground occlusion, ring continuity, exact collision terrain. Live visual/performance QA pending before next gameplay stage.

14:27 PKT: live 0.6.3 reproduced a surface startup ReferenceError: radial is not defined. Fixed ridge UV loop local variable r in 0.6.4, versioned active imports, added full active world initialization regression, 54/54 tests pass. Live deployment retest mandatory.

14:29 PKT: 0.6.4 Pages #44 live startup fixed; NASA PIA21044 actual texture on eroded ridges, soft shadow under craft and actual Z2 feet. Stabilized cloud FPP ~11.3 FPS/85ms, TPP ~10.1 FPS/92ms with W1.4s -> 0 E/2N; software shadowed 15–17k ground pixels. Exact portrait 390×844 and landscape 844×390 visual/control check passed; CPU only, actual GPU untested.

14:37 PKT: 0.7.0 integrates genuine NASA/LaRC SEV source geometry (16,000 / 6,720 triangle GPU/CPU, source textures, 12 independent source wheel groups, actual wheel rotations from fictional travel rather than generic toy). Same visual in gameplay/cinematic/Options guide. Rover now boardable and driveable in fictional local environment: W/S move/reverse, A/D steer, Space brake, E enter/exit after stopping; mobile joystick/directional input and brake. FPP original compact instrument station (not actual NASA or full walkable cabin), TPP terrain-clearance camera, actual speed/charge/cabin supply, finite energy/cabin oxygen and suit fallback, safe exit and obstacle/world collision; save/load restores parked or occupied state stopped, camera state and resources; map tracks moving rover. New audio cabin/rolling hum distinct from suit footsteps, sound settings preserved. Habitat deploy blocked if rover occupies footprint. Keyboard accessible waypoint East/North fields and per-world markers. **64/64 automated tests** including active SurfaceWorld board/exit, authentic model and 12 wheel groups, geometry bounds/rotation, acceleration/reverse/steer/brake, collisions, finite reserves, save while driving/parked, world markers and deployment collision. Live QA and actual hardware GPU still pending. Large game overall incomplete, no catalog release.

14:41 PKT: 0.7.0 live desktop board, FPP throttle (−10 E/3 N to −13 E/10 N, 9 km/h), cabin audio enabled and cabin reserve decreased while suit oxygen remained stable, brake, enter coordinates 24 E/18 N via Enter, map route remained after pause/camera switch, TPP moved −15 E/13 N, clear and safe exit parked. Visual regression: low decimated SEV mesh severely distorted wheels/chassis, and hidden SVG meter remained because SVG .hidden property doesn't toggle attribute. Immediate 0.7.1 selects intact 16k source mesh for CPU and GPU, CPU still omits normal map; toggles actual hidden attributes. 66/66 tests incl source fidelity and live world SVG toggles. Need live retest near/TPP and mobile. The 6,720 triangle asset is retained unreferenced for history only; do not claim usable.

14:44 PKT: exact 0.7.1 Pages live retest on desktop confirmed intact 16k source rover and actual equipped icon swap, acceleration to 9 km/h, braking, exit and cabin audio. CPU TPP about 4.9 FPS: performance needs further source-preserving LOD engineering. Actual portrait 390×844 and landscape 844×390 emulated controls board/drive correctly; cockpit display was visibly too low behind controls.

14:49 PKT: 0.7.2 raises/narrows interactive driving console for portrait and landscape and restores original desktop transform when resized; abbreviated boarding notice to avoid mobile obstruction. **68/68 automated tests** include active world initialization and board/exit; camera-projecting all display corners verifies the entire screen is inside each viewport and its mobile lower edge is above the controls zone (portrait y-NDC −0.308, landscape −0.465). Live browser session temporarily unavailable; no new visual or GPU QA claim. Keep game unlisted and retest both mobile layouts before closure.

15:00 PKT: 0.7.3 revises the interface from petrol-blue to polished graphite/black, silver and neutral white with semantic health/condition colours retained; actual radar terrain shades are neutral grayscale, labels and marker distinctions retained. The unknown world's explicitly hypothetical weather model deterministically changes dust, wind, temperature, pressure and visibility with simulation time. Dust changes real scene fog and illumination; environmental hand meter, HUD and map use the same model rather than static labels. Map includes gravity, pressure, temperature, wind bearing, visibility, sol length, radius and conditions. 71/71 automated tests, including live world class construction/board/exit, map reading fields and actual fog/lighting changes. Visual production browser validation still required; limited 152 m site, authentic larger continuous terrain, independently walkable interiors, realistic model/animation, global map and flight remain major work, not claimed complete. User rejects generic art and requested continuous development until tomorrow morning and beyond until complete.

15:02–15:04 PKT: exact 0.7.3 Pages #48 success; desktop actual HUD black graphite, map displayed 3.92 m/s², 771 Pa, −26°C, 3.4 m/s wind / 130°, visibility 440m, sol 25.33h and radius 3,400km, clear/thin haze. Portrait 390×844 map fully visible and controls board rover after 7 m west. Both portrait and landscape display raised, but exit button overlapped cockpit screen: moved above dashboard in v0.8.0. Browser reconnect worked but user preview relay returned preview_unavailable; no claimed live feed. Actual GPU still untested.

15:09 PKT: 0.8.0 introduces separate real renderable 3D cabin scenes, not a text overlay. Approach Surveyor's +Z ladder/hatch or habitat +X hatch, enter through an abstract airlock transition, walk and look inside with collision against the exact room/fixture footprint, first/third-person camera bounded in room, physical fixtures, floor plan and HUD. Surveyor emergency oxygen, finite maintenance packs, diagnostics; habitat oxygen, galley food/water, rest advancing time and survey console. Persistent independent cabin-local coordinates and reserves, power/air consumption with suit fallback; map switches to interior and retains exterior markers. Geometry is fictional original and CHAPEA functional-use inspired, only educational game interactions. Added source floor material and corrected rover exit placement. No actual seamless hatch animation, final realistic art, large worlds or flight claims. Full active-world constructor tests transition to actual separate rendered cabin and back, plus independent movement, obstacle collision, save/load, air use and oxygen station. Actual live visual and physical-device GPU gates remain.

15:10–15:12 PKT actual exact 0.8.0 #49 success. Desktop both enter, walk, use equipment and navigate floor plan; ship diagnostics 37%, air 4.0→3.8h, suit O₂ remained stable; safe exit. Recover/deploy habitat, circle to actual hatch, enter, traverse to oxygen station, O₂ 92.09→100%, reserve 7.53h, cabin 50.6h and floorplan verified. Portrait 390×844 joystick entry and independent movement to flight console, accessible floorplan, landscape orientation 844×390 verified. Actual visual deficiencies: clipped static labels on terminal, buttons over screen, terminal below eye height, portrait narrow field of view. 0.8.1 raises console to viewing height, separates buttons below screen, provides actual in-world dynamic flight integrity and field conditions, fits long labels, widens portrait cabin FOV (restores outdoors) and labels interior minimap floor plan. Added dimensional ceiling service raceways. 75/75 automated tests including current world/terminal dynamic state. Actual visual retest pending; no final realism claim. User explicitly requests freedom to fly civil spacecraft early, before deploying shelter, with optional tasks, and continuous exhaustive motion/audio/visual/interaction checks.

15:19 PKT: 0.9.0 implements optional pilot seat from the very first mission without recovering supplies or building habitat. Surveyor is a fictional civilian exploration craft; local hover controls are deliberately arcade game movement, not real spacecraft navigation/propulsion. Press E at pilot seat, Space ascend, Shift descend, WASD translate after lifting, mouse/touch look, E request/cancel landing if clear or return to cabin at ground; mobile Ascend/Descend icons, flight energy, height/ground speed, mode, cabin resource consumption, FPP original instrument deck and TPP exterior. The ship moves in actual world, its landed collision/hatch orientation and local radar follow the new location, and the player may exit and resume from new location. State survives save/load during flight with resources and no previous mission gate; objectives are labeled optional. Finite map currently still 152 m, maximum local height 68 m; no claim of orbital/planetary flight, physics-realism or complete independent game. 78/78 automated tests including actual SurfaceWorld entering pilot, rendering flight, landing/resuming cabin and safe exit; no-kit free flight, explicit collision clearance and saved state. Live desktop/mobile test pending before marking feature verified; regional world extension remains next high priority.

15:20–15:23 PKT: exact 0.9.0 Pages #51 succeeded; 0.8.1 #50 visual console test confirmed real in-world 37% integrity, prompt still obscured some screen. Desktop 0.9.0 directly boarded ship and pilot before supply kit or habitat, lifted 18.2 m, W3s moved from −2E/12N to 1E/−10N, TPP resumed exact airborne altitude/location, D1.6s to −11E/−11N, audio state running / cabinSound true / no footsteps, then E landed and cabin returned, exited at −10E/−16N, optional supplies still not recovered. FPP/TPP actual live both; software 6.9–9.8fps, actual GPU not verified. Mobile 390×844 joystick pilot entry, ascend 11.8m and translate to 0E/−3N; landscape 844×390 Descend to7.4m and Land returned cabin. User notified this is local flight only. Found close TPP camera at ship exit clips into helmet, and interaction button obscures cabin HUD; active 0.9.1 improves safe side-offset TPP or temporarily hides avatar when no clearance and repositions cabin prompt.

15:26 PKT: 0.9.1 expands actual collision/landable world from 152m square to 1,216m square (64× area), replaces gameplay's inaccessible decorative radial ridge with asymmetric continuous authored terrain: real vertical ridges/valleys, slopes, collision height, regional and local map use same function. The core landing basin is preserved within 43m. 38m streaming chunks, LOD, near exact 2.375m triangulation, distant seam skirts only visual, bounded 121 CPU or 225 GPU tiles, actual source gravel and steep-rock photo materials, local and regional map modes with true scale and coordinates, visible waypoint extent ±606m, walking/rover slope constraints. The game world remains explicitly fictional and not a measured unknown planet or full planet. Actual orbit/planet transitions and higher-fidelity art still pending. Automated **83/83** incl full active-world constructor and flight regression, rendered ray-to-height collision at region points <0.0001m, exact shared tile edges, streamed relocation, walking beyond former boundary and flight across old edge; region waypoint projection verified. Live visual QA pending. Cinematic still uses prior separately versioned scene (next narrative correction).

15:28–15:29 PKT exact 0.9.1 #52 deployed and live: 1,216m chart toggle, 250E/180N waypoint persisted across local/regional zoom; cleared. Early free flight Space4s W16s to14E/−98N at18.82m, actual 121 tiles/9 refined, audio running, 10.4fps software; E landed, walked outside at14E/−103N, supplies still 110m away. Terrain geometry real, no decorative wall. Visual defects observed polygon texture boundaries and small distant LOD slits.

15:34 PKT: 0.9.2 removes duplicated skirts and binary slope-face material partition, instead triangulates coarse border cells with exactly the same 17 sampled boundary vertices on each side across 4/8/16 LODs; full-resolution near collision triangulation unchanged. Single material/mesh per tile, actual source Ground014 and PIA21044 analog smoothly blended with interpolated per-vertex weight, matching CPU dual texture and WebGL shader source, with real ground photogrammetric normal/rough maps in GPU. Contact-shadow bounds use current regional heightfield, not old 152m clamp. Region map names authored geological features, has scale bar and clear mode labels, grid clipped and readable. Flight action moved above instrument deck. **88/88 tests** including exact shared edges/normals/UV/material weights, complete no-hole triangle projected area, actual raycast/heightfield, dual-texture CPU pixel and shader insertion, bounded streamed tiles and full world constructor. Actual browser visual/performance QA required; actual GPU shader runtime still not verified. User requested playable link and received current direct development URL.

15:38 PKT: 0.9.3 cinematic rebuilt as three connected chapters, NASA Blue Marble texture actual shaded Earth 3D sphere with one consistent Surveyor visual scale and departure path, navigation loss then NASA black-hole visualization fading into view and exterior pass (explicitly outside horizon) followed by fictional experimental-drive displacement. Third chapter visibly descends through the same 1.216km regional terrain, craft settles at exact gameplay site with subdued dust/impact, wakes via NASA Z2-derived animated crew, authentic source-derived rover and identical shared crate/beacon model; last camera/hand-meter matches gameplay spawning position and FOV. Controlled fade between chapters, authored visual positions, bounded minimum asset wait and still fallback, time-based camera, freeze clock while tab hidden and clamp long frame gaps, preserve elapsed time on pause/resume, original internal cabin ventilation/radio-static/impact sound only with sound setting enabled (no music). 92/92 Node tests incl animation continuity, craft above-surface descent/actual contact, end camera exact matching and hidden-timer behavior plus entire active world. Live cinematic/cold-loading pause/mute/skip verification pending. Current user already received direct playable link.

15:38–15:42 PKT user specifically rejected player motion, head framing, steering wheels not turning, no tracks, single-room cabin and requested multiple connected rooms and control/pilot rooms. 0.9.4 addresses active Z2-derived rig: motion direction controls smoothly damped body yaw rather than sliding sideways facing view; head upper geometry excluded from arm deformation (the former arm mask reached helmet height), smoother stance/swing, full-foot ground-contact correction instead of individual flattened vertices, natural small foot lift/arm swing, active gait damping and TPP camera looks at full body centre rather than ground ahead. Actual NASA source wheel pivots now steer on front and rear axles in opposite directions, middle axle straight; turn uses damped same visual steering angle, wheel roll remains distance-based. All 12 source contact paths traced as terrain-aligned bounded strips (up to180 sampled poses saved), no marks while parked. New full active-world tests, source-wheel quaternion and signed angle assertions, track collision height and save/restore, upper head no unintended deformation and gait ground contact. **96/96 tests** after correcting upper arm mask. Live visual testing/reset required; real physics/camera quality not claimed final. Multi-room Surveyor, richer authentic assets and connecting doors/corridors next. Continue independently per latest user direction.

### 0.9.5 – user-supplied astronaut, actual source skin
Antropik's CC BY 4.0 asset supplied by the user replaces the active avatar in gameplay, opening and Options. 71 original joints, 13,756 UV-split vertices and 19,584 source triangles; 48 USD pose samples within 0.00015 m of reconstructed rest, height 1.82 m, authored alternating stance/swing with real source hip/knee/ankle joints and whole-body ground contact. Source maps preserved via compressed WebP (GPU albedo, normal, roughness, metal; CPU albedo). Source has one pose sample, not a usable walk clip. Offline source render inspected upright and walking, no invented NASA authorship. 99/99 Node tests passed, actual deployed interaction/visual QA pending. User supplied distinct large interstellar carrier; use their separate corridor and cockpit in carrier, original new connected smaller Surveyor cabin with control and pilot areas; next convert remaining licensed source models and optimize, then independently verify docking, interior navigation and terrain/vehicle interaction. No other site or catalog changes.

### 0.9.6 – original source rig full-body posture
Added world-axis rotations for all original 71 source skeleton joints and shared root transforms so source torso, pelvis and foot controllers remain attached through standing/crouch/prone. Authored independent head yaw/pitch, raised/side/reach arms, walking/running, low-stance leg and arm cycles, timed interaction reach, and contact correction; source rig body remains intact. Pose renders visually inspected in software (stand, crouch, prone, raise, side); neutral height 1.82 m, crouch 1.438 m, prone 0.638 m high. C/Z/G desktop plus visible context-aware on-screen controls; low stances have 0.56/0.27 movement multipliers, no sprint/jump, shared local footprint probes, clearance constraints and saved stance/body heading. Third-person camera tracks body center with slight side offset; first-person/cabin camera eye smoothly changes 1.61/1.18/0.42 m. CPU front-face raster on closed source suit and adaptive pixel budget only in compatibility mode; full source geometry and GPU path maintained. **104/104 Node tests** (source 48 samples, poses, stance motion, collision, flight/rover regressions). Production and actual GPU/mobile QA pending. User prioritizes supplied vehicle/carrier assets and connected interiors next while continuing posture refinements as needed.

### 0.9.7 – supplied small spaceship exterior 
JazOone SpaceShip source converted from the owner-supplied USDZ: 361,766 original triangles; weld and simplify to 23,999 GPU / 11,999 CPU triangles with preserved UV source atlas, source albedo + GPU original normal, roughness, metal and emissive maps. User model normalized and uniformly scaled 0.85 for fictional Surveyor, bounds 9.85 × 5.09 × 4.24 m including original game-only access landing-pad additions. Actual source model inspected from four sides before game integration. Actual starboard crew door/steps and oriented footprint tied to entry/exit, cabin and early flight, with collision/clearance tests. No real flight engineering or weapon functions. Existing single room remains pending multi-room deck; source corridor/cockpit reserved for carrier as instructed. Full test count below; live verification pending.

107/107 Node tests passed, including source LOD extent agreement, actual local starboard access roundtrip, early flight and the active-world regression.

### 0.9.8 – connected Surveyor deck and actual source hull alignment
Uniformly scale the supplied JazOone hull to 1.15 (13.32 m), with raycast underside anchors, a collar genuinely intersecting source hull and external starboard access stairs. Oriented collision includes hull and steps; exterior entry/exit moves to the actual ladder. Four differentiated physical connected interior compartments within fictional deck dimensions (9.2 m length): pilot station, mission control, service/airlock, crew quarters/galley. Three animated independently toggled sliding bulkheads with 0.48 s transitions, collision only cleared at >=90% open, close blocked when player occupies doorway. State/door progress persists, room labels and floor plan mark real compartments and door states. Authored console geometry, seat, displays, berth, water/food, oxygen, storage, conduit, paneling and reduced CPU rendering. Original pilot terminal provides game state data, no source supplied carrier cockpit used in small ship. Reuses attributed CC0 metal plate material for floor and panels, original geometry. Tests: original source LOD extent, side access, early flight, doors, actual navigation and resources, local persistence, full active world path. Actual live QA pending. Large carrier and source rover/hab remain separate upcoming milestones.

112/112 automated Node tests passed, including new source hull/body alignment, door motion, live state functions, pilot/crew routes and active-world regressions.

### 0.9.9 – owner-supplied Lezalit rover
One Blender/modeling agent created source-aligned GPU 33,054 and CPU 16,199 triangle LODs with source UV/color/normal/ORM/emissive, four separately pivoted true tire meshes, four actual terrain contact paths, front left/right steering and rolling at different path distances, rear free roll; pose/roll continuity, tilt, dimensions and track fixture passed. Source extent 3.520 × 4.846 × 2.998 m, visual collision pad 3.24m, adjusted real model FPP perspective. Game drive turning follows simplified four-wheel kinematics, not actual design; source is enclosed-fictional research rover with finite charge/cabin reserves. Active gameplay, field guide and cinematic use same source. Still need live driving and Blender driver's cabin. Next major milestone source ship flight momentum/attitude and visual exhaust, atmospheric haze and entry/leave, user asked urgently. 

### 0.10.0 – integrated original source hatch, stairs, co-located cockpit / atmospheric game mechanics and UI
Three user-authorized independent helpers completed: exact source hull cut with original UV/skin hinge, stair recess, three nested folding stair sections, nine tread contact coordinates, retractable rails (45 clearance rays per GPU/CPU LOD pass), scoped reference-inspired black chrome main/pause menus (Continue latest local slot, pause actual screenshot, responsive visual comps), hypothetical CO₂-rich weather/exposure/repair core with source-labelled units. Root integrated actual shared access animation state (door then stairs / reverse), walk on matching nine tread heights with stance-climb gait and constrained side collision, automatic at sill into spatially co-located deck, reverse exits onto upper tread at rotated craft, pilot seat blend and no flight before hatch/stairs stowed. True cockpit window openings and physical glass GPU, cabin transformed to same outer hull coordinates in outdoor scene, actual landscape visible; original pilot controls display flight values. Fictional assisted hover velocity smoothing and independent yaw/attitude/turn, no camera-coupled motion, downward game-only light plume and low-altitude dust presentation. Wind fields, temperature, pressure, density, gust, dust haze, surface abrasion and thermal stress, hard impact damage, finite sheltered patch packs; no real hardware claim. Source rover exterior remains unchanged; new driver cabin postponed per latest user instruction. Test source clipping, stair path, reverse exit, seat, takeoff/turn/landing, atmospheric damage and repair, active world (including nested room) and previous regressions. Actual live visual/interaction QA remains pending.

120/120 automated tests passed, including active nested exterior/interior transform, exact stairs/tread contact, seated skin, stowed-flight interlock and local flight/return plus exposure/finite repair.

### 0.10.1 Surveyor alignment
- Source hull re-leveled and original hatch and stair skin re-cut. Re-check the opening, stair tread contact, four ground pads and independent cabin navigation in both LODs.
- Artistic CPU/GPU exhaust and smoke anchored to the corrected underside. Fractional texture alpha is composited in the compatibility renderer.
- Recheck rear view and flight bank live; source alignment is distinct from flight motion. Hovercar optional carrier integration awaits the real carrier hangar.

### 0.10.2 Astra planetary resource foundation
- Validate separately loaded NASA MOLA and LOLA elevation grids, geographic coordinate seams, and NASA lunar WAC imagery. Source licenses and derivatives are documented in assets/planets.
- Options field guide displays interactive source globes, only chosen body loads. The real-data resource does not change the fictional crash world before a confirmed future transition.
- Tight stair arrival from either side should guide player naturally, without teleportation; actual browser QA required.
- HAB original scan is only scenery with connected fictional extension; validate actual world mapping before deployment. Carrier franchise hull rights unresolved, independently licensed corridor/cockpit/deck and original shell must stay separate. Optional hovercar needs dedicated separate garage to preserve Surveyor bay clearance.

### 0.10.4 Local space
- Independent optional launch from piloting mode, explicit return, reserved supply handling, separate space scene, return anchor map and exact coordinate restoration. Time/scale intentionally compressed, unknown world remains fictional.
- Preserve previous hull, doors, rover, textures and local controls. Check actual desktop and touch interface, pause/save and resume, return to interactive terrain. Carrier docking/hangar is a separate next milestone.

### 0.10.5 Astra habitat
- Same physical source-adapted HAB model for external and internal views, fictional six-room wing, six authored movable hatches, pressure/dynamic collision, grade and anchor, and persistent survival resources.
- Verify native model load, actual deployment, outer hatch traversal, chamber/inner hatch, room interactions, save/resume and exit. Do not claim verified physical mobile GPU or real MDRS measured interiors.

### 0.10.6 Celestial atlas
- Independent local/floor plan/return anchor vs celestial tabs, persistent selected object/reference marks per view, PC and touch interactions. Measured curated nearby stars, JPL planet ellipses and five sourced images. No false unknown-world location or automatic navigation.
- Check actual desktop/mobile map, keep local waypoints intact, test close/back and save/load. Later connect to explicitly fictional interstellar travel.

### 0.10.9 Carrier, docking and hovercar
- Clear license-separated original carrier shell, independent corridor/control/crew/dock and actual aperture at corrected endcap, dedicated garage supports simultaneous hovercar and Surveyor.
- Test actual source geometry, walking/control/garage doors, orbit dock and undock, hovercar travel/return, saved visit state and exact terrain return. Browser end-to-end and physical GPU/mobile validation required.


.50 verification: historical source geometry/marker tests, 1–10x manual speed & V hold plus fictional edge warning, accessible native speed select and warning checked in desktop and mobile fixture; physical-phone GPU comparison pending.

### 0.10.51 candidate verification
Source armor LODs 13,428 / 31,750 triangles; outer shutters 172 actual ray fixtures per tier and restored progress. Physical openings preserved. Both room LODs source anchors and capsule ingress/egress tested; original crew corridor and hatch route maintained. Combined exact full pilot control/render and dedicated far-hover-return test pass in isolated runs. Actual local phone GPU performance and new public visual tests remain pending; verify before final release.

Final integration gate: 475-test broad suite initially 472 pass and three regressions in older fixture assumptions (original stern fingerprint did not account for new explicitly identified armor; two local-asset fetch mocks did not permit the new real room GLBs). The corrected exact source fingerprint, cold carrier save/resume and complete mobile command fixtures pass; actual cruise-hold visual and new crew-room traversal also pass. Thus all 475 previous broad cases and one new crew-world case are covered successfully across the broad run and isolated reruns, no disabled checks. Actual physical mobile GPU measurement and user-directed quality review remain pending.

### 0.10.52 candidate scope
Real source berth interaction, room-specific floor plan and HUD guidance, software and native source-mounted local vehicle lights, source-linked internal resource warnings. Test exact reserve/owner/paused behavior, source geometry, no external vacuum beam/sound, and existing vehicle controls. Verify actual mobile and desktop via source fixtures; real phone GPU performance pending.

0.10.52 final gate: 499/499 full source and game regression cases pass, including native crew access, rest timing/cancellation, source-mounted vehicle light rendering, actual controls/ownership, save/restore, and resource-audio guards. Actual phone GPU performance and public gameplay visual testing still pending. This build does not claim to resolve the reported compatibility renderer crash.

Compatibility hotfix .52.1: exact source test found 18 inactive mesh caches / 8,818 vertices; 282,176 typed bytes reclaimed plus per-vertex arrays and observed post-GC heap reduction ~1.7 MB. Actual genuine route back rebuilds all 18 with identical RGBA, visible triangles and fragments. Source geometry/lighting, route, controls and saves unchanged. More aggressive depth rejection rejected after slower paired benchmarks. Original renderer crash cause still unconfirmed.

0.10.52.2 narrow hotfix candidate: measured actual slow source interior draws induce bounded renderer-only yielding, actual player movement continues, GPU and resolution behavior unchanged. Catchable JavaScript renderer exception pauses and retains unsaved mission in memory with no automatic slot write. Prior 0.10.52.1 source projection cache cleanup retained. Live process-crash reproduction remains unconfirmed after this candidate.

Catalogue lifecycle mitigation: exact source HYG full-sphere membership now retains a fixed-capacity index buffer, horizon membership updates only in-place and software candidate caches include exact active count. Instrumented bundled Three GL lifecycle with mocked GL calls and actual source data: 454 baseline creates/3 explicit deletes vs 3 creates/3 deletes after mitigation; this is not an actual driver measurement. 1,200 actual native source frames observed zero index replacements and stable scene counts. Direct stable-camera index shrink/expand regression matches fresh renderer RGBA exactly. No brightness, catalog, geometry or gameplay change. Root previous targeted renderer tests 7/7 and catalogue tests 5/5 passed; new cache regression follows.

Also listens for the native active canvas WebGL context-lost event once, releasing controls and entering the same retained-mission pause path without an extra render or automatic save; ordinary CPU/gpu paths unchanged, explicit Resume reconstructs. Synthetic native-event integration tests exercise the real source game/menu (hardware driver loss not available in the controlled fixture). This cannot restore a completely terminated browser tab.

0.10.52.3 staged only: deterministic controlled initializer HTTP503 and non-JavaScript response are now explicitly retryable before native import. Existing save bytes, physical source bridge, rotation cancellation and explicit manual save/recovery tested. The prior public startup interruption's exact cause is unknown.
Interior-only conservative depth summary: 65 alternating paired source frames, exact image SHA256 and counts; median72.10 to53.20ms, mean75.25 to61.27ms, p90 103.88 to97.76ms. 469,330 proven hidden triangles skipped, 10/13 pose medians improved, some individual views slower/noisy. 500 mixed draw fixtures, 15 adversarial interior and five unchanged exterior frames passed. No quality reduction, gameplay change or actual device FPS guarantee.

0.10.52.4 scope: suit breathing mix only; deterministic loop, mix, master volume and mute/pause/resume regression.

### 0.10.55.4 targeted checks

- PASS: registered north-up texture orientation (225 Earth source samples, mean absolute RGB error 38.837 to 0; Mercury independently tested against the same scoped sampling convention). No source mesh or texture bytes changed.
- PASS: actual surface-authority and console tests, including cross-body preview, clearance hold, in-flight load authorization loss, retry, correct selected-world progress and sources.
- PASS: Earth and Mercury native measured terrain collision, movement and beacon return, actual surface/atlas context, original carrier anchor; Mercury both source LODs.
- PASS: 120 software pixel-buffer comparisons with moving markers in 256×256 and 540×360 map sizes. Static repaint excludes 1,050/3,482/14,162 rectangle operations for Earth, Mercury low/high after first paint. Resize/replacement, fallback and cache eviction tests pass. Live browser and separate physical-device FPS verification remain distinct from this controlled test.

### 0.10.55.5 targeted checks

- PASS: source archival image and derived texture SHA-256, native GLB loading, static UV, exact source globe latitude convention, five ring geometry ranges and separate display-alpha/optical-depth metadata; no accessible landing surface or geographical vortex forecast. Source-relative alignment in both rendering paths tested, not hardware GPU throughput.
- PASS: focused native source console, prior route versus preview trajectory, surface HUD and owner restoration, source Earth and Mercury terrain/collision/return and static map cache regressions. Existing saved mission data and flight mechanisms unchanged. Live QA is separate from these controlled fixture tests.

### 0.10.55.6 targeted checks

- PASS actual PDS Ovda Regio 65² native heights, native GLB low/high geometry and UV validation, 38.31 × 38.43 km region, explicit coordinate and source limits. Magellan SAR reference is geographically matched, not optical imagery.
- PASS actual navigation console distinguishes optional measured observation and existing illustrative Venus walking; stale station keeping denied. Camera only, lazy radar toggle, late-load disposal, exact existing Astra/Surveyor lock, anchors and mission state on return.
- PASS native source CPU renders landscape 480×270 and portrait 320×560, low/high mesh, 22–26k actual source pixels differ for radar, identical depth, no clipped edge pixels. Existing map/auth/cache and Mercury source return suite passed. Controlled source render, not physical-device FPS or browser QA.

### 0.10.55.7 targeted checks

- PASS: existing startup gate with actual carrier class, genuine bridge source checks, one deferred load, no frames before source readiness, retry/menu failure and cancelled-view disposal; ordinary/alternate scenes and saved mission unchanged. Actual load duration is distinct from presentation.
- PASS: six material quality/renderer combinations, original hall map identity, other source material channels and defaults unchanged; simulated High-to-Low options/resume path. Explicit High software source fixture incurs additional sampling cost, not a phone FPS claim.
- PASS: real native historical Jupiter in legacy CPU guide raster (desktop 760×480, portrait 350×420 and full rings), marked texture orientation, owner disposal, original 37 item registry plus one card and filter behavior.
- PASS: actual native Ovda source observation marker hides only irrelevant local HUD controls and clears on return; actual responsive browser layouts remain separately verified.

### 0.10.55.8 targeted checks

- PASS: actual shared route state progress at explicit speed (300 game km/s → about 600 km after two game seconds), no inherited multiplier, explicit demo, invalid input, pause and immediate manual override, saved route intact; actual desk/pilot console fixture.
- PASS: cockpit/exterior switch while actual shared route progresses, 4 source fixture cycles and same route/control owner/anchor, desktop/mobile control restore, no implicit release. Seated pilot scope; actual browser rendering separately checked.
- PASS: exact equatorial/polar radius ratios and actual CPU Mars foreground occlusion regression; common-direction near/far celestial occlusion and no camera change.
- PASS: actual current native low hull raycast five cosmetic emitter contacts, transformed pilot scale, boost/opacity/reset/disposal, original mesh triangles unchanged. No new propulsion hardware/physics; high source variant uses actual fit or suppresses effect.
- PASS: actual source low hovercar, new station exterior and interior geometry collision tests, park/straight launch/turn/ascent/boost/return, valid saves unchanged and invalid old clearance explicitly recovered. Existing startup and survey regression cases passed. Source fixtures do not establish physical phone FPS.

### 0.10.55.9 targeted checks

- PASS: exact merged source regression on actual current low Astra hull, native pilot camera and ordinary sun-direction lighting. Daylight color response differs on the two authored hull metals; nighttime and unmarked source pixels/geometry/PBR/lighting/triangle and fragment counts are unchanged. Render-cache transition tested. Compatibility mode timing controlled sample is not a physical phone FPS measurement.
- PASS: representative mean solar clocks, measured coordinate resampling, temperature phase, Venus atmosphere and actual Mercury/Earth/Venus survey regressions; total 16 targeted tests including prior flight pace, scale, camera, native hover clearance, stern effects and startup gates.
- Live GitHub Pages: build 0.10.55.9 fresh native bridge loaded, explicit E to pilot, X exterior and return cockpit, N navigation, Mars station-keeping survey and E return passed. Mars HUD 24h 39m 35s and explicitly simulated weather observed. Existing three save slots were not written. Existing Mars terrain visual fidelity remains poor and measured Gale survey work is pending. The field guide, actual phone GPU performance and physical hovercar path remain separate verification tasks.

### 0.10.55.10 targeted checks (pre-deploy)

- PASS 290 exact JPL source sample nodes and 280 withheld midpoint comparisons (maximum interpolation deviation 34.624 m, Jupiter; not absolute ephemeris uncertainty). Native reference atlas desktop/mobile frames and Earth–Moon separation, correct axis transform and fallback date handling.
- PASS new game immutable celestial reference, identical world camera/radar centers, expired cache does not shift saved positions, old valid active route byte-identical, unsupported moon approximation anchored to body; existing pace, manual override, arrival guard and startup cases.
- PASS measured Gale Crater source low/high visual/collision geometry, 252/504 shared boundary vertices, native walking and beacon return preserving Astra state. No new terrain download shipped; existing source assets reused. Approximate seam and MARDI near-detail analogue disclosed.
- PASS Jupiter native guide test reproduced 57,859 opaque ring-only pixels on prior renderer; repaired source-over yields zero opaque ring-only pixels (maximum alpha 5/255), preserves opaque globe and opaque backdrop. Combined targeted 30 tests passed. Live browser checks follow Pages deployment.

### 0.10.55.11 targeted checks (pre-deploy)

- PASS actual exact high and low source hull, 360 camera/aspect poses including maximum cosmetic exhaust; all source vertices in frame, camera FOV and orientation unchanged, unknown source falls back. Explicit Low matches previous framing exactly. Controlled 480px source render paired median 36.52→39.30ms for larger visible hull, no new model load; not phone FPS.
- PASS native low/high transit geometry: 2,446 sampled posture-band side hits, old eye behind source wall in 1,793 sampled cases, corrected minimum tested side clearance 0.139m. Door crossings, original collisions, owner and foot position unchanged. Actual public browser round-trip and close-wall visual QA pending.
- PASS expanded measured Gale playable context: 1,320 real Three.js ray checks, exact local/context seam and unchanged source vertex arrays, both quality tiers walk approximately 650 m and return to beacon with carrier mission bytes unchanged. Existing coarse mesh reuses the same visual geometry and bounded local triangle lookup. Context source 12 m, rendered spacing coarser; no claim of global playable coverage or actual device FPS.

### 0.10.55.12 targeted checks (pre-deploy)

- PASS actual native Saturn ring geometry and radial source texture transparency, CPU orbit background blend and GPU uniform setup, lazy historical portrait and no landing affordance. Source policy, date, opacity approximations and attribution recorded; no live weather or planet-wide measured cloud map claimed.
- PASS actual original 71-joint Antropik final camera wrapper: old eye behind measured corridor surfaces in 302 tested source frames; new minimum observed clearance 0.369m in these tests, local helmet/eye transform and camera orientation preserved. Center passage, other carrier modes and third-person unaffected; original save and controller bytes unchanged. Live .55.11 still reproduced wall clipping, so .55.12 requires a fresh real browser re-test.

### 0.10.55.13 targeted checks (pre-deploy)

- PASS actual native Three.js visual handoff: old source eligibility/transform/geometry defect reproduced at 701→699 m. Live source clone synchronization retains terrain identity, never disposes source-owned resources; fade, reentry and unavailable-source fallback pass.
- PASS fresh and legacy local Mars scene warning and shared game warning context: active route, Saturn arrival and remote manual return suppressed, local manual scene retained; state byte-identical. Audio and HUD use the same helper. This is a presentation boundary, not an actual atmosphere or trajectory model.
- PASS actual native navigation fixture restores recorded explicitly accelerated active course (blank Auto or speed+multiplier), direct active pace and safe 1× inactive default; no mission state mutation.
- PASS exact Uranus and Neptune historical Webb image data, native source-fit CPU preview across desktop and portrait dimensions, fixed orientation, zoom, missing-source handling and no fabricated substitute. Actual field guide registry/dispatch and optional lazy console references checked; no solid-surface affordance or live weather.

### 0.10.55.14 targeted checks (pre-deploy)

- PASS seven exact native Mars regional poses: every near/horizon seam source category, normal, color and blend matches, height difference <31 μm and first-ring triangle counts unchanged. Five outer transition poses confirm zero optical seam mismatch, no physical terrain change. Isolated actual CTX/atlas/MARDI render benchmark median 35.40→34.47ms, p90 comparable; not mobile FPS.
- PASS inclusive date window boundaries ±1ms, new post-window and pre-window choose nearest valid source epoch with explicit historical date and requested-date metadata, shared radar/camera/world centres match, existing saved dated and approximate/legacy active routes unchanged.
- PASS reproduced fast source-ready first-frame throttle defect, actual native CPU selected Uranus (73,140) and Neptune (67,416) visible pixels without extra user action or continuous render. Normal throttle and non-fixed view instructions retained.
- PASS actual active manual Travel presentation matches W continuous climb, R emergency return after handoff. Below 12 m objective, landing and Drive retained, mission bytes unchanged. Earlier actual browser .55.12 manual source flight climbed to 120.54 km with gradual atmosphere-to-space view and unchanged Surveyor ownership; no real-world operation claimed.

### 0.10.55.15 targeted qualification
- 1,682 exact Mars-moon sample nodes, 1,680 independently withheld reference nodes; maximum interpolation residual 20.003 m (Phobos), 0.182 m (Deimos). Source fit residual is not measurement uncertainty.
- Same reference centres in actual game station sky and radar. Old dated, approximate and legacy active saves unchanged.
- Terminal callback retains independent seated look when engaging fictional game course; native real-source jacket rays identified prior forced gaze obstruction.

### 0.10.55.16 qualification
- Galilean source: 2,020 retained exact nodes, 2,016 independently withheld midpoint checks. Largest interpolation residuals: Io 6.725 m, Europa 0.686 m, Ganymede 0.099 m, Callisto 0.059 m (not absolute ephemeris accuracy).
- Fresh source snapshot and radar/sky use same centers; original game catalogue approximated orbital phase with large positional discrepancy. All previous saved modes and valid active route bytes preserved.

### 0.10.55.17 qualification
- Saturn sat441l and Neptune nep098_merged: 1515 exact retained reference nodes, 1512 independent midpoint checks; maxima Titan 0.041 m, Enceladus 10.588 m, Triton 0.053 m (midpoint residuals, not physical accuracy).
- Fresh game radar and native station sky consistent in the same source-centre reference. All older dated modes and active route bytes preserved.
- Optional Neptune MAST OPAL historical maps verified native CPU source first frames and orientation, missing-data coverage, repeated switching/disposal, source failure without substitution and default gameplay separation. Source credits/manifest updated; no current weather assertion.
- Native cockpit reuse on first manual handoff, same actual LOD2 source GLB, no duplicate request, FPP/TPP and return, repeated departure, pending-load and disposal paths. Active inherited scene/sync chain checked, no ground source allocation during saved manual-space startup. Source geometry verified; native CPU test substitutes only embedded PNG decoding.

### 0.10.55.18 qualification
- Native Mercury source optical before/after, both low/high LOD: source UV/geometry, depth and background unchanged; visible nearest-sampling diagonal removed. Harsh adjacent steps (low 16433→12569; high 16393→12372).
- Small-body educational atlas: 174 retained exact nodes, 168 independent withheld source centers, worst numerical interpolation residual 0.137 m. Native 1366×768 and 390×430 actual canvas charts, linear/log, source cutoff, physical sizes and route invariance checked.
- Object Library desktop scroll layout: actual .55.17 baseline reproduced (parent scroll displaced 104px); scoped candidate retains independent list/details and source render controls. Native source switching/scroll state tests pass; browser candidate needs public verification because local Chromium/staging browser was unavailable. Optional executable browser regression: QA guide-columns-browser-v183.mjs (set GUIDE_TEST_URL and CHROMIUM).

### 0.10.55.19 qualification
- JPL ura184_merged source 1517 retained exact nodes and 1512 independently withheld center samples. Maximum tested midpoint residual Ariel11.500m/Umbriel2.241m/Titania0.187m/Oberon0.049m/Miranda4.981m, not absolute ephemeris accuracy. Native radar/sky consistent, prior mission and route bytes unchanged.
- Historical Cassini Enceladus source imagery: four lazy optimized high/low maps, measured archive visible and separately labeled assigned infrared interpretation; native low/high orientation verified against actual source annotations, first frame 78,255 rendered source pixels per switch, disposal and failure without substitution. Not a ground terrain chapter.
- Prior .55.18 desktop browser verification measured actual Object Library viewer 466.375px within the visible 616px body. Browser QA fixture uses 465–470px tolerance rather than an exact theoretical 470px; independent scroll remains zero for shared pane and variant size stays stable.

### 0.10.55.20 qualification
- Cassini PIA14937 actual native Astra outer view source ready frame: 8380 changed surface pixels with exact same silhouette and physical range. Lazy visibility/angular-size gating, shared pending ownership, disposal and error fallback passed; GPU uniforms wired, actual hardware GPU rendering unverified.
- Curiosity PDS REMS: 25,393 matched PA/ADR records, 7,545 strict qualifying ambient-air temperature estimates, 24,133 pressure observations. 16/24 hourly temperature windows displayed, 24/24 pressure windows, counts and missing/sparse values shown separately. Native Gale map lazy opt-in, abort/retry, unchanged terrain, weather simulation, mission and return state.
- Pluto representative horizon: native CPU 18,205 sky pixels changed, 63,985 source ground pixels identical, exact depth, measured-profile values and game state/return preserved. GPU mesh/uniform/position native checks passed; actual GPU pixel validation separate.
- Actual NAV callback/RAF previews: 20 Uranian cases across new dated, earlier dated, approximate, and legacy modes. Distinct rounded game range values with explicit source limitation, prior labels for unsupported modes; Enceladus source status and existing course/save state preserved.

### 0.10.55.21 qualification
- Actual native carrier geometry, source guidance and active walking HUD/ARIA across five physical rooms; physical hatch actions, hover launch/return, unchanged mission bytes. Previous pilot minimal controls remain distinct, no new flight panel.

### 0.10.55.22 qualification
- Original Venus terrain GLB fixture from existing published blob a32e2d745b14297ef80418adc73fbdcf168bcda8, both low112/high176 native source paths, exact 737K/9.2MPa simulated weather/position/clock/mission preserved, lazy three source-only Venera cards, reopen no duplicate, failure/retry/abort, E exact return. Original fixture asset is not duplicated in release.
- Historical source summaries: Venera8 741±7 K/93±1.5 kgf/cm², Venera9 455±5°C/85±3atm and direct wind .4–.7m/s for 49min, Venera10 464±5°C/91±3atm and .8–1.3m/s for 90s. Source-specific limitations retained; no unsupported wind or raw-data claim.
- Foreground Gale actual native collision walk4.403m, measured terrain source, sampled representative 665.197Pa/4.969m/s; exterior wind gain .178→.454 during representative storm. Existing original OGG checksum verified; no new sound assets, no inferred wind from historical samples, no unsupported dust hull/cabin/suit cues. Muting, map/pause, route switch, late async decode cancellation and return passed. Previous primary/manual/vacuum/Moon/Astra routes compared exactly with pre-change source blob8276b1076a56ba5a49a82f4f0904307a249983a4; QA fixture stores normalized pre-change outputs, not dormant source code.

### 0.10.55.23 qualification
- Actual native Apollo11 source 16,641 vertices validated against registered source grid; max grid sampler residual 9.3e−7 m numerical, not real measurement accuracy. Low/high existing collision arrays unchanged, source map/HUD coordinates after >7 m walking, fallback no fabricated coordinates, E return exact. Existing fixture manifests/GLB/height are not duplicated in release.
- Ganymede: 32 official historic USGS/NASA Trek tiles, high and low lazy lossless WebP, missing-source pixels masked; source and orientation reference verified. Actual orbital ready frame 9,121 source-changed disc pixels, exact same silhouette/range/physical radius, on-screen demand, shared lease and disposal passed. Native Guide first frame, rotation/reset, switch and offline failure with no substitute passed. Not a hardware GPU or live planetary appearance claim.
- Active carrier map modal regression: actual top-level HUD plus native core map toggle preserves walking mode; stale flight panel/return hidden including relocated mobile controls; modal canvas/focus/close and actual pilot/hover/survey contexts unchanged. Previous active class fails the same test.
- Urgent streaming: exact native selected/visible source inventory at recorded Mars observer 21 URL maps/7,935,251 encoded/~146.29MiB decoded estimate → 2 maps/545,178 encoded/~16MiB; not total app memory or device FPS. Three actual original Mars render poses exact pixels/depth/counters; active station owner, source reserve/release, bounded concurrency, inactive scene suspension, preview pin and stale async lifecycle pass.
- Hidden orbital Mars terrain deferred: initial 160 tiles/161 ground children → 0/0, no ground-source request; scoped actual terrain constructor ~534ms → .096ms. First genuine ground demand materializes exact source before visible, identical source bytes/geometry/tiles and original story readiness.
- Actual native station camera movement: 300km/s explicit game approach moved3000km/10s, Mars range12880.10→9880.10km and angular diameter30.515→40.127°. Manual max game boost10s moved77.713km with true angular diameter30.515→30.705°; subtle appearance at astronomical range is expected. Source camera preview preserves independent gaze and course bytes; not operational navigation.
- Actual map state Solar/registered nearby system/galactic neighborhood, independent selected destination and saved map/owner. Source Mars+Moon registered body overview lazy and local source walking/return unchanged. Wrong remote Surveyor dispatch prevented; existing interrupted source pose reversal exact and legitimate original Mars source flight preserved.

### 0.10.55.24 qualification
- [x] Real source Mars ordinary-X near-target framing without explicit recenter, 10 s flight and arrival, manual orbit override and FPP/control invariants; real mapped camera/body angular size.
- [x] Existing exact production 3/60 FPS game manual clock fixture, actual coordinate displacement and stationary pause/map/visibility ownership checks; independent autopilot live timing at normal cadence.
- [x] Native source station-only scene and observed exact equal-view pixels prior to intended metallic shading; no duplicate preview. Hidden cockpit repaint comparison 100→0 during exterior, equal rendered exterior RGBA and first visible cockpit screen. Cold CPU sampling bounds verified; actual device FPS not measured.
- [x] Source material-only CPU change: authored source white/silver response, no mesh/texture replacement; seven orientation comparisons and source depth preservation. Additional detail/texture work remains.
- [x] Motion exposure tests: true prior frame, no state change, guard/cleanup, stable behavior under deterministic cost-clock; independent real copy timings vary under load, fast-only guard prevents repeated work. Live active blur on fast GPU/device unverified.
- [ ] Verify this exact deployment in a disposable browser mission, including ordinary X after route, actual position, manual orbit/recenter and cockpit/Options; measure FPS on actual target hardware before claiming mobile or PC smoothness. Full planetary surface approaches remain incomplete.

### 0.10.55.25 qualification
- [x] Reproduced prior live .55.24 canonical entry (not cache) Earth-selected route hides nearby Mars. New native actual source fallback and real Earth arrival, manual orbit/cancel/recenter, old saved sky subset and near-tie hysteresis pass; real source angular radius unchanged, no fake source body.
- [x] Existing physical console + exterior TPP measurement/controls in scoped source tests: shared manual/autopilot game coordinate motion, actual velocity/distance/time and source center range, separate viewed contact/route, no ownership/route mutations. No intrusive FPP overlay. Live desktop/mobile visual qualification pending this exact release.
- [x] Source cladding 4 tests: low/high UV and geometry identity, exact outside pixels/depth/draw counters, actual lazy shared atlas load, failure retry/disposal. New artwork only independently authored XH station pressure/hall sections. No raw supplied asset redistribution. Same-scene benchmark 320px +3.23 ms, 480px +1.08 ms, 640px −0.10 ms; no speedup claim.
- [x] Actual source matrix path: 120 exterior frames hidden cockpit matrix updates 29,520→0 and hatch 1,440→0; 35 FPP frames hidden shell 5,145→0; three 480×330 images exact, collision/governing state/owner and grip/door pose unchanged.
- [ ] Live direct/canonical .55.25 Earth route near Mars + TPP speed/range/controls, actual NAV measurements and source cladding, mobile landscape fit. Genuine remote surfaces and complete browser game remain unfinished.

### 0.10.55.26 qualification
- [x] Actual .55.25 live reproduced TPP SPACE CHART hidden by CSS specificity, stale local altitude/progress and 0.433/300 rounded to 1 s. Scoped CSS and exact arithmetic source tests pass; live visual verification pending this deployment.
- [x] Actual game station contact stress tests on unchanged guard: prior 27 hold/release entries over 4s, 0.209316 km creep, 11.0104 km false accumulated displacement, 6824.41 m local drift; corrected one contact entry, zero creep/accumulated/local drift over 4s at 1/120, 1/60, 1/30 and 0.1s steps. Manual steering, tangent/outward movement, V, pause/restore, owner and dock anchor preserved; prior free-flight 1×/10× accepted movement unchanged. No operational aerospace guidance.
- [ ] Verify exact public .55.26 exterior controls/chart + precision calculator, then further performance on target hardware. One .55.25 initial generic native-module startup error recovered and second fresh start passed; root cause not established.

- [x] Native module diagnostics preserve cause/phase and existing recovery; no forced reload or new network fetch. Fresh .55.25 retry succeeded, subsequent cold mission passed; cause still unconfirmed.
- [ ] Manual chase camera turning visual and optional manual long-range game pace: user latest reports static view under A/D; investigate end-to-end, not addressed by this polish release.

### 0.10.55.27 qualification
- [x] Prior exact live .55.25 manual A/D left/right model rotates but real celestial source remains camera-locked. Candidate manual ship-relative chase physically changes camera-relative true body direction/pixels under identical actual heading and position; manual movement does not silently re-lock. Independent orbit, explicit nearby recenter, autopilot/manual handoff and FPP gaze preserved. Native normal and compressed travel support scoped.
- [x] Opt-in actual game-coordinate manual travel compression, measured 2-second accepted displacement, preserved local craft transforms/owner/return anchor, unchanged existing normal flight and pause/local/precision/autopilot cancel behaviors. Swept high-pace collision stops at existing fictional boundary, preventing penetration. UI and in-world console explicitly distinguish simulated pace, no real-world vehicle/entry guidance.
- [ ] Actual live .55.27 manual steer visual, normal/compressed travel and independent orbit/FPP, contact and existing HUD plus gameplay performance. Do not claim complete before actual verification. User requests autonomous quality work with no more prompting; continue previous game roadmap only after core motion and travel are verified.

### 0.10.55.28 qualification
- [x] Reproduced current game attitude composition bug independent of exterior camera: A/D-only alters elevation, simultaneous left/right boost has unintended vertical world displacement despite local Y=0. New separate game azimuth/elevation path; 32 actual heading/pitch/left/right cases, independent W/S, cosmetic bank, release, normal/compressed accepted motion, existing guard and owner/save/anchor tests passed.
- [x] Current source native camera actual source planet bearing/pixel change and natural off-screen, manual orbit/recenter, independent FPP, explicit course/manual release and both opt-in compressed game modes remain verified. No real-world navigation/propulsion advice or capability claim.
- [ ] Actual public exact deployment manual yaw/vertical and thrust after turn, no hardware/mobile FPS guarantee.

- [x] Reproduced active source touch joystick second-finger takeover; exact pointer/rail game source tests pass for ownership, independent boost/cruise, cancel/lost capture/map/hidden/zero-size, rotate/pause cleanup and actual game travel/precision/chart actions. Physical mobile browser not available; no device performance claim.

- [x] .55.27 actual canonical fresh mission live: A1.2 s Mars right, D2.7 s Mars left/clipped, genuine star pattern changes; normal Space/Shift displacement accepted, opt-in ×1,000 Shift3s accepted 2,173.752 game km and actual Mars range changes, zero route/ownership transfer. Free-orbit/FPP/X/recenter exact position persistence; no save. ×100,000 source native verified only. Desktop compatibility FPS snapshots variable; physical phone not verified.

### 0.10.55.29 qualification
- [x] Existing registered Mars MDIM2.1 high/low source exact repo blob checks; actual CPU center source pixels match on three real geographic test sites, CPU geometry source UV max8.15e-8, original Surveyor same map UV max3.68e-8, shader actual uniforms/source map and body rotation verified. Physical GPU hardware pixels unavailable. Nearby game map displays source coverage only, far chart/route/owner/state unchanged. No continuous carrier surface launch claim.
- [x] Dated true Ceres reference only: actual source position/range and apparent arcseconds, explicit camera-only bearing marker, lazy reference load and valid source epoch, no inflated sphere or new route authority. Actual optical dataset registration and attribution identified, official access HTTP403; no invented substitute.
- [x] Actual native source dynamic opaque same-size sRGB CanvasTexture direct-readback path preserves exact 12 frames RGBA/depth/receivers/counters and existing alpha/cap/colorspace/fallback. Existing static path unchanged; independent scoped native medians 3.77→1.11ms and 1.01→0.633ms, no total device FPS claim.
- [ ] Live exact version actual source Mars, existing manual chase/travel unchanged, NAV Ceres reference and source coverage chart. Physical mobile/GPU and arbitrary-source landing remain unfinished. Continue user quality request autonomously.

### 0.10.55.30 qualification
- [x] Tycho official paired stereo DEM and archived historical optical crops, exact source pixel-center registration and checksums; 100% paired validity; 310.8 m source relief without exaggeration. Native low/high 300 actual downward collision rays each ≤3.1e-13 m collider/mesh error, actual 8.8 m walk/back with original carrier owner/state byte-identical; genuine native source terrain visible, site-specific representative day/night, zero pressure/wind/cloud, authorization and corrupt source rejection. Existing Apollo 11 native collision and clock unchanged.
- [x] Dated optional six genuine small-body Solar System chart centers actual native Canvas2D markers at 540×360,320×230,667×375 consistent source locations/ranges and existing major-body/plotted Astra scale; no new navigation authority, async opt-in toggle cancellation, deep-space/legacy/atlas gates. No fabricated belt objects.
- [ ] Actual live .55.30 separate authorized Tycho survey, walk/map/return and preserved Apollo 11; actual optional chart toggle/source labels. Physical phone/GPU FPS and arbitrary global surface approach remain unverified. User has requested autonomous quality work during their absence, no routine messages.

- [x] Live .55.29 Ceres dated reference camera-only action: source effective diameter 939.4±0.2 km, observed sample angular diameter 0.443432 arcsec, actual marker at viewport x50%/y31.39%. Clear removes marker, unchanged route/velocity/owner/XYZ; prior true Mars and map source verified. Marker is an honest locator, not an optical image or actual body shape. Fresh disposable game paused without saving.

### 0.10.55.31 qualification
- [x] Persistent optional illustrative Mars game datum and reversible source validation: actual first frame and paused six wall hours 64,000 source pixels exact; quarter simulated sidereal day changes all 64,000 at same observer. Explicit disposable save/legacy restore compatible, fixed source chart/coverage/remote guards and owner/anchor/doors unchanged; constructed numerical overlap only, no dispatch link.
- [x] Actual fresh closed FPP source occlusion verified via 57 legal eye positions ×27 true Hovercar bbox points, all 1,539 source rays blocked and 12 actual source frames byte/depth-equivalent. Existing state source gate and same real model preserved; idle prefetch post-first-frame, immediate E demand dedupe, actual first exterior model and garage interlock/retry/cancel/disposal verified in source fixtures. Existing save/resume paths eager. No claimed browser startup improvement or device FPS.
- [x] Prior .55.30 live measured Tycho local source and return to exact carrier state, original Apollo 11 independent; dated six-body chart toggled/atlas preserved with exact actual game position/owner. 
- [ ] Public exact .55.31 fresh bridge loading/explicit pilot garage first demand, read-only Mars map and manual flight controls; real source-local docking/dispatch/handoff still requires separate proof. User away, continue quietly.

### 0.10.55.32 qualification
- [x] Actual Apollo 11 original source registration/GLB geometry/UV/collision unchanged, corrected sourceTopUV and source-specific low CPU sampling, optional genuine 0.5m registered optical only high hardware (CPU and lower tier zero new requests), integrity/error fallback and old/new texture disposal. Native source walking/return/clock preserved, original Tycho independent. Same-depth source sampling comparison, explicit bounded native additional CPU cost, no total FPS claim.
- [x] Actual original existing transit cargo source exact subset, genuine authored preexisting 512px source image only; wrong-source fail closed, no new network, native image difference limited exclusively to original cargo pixels, exact all other source/depth; GPU/High and hull/collision/owner untouched.
- [x] Actual Ross128 stellar context conditional source facts + illustrative phase marker at 540×360,320×230,667×375 exact existing modeled center, actual Astra marker and mission bytes unaltered; preview alone doesn't change chart, other source contexts remain.
- [ ] Live public .55.32 source Apollo and existing cargo appearance/return plus Ross chart context if safely reached through explicit game mode; no physical hardware FPS claim.


- [x] Exact public .55.32 fresh independent Apollo and Tycho source survey views, walk/map/blocked distant E and actual return to identical carrier coordinates and owner. Ross 128 actual fictional route and local source chart, independent atlas return with identical game-state bytes. Original transit cargo visibly textured; walking into collision and retreat passed. Existing suit-prep corner exit passed by ordinary movement. No user saves or settings modified.

### 0.10.55.33 qualification
- [x] Physically fitted original crew galley and tool store, animated source doors and real clearance, inspection of current carried game supplies and equipment wear only. Existing source cargo and sleeping/dressing rooms preserved; no invented refill or new consumable claim.
- [x] Native source demand only near actual Crew approach or saved inside/open-hatch context. Keep entry hatches closed while source pending; require explicit subsequent interaction. Existing startup/hover/door/map/owner and legal transit approach regression tests must pass.
- [ ] Verify exact deployed physical room entry, inspection, exit and return and prior flight/hover flow; no physical phone/GPU performance claim.
- [x] Corrected actual existing open Hatch 2 aperture regression across full legal x−7.4, z±0.625 approach; original eye and cladding release contracts retained. Real game slot serializer in isolated memory preserves new door state and refuses unconfirmed overwrite.
- [x] Final combined qualification: 195 tests pass, no failures, plus independent actual saved-slot regression (8/8 new-room subset including additional saved-slot case). Existing software visibility 293 native frames and 15,552 source barrier rays exact with restored cargo; physical phone and actual deployment tests remain pending.


### 0.10.55.34 qualification
- [x] Actual near-Mars native raster black stripe reproduced. Source-preserving view-space lateral clipping on risk-only celestial triangles before projection: 22,815 independent ray samples, maximum perspective attribute error 2.998e-15, reciprocal Float32 depth relative error 5.923e-8. Eight ordinary/distant/foreground poses remain exact RGBA and depth. Near actual fine source render 10,269 ray hits, zero black holes. Same source geometry ratio, camera and observer. 
- [x] Registered Mars CPU near-disk LOD only when source is visible and sufficiently close; source UV registration preserved, original 24x16 mesh retained at far, new 48x32 only within conservative hysteresis. Real native simulated manual motion crossed thresholds at 7,540.66km and 20,797.72km without changing owner/return anchor. Actual browser near-Mars approach remains pending.
- [x] Actual prior Balanced compatibility pause/resume 760x522 first-frame spike reproduced; single-use in-memory same mission and viewport settled resolution hint reduces resumed 480x330 workload, no settings/persistence or unrelated quality changes. Independent native same-resolution exact pixels and depths; explicit high/low, GPU, fresh starts, camera changes and different viewport unchanged. Actual public resume retest pending.
- [x] Optional close-body map detail separate from default full solar chart, true linear projection and actual game relative X/Y/Z, same-epoch sourced moon positions only; no route changes or invented phases. Default collapsed, no extra requests or unchanged-data redraw. Native source and 3 control/canvas sizes passed. Live map navigation verification pending.
- [x] Actual .55.33 unexpected fully closed galley auto-open reproduced with W only (no E). Fixed opening condition to permit pinch reopening only while physically closing; actual leaf overlap restoration replaces broad proximity. Native both-room explicit E approach, blocked physical collision, walk/inspect/exit/close, new and legacy save guard, occupied moving door reversal validated; existing models unchanged. Public exact retest pending.
- [x] Final combined source regression 212/212 pass; additional actual entry-script import-map revision match and three repeated startup guards pass (213 unique native checks). Actual deployment and independent live room, chart, close-Mars render, pause and resumed thrust pending.


### 0.10.55.35 qualification
- [x] Actual official NASA/JHUAPL/SwRI historical New Horizons PIA11707 registered Pluto map, actual source render at three source longitudes/latitudes. Conservative observed area estimate approximately 79% of spherical surface vs prior 30%; explicit unknown/no-data dark areas. True planetary scale, position, existing source guide and surface scenario untouched; one low/high source lazy request and dimension/checksum/failure/lifecycle verified. No live weather or measured terrain claim.
- [x] Actual registered Apollo 11 mesh triangle collision replaced legacy resampled bilinear field only for this exact source. 1,400 independent actual geometry ray samples per source tier: max old .1981/.1458m vs new 2.66e-7m. Same source optical mesh, UVs, map grid, local clock, horizontal spawn, owner and original carrier return; local Y corrected to actual surface. Native actual movement and E return exact. No new source geometry or images.
- [x] Combined source tests 16/16 passed including existing Mars stable clipping, native near LOD and planet-stream regression. Actual deployed browser checks pending.
- [x] Actual native nighttime manual Surveyor flight old hard cutoff at 20km altitude changed sky to daytime brown; corrected continuous dark-to-vacuum illustrative visual with unchanged game-local clock and unchanged genuine daytime pixels. Existing authored shader follows native haze instead of fixed pressure at altitude. Actual native source map, HYG stars, owner and flight state preserved. No real atmosphere/entry-engineering claim.
- [x] Final combined tests 219/219 pass (native and regression); no failed tests. Public .55.34 continued queued, .55.35 held for actual .55.34 live qualification before next commit. Physical device FPS and complete arbitrary-body continuity unverified.
- [x] Pluto map generation independently reproduced all five published source products byte-for-byte from exact NASA original and existing repository prior-coverage mask; builder now takes explicit input/output paths and validates source hashes. 
- [x] Existing mobile cockpit hidden-control regression fixed: source cascade previously hid native relocated Speed/Hold/Precision and world chart in first-person. Mobile landscape conditional exposes actual existing elements in active command rail, compact SPACE CHART, does not change desktop/TPP/overlay/portrait gate. Existing actual touch/rail/ownership tests and added actual readout/media selector fixture passed 8/8. Physical phone still pending.
- [x] Final combined including mobile FPP chart/command access: 220/220 native regression tests pass. Hold public ref until previous exact Pages deployment and actual independent .55.34 checks.

### 0.10.55.36 qualification (not deployed)
- [x] Root combined exact .35 source + strict compatibility-only fresh bridge rover demand; 15/15 targeted native actual hover/startup/source/collision/ownership and geometry readiness. Genuine original model fixtures already in repository used only for local tests, no duplicate uploads or scanner behavior change.
- [x] Earth source-cloud parity and earlier Pluto/clip/stream tests 12/12 targeted, actual Earth supplied historical/composite alpha, real source phases and unchanged no-cloud image, memory bounds/visibility/disposal; no unverified live-weather assertion.
- [x] Existing real source Ruby Beach optional High true 2m, CPU/Low/Balanced independent and unchanged; existing current source Earth guard and high candidate 2/2 actual tests. Older standalone qa/earth-ruby-survey.test.mjs baseline station-keeping fixture is already obsolete and fails identically on exact .35 before candidate; current real source tests have updated actual location/authorization.
- [ ] Full combined source regression and actual public qualification after prior GitHub Pages deployments.
- [x] Exact combined current source regression 226/226 passed; prior live release .55.34 exact Pages succeeded, independent browser qualification underway. .55.36 local candidate retained until .55.35 is published and verified. No phone FPS claim.
- [x] Root corrected actual live close-chart ASTRA/Phobos label collision in .55.36 isolated candidate. Exact observed .55.34 source pose, 3 canvas sizes and original unchanged marker/route tests pass. Final combined re-run pending after this narrow chart-label change.
- [x] Original source stair descent clip mismatch corrected from accepted actual carrier movement only, preserving source rig and foot/physics. Old first 8 wrong frames eliminated, max ankle slide 10.9cm→1.22cm; ascent, stationary/blocked, reversal and flat stand/crouch tested. Rebased narrowly preserving rover source readiness and both native suites 6/6 passed.
- [x] Actual atlas Earth/Mercury/Moon capability labels corrected to match the currently existing registered separate source surveys, historical NASA MODIS reference accurately distinguished from supplied 3D globe. Native source/auth/cutoff, no route or mission mutation passed. Final full native suite follows.
- [x] Final combined current source suite 230/230 pass, including all scoped source, movement, collision, existing source gates, renderer and atlas regressions. .55.35 exact Pages success; .55.36 held for live evidence of previous source release.

### 0.10.55.37 qualification (not deployed)
- [x] Actual existing registered Gale manual game source handoff: old nested clone/opacity and metres-vs-km source optical mismatch corrected, exact current source scene, actual accepted movement and owner unchanged. Root source-clipping/cloud/near Mars regression subset 7/7; native paired source pixel comparison and shader uniform path verified, no hardware/GPU or global Astra dispatch claim.
- [x] Corrected real new-epoch omitted Phobos canvas label with bounded placement and leader, true markers and mission unchanged; prior/new epochs at four chart sizes and actual Mercury stale day-note source mode/value verified natively.
- [ ] Exact full current native suite and live qualification after prior .55.36 gameplay.
- [x] Bounded original exterior inspection finish on verified existing source upper wing, without source hull replacement or broad fictional materials. Existing original source triangles preserved across exact partition, actual camera fit/door/silhouette and original logo, lazy source/unchanged fallback; agent 12/12 inherited tests and source evidence. Root integrated broader candidate checks pending.
- [x] Actual .55.36 R-return opaque FPP obstruction isolated to fresh synthetic departure yaw mismatching normal pilot entry (original jacket blocked nine source rays). Corrected fresh-only anchor, actual fitted source cockpit and original 71-joint normal physical forward view identical, onboard and existing saves/owner/controls remain. Native targeted source startup/rover/eye 8/8; actual .55.37 camera retest pending.
- [x] Actual docked Surveyor on-foot stale accessibility instruction replaced by truthful local cabin/seat/interaction labels; combined real stair/rover/HUD regressions 10/10 pass, no control/ownership change.
- [x] Final exact combined native suite 238/238 passed, including physical source camera rays, closed native rooms, source-ready rover, existing source atmosphere/terrain, chart and original material regressions. Previous .55.36 actual source/rover access, Earth survey and physical stair route passed; full third-person rig and source precision remain native qualification. Actual public .55.37 cockpit/handoff and art retest pending after deploy.

### 0.10.55.38 qualification
- [x] Supported shared X / VIEW camera access, existing fixed view contexts retained, actual original source renderer camera settings audited, no duplicate input or persistence. Native active input/state/overlay/typing/source readiness and touch rail regressions 4/4.
- [x] Exact existing NASA PDS Mercury Nathair source UV pixel-center placement, actual 60m/120m geometry and collision unchanged. Native current measured source survey tests and new four-tier source/UV/ray tests 3/3.
- [x] Prior .55.37 actual fresh physical Surveyor entry, undock and explicit original assisted return reproduced; cockpit obstruction gone, three physical instruments and forward Mars horizon visible, accepted W motion, unchanged local owner and vitals. Original user-save state untouched. Exact current full combined tests 241/241 passed.
- [x] Existing remote Mars manual source globe uses active verified MOLA4/16 physical game elevation and bounded refocus; measured near-ground radial mismatch corrected, native accepted descent and dateline/source revision/poles verified, no new runtime assets or route/ownership changes. Agent source tests 2/2 and adjacent 18/18; root full combined qualification 241/241 passed. Actual .55.38 Pages exact success, on-foot original bridge/crew X camera and Mercury registered source walking/map/return passed. Remote manual source/controller proven natively, actual ground flight observation pending.

### 0.10.55.39 qualification (held)
- [x] Original Tycho full native source posts explicit hardware High only, unchanged compatibility/Balanced; resilient verified optical fallback and actual exact native terrain/owner/walk/return. Root isolated test passed; actual GPU not established.
- [x] Original Astra leading rim native source finish, bounded material-only authored change; paired source depth and source geometry unchanged. Agent source/lifecycle 10/10 passed; root integrated source test 3/3 and exact combined qualification pass.
- [x] Strict original compatibility cabin raster branch, exact native 300/300 source frames; actual CPU fixture timing improved 8–30%, exterior unchanged. Portable 2100-triangle edge test (553 actual fast path calls) passed; exact root combined 245/245 passed.
- [ ] Wait for actual .55.38 gameplay qualification and final full combined checks before .55.39 publication.

### 0.10.55.40 qualification (held)
- [x] Actual source-ready camera message and requested-mode diagnostic correction, exact native source snippet regression 2/2, existing genuine source gate, E behavior and clipped physical camera unchanged. Root exact combined 257/257 passed; prior .55.39 actual bridge/cockpit/crew, exterior and Tycho survey returned unchanged native station state.
- [x] Optional default-off original Gale game reference in current dated Mars close-body map, pure native source projection, 320/540 dense layout/exact overlap, actual game vector and source labels, no route or dispatch; root combined source and map subset 11/11 pass. Exact combined suite 257/257 after integration.
- [x] Previous .55.39 full actual local chapter test: manual descent from 120.28km to 7.8m regional terrain handoff, same Surveyor owner, S to 1.5m then explicit E assisted final settle, source cabin walk. No R, debug, saves or native heliocentric link.

### 0.10.55.41 qualification (held)
- [x] Exact source-ready crew FPP faceplate raster path, native 300/300 original pixel/depth/counter equivalence and meaningful 20–25% near-cargo timing; portable 840 cases/55 selected calls, root isolated pass. Actual compatibility browser, phone/GPU not yet tested on this build.
- [x] Official NASA original Ceres educational exhibit, compact source textures only, exact source geometry and lazy opt-in Atlas, explicit separate source scope. Root portable source/lifecycle/regression isolated pass. Registered optical archive still inaccessible; no orbital/landing claim.
- [ ] Exact combined 259/259 pass and prior .55.40 actual map/camera/accepted manual game motion passed; optional integrated original-source benchmark 300/300 exact, near-cargo native timing improves, no hardware/FPS claim.

### 0.10.55.42 qualification (held)
- [x] Source game-only legacy assisted docking entry continuity corrects prior 20m position/pose snap and blocked direct diagonal tween; state regression 3/3 and root actual source low/high Surveyor + low/high native carrier/shutters camera 2/2 passed. Local sparse fixture files copied from exact previously published assets for QA only, not duplicate uploads.
- [x] Prior .55.41 actual fresh source physical Surveyor boarding/undock, ordinary manual off-axis depart/return and explicit assisted docking, actual cabin travel and stairs to Astra floor passed; optional Ceres model, original crew tools/galley actual visuals and interactions passed. Actual .55.41 near tool 35.7–51.3ms /11.2–19.6 FPS compatibility shared cloud; approach/door spikes still sluggish, no matched hardware benchmark.
- [x] Current exact combined native suite 264/264 passed; actual public new docking continuity qualification remains pending.

### 0.10.55.43 qualification (held)
- [x] Original exact cockpit source panel texture restored lazily after completed draw, native source visuals/depth and low cockpit original geometry. Root lifecycle tests 3/3. 512px original source artwork, limited current compatibility case and no GPU/High change. No user settings.
- [x] Native closed-physical-Hatch_2 proven remote source seat submissions only: 164/164 exact color/depth/receiver, 64/64 actual source rays, selected native CPU 12–17% lower time. Integrated source benchmark 164/164 exact, native selected root 43.75→40.47ms with 35.8% fewer scans; no unsupported visibility changes.
- [ ] Exact current 267/267 combined passed; prior .55.42 actual off-axis local docking and physical cabin-to-Astra floor regression passed. First-frame source pose/camera native evidence only.

### 0.10.55.44 qualification (held)
- [x] Existing exact seven-day source unchanged; complete NASA/JPL 30-body January 2–16 extension acquired sequentially from official public source, old endpoint and independently held-out14,336 values, exact new source SHA and source frames, six separate source packs. No browser API or approximate source replacement.
- [x] Lazy same-origin SHA verified source cache, five world packs only future valid mission mode, optional Atlas centre/small source only; native actual 30-body/holdout and old-save exact 3/3 plus focused prior source tests 21/21. Actual public current game old date and new Atlas date still to be checked; future fresh game seed tested natively only.
- [x] Exact integrated full 271/271 pass; prior .55.43 live cabin source and crew corridor verification required before release. Native menu explicit failed source/retry same mission/no saves, old startup zero preflight, Atlas Jan3 dated and Jan17 fallback.

### 0.10.55.45 qualification (held)
- [x] First actual source-ready FPP seat E no longer waits for invisible garage craft; original exterior source required at all camera entrances, single native shared clone, unchanged owner and control authorization.
- [x] Independent 8/8 stress and integrated focused 12/12 pass; actual selected cockpit native pixels and depth identical; no user save/settings changes.
- [ ] Public exact first E / X exterior source readiness and return still require ordinary-input browser qualification.
- [x] Exact integrated broad suite 273/273; .55.45 remains held until prior public .55.44 source-date checks pass.

### 0.10.55.46 qualification (held)
- [x] Exact source closed crew FPP; 360 + 14 rendering comparisons, portable 2/2 conservative tile bound tests. Original source and gameplay unchanged.
- [ ] Integrated broad and public exact gameplay regression qualification prior to publication.
- [x] Exact combined 275/275 and root integrated 360+14 source parity reproduced; no public/device FPS assertion.

### 0.10.55.47 qualification (held)
- [x] Narrow captured pointer ownership and lost-capture correction, isolated prior defects reproduced; controlled native 9/9 pass.
- [ ] Exact integrated full archive baseline comparison and public ordinary-input verification pending. Physical mobile hardware not verified.
- [x] Exact historical archive failure comparison: 44 same pre-existing failures on baseline and candidate, one local staging omission corrected and rerun pass; no new production regression. Separate native old mobile scripts reproduce same historical failures while earlier actual boost/Resume and Rover controls pass. Prior .55.46 exact public crew hatch regression passed.

### 0.10.55.48 qualification (held)
- [x] Actual source constructor, both original GLBs once, 843,480 bytes deferred, 3/3 source equality/failure/retry/dispose.
- [x] Actual source bridge native 180 frames exact RGBA/depth and physical Hatch_3/walking X guard; no FPP pilot E/X wait. Integrated focused 14/14.
- [ ] Broad current baseline comparison and ordinary public gameplay verification pending.
- [x] Exact native full archive 882/838 pass/44 same historical failures; no candidate-only failure, focused18/18. Prior .55.47 public manual game movement/pause/map regressions passed.

### 0.10.55.49 qualification (held)
- [x] Shared original stride/contact distance, actual native 71-bone walk and FPP/TPP audio cue parity; original rover exit check, 5/5 focused.
- [ ] Integrated baseline comparison and live ordinary movement/audio verification after prior releases.
- [x] Exact full archive native887/843 pass/44 same historical failures, no new candidate failure, focused5/5.

### 0.10.55.50 qualification (held)
- [x] Actual existing replacement source only; retain exact six original shutter materials and geometry/collision. Native two LOD parity and 1,200 rays, shared texture ownership; no discarded imports. Actual replacement HTTP503 fail/dispose and explicit retry pass, focused 3/3.
- [ ] Integrated and actual public source readiness/flight/corridor/door checks. Browser hardware performance is unverified.
- [x] Full native archive890/846 pass/44 same historical failures, no new named failure; focused actual source3/3.

### 0.10.55.51 qualification (held)
- [x] Accurate source provenance for Earth/Moon approximate centres; no coordinate changes; actual dated centre and old/extension source tests pass.
- [x] Correct historical test expectations and strengthen actual native station movement, arrival, track and restore assertions (no production navigation change).
- [ ] Broad current baseline comparison and actual public Atlas/navigation regression.
- [x] Full native archive894/852 pass/42 historical failures, two old stale fixtures now strengthened and passing, no new candidate failure.

### 0.10.55.52 qualification (held)
- [x] CC0 historical Europa Yelland source 113,308 bytes, validated source crop, exact local geometry/collision and original optical/FOM; truthfully coarse regional source.
- [x] Native current dated existing game route/arrival authorization and explicit local walk/return state; no global/legacy/flight/save changes. Targeted prior survey tests.
- [ ] Full baseline comparison and exact public ordinary route/local survey verification before publication.
- [x] Offline original source crop script reproduced all four packaged bytes exactly. Original source URLs and hashes are in the manifest; raw data not bundled.
- [x] Integrated native896 tests/854 pass/42 same historical failures, no new named failure. Focused11/11 and map guard1/1.

### 0.10.55.53 qualification (held)
- [x] Native actual bounded fresh physical bridge→berth route, two-step finite rest and cancellation exact, honest suit-prep room, accessible berth guidance. No invented interaction or clothing model.
- [ ] Integrated archive and ordinary public UI verification pending.
- [x] Full archive897/855 pass/42 same historical failures, no new candidate failure, actual native route1/1.

### 0.10.55.54 qualification (held)
- [x] Restore only actual authored original room materials and their ownership; exact low/high source geometry/depth and closed-bridge frame equality. Native physical camera fallback telemetry exact.
- [x] Focused native9/9 including existing atomic load and berth interaction tests, requested-vs-effective camera diagnostic.
- [ ] Integrated full archive comparison and public ordinary original room visual/door/camera regression before publication.
- [x] Full native archive900/858 pass/42 same historical failures; stale historical eager-room fixture strengthened and targeted exact actual path1/1 pass (859 effective,41 remaining). No new candidate failure.

### 0.10.55.55 qualification (held)
- [x] Actual official historical Europa exterior source, exact source-alpha/BOX and packaged source hash verification, existing dated centre/radius and visible-only stream disposal.
- [x] Existing survey interior diagnostic restoration without actual state change; native source and return tests plus Earth/Moon map guard.
- [ ] Integrated broad and actual public dated Europa exterior/local return verification after preceding .54. No physical phone benchmark.

### 0.10.55.56 qualification (held)
- [x] Native actual continuous game route Mars–Ross 128–Mars and context/state invariants, exact source-backed radius, representative emissive host, actual compatibility raster footprint and GPU uniform verification.
- [ ] Full archive comparison and exact public ordinary route/host appearance, independent of existing .55.55 Europa live check.
- [x] Integrated broad native903/862 pass/41 same remaining named historical failures, no new regression. Exact public .55.55 Europa survey/return passed.

### 0.10.55.57 qualification (held)
- [x] Verified historical source hashes, geometry/UV shared high-low nodes, read-only actual dated NAV and regional source camera/map/layer/return, failed-load and resource disposal; Venus/Europa native focused regression.
- [ ] Broad archive and independent public ordinary Enceladus observation/return after .55.56.
- [x] Full native initial 905/863 pass/42; one static revision assertion refreshed for exact current changed module plus explicit independent mock export, prior Earth/Moon/atlas runtime fixture passed 1/1. Effective 864 pass/41 remaining historical, no new regression. Previous public Ross 128 ordinary round-trip complete.

### 0.10.55.58 qualification (held)
- [x] Actual CPU source ownership verified on full original deck, repeat/pending/retired disposal exactly once, source load and pixel/depth parity intact.
- [ ] Broad native archive and public same-source fresh menu/restart verification after .55.57.
- [x] Integrated full 906/865 pass/41 existing same historical failures, no new regression. Previous .55.57 public Enceladus exact route, observation and return verified.

### 0.10.55.59 qualification (held)
- [x] Actual native tight TPP item hidden reproduced; minimal source FPP visibility, original rig contact, cancellation and unobstructed camera paths tested.
- [ ] Broad and independent ordinary public pickup verification after .55.58.
- [x] Full native907/866 pass/41 unchanged historical failures, no new. Previous public .55.58 repeat fresh game and source appearance verified.

### 0.10.55.60 qualification (held)
- [x] Native source map/aligned centre marker, real source hull occlusion, optional NAV and lifecycle invariants plus inherited map regressions10/10.
- [ ] Broad native compare and ordinary public marker in near-Mars exterior after .55.59.
- [x] Integrated full native909/868 pass/41 same historical failures, no new named regression.
- [x] Previous .55.59 public ordinary source crate pickup and progression observed; exact constrained-rack live check continues independently.

### 0.10.55.61 qualification (held)
- [x] Actual exterior source visibility issue reproduced; optional dated locator bearings, source angular/range disclosure, occlusion and state invariants, current NAV and prior source marker fixtures5/5.
- [ ] Broad archive and ordinary public exterior view verification after .55.60.
- [x] Actual .55.60 public Gale toggle and exterior manual A/D with Mars/stars changed; hidden far-side site truthful. Native .61 low measured local terrain deferred, unauthorized gate zero requests, explicit survey/return exact source disposal and state.
- [x] Owner-confirmed B/C exact source visual-only partitions; paired broad wings and accepted boost visual, real source mount/unchanged opposite hull/door/crew collision and source ownership native tests. Final retry test now verifies precise intentional triangle delta.
- [ ] Combined full native archive + actual public owner-requested visual/steering/target locator/source-layer verification.
- [x] Full native919/878 pass/41 unchanged historical failures; two added actual source steering/lazy terrain fixtures pass2/2 separately (effective921/880/41). Previous .59 original source rack and tight-camera carry transaction live verified; previous .60 A/D exterior and far-side marker verified.

### 0.10.55.62 qualification (held)
- [x] Native central tapered art replaces two outer rectangular meshes, 105 room and 9 lift coverage, original source cladding/labels/radiator/rails, collision and source lifetime.
- [x] Immediate selected body range/radius/plot/calculator state and source label consistency seven native fixtures, same mission/route; actual stale previous HUD covered until source ready three native runs.
- [ ] Owner-clarified surrounding circular source visual area removal, retained source/crew/door/dock access, coherent wing attachment; final combined native regression and actual public verification.
- [x] Final compact no-saucer silhouette, pointed +X nose and level swept/curved horizontal wings with large decorative powered housings; exact original source and rooms/shutters retained; lower and upper native source ray/door coverage, source fail-closed/retry.
- [x] Final native compact 73-box conservative game source union, real 416920 indexed triangle-pose checks, 20000 deterministic sweeps and explicit E/source docking path; no former broad invisible saucer or fake auto-dock.
- [x] Original source +X pilot rigid mount, real forward viewport, source hand/foot/contact and native actual top-world seat/flight/stopped exit, explicit side status-display read check and local saved-position recovery, original source exterior viewport.
- [ ] Final integrated broad and actual fresh ordinary public verification of revised artwork, forward pilot, controls and steering. No hardware FPS or real-spaceflight claims.
- [x] Initial broad comparison 934 tests, 888 pass/46 fail; six new failures corrected and individually re-tested, one historical failure corrected. Effective 894/934 with 40 prior failures, not a newly rerun all-pass suite. Actual public gameplay remains pending.

### 0.10.55.63 (candidate)
- [x] Continuous source-fit rear enclosure with actual garage/dock shutter apertures and metallic finish; both source tiers and exact closure/motion rays.
- [x] Warm source tube strips, color markers, interior fixture emission and shared window practical; warning/danger/emergency, reduced-motion, pause/recovery native tests.
- [x] Exact updated source geometry/clearance and separately bounded cosmetic light overlays; actual native rotated explicit docking and original forward controls.
- [ ] Final broad regression, exact public file and ordinary live gameplay review, hardware/mobile performance remains unverified.
- [x] Combined broad main 896 and supplemental QA 59: effective 914/955, 41 prior failures, all four newly observed fixture issues re-tested successfully, no new unresolved cases. Local browser localhost refused; actual public browser remains pending.

### 0.10.55.64 (future candidate)
- [x] Actual fabricated pause/map/visibility elapsed repro fixed with narrow clock lifecycle; 9 native tests.
- [x] Preserve actual source-only Astra visual/HYG and source-backed survey arrival test intent; five native world tests and 17 planet tests pass.
- [ ] Broad combined native regression, exact public/browser validation after explicit qualified release.
- [x] Combined full native 957 tests; 943 pass/14 fail initially, one obsolete exact .57 revision assertion fixed and map retest passed. Effective 944/957, 13 historical failures. .64 not public; exact public QA after approval.

### 0.10.55.65 (Mars landed inspection candidate)
- [x] Explicit optional fresh landed local game chapter; actual measured Gale source gate, native carrier daylight, source-fitted pad contacts both LODs.
- [x] Actual rear-port ramp connects native floor and source terrain, source walking height and measured exterior perimeter route; hatch/lift interlocks.
- [x] Local manual lift/translation/yaw, explicit near-pad return alignment and landing, existing source pilot ownership, no orbit/save mutation. Native desktop and emulated-mobile ordinary menu fixture, actual physical ramp roundtrip.
- [ ] Final integrated full regression and actual public gameplay; no direct real spacecraft landing/full Mars or hardware FPS claim.
- [x] Full native 966 checks initially 948 pass/18 fail; five new fixture failures corrected and individually retested, effective 953/966 with 13 existing failures, no new unresolved case. Local terrain source module gated to explicit Mars chapter. Actual real browser/mobile hardware remains pending.

### 0.10.55.66 (ground-only HUD candidate)
- [x] Correct old orbital CSS suppression and incorrect deep-space/ground exterior labels using explicit ground mode; preserve actual movement, ownership and normal orbit.
- [x] Actual native fresh unseeded source bridge-to-port 50.97m and genuine three door opening/ramp progression; independent .65 real public physical walk completed.
- [x] Full native regression: 968 checks, 955 pass, 13 historical failures unchanged; no newly unresolved failures.
- [ ] Actual public CSS layout/gameplay verification after approved deployment; no physical mobile device claim.

### 0.10.55.67 (isolated candidate)
- [x] Historical test-only baseline full 968/968 pass; no production defect count implied.
- [x] Native source horizon and lifecycle 4/4 target pass. Visual only, no additional traversable area.
- [x] Combined native regression with version pins: 970/970 passed, 0 failed (286.131s).
- [ ] Actual public gameplay, cold first-exterior responsiveness and physical device performance; cold optical compositing under separate investigation.
- [x] Cold native hitch reproduced and responsive v229 variant verified in isolation; byte/geometry parity, queued timer ordering, source readback/row cancellation and exact re-request.
- [x] Final combined v229 native regression 972/972 passed, 0 failed (289.539s).
- [ ] Actual browser experience and extra touch-control audit (not a real-device FPS claim).
- [x] Native held ground movement during horizon work, pause/view cancel and high source edge/optical parity (2 tests).
- [x] Actual mobile native touch ground controls at 844×390 and 667×375: no unsupported boost, forward label, proper stale pointer ownership, pilot/crew return, same-DOM ordinary orbital boost. Root 6/6 combined targeted and separate 667 layout 1/1 pass. Browser computed viewport and actual phone still pending.
- [x] Final combined native regression after touch correction: 975/975 passed, 0 failed (317.384s).
- [ ] Approved publication followed by genuine public gameplay, computed layout, and physical device performance checks.

### 0.10.55.68 (crew-only measured terrain expansion candidate)
- [x] Source finite 321,602 samples, 1768 render/floor rays (both LOD), actual 3.671km opt-in uninterrupted walk each LOD including far corners, exact native ramp return and save validation. No change to original scene source or orbital route.
- [x] Native chart marker scale at 540×360, 667×375, 320×520; close pilot extent unchanged, actual dock/crew map context, no mutation on map open/close. Native targeted4/4 plus 3/3 UI, opt-in full route4/4.
- [x] Combined full native regression: 979/979 passed, 0 failed (276.308s).
- [ ] Approved publication, actual public gameplay, computed mobile layout and device performance.

### 0.10.55.69 (local map reference candidate)
- [x] Reproduced stale local map controls and context on actual live .66, then native actual .68 class; no normal waypoint mutation found, legacy controls misleading/no-op.
- [x] Native actual touch and desktop map marker set/clear, rejects unsafe/margins/drag, separate pilot/crew save/old-save validation, exact map rendering/scale/source and no changes to actual mission route/owner. Atlas active/back lifecycle and native deck restoration pass (not actual atlas rendering). Local E notice and warning corrected.
- [x] Combined full native regression: 980/980 passed, 0 failed (280.975s).
- [ ] Approved public gameplay/device verification.

### 0.10.55.70 (measured terrain-safe exterior orbit candidate)
- [x] Actual public .66 below-ground external camera reproduced via ordinary vertical mouse drag while landed.
- [x] Native both source LODs 10,080 orbit/position/lift/aspect combinations, 4,224 corrected unsafe and 5,856 originally safe exact, native 480×330 raster recovers actual ground and hull, repeated drag recovery unchanged chapter/pose. Focused 3/3 tests passed.
- [x] Actual production pilot frame prior/new and portable fallback comparison: original extreme drag −91.781m, corrected +22.415m, reverse exact; orbit/FPP and chapter/ship invariant.
- [x] Full native archive 981/981 passed, 0 failed (339.987s); additional portable production frame test 1/1 passed separately, effective 982/982 across two runs.
- [ ] Approval and actual public gameplay/device verification.

### 0.10.55.71 (local original astronaut gait/contact)
- [x] Actual source 71-joint rig proved terrain datum wrongly selected stairs, dock foot probe invalid.
- [x] Scoped real source surface/ramp classification, accepted signed ramp movement and measured foot target; 44.59m native route, ascent/descent/reverse/lateral/idle, unchanged original FPP/ordinary deck/orbital behavior and no state/collision mutations.
- [x] Root final full native 983/983 passed, 0 failed (367.529s), one initial obsolete exact source-order fixture corrected and separately passed 3/3.
- [ ] Approval and actual public gameplay/device verification.

### 0.10.55.72 (source-synchronized terrain/ramp audio)
- [x] Actual old ground terrain misrouted metal and stale stair/vacuum state; actual six fixed tick TPP source gait undercount confirmed.
- [x] Local source surface class, final-surface accepted frame motion consumed once by original pose and audio, real FPP ramp context, explicit simulated microphone only, unchanged audio settings and existing source assets.
- [x] Actual native route 135 ramp +18 regolith events, 153/153 cues, blocked0; 10/30/60Hz native frame gait/audio distance exact, original breath/mute/pause/reboard passed. Root targeted8/8, expanded original audio81/81.
- [x] Combined full native 984/984 passed, 0 failed (348.976s).
- [ ] Approval and actual public gameplay/device audio/performance verification.

### 0.10.55.73 (accepted local pilot clock)
- [x] Actual .72 production ground pilot clock froze on accepted movement and stationary ticks; ordinary crew advanced.
- [x] Same existing local game clock30× on valid pilot ticks; inherited source frame, slower frame, freeze/resume, representative night direct sun/ambient, sol rollover and saved mission normalization verified in isolated native test.
- [x] Root final full native 985/985 passed, 0 failed (459.012s), targeted3/3.
- [ ] Approved publication and actual public gameplay/device verification.

### 0.10.55.74 (clear-night existing catalogue)
- [x] Real existing HYG source catalogue lazy dark/dust gate, initial daylight no demand, source orientation and upper horizon independently verified, sparse native render without depth changes.
- [x] Native scene source ownership, cancellation/previous catalogue restoration and exact unchanged elapsed orientation; root night/clock/camera3/3 pass.
- [x] Full native 986/986 passed, 0 failed (405.627s).
- [ ] Approved publication and actual public gameplay/device verification.

### 0.10.55.75 (local crew representative external readout)
- [x] Actual visible stale local crew model time reproduced; use same existing pure origin/time/source model without outdoor render or source requests, distinguish outside representative model from cabin.
- [x] Actual 600 accepted native ticks10:30→10:34, zero outdoor frames/fetches/sky/horizon, unchanged mission/source and pause/map/hidden/return behavior. Root clock/night/crew targeted3/3.
- [x] Full native 987/987 passed, 0 failed (349.179s).
- [ ] Approved publication and actual public gameplay/device verification.

### 0.10.55.76 (bounded wider source local pilot inspection)
- [x] Actual original source low/high hull and measured DEM footprint/clearance qualified, source camera/ring chart verified; unchanged crew map, original landing/route/state.
- [x] Actual native menu outward249.9m, bound/10m lower floor, manual return/align/land and physical ramp; pilot map near/far markers, rejection, old/new save compatibility, pause/source owner.
- [x] Root final full native 989/989 passed, 0 failed (309.952s), targeted3/3.
- [ ] Approved publication and actual public gameplay/device verification.

### 0.10.55.77 (direct versus engaged simulated route ETA)
- [x] Actual live ordinary Astra game navigation/movement/steering/pause/cancel verified; preview direct ETA misleading before obstacle-aware game course engaged.
- [x] Truthful UI-only direct estimate vs active course label and existing calculator/accessible chart; actual nonzero accepted route/cancel preserved, original sources and state exact. Root native calculator1/1 passed.
- [x] Full native 989/989 passed, 0 failed (315.884s).
- [ ] Approval and actual public gameplay verification.

### 0.10.55.78 (Teegarden source reference context)
- [x] Actual prior live .69 game Solar/nearby galaxy/Ross host arrival route and exterior source verified.
- [x] Existing Teegarden contextual markers explicitly illustrative, NASA Archive selected 2024 RV solution/primary research provenance and uncertainties, no new destinations/physics/assets; actual native map at three sizes, source IDs/positions and mission catalogue unchanged.
- [x] Combined full native regression 990/990 passed, 0 failed (329.994s).
- [ ] Approval and actual public gameplay verification.

### 0.10.55.79 (compact desktop space context and Proxima references)
- [x] Existing compact exterior slot now renders actual game context and source marks, no second UI, no false local map. Fine-pointer desktop only; compact update coalesced, mobile/FPP/local/atlas untouched.
- [x] Existing Proxima b/d game map markers clearly illustrative, official 2025 fit data and uncertainties, c not shown; source reference and game catalogue preserved. Root focused 5/5 native passed.
- [ ] Full native regression and approved actual public verification.
- [x] Two full runs 990/991, sole stale .78 fixture version corrected to actual .79 exact import-map target; independently reran original full map route assertion 1/1. Cumulative .80 full exact run pending.

### 0.10.55.80 (actual separate crew module accessibility context)
- [x] Actual .76 live reproduction: valid suite/lift/hall rendering and walking, incorrect inherited host ARIA; fix scope current compartment label only.
- [x] Native actual source route passage/crew/lift/room/return, conditional available suit interaction and native carrier restoration; content/state unchanged. New exact changed-only import-map revision with .79 cached unchanged modules.
- [x] Final exact full cumulative native992/992 passed, 0 failed (413.097s).
- [ ] Approved actual public verification.

### 0.10.55.81 (source demand and ground crew map context)
- [x] Existing genuine rover source gate waits for original body + authored cabin before install; deferred strict fresh Astra no cabin import, old eager modes preserved. Exact low/high asset parity and native save/resume/touch/failure/owner regressions.
- [x] Actual public .76 ground separate room readout/return and map freeze verified; fixed actual mislabeled separate crew chart button without changing header, measured map or ownership.
- [x] Cumulative exact full native regression 997/997 passed, 0 failed (339.884s).
- [ ] Approved public gameplay and physical phone performance verification.

### 0.10.55.82 (skip unused carrier terrain queries)
- [x] Actual native long ordinary Astra cruise + chart proves discarded 44+44 MOLA4/32 calls now 0+0, exact mission/UI/map commands and real terrain/survey recovery preserved. No data-loading or visual quality change.
- [x] Root actual native .81 differential and crew return2/2, exact changed-only source revision.
- [x] Full exact cumulative native998/998 passed, 0 failed (335.992s).
- [ ] Explicit approved public verification.

### 0.10.55.83 (historical observed compact-object exhibit)
- [x] Official 2017 EHT emission image exact source, source/uncertainty attribution, non-3D/not-live/not-destination label, original cinematic and model untouched.
- [x] Exact image/hash/color/orientation and three native viewport fit; selection-only lifecycle, source failure/abort disposal and existing actual Webb guide regressions.
- [ ] Full exact cumulative regression and approved actual public verification.
- [x] Initial full native997/999; two expected stale model-append/count fixtures corrected, original historical fingerprints and all behavioral regression assertions preserved. Re-run of both full original fixtures2/2 passed; cumulative .84 full exact retest pending.

### 0.10.55.84 (synchronous on-first-source-sample MOLA cache)
- [x] Exact existing source decoders cached on first valid sample only, original imported bytes and synchronous source/physics behavior preserved.
- [x] Full native grid +10k interpolation hashes identical, actual fresh/long carrier no decode, native Surveyor recovery/remote landing/EVA/relaunch and Gale day/night parity, root4/4.
- [x] Exact cumulative native1000/1000 passed, 0 failed (350.059s).
- [ ] Approved actual public verification; no claimed network or hardware speedup.

### 0.10.55.85 (truthful Surveyor manual atmospheric-flight HUD)
- [x] Actual ordinary .76 physical boarding, explicit undock, manual source descent/landing and relaunch/ascent; dock return not claimed.
- [x] Actual incorrect direction wording reproduced, narrow copy-only neutral phase and symmetric vertical controls. Preserve source state, owner, altitude, fuel/reserve, emergency and landing behavior.
- [x] Full exact cumulative native1001/1001 passed, 0 failed (329.864s).
- [ ] Approved actual public verification.

### 0.10.55.86 (historical observed Crab pulsar detector timing)
- [x] Official source FITS and exact 400-bin compact weighted count/σ data, primary paper and provenance; independent raw source bit parity and source limits.
- [x] Actual interactive profile-only options exhibit, slow opt-in replay/native range/step/hidden pause/teardown, no raw eager data, no current phase, fake 3D or new destination; actual source and previous guide focused7/7.
- [x] Exact cumulative native1003/1003 passed, 0 failed (330.313s).
- [ ] Explicit public approval and actual phone browser verification.

### 0.10.55.87 (registered Gale optical source geography across rebases)
- [x] Actual source coverage established from registered CTX/manifest and measured MOLA; protect honest source resolution.
- [x] Rebased optical selection/UV/fade corrected, exact home geometry and native seam matches, remote/global paths/landing/EVA/lazy loading unchanged, root6/6.
- [x] Exact cumulative native1007/1007 passed, 0 failed (329.619s).
- [ ] Approved public gameplay/device verification.

### 0.10.55.88 (optional historical Galactic compact-source reference)
- [x] Published astrometry and adopted distances/error/epochs, ESA ICRS Galactic transform, equal linear source XY and numeric Z, symbolic only.
- [x] Independent Cosmos atlas disclosure default closed/explicit lazy and native selection lifecycle, original actual game chart/mission/registry/marks unchanged, root22/22 focused native.
- [x] Exact cumulative native1009/1009 passed, 0 failed (358.800s).
- [ ] Approved actual public verification.

### 0.10.55.89 (demand original inventory icons)
- [x] Exact original five WebPs/metadata/credits, binary/decoded parity, source-exact original fallback, historical pack retained.
- [x] Actual first/reopened inventory actions and source lifecycle, unopened no source assignments, closed/detached teardown, old gameplay preserved. Native static JS savings61,450B, no browser FPS claim.
- [x] Exact cumulative native1011/1011 passed, 0 failed (344.410s).
- [ ] Approved actual public verification.

### 0.10.55.90 (fictional compressed demo rate and Europa equal metre scale)
- [x] Actual ordinary .76 Europa arrival/source regional survey/walk/map freeze/proximity-gated return to original Astra state.
- [x] Active accelerated game rate explicitly labeled as fictional compression, ordinary rates and exact movement/state unchanged.
- [x] Actual Yelland equal X/Z scale centered, source raster/beacon/position parity, other surface maps exact.
- [x] Exact cumulative native1014/1014 passed, 0 failed (363.505s).
- [ ] Approved actual public verification.

### 0.10.55.91 (measured X/Z chart and embedded exit)
- [x] Ordinary public Tycho source survey, walk, map pause, proximity-gated return and exact original carrier state; observed anisotropic chart.
- [x] Seven actual measured fields with equal X/Z source metres, 21 map layout cases, exact source masks, owner and marker parity; Europa and legacy map retained.
- [x] Venus Ovda and Enceladus read-only projected source raster, 12 map layouts, source centre cross and truthful projected-vs-tangent UI.
- [x] Repeated embedded exit action and direct links; actual native ground, Surveyor and orbital save/continue/quit desktop and controlled mobile widths, no unrequested writes.
- [x] Exact cumulative native1017/1017 passed, 0 failed (401.490s).
- [ ] Approved actual public verification.

### 0.10.55.92 (inactive orbital source retirement)
- [x] Reproduce unreachable existing orbital texture retirement via actual top surface camera; preserve source on short survey.
- [x] Reuse existing inactive 8 s disposal on foreground only; original local measured visuals/geometry and mission unchanged.
- [x] Explicit beacon return, controlled failed first load then bounded exact original source retry; root 3/3 focused.
- [x] Exact cumulative native1018/1018 passed (370.025s), after exact revised import fixture correction.
- [ ] Approved actual public verification.

### 0.10.55.93 (circular measured radar and cinematic recovery)
- [x] Actual source Earth/Ruby Beach ordinary public visit and coastline guard, map pause, proximity-gated return and exact original station state; source map charcoal meaning clarified.
- [x] Actual Europa/Gale input routes reproduce whole player marker outside round crop; native metric inscribed source canvas fixed, same position and beacon, source bounds/no fake clamping, expanded map exact.
- [x] Seven actual measured field corner-fit at mobile/desktop CSS ratios, source/cached/fallback parity and original source registration.
- [x] Actual source cinematic late-frame draw error recovery: explicit pause/retry/skip, saved elapsed, 3 original chapters and post-crash native controls, no unintended saves.
- [x] Exact cumulative native1021/1021 passed, 0 failed (362.791s).
- [ ] Approved actual public verification.

### 0.10.55.94 (detached original Astra cache ownership and Mercury solar disk)
- [x] Actual native pilot/exterior/FPP/true world retirement demonstrates off-tree source cache leak; source release only on actual retirement.
- [x] Exact once disposal including pending original decode, mounted/shared source untouched until proper retirement, actual resume owner/mission/source identity and saves preserved.
- [x] Source-only exact native exterior pixel/depth parity, no device FPS or total memory claim.
- [x] Actual registered Mercury source and native black sky, representative NASA mean distance solar angular disk, measured terrain occlusion/horizon/night, CPU pixel and high geometry contract; original source and owner unchanged.
- [x] Optional closed historical optical plate in expanded map, original 16,641 pixels and north-up source projection, no fake marker or extra request, cleanup and actual return.
- [x] Exact cumulative native1024/1024 passed, 0 failed (411.636s).
- [ ] Approved actual public verification.

### 0.10.55.95 (registered measured Pluto Wright Mons flank)
- [x] Authentic registered raw DEM + optical 16,641 samples from NASA/USGS primary source; exact source units verified by independent registered 16-bit metre samples; provenance, source bytes and reproducible range extraction.
- [x] Physical local tangent triangles, three LODs, matching floor/ray tests, registered approximate world coordinates and honest non-data local map; no synthetic fine relief.
- [x] Separate station-keeping game selection, old illustrative Pluto remains; actual low/high source walk, clock/HUD/map, proximity-gated return exact carrier state, stale/failure/corrupt source cleanup.
- [x] Native source raster four cardinal directions both tiers; historical resolution visibly coarse, no hardware claim; root 33/33 focused + broad old surface/nav tests.
- [ ] Exact cumulative native and approved public/device verification.

### 0.10.55.96 (Surveyor local approach and cabin map)
- [x] Actual public ordinary short off-axis manual approach, E gate, visual docking/physical Surveyor cabin/stairs handoff into Astra, no saves or debug.
- [x] Reproduce actual 68 m vertical-only label collision and preserve exact source X/Z/scale at 4 native layout sizes, truthful external Y/horizontal/3D legend.
- [x] Actual native ship-cabin owner/geometry and map context match; normal Astra garage/atlas unaffected; original mission unchanged.
- [x] Exact cumulative native1031/1031 passed (405.882s), after corrected actual cabin and strengthened return accessibility fixture.
- [ ] Approved actual public verification.

### 0.10.55.97 (Surveyor source cockpit ownership lifecycle)
- [x] Actual stale controlled mobile FPP cockpit source parse reproduced missing texture/multiple material disposal, exact low/high release once.
- [x] Original native atlas/material held until final successful live telemetry replacement, real partial failure preserves source, source wrist/telemetry/ordinary view/owner and actual world disposal verified.
- [x] Paired native source cockpit pixel/depth parity; no hardware FPS, total memory or live deployment claim.
- [x] Ordinary exact public .76 uninterrupted local Mars chapter Surveyor manual descent, settle, physical EVA, lift/ascent, actual precision approach, explicit docking and physical Astra return; no debug/user saves.
- [x] Exact cumulative native1033/1033 passed, 0 failed (366.228s).
- [ ] Approved actual public verification.

### 0.10.55.98 (actual cruise machinery and original cinematic framing)
- [x] Actual owned manual cruise hold with original equipment-pump source only, boost/coast/pause/mute/guard source behavior retained; no external vacuum ambience/music or asset change.
- [x] Original Surveyor source hull fully framed in original fictional black-hole shot; 648 actual low/high bounds samples across 4 aspect ratios, original NASA backing and timing exact.
- [x] Exact cumulative native1035/1035 passed, 0 failed (382.929s).
- [ ] Approved actual public verification.

### 0.10.55.99 (measured terrain handoff and tile construction)
- [x] Real normal source-flight genuine measured boundary source timing split isolates pathological discarded original texture JSON serialization; exact native material clone/hook/source map/geometry/depth/owner equivalence, root/source disposal semantics unchanged.
- [x] Bounded synchronous visual lattice cache, raw physics untouched; all actual source attribute/index buffers and physical rays identical across source boundary/high expansion, MOLA16 commit/retirement and chart rebase. Three matched native process medians captured; no hardware FPS claim.
- [x] Root combined focused source/handoff/geographic parity 9/9.
- [x] Exact cumulative native 1040/1040 passed, 0 failed (378.564s); corrected stale absolute-stage-path fixture, original forbidden asset path test preserved.
- [ ] Approved actual public/device verification.


### 0.10.55.100 (dated close-body moon context and exact fallback initialization)
- [x] Reproduce actual dated moon local chart omission/parent mismatch at real source-relative game positions.
- [x] Existing proximity threshold, actual satellite centre/radius/linear scale, parent 3D range and source epoch; parent/legacy outside and selected route unaffected.
- [x] Three source dates including clamped endpoint, 15 moons each, 135 threshold cases and 270 native renders; original context regressions 10/10 focused.
- [x] Eliminate five identical fallback pixel computations, exact original native arrays/maps/ownership and real source replacement; existing measured geometry/collision parity, repeated native timing only.
- [x] Exact cumulative native 1044/1044 passed, 0 failed (432.124s).
- [ ] Approved actual public/device verification.

### 0.10.55.101 (Field Habitat storage, map and indoor FPP)
- [x] Actual source-packed water ordinary inventory use; full health refusal, finite game air/health and one pouch consumption, cabin rack not debited again.
- [x] Actual public story/kit/sampling/HAB deployment/airlock/Storage and pause/finite resources; actual water packing failure reproduced, no debit.
- [x] Real source water contact at ordinary previously failing positions within unchanged exact28mm, physical occlusion/far/absent refusal, correct carry completion debit and pause rollback. Original other source pickups preserved.
- [x] Actual HAB expanded label layer above source equipment/doors, 4 native dimensions and mini-map exact physical parity.
- [x] Actual backward/diagonal FPP level gaze no source shoulder occlusion, exact source normal/down/TPP/lifetime restore; movement/ownership unchanged.
- [x] Corrected legacy absent-pouch fixture with genuine asynchronous ration cancellation, focused1/1; exact cumulative native 1048/1048 passed, 0 failed (391.375s).
- [ ] Approved actual public/device verification.

### 0.10.55.102 (remote source chart and save/load QA)
- [x] Actual private active remote chart basis reused only for unchanged exact chart components; independent origin output, identity/mutation/activation/retirement and inactive/public source semantics covered.
- [x] Exact optical/depth/source geometry/mission/owner across actual native Olympus descent and dateline; warmed isolated source workload speed, no claim of whole-world or hardware FPS.
- [x] Independent actual native desktop/mobile-layout save/load and physical interrupted/confirmed water transaction, HAB and measured source walk; portable regression, disposable storage only.
- [x] Root integrated focused actual remote-source and HAB/surface menu regression 2/2 passed.
- [x] Stale exact footer fixture corrected, current header/footer and original source pins preserved; exact cumulative native 1050/1050 passed, 0 failed (395.664s).
- [ ] Approved actual public/device verification.

### 0.10.55.103 (source-derived rover tire marks)
- [x] Actual ordinary rover full physical journey, steering/reverse/brake/exit/return. Real rear hatch/roof diagnostics; no false geometry or camera correction.
- [x] Original Lezalit tire radial source mask, warm translucent regolith tread with actual source geometry/indices/contact and save fields unchanged; honest illustrative visual art and source credits.
- [x] Actual source wheel steer/roll including reverse and exact retained path restore/disposal; one lazy 32KiB map, same triangles. Native visual comparison and +0.86ms median matched software renderer cost, not device FPS.
- [x] Root integrated focused 13/13 passed (5.280s).
- [x] Exact cumulative native 1052/1052 passed, 0 failed (395.267s).
- [ ] Approved actual public/device verification.

### 0.10.55.104 (actual global Mars chart pin integrity)
- [x] Reproduce active inherited machinery overriding read-only global protection and silently replacing/clamping original saved pin.
- [x] Exact pointer/form/clear guards in active and core; genuine local valid ranges, map scopes/CSS mapping and only explicit local clear preserved. No projection/source/owner changes.
- [x] Root integrated actual map scope/input/atlas/MDIM focused 21/21 passed (2.558s).
- [x] Corrected three stale source-pin fixtures; exact cumulative native 1053/1053 passed, 0 failed (409.903s).
- [ ] Approved actual public/device verification.

### 0.10.55.105 (actual Hovercar exterior context)
- [x] Actual public .76 physical garage departure, independent motion/boost, pause, explicit repeat return and crew ownership passed; old exterior chart stale walking route and illegible cabin labels reproduced.
- [x] Current actual hover chart title/legend, exact existing garage berth/range and unchanged physical source layout/ownship/markers/doors; no incorrect cabin labels. Actual crew chart pixel parity and unchanged anchor.
- [x] Root integrated actual physical hover map and existing return/outer-world/atlas focused 11/11 passed (19.907s).
- [x] Corrected obsolete pin/aria fixture, preserved physical assertions; exact cumulative native 1054/1054 passed, 0 failed (475.009s).
- [ ] Approved actual public/device verification.


### 0.10.55.106 (source-backed Phobos shape observation)
- [x] Actual official source DSK hash, body/frame, native triangle intersections, scale/original origin, source/derived uncertainty and open-use provenance recorded. No optical/landing/route or live data claim.
- [x] Bounded two quality tiers only on explicit Field Guide selection, integrity/source metadata, rotation/reset/retirement/cancellation and original native geometry view evidence.
- [x] Root integrated selected source Phobos plus existing guide controls/Ganymede/HAB 4/4 passed after exact catalog count fixture update.
- [x] Legacy registry suffix extended to exact nine sources, original fingerprint/filter/source identities preserved; final exact cumulative native 1055/1055 passed, 0 failed (569.550s).
- [ ] Approved actual public/device verification.

### 0.10.55.107 (owned survey decoded image lifetime)
- [x] Actual measured native multi-body source leak reproduced, including replaced Apollo original map and stale/authorization-aborted loading.
- [x] Exclusive per-survey source image ownership; one close per unique owned decoded bitmap, old exact renderer disposal, shared/cache/independent source untouched; exact 14 frames, measured collision/owner/route.
- [x] Root integrated source multi-body lifetime and existing Earth/Pluto native regression 4/4 passed (12.551s).
- [x] Exact cumulative native 1056/1056 passed, 0 failed (396.264s).
- [ ] Approved actual public/device verification.

### 0.10.55.108 (physical repair supplies and fraction damage)
- [x] Actual original rover collision damage and finite existing source repair/med use; no separate rover durability claim. Reproduce floating repair model and incorrect near-full visible labels.
- [x] Actual original repair pack physically supported on source shelf, exact other items/contact/obstruction/rollback/stock/zero/persistence/load failure/disposal, actual post-collision repair and med restoration. Truthful fractional HUD/backpack conditions, no state or oxygen changes.
- [x] Root integrated actual repair/med/stock, existing water and inventory focused 8/8 passed (25.316s).
- [x] Exact independently run integrated native 1060/1060 passed, 0 failed (747.920s), only previous stale parent registry fixture resolved.
- [x] Parent .107 independently qualified 1056/1056.
- [ ] Approved actual public/device verification.

### 0.10.55.109 (fixed nearby catalogue references)
- [x] Six actual omitted nearby star references already in verified catalogue; official source rows/distance uncertainties and fixed frame/epoch/unresolved binary limitations, no new route or body models.
- [x] Galaxy-only default-off explicit toggle, original map deep-equal/scale/markers and actual local/solar transition, independent Atlas, no mission state change. Three native canvas sizes exact and six source links.
- [x] Root integrated actual nearby catalogue and existing route/context/close-moon tests 8/8 passed (5.057s).
- [x] Exact cumulative native 1062/1062 passed, 0 failed (404.739s).
- [ ] Approved actual public/device verification.

### 0.10.55.110 (true-scale near Phobos exterior reference)
- [x] Actual native dated nearby/far baseline, official historical source body-fixed orientation at frozen source epoch verified 99 independent CSPICE samples, no optical/live or routing claims.
- [x] Real original mesh source only when useful visible angular size, exact source geometry and no enlargement; native actual carrier hull and nearer celestial occlusion, far/tiny/offscreen no fetch, async stale/failure/retry/retirement, original state/mean radius unchanged. Compatibility low, conservative GPU fallback unverified hardware.
- [x] Root integrated actual source orientation/exterior and prior celestial/clip/lazy tests 12/12 passed (2.595s).
- [x] Exact cumulative native 1066/1066 passed, 0 failed (386.366s).
- [ ] Approved actual public/device verification.


### 0.10.55.111 (corrected Viking Deimos native shape)
- [x] Exact official corrected IAU_DEIMOS DSK source, original 5° grid/native vertices/plates and metre transform, source rights/metadata/reproduction. Historical nominal IAU orientation at frozen epoch independently verified; unknown original uncertainty, no optical/live/landing claim.
- [x] True native shape and lazy near-only visibility, source hull/foreground occultation, no enlargement or original mean radius/owner/route changes. Original Phobos tests retained and bounded GPU fallback.
- [x] Root integrated Deimos/Phobos native source, clip and steering focused 11/11 passed (4.204s).
- [x] Exact cumulative native 1070/1070 passed, 0 failed (396.039s).
- [ ] Approved actual public/device verification.

### 0.10.55.112 (corrected Deimos shape guide)
- [x] Original source 91,852-byte existing .111 mesh reused, exact original source frame, independent vertex/index checks and labelled historical uncertainty, credits, neutral relief.
- [x] Options-only source guide actual native draw, portrait/landscape bounds, rotation, exact reset, lazy cancellation/disposal/failed source no substitute; original 37+9 source registry identity preserved.
- [x] Focused original/current guide registry 14/14 (3.845s); integrated source/exterior/current guide 7/7 (2.609s).
- [x] Initial one stale exact revision fixture; corrected native MOLA source/cache/flight 1/1 (10.216s), exact independently run cumulative 1071/1071 passed, 0 failed (569.608s).
- [ ] Approved actual public/device verification.

### 0.10.55.113 (original Surveyor source emission and hovercar state regression)
- [x] Original JazOone exact source geometry, all source texture maps and UV/material partitions; genuine omitted emissive atlas restored CPU only, five native source views, exact original non-emission/depth/counters and high/GPU source unchanged. No speculative palette or new asset.
- [x] Actual native FPP unchanged, exterior only source texels, actual menu pause/return atlas lifetime exact, existing owner/flight/clock/save untouched; measured native timing, no physical device FPS claim.
- [x] Additional physical hovercar shutter/launch explicit save/quit/load/boost/pause/return on actual controlled desktop and touch fixture; no demonstrated user-facing camera defect or production camera rewrite.
- [x] Integrated focused 3/3 (28.723s), explicit desktop 1/1 (24.449s), agent inherited raster/source geometry 16/16.
- [x] Exact independently run cumulative native 1074/1074 passed, 0 failed (597.807s).
- [ ] Approved actual public/device verification.

### 0.10.55.114 (actual destination first terrain demand)
- [x] Reproduce original valid distant mapped Surveyor climb and descent; real deferred origin work 160 unrelated Gale tiles and redundant optical request.
- [x] First demanded x/z/altitude used directly, no unrelated origin tiles or retirement operations; normal Gale, lifecycle/return, final exact native RGB/depth, actual source collision and mission/owner preserved. Original global/coarse and fine regional source scope remains labelled.
- [x] Root focused source demand 1/1 (11.820s), integrated actual Gale/MOLA16/mobile LOD and new regression 12/12 (13.117s). Original exact stale build-revision fixture updated only.
- [x] Independent 12 native terrain tests and permanent 10-case edge regression: 490 actual rays, 89,981 exactly equal shared edges, max floor difference 0.913 mm. Root new test 1/1 (7.662s).
- [x] Exact independently run cumulative native 1076/1076 passed, 0 failed (553.264s).
- [ ] Approved actual public/device verification.

### 0.10.55.115 (Astra cockpit route / exterior preset presentation truth)
- [x] Reproduced original actual native source route with camera-only Ganymede preview and FPP gaze 148.145° away while Mars course stays active; existing visible NAV gave false tracking label, prepared range referred to wrong contact.
- [x] Correct actual visible NAV independent cockpit view / preserved exterior preset and true route target, FPP range to current target, actual X back to original exterior tracking. Same 300 game km accepted inner flight, exact owner/map/return anchor/route; no flight or navigation computation changes.
- [x] Root native source and NAV shadow DOM/current readout & mobile FPP 4/4 (1.129s); original exact source reproduced both new failures. Agent existing course/visual/readout regressions passed.
- [x] Exact independently run cumulative native 1078/1078 passed, 0 failed (572.004s).
- [ ] Approved actual public/device verification.

### 0.10.55.116 (true historical Io exterior / permanent native touch rotation)
- [x] Original USGS Galileo/Voyager 32 historical PNG tile source, verified provenance/coverage, source no-data polar caps, exact three asset reproduction; low/high unique demand, no fabricated current natural color, terrain or activity.
- [x] Official nominal historical IAU orientation 99 independent CSPICE matrices; actual native far/near/offscreen/occlusion, source silhouette/depth, existing carrier opaque hull and owner unchanged, cached grace not falsely marked active. Existing source moons and lifecycle preserved.
- [x] Actual source test root 20/20 native (8.000s), original 32 tile inputs independently reproduced all three exact source asset SHA.
- [x] Permanent native actual mobile portrait/landscape touch, Astra and Surveyor boost/rotation/pause/map/inventory/view. Root 844×390 1/1 (10.214s), 667×375 1/1 (14.691s), no real user saves. Physical device unverified.
- [x] Exact independently run cumulative native 1083/1083 passed, 0 failed (533.410s).
- [ ] Approved actual public/device verification.

### 0.10.55.117 (original Astra room fixture danger/emergency)
- [x] Original authored source garage, berth, dressing and service lights omitted from existing warning color path. Native original failures reproduced in both low/high; preserve full original source labels/geometry and normal exact material values.
- [x] Existing real clearance/energy/oxygen state and clock; authentic lazy source fixtures update immediately, same paused clock and reduced motion, normal restoration, original collision/room/nav lights/owner untouched, source disposal once.
- [x] Native actual paired RGB source images from five source views, same depth/counters and no requests, bounded native timing, no physical GPU/FPS claim.
- [x] Root new source tests2/2 (9.162s), inherited original room/lighting/service17/17 (9.348s). Exact original reproduced both failures, no speculative recoloring.
- [x] Exact independently run cumulative native 1085/1085 passed, 0 failed (529.696s).
- [ ] Approved actual public/device verification.

### 0.10.55.118 (interactive Io historical source in Options)
- [x] Exact existing .116 original USGS historical Io map with genuine source provenance, body-fixed geographic viewer, real radius fact but normalized inspection sphere; no game route, live/terrain claims or extra atlas.
- [x] Root actual native guide 78,255 source pixels, rotate/reset exact, 330×480 and844×390 full source fit, explicit shared source lease/cancel/stale/failure/dispose; 37+10 prior registry order and identities preserved, now48.
- [x] Root 4/4 focused, full guide/source/MOLA/Io exterior20/20, independent final viewport1/1. Updated prior exact module revision assertions only.
- [x] Exact independently run cumulative native 1086/1086 passed, 0 failed (559.788s).
- [ ] Approved actual public/device verification.

### 0.10.55.119 (original internal Astra warning and remote Mars source save roundtrip)
- [x] Actual existing owned-game clearance/low resource/critical state omitted original internal cue; genuine local ground chapter false orbital alert. Match existing HUD/fixture conditions only, same original one-shot audio asset, no real guidance or music.
- [x] Native once-only warning priority, overlapping alias protection, pause/mute and pending decode guards, valid fresh transitions, original vehicle and real source footsteps unchanged. Root focused new four passed, original four failures reproduced; total inherited/current audio138/138.
- [x] Permanent actual remote native source landing/cabin/EVA/save/refusal/restore/reboarding/pilot/ascent/reload. Correct existing coarse MOLA16/source tile keys and frame, independently loaded optical state, exact collision and owner; no real user saves or fake remote rover. Root combined source/audio5/5 (8.323s).
- [x] Exact independently run cumulative native 1091/1091 passed, 0 failed (563.451s).
- [ ] Approved actual public/device verification, including first warning and recovery after real embedded Gaming Console Play click under default browser audio policy; compare direct Pages, preserve quieter breathing.

### 0.10.55.120 (authentic historical Callisto source map)
- [x] Original 32 official USGS/NASA grayscale source tiles, exact source and derived assets, documented real variable data, actual partial/absent coverage withheld (no invented poles).
- [x] Nominal official IAU historical orientation 99 independent CSPICE matrices, true angular size/radius, actual native source-visible demand, no far/offscreen/undated/Jupiter-occluded fetch, preexisting source sky/owner intact.
- [x] Root integrated 24/24 native actual source and prior moons/stream (18.976s); independent offline all three exact WebPs recreated from source.
- [x] Independent actual projected Valhalla/Asgard source reference test with held CSPICE orientation, correct UV and native unlit source RGB strongly distinguished from mirrors/offsets (1/1, 0.441s).
- [x] Exact independently run cumulative native 1096/1096 passed, 0 failed (541.910s).
- [ ] Approved actual public/device verification.

### 0.10.55.121 (interactive Callisto historical source in Options)
- [x] Exact existing .120 original authentic grayscale map, actual radius fact, normalized geographic source viewer, real partial/polar no-data and source provenance, no extra asset or gameplay change.
- [x] Native actual guide first78,255 source pixels, rotate/reset exact, portrait/landscape source whole model, independent exterior source shared lease retained, last disposal once, failure/cancel/stale no substitute. Prior37+11 registry order/identities retained, now49.
- [x] Root focused4/4, current guide/registry/MOLA/exterior/landmarks22/22, agent native6/6.
- [x] Exact cumulative native 1097/1097 passed, zero failures (486.304s).
- [ ] Approved actual public/device verification.

### 0.10.55.122 (detached chapter continuity)
- [x] Existing game-only station source observer is held during independent detached local chapter and actual docking approach; no hidden distance advance, no clock catch-up, legitimate onboard route stays active.
- [x] Root focused 16/16 native checks, independent agent 34; true local anchor, owner, source, saves and existing controls unchanged.
- [x] Included in exact .125 cumulative native 1112/1112 pass; intermediate candidate not independently qualified or released.
- [ ] Approved actual public/device verification.

### 0.10.55.123 (historical Titan visible haze)
- [x] Official Cassini historical color ratio sampled and both raw TIFF hashes, 4 exact source medians verified; no runtime map, fake surface/halo, or live atmosphere claim.
- [x] Actual dated native near Titan color, same true radius, projected depth/silhouette, station hull, mission/owner; offscreen and occultation truthful. Prior celestial regressions pass.
- [ ] Exact cumulative and approved actual public/device verification.

### 0.10.55.124 (Astra exterior satin finish)
- [x] Original source-fitted wing, nose and decorative housing artwork with two small original WebP atlases, no new geometry, exact prior silhouette/depth/doors/pads/lighting/ownership.
- [x] Agent paired actual low/high rendered views, strict 3/3 and inherited 17/17 for combined finish, 4116 shutter sweep rays. Root exact combined focused 6/6 and inspected before/after native screenshots; genuine modest detail improvement, no claim of hardware FPS or full realism.
- [ ] Exact cumulative and approved actual public/device verification.

### 0.10.55.125 (ordinary docking pause/resume camera)
- [x] Actual native E → Escape → Resume reproduced jump 30.347m/159.594° despite unchanged dock clock/owner; transient same-mission verified prelude cache restores bit-exact camera.
- [x] Native actual resumed full approach/park and seat exit, exact slot bytes; low/high physical source ray and cold-save tests; independent 14 focused checks, root 6/6.
- [x] Included in exact .125 cumulative native 1112/1112 pass; intermediate candidate not independently qualified or released.
- [ ] Approved actual public/device verification.

### 0.10.55.126 (original pilot chair material)
- [x] Restore only exact already-decoded source rear-chair base color; unchanged actual geometry, controls, collision, owner, no new network asset.
- [x] Source-only mask 22,466/22,555 native low/high changed pixels, all chair; same depth/counters, existing pilot views and actual pause/resume ownership/texture disposal. Agent 15/15; root exact3/3.
- [x] Exact cumulative native 1114/1114 passed, zero failures (452.438s).
- [ ] Approved actual public/device verification.

### 0.10.55.127 (fresh compatibility bridge scanner demand)
- [x] Actual fresh FPP software bridge defers unused source scanner roots/canvases only under existing narrow source gate, real local Surveyor demand loads exact source.
- [x] Native same-bridge exact pixel/depth and mission, actual source geometry and live readings, E/E/R dedupe and source-ready actual dispatch, sibling/late cleanup and recoverable retry. Agent8/8 and root11/11; no overall device performance claim.
- [x] Exact cumulative native 1118/1118 passed, zero failures (465.760s).
- [ ] Approved actual public/device verification.

### 0.10.55.128 (Triton historical exterior map)
- [x] Official source, projection and source mask, exact four derivatives reproduced offline, historical processed color with gap and illustrative spin explicitly labeled.
- [x] Source lazy demand/retry/disposal, true ratio/dated center and original carrier occlusion; actual production controller root1/1 and source3/3 (agent3/3). No full live weather/terrain or device FPS claim.
- [x] Exact cumulative native 1122/1122 passed, zero failures (418.371s).
- [ ] Approved actual public/device verification.

### 0.10.55.129 (dated nominal Triton body orientation)
- [x] Exact nine-harmonic NAIF PCK00011 IAU_TRITON model, source author verified map axes, correct source sphere local convention and frozen source epoch.
- [x] Six independent CSPICE date holdouts exact reproduced, root 99 independent date matrix/ET comparisons, actual low/high source projection and real source hull occlusion/owner frozen-date parity. Agent5/5, root5/5.
- [x] Exact cumulative native 1123/1123 passed, zero failures (481.070s).
- [ ] Approved actual public/device verification.

### 0.10.55.132 (crew deck map and celestial atlas ownership, isolated)
- [x] Reproduce actual crew map title/legend issue; local crew panel is authoritative, independent atlas title protected during lazy load, actual mounted select/mark and HUD refresh; close returns exact compartment presentation. Crew position and full mission except intentional astronomy reference unchanged.
- [x] Version and exact affected-module pins; repeat complete native suite: 1125/1125 zero failures, skips, cancellations (153.415 s), including QA fixtures. Original .129 plus crew/atlas recovery; unavailable earlier .130/.131 source not claimed.
- [x] Separate low/high source software render audit confirms existing illuminated forward viewport and emergency recovery from front/quarter/full views; 414/138/4 normal visible practical pixels, 778/285/11 emergency difference, zero restored difference.
- [ ] Recover interrupted .130/.131 work if available, independently qualify any integration. Ordinary candidate browser, actual mobile/GPU and approved public release validation remain pending. Main .81 unchanged.

### 0.10.55.133 (exterior camera resume and forward-window regression, isolated)
- [x] Actual menu reproduces 50.495 game m / 27.545° unintended exterior camera jump. Separate same-mission transient view hint restores manual orbit and camera-only target; no slot/settings writes or change to game navigation state, and cold/invalid/ground guards.
- [x] Native actual 844×390 and 667×375 touch layout routes: zero position jump, ~0.00000242° floating comparison, exact camera angles, explicit Mars camera-only target retained, actual Surveyor existing slot remains functional. Not physical handset testing.
- [x] Permanent low/high source window actual software render checks normal vs hidden 414/138/4 RGB pixels, emergency 778/285/11, exact recovery zero; original geometry/material/section ownership intact.
- [x] Final exact combined tests + QA 1129/1129 zero failures/skips/cancellations (181.616 s); initial one compatibility-budget exact-source contract corrected by separate hint lifecycle without relaxing assertion. Existing budget path preserved.
- [ ] Independently recover interrupted .131 Triton source-sharing Options guide. Approved live/browser/device verification remains pending, main .81 unchanged.

### 0.10.55.134 (historical Triton source-sharing Options globe, isolated)
- [x] Recover missing .131 guide independently on .133. Exact prior Voyager 2 map, source checksums/mask, nominal date axes and original gameplay/ship art preserved; no new assets or source fetch substitute.
- [x] Exact low/high reference-counted texture lease across actual exterior and Options, both ownership orders, no duplicate request, late/abort/failure/dimension/retry and final release once; ordinary lazy demand and source registration unchanged. Native actual station opaque original hull 8,065 pixels and dated orientation unchanged.
- [x] Original 49 entries and search/grouping fingerprints preserved, appended fiftieth historical source entry. Native Options rotate/reset and 330×480/844×390 fit, source-rich initial view visibly retains charcoal northern gap (15,923/78,254 pixels), source and registration caveats disclosed.
- [x] Focused 12/12, initial and final complete native tests+QA 1133/1133 zero failures/skips/cancellations (final 174.783 s). No physical handset or GPU benchmark claim.
- [ ] Ordinary candidate browser, actual hardware and approved public release validation remain pending. Main .81 unchanged, earlier exact approval not substituted.

### 0.10.55.135 (closed bridge source visibility and measured native traversal reduction, isolated)
- [x] Actual low/high original transit source required at a closed bridge aft view, lateral FPP/TPP and opening/aisle. 65/144 FPP and 83/144 TPP actual native paired views differ when wrongly hidden; permanent source-demand regression retains original wall and passage art, no risky deferral.
- [x] Separate exact parked Hovercar software-only strict closed-bridge presentation guard: 288 actual native samples exact RGB/depth/fragments and 14.06% fewer scanned triangles; 16 permanent paired source tests incl pitch extremes avoid 196,945 scans of 1,207,587, actual original pilot clone and hatch/aisle restore, no source removal or mission/save mutation, GPU unaffected.
- [x] Exact combined native test/QA 1137/1137, zero failures/skips/cancellations (192.426 s). No physical device or speed benchmark claim.
- [ ] Docked Surveyor read-only 288-pair source audit (exact pixels/depth; 7.19% potential native scan reduction) held until source/access/collision and clone transitions proved independently. Ordinary candidate browser/device and approved publication still pending; main .81 unchanged.

### 0.10.55.136 (native source-specific docked Surveyor visibility, isolated)
- [x] Strict fresh unsaved software closed bridge guard for original docked Surveyor only. Retain original source, stowed access, camera geometry/collision, external clone, all gameplay/saves and GPU visibility.
- [x] Final actual native 288 paired FPP/TPP frames exact RGB/depth/visible triangles/fragments at 480×330, 1,213,398 of 16,886,617 scans avoided (7.19%). Permanent 16 pairs include pitch extremes, representative TPP camera ray equivalence, normal pilot exterior source clone, actual Hatch_3 open/walk and original hatch/stair/cabin board/exit route. Guard negatives and unchanged slots pass.
- [x] Full exact native tests+QA 1138/1138, zero failures/skips/cancellations (193.179 s). No physical handset/GPU/FPS claim.
- [ ] Pending ordinary candidate browser/device and exact approved public release. Main .81 unchanged; approval not substituted.

### 0.10.55.137 (original garage viewport optical clearance, isolated)
- [x] Low/high original glass and actual source rays demonstrated four decorative panels masking genuine garage lights. Clip only exact lining around the glass, preserve source-derived trim and material, no new window/hull/door or game-state change.
- [x] Actual native 560×360 low/high garage view: normal 3,871 changed RGB pixels, real emergency and danger pulse 260 each, exact restoration. Steady navigation/strip materials and forward view retained. Full actual source-ready native world with both parked craft and real E→X/pause→resume: 186 warning pixels, unchanged slots and exact restore.
- [x] 420,860 original native source containment checks, unchanged 20,000 simulated sweep outcomes; 224 derived triangle count increase independently measured. Final exact native tests+QA 1140/1140 zero failures/skips/cancellations (233.010 s).
- [ ] Ordinary candidate browser/device and exact owner-approved release verification still pending; main .81 unchanged.

### 0.10.55.137 follow-up (QA only)
- [x] 1,722 actual visible source side rays (861 per tier) confirm dark upper garage recess already backed by opaque central body. Original viewport and 216 independent rear mouth samples retained. Scratch patches rejected for visual discontinuity or containment regression; no runtime changes.
- [x] Exact combined native tests+QA 1142/1142 zero failures/skips/cancellations (187.249 s). Runtime remains .137; main .81 unchanged. Ordinary candidate browser/device and exact release approval pending.
- [ ] Read-only idle exterior framing audit found fixed maximum decorative streak reserve responsible for most spare framing. Explore a narrow presentation-only state-aware solution only with continuous view, actual visible-source fit, active/fading effects and existing measured ground/ownership/pause constraints verified. No per-frame source triangle scanning or speculative production change.

### 0.10.55.138 (manual exterior inspection presentation, isolated)
- [x] Existing explicit drag-selected free orbit fits actual visible original art and decorative cards with conservative display buffer and stable radius; original target/chase, reduced-motion, measured ground, cockpit and saved game paths unchanged. No source/visual effect assets altered.
- [x] Native 560×360 low/high side radius 111.399→85.826, visible pixels 10,264→21,361; 1,067,760 projection samples per tier, max .87246, fixed-angle max 3.633%/step at 60 native step/s. 30/15-step native audit no clipping. Actual 844×390 and 667×375 mobile menu E→X→drag, original craft, visible effect, actual pause/resume and external camera reference pass, original strict resume zero radius/position delta; stage aspect/unmeasured viewport and same-session-only hint guards.
- [x] Exact combined native tests+QA 1146/1146 zero failures/skips/cancellations (199.918 s). No physical device/FPS/browser claim.
- [ ] Ordinary candidate browser/device and exact owner-approved release verification still pending, main .81 unchanged.

### 0.10.55.139 (actual Gale daylight source shadow presentation, isolated)
- [x] Actual optional native landed menu and crew ramp/perimeter verified. Four original pad heights exact; no cast silhouette before. Original visible source triangle projection, 128² bounded approximate mask on exact measured terrain triangles; physical layout, gameplay, assets and original materials untouched.
- [x] Actual low/high source native8,847/8,850 changed RGB with same depth and zero nonterrain pixels; ordinary actual pilot/rear/side/front daylight views10,692/9,664/4,284/1,694 changed RGB, exact same depth/receiver and repeat; 3 front contact-edge pixels. Source direction/ramp/lift/actual 250-unit measured-context flight/night/cache/disposal, slot state, original contact, actual native image review pass.
- [x] Exact combined native tests+QA 1148/1148 zero failures/skips/cancellations (189.903 s). No actual device FPS or GPU/browser claim. Native refresh samples low median7.64 ms, high24.61 ms; non-overlapping local/context geometry-scan gate; next audit exact retained drape/cache for practical performance without any pixel/terrain change.
- [ ] Ordinary candidate browser/device and exact approved public release verification still pending; main .81 unchanged.

### 0.10.55.140 (equivalent measured Gale shadow refresh, isolated)
- [x] Exact source/terrain/attribute/relative matrix guarded current drape reuse, scalar source-triangle scan with identical Float32 buffers. No asset, scene layout, gameplay or material change; current-cache-only disposal.
- [x] .139 baseline vs new actual native low/high: 144 identical mask/geometry samples and 18 same-camera RGB/depth/receiver pairs per tier; warm 72→62 drape allocations. Clean native median low 6.38→3.49 ms, high 15.46→5.30 ms; p90 14.00→3.84 and 24.80→7.12 ms. Five actual native pilot/crew route frames match exactly, original pads/ramp, slots and health intact. Native performance only, not GPU/device FPS.
- [x] Final exact combined native tests+QA 1148/1148, zero failures/skips/cancellations (187.561 s). No main change.
- [ ] Ordinary candidate browser/device and owner-approved exact public release. Next source-backed exploration: audit existing Titan historical visible haze and Options field-guide provenance/actual source display; only improve demonstrated missing or inconsistent source access, never invent surface terrain.

### 0.10.55.141 (actual historical Titan source photograph, isolated)
- [x] Cassini PIA14602 exact official TIFF hash, complete 1024² RGB bytes and lossless PNG hash, source provenance/reproduction and credit. Distinct fixed historical observation, not a surface map or new orbital model.
- [x] 51 Options records (all prior 50 untouched), actual search/selection/zoom/reset and atmosphere-return state, lazy load, correct Cassini credit/ARIA, no fake substitute/late disposal/retry. Native render sampled RGB MAE 1.39/1.93 at two layouts; three fit sizes. Existing Titan dated exterior/haze and original source carrier tests pass.
- [x] Initial combined 1148/1149 (old Callisto suffix expectation), precise corrected fixture passed. Final exact combined native tests+QA 1149/1149 zero failures/skips/cancellations (180.984 s). No hardware/browser/live claim.
- [ ] Actual candidate browser/device and exact owner-approved public release still pending. Next explore Ceres registered Dawn global optical/DTM source availability and geographic registration; actual existing Atlas VTAD visualization and reference-only locator retained independently, no false physical route/terrain.

### 0.10.55.142 (authentic Dawn historical Ceres atlas map, isolated)
- [x] Original NASA PIA19625 3168×1686 grayscale JPEG exact 707,336 bytes, full SHA and decoded source fingerprint; published map and original printed cylindrical/east/0°/470km metadata, source credits and historical coverage explicitly retained. Raw controlled mosaic/DTM download unavailable via official USGS/PDS/DLR endpoints; no claimed measured playable terrain.
- [x] Existing Ceres Atlas original VTAD retained alongside separately selected historical map. Exact native source lazy fetch+hash, dimensions, scroll/fit/zoom/native-pixel, close/switch/failure/retry, late fetch/decode and single URL disposal; unchanged locator, selection/marks and flight data. Actual native images inspected; source fit and original labels retained.
- [x] Final exact combined native tests+QA 1150/1150 zero failures/skips/cancellations (187.639 s). No browser/GPU/device verification or live release.
- [ ] Exact owner approval and ordinary browser verification. Next inspect actual landed Astra night lighting and physical access in native game, including existing integrated lights, windows, pads and ramp, retaining original illumination and game state; fix a demonstrated presentation defect only.

### 0.10.55.143 (actual Gale night warning context, isolated)
- [x] Real local landed pilot incorrectly inherited original orbital-stage caution. Scope the existing fictional orbital warning and clearance status to orbital mode only; actual resource emergency and normal/recovery materials retained. Dynamic map day/twilight/night follows local modeled solar clock.
- [x] Actual native menu E→X night proof, 748/913 bridge RGB (mobile/desktop layout), 186 garage and 952 forward close actual source optical warning pixels, exact depth and restored RGB, unchanged steady external markers; distant original orbit 5/3 total changed RGB, no inflated visibility claim. Real night ramp walk/return/seal and save fixture, day lift/250m return, actual four pad heights zero residual. No source arts/geometry or real controls changed.
- [x] Exact combined native tests+QA 1151/1151 zero failures/skips/cancellations (189.127 s), separate desktop-layout native1/1. No hardware/browser/live claim.
- [ ] Ordinary candidate browser and exact owner-approved release. Next audit same-camera measured outdoor/interior lighting parity across actual pilot and crew night/day source scenes, especially original material exposure and scene light ownership; fix only proven unintended leakage, preserve existing night visibility and steady/actual warning lights.

### 0.10.55.144 (actual Gale crew ambient scope, isolated)
- [x] Actual matched pilot/crew source scene uniform light leak: extra original 0.68 interior ambient outside, including at night where modeled ambient 0.13. Scope existing owned light only; identical source day/night ambient linear vector, original interior restoration and lifecycle, no new lights or art.
- [x] Native source eight actual matched camera metrics exact before/after: 972,677/972,760 matched-depth/receiver RGB equal across crew/pilot; 83 residual samples across independently posed views retained. Actual low/high source six old/new light-visibility same-scene images per tier exact RGB/depth/receiver; nearby point lights, original authored materials, route/save state unchanged. GPU contract only, no actual GPU image claim.
- [x] Final exact combined native tests+QA 1153/1153 zero failures/skips/cancellations (185.796 s).
- [ ] Ordinary .144 candidate browser/device and exact .144 owner approval; current live .121 separately owner-approved and verified. Next audit authentic Pluto MVIC historical map already used by exterior and current source provenance in Options, shared source lifecycle only if useful and safe; preserve original optical coverage, no invented backside or extra physics.

### 0.10.55.145 (urgent actual-play recovery)
- [x] Authentic registered Gale visual distant horizon on the ordinary Mars survey; existing measured local terrain/collision, actual walk and return, source cancellation/failure unchanged.
- [x] Stronger visible fictional exterior banking synced to existing accepted game motion, source/owner/route and camera fit preserved, actual left/right opposite roll and neutral release.
- [ ] Included in the later .146 combined native qualification; no independent .145 release. Actual browser/device validation remains pending.

### 0.10.55.146 (combined urgent actual-play recovery)
- [x] Actual current source banking and ordinary Earth route target camera/root movement proof; honest tiny-disk contact and visible real near Earth exterior/FPP, manual visual motion, controls/owner/save unchanged.
- [x] Physical cockpit new seat framing preserves existing saved gaze, real screens now visible, honest remaining source material limits.
- [x] Real measured Gale ordinary survey horizon plus higher-resolution official registered local/context optical maps, exact source collision/geometry/coordinates and actual walk/return.
- [x] Entire registered MOLA16 global elevation chart from all 288 source tiles with accurate geographic feature centers, chart-only shading and on-demand layer; no invented mountains.
- [x] Original current Astra authored PBR body/fairing source-fit material package, actual assembled native and Blender comparisons; no added geometry or broad source redraw, no physical GPU claim.
- [ ] Exact cumulative native qualification and approved public actual game verify. Regional high-resolution source terrain beyond Gale (Olympus, Valles/Hellas) active separately.

### 0.10.55.147 (combined recovery candidate)
- [x] Source-truthful 3 geographically registered MOLA128 regions and explicit Olympus CTX historical local survey; actual route / rollback / exact reboard and legacy fallbacks passed.
- [x] Exact seated head/camera sampling and original visible source warning trim; actual default and overhead warning changed pixels and exact restoration; full manual 250m flight / physical ramp / pause / save path passed.
- [x] Cumulative native runtime 1166/1171 initial; 5 stale test expectations corrected and all pass on focused reruns, no production runtime modifications during corrections. The result is combined, not a single clean cumulative run.
- [ ] Exact owner approved release then real deployed browser FPP/TPP and manual/origin/target/terrain routes; hardware GPU and physical phone FPS not represented by native checks.
- [ ] .148 independent Melas CTX, original cabin source PBR, measured angular movement presentation and optional Syrtis/Elysium optical coverage integration; do not conflate future WIP with this .147.

### 0.10.55.148 (unqualified combined candidate)
- [x] Actual registered Melas CTX chapter, exact source marker, source-ground ownership/return and original MOLA saved state; preserve .147 Olympus and coarse global/regional source fallback.
- [x] Integrate original source-fit cockpit surround art and guarded accepted-heading motion history; preserve .147 seated head, real source warning trim, source camera, original controls and route.
- [x] Selectively load bounded source optical Syrtis/Elysium regions with actual native texture/coordinate proof; preserve existing MOLA physics/collision and online-CTX precedence.
- [x] Focused combined native tests 37/37 plus independent actual source sky/optical route probes. Dedicated opaque source kernel confirmed; detailed CPU material finish adds measured raster cost. No automatic user-settings changes.
- [ ] Exact cumulative qualification, owner approval then actual public PC/mobile browser, physical-device GPU/mobile performance and further geographically measured surface detail; do not confuse this WIP with approved .147.

### 0.10.55.149 (unqualified source candidate)
- [x] Third measured historical CTX Northern Hellas registered local terrain and distinct source marker, exact source footprints and both legitimate coordinate chart modes, planned/actual native source survey return and failure recovery.
- [x] Existing original Surveyor physical support finish limited to sixteen authored meshes; no supplied hull, geometry/part, pivot, collision, actual owner or flight changes; source artwork native renderer and actual low-altitude pause/resume verified.
- [x] Exact focused native 17/17 plus actual desktop source support runtime; source-only and full terrain+gear native timing variable, not hardware performance.
- [ ] Exact cumulative qualification, owner approval, actual public PC/mobile browser and physical device FPS; continued real source terrain expansion and optional explicit original cabin-finish choice remain separate.

### 0.10.55.150 (unqualified source candidate)
- [x] Distinct Aeolis historical CTX interior upper-slope and exact independent bounded 32² MOLA128 source context; preserve original Gale source samples, real continental feather and both existing coordinate frames.
- [x] Actual native manually flown source arrival, physical Surveyor hatch/stairs, source registration, guarded local survey/E return, unavailable/corrupt/stale load safe, exact saved MOLA state/reboard/lift. Four distinct source markers, previous regions retained.
- [x] Actual outer-view provenance readiness reporting only, including partial ring source failure, no false authentic/historical texture claims or geometry/physics changes.
- [x] Exact combined focused native 30/30, all four source/return routes, regional source/old Gale invariance, corrected original source startup, native CPU/GPU material status and prior Jupiter/Saturn source tests.
- [ ] Exact cumulative qualification and owner-approved release, real deployed PC/mobile browser and physical hardware FPS. Further measured global terrain coverage remains incomplete.

### 0.10.55.151 (unqualified source candidate)
- [x] Fifth independent registered historical CTX Gusev / Columbia Hills terrain source and exact bounded original MOLA128 native context; correct existing global fallback, no protected Gale or previous source-region changes.
- [x] Actual native manual descent, grounded crew source gate, physical Surveyor doors/stairs, explicit local source walk and exact guarded return, failed/corrupt/stale source retry and saved MOLA/UV/reboard/lift continuity.
- [x] Five-region native measured source floor checks, 735 rays; all 1024 native context source posts, 3,721 unchanged protected Gale points and actual global feather continuity.
- [x] Exact focused combined native 40/40 in one clean invocation, including all five actual registered source routes, extra Olympus remote restore, original Gale, MOLA and original startup source checks.
- [ ] Full cumulative qualification, owner approval and actual public browser/physical device verification; global high-resolution terrain still incomplete.

### 0.10.55.152 (unqualified source candidate)
- [x] Independent sixth registered Elysium Mons historical CTX source and exact bounded regional original MOLA128 context; no fabricated high-res coverage, correct global source feather, no hidden CTX/MOLA offset, existing source-region metadata and original Gale unchanged.
- [x] Native actual manual descent / physical Surveyor cabin/EVA / explicit source walk/away guard/return / failed-corrected load / saved MOLA restore/reboard/lift; prior sources remain separate.
- [x] Explicit existing mission game waypoint action only from registered CTX reference, canonical coordinates, clear/replacement semantics, preserve body/route/owner/anchor/slots. Map selection alone remains read-only.
- [x] Exact fresh combined focused 51/51, native all six source paths and 882 original rendered floor rays, preserved existing global background read-only and local pin controls, desktop and landscape native actual source waypoint GUI/route/owner/save checks.
- [ ] Full cumulative qualification, owner approval and actual public browser/physical-device verification.

### 0.10.55.153 (unqualified source and compatibility candidate)
- [x] Passive explicit source waypoint relative cue scoped to actual manual Surveyor game scene only; no route/owner/pose/input modification, two-sided native Olympus approach/descent/actual physical EVA/source E and guarded exact return.
- [x] Narrow source-identity-gated original visor/Astra cabin glass compatibility blend kernel; exact generic fallback, replay and cold per-call equivalence; original independent generic cold cache discrepancy remains unchanged, no blanket optimization or hardware FPS promise.
- [x] Exact touched import-map pins and actual startup preflight verifies revised raster URL; no extra source fetch/quality change.
- [x] Exact integrated native focused 75/75; full 152+120 exact paired source frames and 2934 per-call cold source exactness, independent generic 717-channel pre-existing first transit difference reproduced without depth/receiver/count discrepancy. Actual source-specific blend timings improve on host but full-frame cost variable; no broad FPS claim.
- [ ] Full cumulative qualification, owner approval and real public browser/physical-device performance.

### 0.10.55.154 (unqualified geographic source candidate)
- [x] Restore passive game survey reference cue in actual ordinary bounded local-chart manual Surveyor scene; original geodesic cue, valid frame, owner/controls and save unchanged; no automatic route or landing.
- [x] Seventh historical registered Jezero western delta CTX source plus exact original MOLA128 regional context, no hidden elevation adjustment, correct global source feather and all previous source metadata retained.
- [x] Exact source marker and explicit reference waypoint, distinct from original named feature/2021 touchdown, ground survey E native source contract and blocked invalid source.
- [x] Exact combined native 65/65, ordinary fresh unseeded Gale→manual flight→Aeolis source survey/return, seven actual native registered source routes and 1029 regional collision rays; both native landscape and desktop seven explicit waypoint controls, exact source-owned save/return.
- [ ] Full cumulative qualification, owner approval and actual public deployment/physical-device evaluation.

### 0.10.55.155 (unqualified optional source candidate)
- [x] Separate registered Jezero HiRISE historical close-up using exact measured DTM and original historical RED optical crop, distinct original CTX and MOLA source states, no invented seam/offset or other source-region/geology changes.
- [x] Explicit separate source choice only in physically eligible standing crew footprint; old ordinary E still CTX, original marker/owner/flight/save preserved; no eager high-res fetch.
- [x] Actual native source entry/return/failed-corrupt-stale source retry, saved MOLA optical/UV, post-close physical reboard/lift/ascent; source byte budget, 3 tier source collision, actual native full-source preview and map.
- [x] Exact final combined native focused 72/72; original seven CTX routes, marker/owner/route/cue/startup/native source checks, exact inherited original cargo/rover and live-map VM contract. Actual source budget bounded and preview honest grayscale geometry.
- [ ] Full cumulative qualification, owner approval and public/physical-device verification.

### 0.10.55.157 (unqualified optional protected Gale source candidate; based on .155)
- [x] Separate measured historical original Gale HiRISE crop, source provenance/datum/coverage and no FOM claim; no merge or automatic refinement of original story ground, no held .156 transit experiment.
- [x] Explicit native button within actual eligible ordinary grounded crew source footprint only; old story interactions, original seven CTX markers, existing Jezero optional source chapter, owner/controls/save retained.
- [x] Actual fresh unseeded native New Story registered source walk, no eager source, 404/corrupt/stale authorization retry, actual source collision/stride/guard, exact return to original scene and 13 original objects; physical original Surveyor reboard/lift prior saved mission.
- [ ] Full cumulative qualification, owner approval, public and physical-device verification.
- [x] Final combined native focused 74/74 in one clean invocation; inherited Jezero HiRISE, registered sources, original manual route, renderer/source startup, crew/rover and source markers preserved.

### 0.10.55.158 (unqualified optional High GPU native-room material)
- [x] Integrate verified authored High-only sleep source atlas and credits/generator on exact .157 core, no held .156.
- [x] Demand in current actual Astra-walk sleep doorway/room only with explicit High WebGL2 source-ready path. Original physical geometry/UV/camera/collision/lighting and adjacent rooms, owner, mission and saves preserved; no compatibility/Balanced/Low fetch or settings changes.
- [x] Exact source factors/fingerprint/UV1 charts, private material clones, three checked texture sizes. Failed/stale/changed source keeps original source; release restores source references and disposes optional material/texture/UV GPU allocations on room, quality or source lifecycle changes.
- [x] Native production carrier frame physical hatch/room route and source identity; original compatibility pixels/depth/receivers unchanged; High three-map objects and repeated disposal verified. No actual physical GPU/phone FPS claims.
- [ ] Full cumulative qualification, owner approval, actual public browser and physical device checks.
- [x] Final exact focused native 32/32 plus independent source-gate lifecycle fixture.

### 0.10.55.159 (unqualified measured Mars / exact source raster)
- [x] Two additional independently registered original historical Argyre NW inner margin and Utopia western lowland source terrains with real exact 32² MOLA128 context, truthful low/high relief, exact source centres and separate broad IAU references; prior seven source entries and protected Gale unchanged.
- [x] Actual native accepted prior approach/manual descent/EVA/explicit E source chapter, bounded real walk/guard/exact return, unavailable/corrupt/stale retry, original parked native source save/restore and reboard/manual lift/ascent. No automatic travel, global high-res claim, source adjustment or invented scenery.
- [x] Exact verified original source-only Gale HiRISE software raster narrow kernel, actual raw1027 and existing Canvas1024 compatibility source path unchanged resolution, pixel/depth/receiver/counter fallback and actual source proofs. No generalized story/hardware FPS claim.
- [x] Exact .158 room-only High GPU demand and low/default compatibility unchanged; no held .156 art, no owner/control or save changes.
- [ ] Full cumulative qualification, owner approval, real public browser and physical device verification.
- [x] Final exact native combined focused 86/86, all nine real-source marker/route/context tests and 1,323 physical regional floor rays. Independent actual raster native route proofs all 366 paired full frames/472 calls exact, existing High room gate and original story unchanged.

### 0.10.55.160 (unqualified optional fictional Surveyor expedition pace)
- [x] Default OFF explicit 20× horizontal game-distance option at same ordinary game reserve and clock drain; no automatic steering/thrust or real physical flight claim, local/precision/vertical controls unchanged.
- [x] Actual moved carrier existing game docking source proximity, source/state validity guard, mapped clearance and reserve, actual chart transition recheck, valid save/coast preserved and invalid flagged high-speed restore rejected. Legacy default controls/source path unchanged.
- [x] Source branch exact file hashes verified; actual changed four module pins only, original nine historical source/raster and optional High room revisions retained.
- [ ] Full cumulative qualification, owner approval, real public browser and physical device verification.
- [x] Exact fresh unseeded desktop and native landscape routes from original physical story/Surveyor to actual geodesic source chart, ~7,723km→389m Argyre, actual saved selected pace/position/velocity and map pause; actual ordinary descent/landing/EVA/registered CTX walk and exact return. Genuine mobile-layout command rail and combined pointer hold/release tested; no physical hardware claims.
- [x] Exact combined focused 56/56 clean, initial native26/26, both exact final unseeded high-pace desktop/landscape routes. Old map pin corrected only to actual revised module; no runtime changes for test. Full cumulative and owner approval remain pending.

### 0.10.55.161 (unqualified warning-only Surveyor expedition reserves)
- [x] Exact verified presentation-only reserve warning: manual source marker actual rounded current vehicle air/power/energy and one-way caveat; existing voluntary 20× control warns and shows actual low disabled reserves. No route/resource/pace/drain/owner/save changes.
- [x] Actual native fresh outbound Argyre source study/physical reboard demonstrates existing zero cabin air/power, finite emergency suit refill only, second actual high-altitude gate refusal, ordinary manual inbound attempt and safe source-covered re-landing. No invented remote resupply.
- [x] Three changed source pins only; original current .160 manual motion/guard and mobile module contents, original nine historical source/raster and High room materials unchanged.
- [ ] Full cumulative qualification, owner approval, live browser and physical-device layout verification. Existing bounded scrolling retained; no unsupported layout claims.
- [x] Final exact focused 37/37, initial22/22, actual strengthened desktop and native landscape warning/return 1/1 each. Original full outbound, actual reserve/disabled gate and finite suit-only refill, actual safe landing, prior source/marker/controls retained.

### .162 finite expedition logistics (isolated WIP; no public release)

- Exact .161 parent, original .160-parent source-fit art 8b7bb40c42e50645991a847526e73274065caa78 and runtime 6991c197768381df0ad141b7ad63d009dcd9c15b; original source provenance preserved. Current reserves, saved waypoint, source ownership/geometry and original .160 manual pace guards unchanged. Optional cassette only physically loaded/stowed and explicitly transferred while parked, normal caps and exact remainder, no automatic or flight-energy resupply.
- Source readiness failure and stale destroyed-world deferred load are fail-closed; lifecycle regression uses actual source HAB and native GLB, exact state/no debit and new source owner only. Low/high source fit original support/contact and actual clearance/disposal verified. Import-map revisions restricted to seven new/changed modules; prior .161 no-cargo warning test preserves actual stronger legacy reserve assertions.
- Native full gameplay route evidence in cargo docs. Actual mobile landscape native controls and source logic, not physical handset rendering/FPS. No broader cumulative or publication claim.

Integrated exact .162 focused native 30/30; separate source fit/lifecycle, original no-cargo limit, fresh Hellas complete return, fresh Argyre limited safe landing and native landscape physical cargo load/stow all passed. No physical-device FPS certification.

### .163 explicit optional extended expedition game pace (isolated WIP; not deployed)

Exact .162 core with independent candidate f4997b211e600772c06b446ca1eed886ffa97788. Separate explicit 30× horizontal fictional game-distance choice, default OFF, retained 20× option and ordinary controls. Same per-play-second drain, game resources, manual actual coordinate movement and existing clearance/active moved-carrier/precision/vertical/low-reserve gates; no automatic thrust, resupply or teleport. Finite original HAB cassette capacity remains 14,400 game air seconds / 80 power points. Both button titles retain the full prior finite parked cabin transfer/no fuel/suit-only warning. Bound mobile rail uses the original layout; physical handset clipping/FPS remains unverified. Exact source test and route evidence in docs/expedition-extended-v305.md.

Focused integrated native 35/35 early and final narrow 31/31. Full .163 manual route validation includes actual native desktop and landscape 30× Argyre finite cargo roundtrip (394.682 m original Gale landing, energy20.70895%, suit91.41204%, crew100/hull37, cargo spent); unchanged 20× Hellas full return and 20× Argyre limited safe local landing, and old no-cargo actual disabled both controls with no state mutation. Source data and assets unchanged. These are game-only fictional travel controls, not real spacecraft engineering.

### .164 integration (isolated WIP; no public release)

Exact .163 parent with source branches 2dc626765b8b61a92f7d12d9fa39d9876308a994 (independent home reference) and 96f6fdd59381334529dc3243e85cb143f13b1cf1 (historical source scanner). Twelve actual new/changed module revisions only, original assets/source/quality unchanged. The only source conflict was the logical foreground context: while a registered historical source scene owns actual gameplay with parked mission preserved, hide parked HOME/PIN and Set/Clear panels; neither source nor home marker may be changed from that scene. Actual original explicit scanner observations remain the only authorized mission change; home selection, prior survey waypoint, emergency anchor, owner/clock/cargo/source and save behavior preserved. Final native scanner fixtures select both independent map references before actual source entry, then read/log/stow, reject duplicate/moving/map, verify parked markers and original scene on return, restore and save/resume both markers and one observation before actual original physical pilot/lift. Default no selected HOME calculation. No automatic mission action, new asset or physical device FPS claim.

Final integrated focused native45/45, initial27/27; actual historical scanner desktop and landscape with both map refs retained across exact return/save/resume and physical pilot/lift. Existing actual source model screen projected within native viewport, historical ≈−4490m/1° approximate from 1.011763m source and 8.094104m displayed mesh stride, no live precision claim. Native visible-home roundtrip and physical pressure-safe HAB crew recovery remain exact original source path. No physical phone FPS or all-Mars return claim.

### .165 original anomaly window continuity (isolated WIP; no public release)

Exact .164 parent, verified two-file independent source candidate aad6052e47864912333b660eada16c6e2dd3401a. Only changed cinematic runtime revision .165, no source asset/download or soundtrack. Native complete source cockpit window test at 840×560 and 844×390: first/final opaque exact 358385/338376 and 245963/238268 pixels; genuine previously loaded NASA visualization visible through source-transparent aperture 29288/43246 and 17943/25847 pixels. Existing one image assignment, exterior/fade/time/camera and old game state preserved. Native cached composition cost ~0.006–0.193ms additional in this fixture, not browser CSS or hardware FPS. Focused 11/11 (original source hull 648 frames, lifecycle and prior startup pins). Separate actual desktop/landscape menu tests both controlled fetch/native failures and later frame failure/retry, pause/save/resume, crash/restart/skip passed. No actual phone hardware claim.

### .166 tenth registered CTX source (isolated WIP; not deployed)

Exact clean .165 parent; verified Eberswalde source/runtime 0d0041f6c60b3d0403907afde0ce32b2112707bd based on .164. Original source package/provenance and genuine bound context preserved byte-for-byte, 37 verified input blobs. Ten native MOLA128 regions, old nine/source and protected Gale exact; 12 registered CTX/HiRISE scanner fields. Explicit ordinary manual game-only source reference, source-ready physical E entry, actual source floor and historical scanner unchanged. One separately qualified existing successful park normalization after unchanged acceptance ≤0.015m, no above-threshold/airborne movement, reserve, owner or control change. Exact five changed module/registry pins only .166, inherited cinematic .165 pin/runtime unchanged. Registered source and original historical uncertainty/coverage remain explicit; no physical phone FPS, simulated real spacecraft operation or complete global high-resolution Mars claim.

Exact integrated focused 32/32. Native fresh desktop and landscape actual 8,905.885 game-km Eberswalde manual route, source ready, settled altitude zero, physical EVA/E source demand, scanner journal and exact parked save/return both passed. Eberswalde historical reading −1350m (rounded),2° approximate mesh slope, native20.31184m source posts vs162.49473m low mesh, no live measurement. Final crew100/hull37, flight57.598525%, suit78.19338%, cabin air0/power3.41111%, cassette remains finite/stowed. Native .165 cinematic opaque original parity rechecked; five module pins .166 only. Full mixed cumulative qualification not implied by focused proofs.

### .167 connected carrier source cadence (isolated WIP)

Exact clean .166 parent, verified 4-file source child a62d30c988c4b319103775b9397a477ba8eaa3b1. Stand Shift does not accelerate the existing carrier owner, so original visual source motion and accepted footstep cue both follow the same actual walk. Numeric source before/after: same accepted 5.8m in four-second fixture, old run full stride1.76m/6 counted supports becomes exact ordinary-walk1.304m/7 supports in measured 3.5s window. Other five Mars walk/run/crouch and ordinary carrier walk/crouch rows exact, including accepted displacement and contact diagnostics. Native full top 71-joint source ordinary and held Shift same 1.45m/s,2.175m in 1.5s,0.652m accepted step, sourceSprint false, 3 support transitions, actual rendered original source visible; no real audio listening or hardware FPS claim. No original source asset, controls, physics, Eberswalde source/loading or cinematic change; two affected source import pins .167 and build label only.

Final focused native18/18 including actual top controller, 71-joint motion, carrier Shift/crouch/source contact and existing metal foot cue, selected Eberswalde source/context/park and 12 scanner source field tests. Direct unchanged .165 cinematic source native both 840×560/844×390 inserts passed independently. Initial combined runner stalled after its third native cinematic frame and was interrupted exit130; no runtime cinematic change, direct fixture completed. Full mixed native qualification pending root-managed run.

### .168 dormant ground cockpit source demand (isolated WIP)

Exact .167 parent and verified five-file child c076524ebad89e972c80458c4e1362fc682883e3. Strict fresh software FPP orbital bridge only; preserves actual Astra walking/pilot/exterior, docked original cabin, deferred original rover, ordinary chapters/restores, required source-dispatch gate, source disposal and actual controller ownership. No removed source model/asset or degraded quality. Native bridge unique geometries 1,314→520, decoded RGBA 55,857,152→48,058,368, logical geometry attributes/indices 13,857,056→12,109,302 bytes; cold inactive GLB 1,314,296 bytes now demanded later. Actual native six complete render checkpoints compare exact .167 RGBA/depth/receivers and scanned/visible/fragments/shadowed counters. No claim of browser RAM, physical device FPS or guaranteed startup-time savings. Two changed runtime cache pins .168 and exact old pin assertions updated; .167 gait and prior source/cinematic revisions preserved. Full qualification remains independent. 

### .169 separate Uranus STIS historical observation (isolated WIP)

Exact corrected and clean .168 parent; independently verified ten-path source child 67fadb985b3ce750ed04e8879074bbbf2fe1e56f. Only guide source code and historical source pack, no world/mission/save/physics/globe changes. One new explicit lazy source import and 371250B authenticated data load, retained native 75×150 samples, both calibrated wavelength bands on same scale, no fabricated missing data. Native source RGBA exact at 547.6nm and 930nm, actual guide controls, click/keyboard native source posting selection, source provenance, reset, error/retry, abort and disposal. Existing 51 registry entries preserve order and features. New guide and revised control module pinned .169 only; historical exact cache/registry assumptions adjusted to intended new penultimate entry before Titan with old order assertions preserved. No browser or hardware device qualification; no claims of actual browser CSS behavior or frame rate. Full cumulative remains independent. 

### .170 original packed PBR source orientation correction (isolated WIP)

Exact .169 parent. The current native software rasterizer incorrectly inverted explicit top-origin PBR channels (legacy material raster already honored the opt-in), and the specialized metal lighting path silently omitted explicitly registered packed roughness/metalness. On a loaded original assembled high Astra body, toggling its actual packed maps previously changed zero pixels. Localized source-aware addressing and one packed-map address calculation now correctly affect those selected pixels only. No different paint, new maps, extra fetch, replacement geometry, shaders or gameplay change. Low tier six static views and 152 moving frames match .169 exactly; high tier six exterior views preserve exact depth/receiver/counters and unchanged original collision. Native focused regression12/12 before exact version/cache test; full cumulative qualification separate. High software fixture is not the normal WebGL renderer nor proof of physical-device performance.

### .171 conservative stationary native exterior resolution (isolated WIP)

Exact .170 parent; observed actual Balanced cloud compatibility 480×330 bridge, 528×363 transition, 760×522 settled exterior on 1363×936 viewport. Actual settled 16.8ms draw and opposite moving source turns34.8/35.0ms. Native exact source comparison 760/880 stationary total median12.50/14.45ms, p90 14.59/17.01ms; motion at same resolution cost more, so only source-qualified stopped orbit view gets detail. Current source marker, at least1s stable camera,12 completed fast samples <22ms, max880×610 desktop Balanced only. Drop on motion/owner/viewport or slow frame; preserve independent5s cooldown across pose changes. Actual native trial showed a cold67.6ms transition backing off, subsequent warm26.6ms; first visible manual turn immediately760 at22.5ms. Existing motion-resolution exact RGBA/depth/receivers, source assets and collision; no gameplay or save changes. No claimed actual device speedup. Separate new .170 cold browser native import failure at surface-world-mobile-controls-v149 revised .164, one supported recovery succeeded; all33 root/direct-dependency public module bytes matched exact HTTP200 later. Do not conflate this with quality change or claim startup fixed. Full qualification and ordinary public checks separate.

### .172 six explicit actual source hull camera angles (isolated WIP)

Exact .171 parent. Add one optional shared desktop/mobile orbital pilot exterior action opening the existing navigation camera controls; same N console has six source-relative named angles, no new ship/physics or independent clock. Camera-only valid source ownership, overlay and deferred-hover readiness gates. Fit named views immediately to audited visible envelope (ordinary free drag/resume/legacy target view unchanged); actual low/high desktop880×604 and landscape560×259 rendered source verifies distinct angles, maximum projected0.8454 and original geometry/material/collision/route/owner/gaze bytes. Aft/port/starboard/overhead colored ship pixels increased up to about 2.13× on native desktop; forward/underside unchanged. Actual mobile native world verifies button movement between existing rail and desktop telemetry, action dispatch, all six cameras and existing pause/resume/controls. No claimed physical hardware performance or genuine redesigned ship. Full qualification and live ordinary browser verification independent.

### 0.10.55.173 — clear source hull inspection HUD
- [x] Actual .172 public desktop underside inspection exposed part of the port wing behind the tall existing telemetry panel, with a non-spatial target bearing caption crossing the model. Keep all existing instruments and two-way camera action; use a two-column telemetry grid only for explicit ship-relative free-orbit on fine-pointer desktop (>900px, >540px). Move bearing-only contact captions out of the silhouette; preserve spatial reticles. On tall desktop only, keep the existing E exit control reachable at the top instead of over the hull. No altered source geometry, lighting, scene, game route, control ownership, touch rail, or mission/save/settings data.
- [x] Actual readout/owner, native mobile world and locator regressions, static CSS and text-wrap layout estimate (236px panel, versus observed .172 tall card ~346px). Local isolated browser preview unavailable (connection refused); actual deployed CSS geometry and all controls still require public browser verification after exact qualification.

### 0.10.55.174 — historical terrain transect laboratory
- [x] Use two actual logged terrain observations in one registered source frame, never across unrelated sites/epochs. Backpack compares approximate local straight-line separation and rounded datum-elevation change; endpoint grade is withheld below two displayed strides/20 m and reports the conservative ±10 m endpoint rounding interval before DEM uncertainty. No route/terrain traversability or live-sensor claim.
- [x] Optional chart samples the existing integrity-checked active historical source's displayed triangles only, at least one mesh stride apart, at most 65 samples, matching source/epoch/posting/mesh and rounded endpoints; actual modeled relative relief, not interpolated missing terrain or physical measurement accuracy. Archived observations still compare without intermediate profile, source downloads, or save/mission changes.
- [x] Actual fresh original Gale story desktop and native 844×390 touch fixture: walk, raise original scanner, log separate points (~18 m apart), open paused backpack with actual chart, reverse A/B, no new network/data writes, return physically to same parked scene, save/resume both rows and compare archived without fabricated profile; original ordinary Surveyor cabin/pilot/lift preserved. Native chart inspected; separate actual Gale HiRISE and Eberswalde CTX low/high field checks, reversed sample parity and high-resolution bounded cap. Full exact cumulative and public game verification separate.

### 0.10.55.175 — registered terrain survey cartography
- [x] Expanded local terrain chart displays actual logged observations on the same registered source plane at their exact existing coordinates; same site/source epoch/datum/posting and field registration guards. Different mesh-stride logs remain location references, not new elevation measurements. Actual same-stride rounded source elevation must reproduce. No pins on other source/atlas/normal mission maps or altered mini radar.
- [x] Amber numbered circles with priority label decluttering, selected A/B dashed chord (not a route); current original player and return beacon render on top. Focus any observation to see read-only local distance and E/N offsets, plus source coordinate. Backpack opens from the local reference panel and preserves its active A/B selection; focus/pair are only current source presentation state, do not change existing mission waypoints or saved data. No source fetch.
- [x] Actual fresh Gale desktop and native touch world: physical two logs, reversed Backpack transect, actual native expanded map pixels at both registered positions, focus range, Backpack round trip preserving #2A/#1B, celestial/local switch and original waypoint/journal unchanged, exact original return and save/resume/pilot. Actual real 540×360/844×390 source map only overlay pixels changed (anchor/player exact), mixed source/epoch/stride and clustered 24 point tests, previous Earth/Mercury map raster exact parity and measured compact radar retained. Full exact qualification and live visual journey separate.

### 0.10.55.176 — optional historical field reference
- [x] Explicit source map switch for a focused, compatible logged point; default off, focus clear disables, temporary source UI state only. Approximate local horizontal range and grid north bearing, relative to actual walk/view yaw; omit unstable bearing below one metre. Does not imply measurement accuracy, route traversability, or automatic guidance. No waypoint, mission or save mutation.
- [x] Compact amber read-only line in the existing local HUD without modifying controls, reticle, return beacon or mini-map. Hidden during overlays and after source exit; no extra data load. Existing map pin/pair and original scanner remain intact.

### 0.10.55.177 — historical registered optical map layer
- [x] Actual already decoded integrity-checked CTX/HiRISE terrain texture on an explicitly opted-in expanded chart, registered source top UV crop and equal local axes; original gray optical intensities (display resampling only) versus default relative displayed mesh elevation. Source posting separately labeled, not live/current or guaranteed location accuracy.
- [x] Draw original overlay points, field reference selection, focus and actual return/player markers on the identical coordinate system. Keep relief/radar/atlas/ordinary scene/save unchanged by default. One bounded cached optical raster per weakly held field; no new requests, geometry, route or waypoint. Unavailable source/draw fails closed to relief.

### 0.10.55.178 — accessible native cockpit display inspection
- [x] Actual public .177 pilot cockpit had no visible selector/return despite working B main inspection, and focusing removed visible life support. Existing painted console details do not pick the actual physical display. Offer a compact, keyboard/touch useable native select for the three original mounted displays, Overview return, preserve B and pointer ray path.
- [x] Existing actual camera aim only; valid mounted visible source screen guard, sync on view/overlay/leave/pause, no vehicle control or mission/save mutation. Real life-support and warning HUD remains visible; no altered source art or duplicate telemetry screens.

### 0.10.55.179 — flight-pace context at station keeping
- [x] Actual public .178 fresh manual Astra at 0 game km/s showed STATION KEEPING / DEMO AUTO ×1 on the physical display and DEMO AUTO ×1 on the flight computer despite the explicit 1× draft. This was the stored initial legacy settings, not an active course.
- [x] Both actual displays identify fresh station keeping as No active course, completed retained settings as Stored and unengaged destination estimates as Draft; engaged course label remains exact. Rendering only; preserve legacy speed/warp, saved course/track, actual movement, game ETA and ownership.

### 0.10.55.180 — historical Phobos optical observation
- [x] Retain the actual DLR historical neutral exterior mesh. DLR-controlled Stooke visualization mosaic identified, but exact archive retrieval returned HTTP 403; do not create an unregistered or invented global texture.
- [x] Add separate demand-loaded NASA HiRISE PIA10369 fixed source photograph of Phobos: exact archived frame and reproducible browser derivative, source/credit/limitations and original link. No new geometry, in-flight load or mission changes.

### 0.10.55.181 — historical source credit outside the image
- [x] Correct the observed public .180 Phobos fit-view credit overlay. Move the existing credit into normal viewer-column flow after the canvas, preserving all actual attribution and source links. Frame against the final available host, allow mobile scroll, preserve zoom, selection, source art and ordinary models. No game asset, mission or save changes.

### 0.10.55.182 — measured Noctis source comparison, not a new landing site
- [x] Actual held Noctis native walking crop had smooth near terrain and costly high LOD; do not activate or force-match dissimilar CTX, HiRISE or coarse MOLA terrain. Preserve source-only candidate.
- [x] Reuse exact archived CTX and HiRISE optical frames and raw elevation grids in a read-only Mars map archive, explicitly demand-loaded, with exact projected nested footprint and independently reproducible 33-point shared areoid profile. Distinguish post spacing, effective resolution, different footprints, independent archival offsets, missing FOM and possible artifacts. No terrain/mission/route/waypoint/save state changes.

### 0.10.55.183 — projected physical chart readability

- Evidence: actual .182 software browser MAIN at 576 × 396 (1363 × 936 viewport) showed discontinuous thin blue chart lines; sampled render time ≈29–30 ms. Raising resolution indiscriminately would compromise the current CPU budget. Correct the source strokes instead.
- Existing charts, axes, telemetry, trajectory, meshes and gameplay unchanged. Physical chart only: 2.5 px grid, slightly brighter desaturated blue; minimum 3 px course stroke, 3 px status-panel border. Native actual GLB panel and software raster compares previous and revised 512 × 256 source textures across three widths and three camera phases; depth, receiver and fragment parity required. No performance or physical-device claim.

### 0.10.55.184 — correct original mounted cockpit during local Gale inspection

- Observed public .183 actual local pilot lift 14.60 m, X +15.10 m, heading −44.1°, pads 0%; MAIN nevertheless displayed 0 km/h and dormant orbital XYZ (0/120300/2000 m) with an inapplicable N hint. Original game movement and separate Gale HUD were correct.
- New local-only branch on all three existing original 512 × 256 GLB display textures. MAIN reads actual local game chapter state; DOCK shows physical rear hatch/ramp and existing lift interlock, CREW reflects the existing local controls and phase. No change to physics, authorization, positioning, warning logic, saved schema, original meshes or orbital chart.
- Native test loads the real console GLB and canvas textures, verifies text and rendered canvas after actual command-driven 14.60 m lift, 15.1 m displacement and −44.1° turn, unchanged-state texture caching, save/restore, real existing pad alignment/descent, rear hatch/ramp open/close interlock, and ordinary orbital-screen restoration. Focused tests 7/7 (including unchanged physical orbit route chart and exact import-map guard). Full cumulative and actual public checks are release gates.

### 0.10.55.185 — readable local pad return direction

- Actual .184 user-facing check flew 15.20 m away at heading −49.5° and returned successfully, but the display only reported range and absolute coordinates; the pilot had to infer which way to turn and when to correct heading. Add a read-only cue from the exact existing fictional local position and ship heading, in the current HUD and physical CREW status display. Distinguish the existing ≤1 m alignment radius, where the remaining heading error is useful instead of bearing to a nearly coincident point. The original alignment tolerance, explicit command, motion, terrain, assets, source cockpit and orbital behavior are unchanged.
- Focused native tests cover axes, ±180°, one-metre boundary, invalid inputs, actual original local movement and gate-preserving return/landing, real GLB screen, actual native touch HUD at the 250 m ring, original ramp/recovery, and cache/ARIA guards. Fresh full suite and public actual direction-and-landing verification required before final release.

### 0.10.55.186 — local physical display framing

- Evidence: on the actual .185 live 1363 × 936 view, the left landed HUD covered the physical MAIN heading. In the native actual source fixture the plane occupied x151.4–1195.3, y233.3–708.6. Fit the actual transformed source display plane to the clear region using the existing ground HUD width limits, with mobile command clearance. Only widen the camera where needed, preserve seated eye/target and the original orbital camera.
- Focused actual source projection at 1363 × 936: MAIN x316.0–1035.8, y306.2–633.9; DOCK and CREW retain their exact original framing. Native 844 × 390 landscape measured the MAIN plane at x283.2–556.5, y133.6–258.0 with all three screens outside the reserved side and bottom regions. The original source title, UI controls, cockpit geometry and gameplay state remain separate, and no extra asset request or saved field is added. Desktop and native mobile ground lifecycle and ordinary cockpit regression passed; cumulative and actual public verification are release gates.

### 0.10.55.187 — local map heading legibility
Observed public .186 mini/expanded Gale map: 9m heading line hidden inside/against white craft dot; actual landed and 15.20m-away map lacked a readable bearing symbol. Keep all underlying source terrain, projection, marker and control logic. Improve exact pilot heading symbology and pad identification only; do not raise the ground raster pixel budget blindly (actual settled 504×346, 28–29ms draw). Native cardinal direction, near-pad overlap, responsive map and original reference lifecycle before cumulative qualification; public browser verification separate.

### 0.10.55.188 — bounded source silhouette update efficiency
Actual .187 ground software rendering measured 504×346 and ~28–29 ms. Native profile identified triangle raster and source geometry work; broad raster specialization showed inconsistent motion p95, so reverted it entirely. Optimize only exact duplicate original Astra position attributes during the existing Gale shadow update. Preserve exact source topology/mask, texture, terrain drape, receiver state, visual lights, source collision, save, and real flight. Three-source exact parity tests and three interleaved 150-update source runs qualify the narrow improvement; complete native and live browser verification required. Do not infer a whole-game FPS gain.

### 0.10.55.189 — local Gale educational field profile
Actual original pad and map reference in the Astra source chapter provide a meaningful local terrain comparison using the loaded historical MSL Gale merged v3 source. Add optional read-only chart and endpoint summary to the existing reference UI, using genuine displayed triangle heights and the correct local/context sampling bound; no new terrain, live sensor, route, landing site, state or save. Native source low/high exact point tests, source spacing, rendered chart contrast, pilot/crew marker/atlas lifecycle and responsive existing map before cumulative native qualification and actual public verification.

### 0.10.55.190 — native source exterior request completion
Repeated actual cold ordinary orbit X showed “Original hovercar source ready · press X / VIEW again.” Preserve deferred native asset loading and all existing non-camera action gates; only the explicit seated Astra X/VIEW request completes after validated original asset attachment with a cancellable same-session intent. No motion or owner writes; preserve original camera framing behavior, settings persistence and source state. Native actual delayed source, duplicate/cancel/ready, failure, pause/release, hidden, owner/view/mission/focus/disposal, full touch action and original navigation/crew/garage regressions before cumulative qualification; live cold one-press path required.

### 0.10.55.191 – match HAB HUD to original modeled breathing status

Observed on exact public .190: original full Earth departure, fictional anomaly and Mars approach ran without skip; recovered the supply kit (early inventory open canceled pickup safely; retry completed), deployed HAB, physically walked through the outer hatch, and saw **CABIN · life support active** while the open airlock actually reduced suit oxygen from 88.70% to 87.58% with cabin reserve 49.3 h unchanged. Closing the hatch restored cabin consumption and stopped suit depletion at 87.37%. The UI had only tested stored air and power, not the actual original air-supply rule. Current core and machinery HUDs now use a shared read-only classifier from the actual cabin state, with the original x < -28 and habOuterOpen game gates unchanged. Existing air/power accounting follows the same classifier and the same finite subtraction. No new physics, new dimensions, changes to hatch or source assets, or realistic pressure claims.

Focused actual source tests: node --experimental-vm-modules --test --test-concurrency=1 --test-timeout=120000 tests/hab-air-source-v318.test.mjs tests/hab-fpp-aperture-v256.test.mjs (2/2). Verified original source HAB FPP backward/diagonal, no source collar occlusion regression, actual mobile HUD plus sealed/open and finite reserve rates; unit checks isolated wing, depleted air/power, partial reserve, and ordinary Surveyor classification. Full exact candidate qualification and actual public verification required before release.

### 0.10.55.192 – live rover objective and movement-aware access HUD

Actual exact .191 public original story rover tested from fresh mission: source rear doors and ladder, climb entry, crouch-walk through native compact cabin, physical driver seat, X exterior, actual forward movement 9 km/h and steering 5 km/h, curved source treads, Space brake, leave driver seat, crouch-walk to rear, open source doors and climb out onto actual terrain with original upright source astronaut, finite cabin 6.0h→5.4h, suit reserve 96.2575% held while in rover and zero saved slots. Reproduced misleading static “parked access available” in HUD at actual moving 9 and 5 km/h while central prompt correctly blocks leaving seat; the HUD also discarded the existing optional-objective distance. New rover objective cue reads the actual current local game-grid target, distance, and relative bearing from the physical rover nose, independent of player camera/reverse velocity. No autopilot, routes or waypoint mutation. Forward/reverse/parked/low-speed/securing/charge labels share the original 0.22 m/s seat exit gate; no change to drive/steer/brake or access geometry. Focused 4/4 checks passed: exact original high/low native cabin hash and geometry, signed direction and boundary tests, current landscape-touch native driver actual forward/reverse/turn/brake with live objective and seat cue, unchanged wheels and saved tread reconstruction, source target switching. Full exact suite and actual public check required before release.

### 0.10.55.193 – source rover driver neutral gaze

Exact public .191/.192 driver FPP showed the source dashboard compressed against the bottom, with excessive roof and original lower controls overlapping its display. Original dashboard vertices project over y−0.98 to −0.71 NDC at the old neutral −0.13 rad pitch. With the same fitted source camera eye and physical 80° lens, the tested neutral −0.30 rad locates the actual instrument at y−0.68 to −0.45 and preserves windshield line-of-sight. Original Antropik source helmet aperture correction and driver wrists retained. Only first-person neutral gaze changes, a smooth monotonic 0.17 rad bias that vanishes at the existing ±0.45 rad vertical limits and on side-window look beyond ±0.90 rad; third-person original head/view and deliberate original gaze endpoints unchanged. No asset/geometry/saved state changes.

Independent original low/high source and actual driver raycasting in desktop 1363×936, handheld landscape fixture 844×390 and 667×375 and tilted terrain orientation: 140 instrument sample locations in the central safe frame vs 20 before; actual unoccluded safe-view samples 104 vs 16 out of 140 (sample ray counts, not pixels or device performance). Forward central clear opening samples across these trials 34–43 of 60 vs 27–36 before; natural occlusion from steering rim/hand remains. Actual native current landscape touch world confirmed source aperture eye within 0.10m of unchanged authored anchor, 80° lens, neutral and original deliberate vertical/yaw look, X return to third-person, original source seat wrists, drive/steer/treads/stored data and sloped disembark unchanged. Focused 5/5 tests (including source hash, neutral projection and real current native runtime) passed; final TPP preservation rerun 2/2. Exact full candidate qualification and actual public gameplay still required before release.

2026-12-31: .194 candidate — prewarm original habitat selected-tier source modules only on committed kit recovery (including restored recovered-kit state); share deployment's source promise, no mesh/texture construction or state change until actual deploy. Retain original failed-load/door access guard; validate real physical pickup, cancellation, original deploy geometry and two guide tiers, plus full native regressions and public story/cabin smoke before declaring live.

2026-12-31: .195 candidate — optional local CSV export of validated historical Mars observation journal, not mission backup. Include source-specific dates, posting/mesh stride, datum, bounds and scientific limitations; no private mission data, external network or mutation. Native real source comparisons, archived UI and safe explicit local download tested; full native qualification and actual public scanner, journal/export, source return and original Astra smoke required before calling live.

2026-12-31: .196 candidate — evidence-driven retryable startup check extended by six small required modules (69,142 source bytes) revised in rover/HAB/survey/export releases; no optional terrain/model/image preload. Transport/body-read diagnostic names exact checked module, same original native/reload/abort/warm ownership behavior. Native 503/MIME/network/body failure injection with real import-map URLs and no native graph before explicit retry; verify full regression and ordinary fresh public story/Astra after approved deployment, without asserting cause of prior .195 transient failure.

2026-12-31: .197 candidate — turn the existing active-source field transect into a reproducible educational dataset. Explicit local CSV uses exactly the actual plotted bounded mesh samples and source metadata, not reconstructed archived terrain. Preserve journal exports, original source-return/gameplay, and source precision caveats. Native real Gale/Eberswalde sample comparison, reversed pair, active-world guarded download and complete cumulative/live actual download verification required.

2026-12-31: .198 candidate — fix confirmed foreground-source ownership bug, not cosmetic churn. Actual .197 at 4.5998°S in Gale source, 13m away from parked return beacon, legacy canister control recorded 1/6 in original mission (confirmed on return). Scope original machinery and parked supplies to original foreground, guard retained callbacks, preserve real scientific scanner/CSV and original sample collection at actual returned position. Native current world and inventory tests plus exact full qualification/public actual behavior needed.

2026-12-31: .199 candidate — real .198 source hull forward-quarter inspection settled at 880×604, 29.9 measured render FPS and 16.3ms smoothed draw on the 1363×936 cloud compatibility viewport. Test one additional bounded stationary source detail tier (1040×714, +39.7% pixels for that viewport) after 24 consecutive fast 880px draws, independent downgrade/cooldown and immediate ordinary-motion parity. Preserve original art, lights, materials, physics, saves, and ordinary GPU/mobile/preset limits. Full exact native qualification and real public performance/visual/motion regression gate required before LIVE.

2026-12-31: .200 candidate — actual .199 native bridge E/X and 1.1s D gave 22.95° visible bank, zero world-position change and 0km/s, yet the existing Mars arrival lock was cleared, progress changed, and the pilot computer hid Deploy Mars surface survey. Native reproduction confirmed null lock on A/D-only zero displacement (initially failed). Preserve solely already confirmed same-target station keeping while rotating in place; actual translation, active route cancellation, cruise hold, contact boundaries and archived history unchanged. Test native fixed steps 1/120, 1/60, 1/30 and 0.1s, normalized saves, actual existing survey authorization and complete qualification; public original A/D then deploy/return and manual departure regression required.

2026-12-31: .201 candidate — fill the ordinary independent Gale surface survey's science-interaction gap without mislabeling it as a HiRISE scan. Optional two physically visited stops on the actual registered inner NASA/USGS MSL Gale merged v3 DEM, 12 m minimum separation, map markers and straight separation plus relative displayed-model height. No coarse 12 m context or seam, false precision, live reading, new assets, mission/save/route/inventory change or replacement of the existing source scanner. Actual native low/high terrain walking, paused map capture, rejection at mid-hop/context/stale authorization, exact source coordinates/elevation difference, chart display and return to original carrier tested; full exact qualification and live actual walking/return required.

2026-12-31: .202 candidate — reproduced .201 actual read-only Gale HiRISE map tap moving original parked story pin (chart X30/−Z20 to X25/−Z25). Native actual event test failed before the fix. Guard both existing map input ownership layers, hide/reject parked legacy tabs and historical controls while foreground source active/loading, prevent stale atlas map edits, preserve original chart mode/pins and source optical/field journal, original story use/save/return. Current native full original story and exact core/machinery handler tests cover stale pointer/form/clear/scale/heritage/scope, celestial/source map toggles, and unmodified ordinary chart coordinate/click. Full exact native and actual public repeat pin test plus ordinary controls required before declaring live.

2026-12-31: .203 candidate — inspected actual .202 landed Gale exterior and manual mouse orbit on the public game. Native orbital hull presets are unavailable in this independent daylight chapter. Extend the five above-ground authored angles to the actual parked source exterior, with the existing measured terrain clearance and free drag, no underside claim or synthetic artwork. Only the actual landed seated exterior owns the command; mobile rail relocation, rejected airborne/cockpit/walking/stale selections, physical source cameras and exact original ground/mission state checked. Full exact cumulative native suite and public actual picker/flight/return checks are required before declaring live.

2026-12-31: .204 candidate — landed Gale daytime software raster appeared pixelated in actual .203 under compatibility frame budget. Preserve the full original artwork and exact terrain-projected silhouette. Weld only already identical source-index vertices in the separate unlit measured shadow overlay; expanded triangle attributes, source mask, texture, collision and scene unaffected. Actual balanced native local/airborne/context three-site test reconstructs .203's prior triangle-corner representation independently: 8,754 → 1,592 overlay vertices and 192,588 → 49,348 bytes of position/UV/index buffers, all 30 paired changing-camera frames exact RGBA/depth/receiver. Two native timing trials varied, so no universal speedup/device FPS or resolution claim. Full exact regression plus actual public ground shadow, lift/return and ordinary Astra required before release.

2026-12-31: .208 candidate — owner reported .207 exterior sky visibility, circular exhaust, and sluggish rope-like streaks. Actual live .207 fresh cockpit/exterior both showed the large textured Mars, but steering outside the field of view correctly moved the disk offscreen. Native reproduction found a separate visible side-window limb incorrectly excluded by the previous central-only handoff. Correct physical angular intersection and add a deliberate exterior sky-contact reframe. Replace the cosmetic circular waves with source-attached tapered directional filaments, and the curved boost overlay with rapidly traveling perspective streaks. Preserve true apparent distances/size, original assets, gameplay, and safety gates. Qualify exact cumulative native suite and actual live entry before claiming the release verified.

2026-12-31: .209 candidate — optional explicit stationary optical inspection addresses the inherent small true angular size of distant celestial contacts without pretending they are closer. Exact existing texture and native camera projection (89× Sun view, 6→39,819 visible pixels at 960×540, equal physical radius/range); preserve all navigation, ordinary hull/camera, boost and terrain lazy loading. Exit optics on actual movement, alternate views, overlays, drag or pilot exit. Distinguish registered archival/illustrative textures from current images. Native actual mobile/desktop bound control checks; complete exact cumulative and actual public QA prior to live claims.

2026-12-31: .210 candidate — local manual lifted Astra heading previously applied the full rate instantly on each A/D input and stopped instantly on release. Session-only bounded steering onset/reversal/release integrated into actual fixed step, retaining maximum game yaw rate, explicit descent/align precedence, original measured landing and shadow. Native control-rate tests compare 60, 30 and 10 steps/s, and actual bound mobile/desktop chapter fixture retains the 250m return and safe touchdown; both source-tier off-pad ramp/return regressions use the new turn state. No persistent state, hull bank near terrain, orbit control or measured source change.

2026-12-31: .211 candidate — actual .210 public measured X26 park and subsequent +10× flight stopped at real absolute X250 while relative range224 incorrectly omitted boundary cue. Distinguish original and rebased pad ranges and both existing radius constraints in HUD/map legend; show limiting edge and original vs current rings, no change to game motion or real measured source. Native actual source/map geometry and existing marker/landing operations tested from fresh scene through rebase, hard boundary, rejected marker beyond intersection, and original pad return.

2027-01-01: .212 candidate — direct camera-only exterior selector for the actual mission sky, preserves an explicit contact when reframing (previously the closer Mars displaced selected Sun). Native source rendering confirms Sun/Jupiter/Mars true angular ratio, source-only option set, invalid contact rejection, no route/observer/owner mutation, and normal projection restored when selecting a different body during optics. Native production event wiring covers mobile relocation, desktop restoration and overlay/cockpit blocking. Exact cumulative native and actual public qualification required before release; no physical handset or GPU framebuffer claim.

2027-01-01: .213 candidate — actual .212 desktop 1363×936 exterior Shift boost showed a 268px-wide left panel (telemetry y20–463, gear y467–515) covering part of the port engine/plume. Extend the existing desktop exterior inspection grid to ordinary tracking and chase, retain original controls and non-spatial inspection-only locator positioning, bound only the card's height and permit scrolling on shorter screens. Native source/layout contract and DOM controls exercised; actual desktop public repeat is required to measure the resulting geometry and visual clearance. Physical handset and hardware GPU FPS remain unverified.

2027-01-01: .214 candidate — actual source Astra exterior CPU raster profile at 600×412, 110 sampled frames (real turn/near-light game boost) established transform, generic triangle fill and draw traversal as native CPU hot paths. An exact-coordinate source projection-alias optimization had equal RGBA/depth hash but no consistent measured speed benefit and was rejected. Instead, only registered opaque untextured zero-fog source exterior metal direct projected triangles reuse original det/viewport bounds and perform identical perspective shade/depth/receiver writes without unrelated material layers. The original generic path retains all textures, alpha, fog, terrain, clipped triangles, other material and hardware behavior. Native actual source comparison of 24 states at each of 600×412 / 480×330 produced exact images, depths, receiver arrays and counts; specialized path selected 367,046 / 334,245 calls, accepted 1,276,796 / 817,585 pixels respectively. 110-frame native benchmark identical combined SHA256 ba4b14f364671a1e4cf4fd91d4b3656fc791e910daadf4e754e79ece58e74924 across six alternating paired process trials (background system variance not controlled): median old→new (ms) 33.44→31.33, 33.89→32.59, 33.14→32.41, 33.66→31.82, 34.71→32.00, 34.58→31.43. Mean times varied; no universal GPU/mobile/physical device FPS claim. Test gate includes material texture/fog/alpha/depth-write fallback. Full exact suite and actual public source flight/landing verification before declaring live.

2027-01-01: .215 candidate — actual .214 public boost had 84,475,904 source-owned decoded bytes. Deterministic native source decode reproduced 84,475,904-byte transient peak; visible projected body bounds after boost were mostly too small to contain a single backing-raster sample, yet retained full images indefinitely while in view. No fully occulted contacts in this particular route; no speculative angular-scale or source-quality reduction. For software station only, use conservative pixel-centre bounds and 0.25px prefetch guard for incidental demand; selected/large nearby, GPU, unknown viewport, geometry, true source textures and ordinary 20s residency preserved. Actual native full-image pair at760×522 exact RGBA/depth/receiver/stats and body positions with Mercury/Pluto deferred, ownership bytes57,147,392→46,661,632; actual incidental camera bearing reaches sample and loads the same source, selected offscreen/return reload, grace and GPU demand pass. Actual station native route fixed760×522 real source decode: Sun normal-view65,536,000→21,495,808, boost peak unchanged84,475,904, after22s settled76,087,296→23,592,960 bytes. No total memory/hardware/mobile performance claim. Full exact suite and direct public flight/optics/landing/residency verification required before declaring live.

2027-01-01: .216 candidate — an actual saved-date Astra Sun optical view (89×, physical radius/range 0.00282897669, backing 960×540) exposed a coarse source-mapped software globe limb: 373 of 40,192 analytic ray/sphere samples missing. Comparing the original source texture over 24×16, 48×32, 72×48 and 96×64 sphere meshes, the 48×32 mesh restored all but 55 samples with zero outside the analytic disk and reduced mean RGB absolute error against the 96×64 source reference 7.47→2.02 (8-bit channel units). Isolated native draw sample median 2.35→2.89ms; larger meshes incurred more cost. Use this refinement only on explicitly selected stationary Sun optics, resident original texture and >=80px real backing-disk span; 64px exit hysteresis, coarse mesh restored on flight, contact change, small raster or optical exit. One cached geometry disposed exactly once at view release, no changed source texture/physical radius/navigation/other planet or Mars LOD/hardware behavior. Native actual source tests include actual station setup, camera mode and movement exit, source-map identity, analytic mask, source texture error, small raster and disposal. This is not a hardware FPS benchmark, new solar observation or actual change to apparent angular size. Full exact registered suite and actual live verification required.

2027-01-01: .217 candidate — actual .216 public software desktop first exterior telemetry Mars12,880.1km, zero resident source maps and one pending job with caption hidden; by a sampled1.282s actual NASA/USGS MDIM2.1 2048×1024 source resident. Actual selected Saturn 512× at1,527,160,131km had one pending job, no Saturn resident and falsely asserted archival/illustrative texture in its optical caption; sampled550ms later original globe/ring source resident. No evidence of avoidable delay or failure in these live timings; avoid eager source loads that would undo .215. Reuse existing compact caption for tracked ordinary exterior only when its exact viewed source waits/loads/retries or partial cloud/ring layers remain, then hide it; optics explicitly distinguish the current contact's ready, partial, retry, colour-only and representative source states with existing source provenance, all sizes/ranges unchanged. No claim about actual pixels of distant subpixel contacts. Controlled CPU and GPU-uniform native tests decode actual registered source files, delay the map, independently fail/retry Saturn ring and Sun map with original bounded retry, check real source UV/texture identity and layer flags, stale route/previous camera contact, reconstruction, overlay/cockpit/manual exit and navigation/owner parity. No actual source bytes, streaming demand, lifetimes, travel, geometry, or new UI controls changed. Full exact suite and public QA before declaring live.

2027-01-01: .218 candidate — source-preserving software hull fidelity: actual .217 assembled authored low compact Astra in five 760×522 source-camera angles showed original body PBR low was missing the authored rough/metal variation (low albedo only, by earlier design). On the exact same low geometry and low albedo, native mean absolute RGB error versus the original 1024 packed+normal source-channel reference was 7.03/8-bit channel; using only the exact packed G/B values reduced it to 1.20 (83%), zero geometry change; added 512/256 map trials had lower fidelity and extra source memory, rejected. Bake the actual original 1024 packed map values at fixed original top-UV vertices (23 registered meshes,3186 vertices,6372 bytes exact samples, source SHA256 991a960c8c6f27b6b017ae429ac850f953ec4124bc4458e55b05bd64a25ee9ab) as independently reproducible source-derived optional on-demand data. All original material colour/geometry/UV and authored assets remain. The actual CPU vertex shader reads exact G/B lookup, not a full 4,194,304-byte decoded packed map or invented new material; high GPU channel path is unmodified. Bind only after original albedo and exact fingerprint/UV validation, fail open to existing low source atlas if optional data unavailable, delete attrs/marker on true retirement. Native real low source scene 760×522/480×330 five poses and actual game turn/Shift motion at600×412 produces exact RGBA/depth/receiver/stats against the original full packed-map shader on identical low geometry; 114,750 affected pixel observations versus albedo-only across the tested states. Three 49-sampled-moving-frame process trials alternating order, isolated source raster median baseline→baked (ms)16.74→18.08,17.31→17.02,17.60→16.74, mixed variation, no consistent cost or hardware FPS claim. Original camera, propulsion, collision, lighting and ownership preserved. Full exact registered suite and actual public verification before declaring live.

2027-01-01: .219 candidate — actual assembled Astra 4 source-mounted warm tubes / red-green markers (1,424 original triangles) showed real single-centre sample loss, not missing geometry. Across seven actual exterior camera angles at480×330/760×522/880×604, independent actual spatial 2× render on/off source-light comparison found 420/673/825 missed light-contributing pixels above 1 RGB magnitude, respectively; exact four quarter-position native samples recover all at the same real geometry with zero extra above threshold. Registered stage test at480×330 and760×522 using a stronger >4 reference threshold, actual rounded four-sample resolve and original on/off geometry: 1,093→0 missing, zero false contribution >4, RGB contribution error versus actual 2× box reference443121.75→2770.75 (~99.4% reduction), original source lights, colors, all exact shapes, collision and emergency state retained. Explicit settled software hull inspection only, never ordinary tracking/chase/movement, ground, optics, emergency/danger flashes, reduced-motion mode or slow frame budget. Each sample runs original full source depth/occlusion; retained light brightness correctly integrates true coverage, not painted halos/enlarged lights. Reuse exact camera-space depth/shading and per-phase conservative projected triangle lists; center path cache separate, actual cached phase RGBA/depth/receiver counts exact vs fresh; center restored with no history on source/scene/pose/viewport/movement or slow guard. Actual 67 sampled stationary native source frames per resolution at 480×330,760×522,880×604 (alternating pairs; includes signature, accumulation and real raster), first optimized medians7.58→9.47,8.67→11.11,9.95→12.86ms; two repeats7.16→8.81,8.10→10.43,9.72→12.73 and7.32→9.18,8.13→10.98,9.49→12.56. No hardware FPS or moving slowdown claim. See qa/astra-inspection-aa-v332.mjs. Full exact registered suite and actual public 4-sample inspection/ordinary flight regression before declaring live.

.219 first qualification candidate rejected because the existing catalogue stale-cache reproduction still removed the old cache-variable guard spelling rather than the active generic per-phase/center record guard. The harness now asserts the exact active guard exists before removing it; the original stale-index counterexample and exact fresh-output checks remain unchanged. Focused corrected regression reproduces 1600→240 and original HYG 38→360 stale/correct scanned counts; requalify the new direct-parent candidate in full.

2027-01-01: .220 candidate — actual .219 first exterior at 1363×936 observed real source waiting/loading→ready. During the transition the inline status disappeared, its control-grid scrollbar changed, and INSPECT HULL moved from x147.5/y316.484375/w96.5/h36 to x152.5/y287.484375/w101.5/h36. The old control centre y334.48 now hit Precision (new y326.484375/h40), reproducing the earlier genuine misclick geometry. Move only the existing read-only source/status element after the separate flight and drive-gear groups, outside the scrollable action grid, with zero intrinsic width and resolved HUD-width wrap; the ready/hidden state has no layout box. Retain its exact source logic/tooltip, controls, existing compact-grid height/width/scroll policy, original mobile rail ownership and actual source/flight state. No JS/import, native asset, travel, save or rendering changes. Native actual source progression and rail ownership tests plus new structural guards; actual public measurements before considering verified. Local standalone Chromium download was unavailable (HTTP403), so do not represent native structural checks as a physical mobile browser measurement.

2027-01-01: .221 candidate — actual .220 live Saturn 512× optics at 1,527,249,215.614 km, true diameter 0.27′, original 2048 globe and 4096 Cassini PIA11142 radial source, showed discontinuous staircase ring/limb samples. Reproduced the actual source with original observer, station attitude and exact 0.134479538° lens. Against independent actual native spatial4× raster, center-only vs real quarter-sample resolved mean RGB error over contributing union (480×330 / 760×522 / 880×604) 15.60→6.52 / 12.67→5.11 / 11.93→3.98; missed contributing pixels >12 (center RGB sum <3) 36→10 /51→19 /57→26 with no false contributing pixels >12. Rounded stage quarter result agrees with independent spatial2× to <0.25 average channel error, exact ordinary center parity after exit. Original ring/ellipse scale, geometry, eight source annuli, opacity, historical UV, map bytes, magnification, range/position and gameplay unchanged. Reuse existing bounded four-phase stationary inspector resolver only for actual source-ready Saturn capped 512× software lens projected ring 12–160px, stationary/normal or caution/no reduced motion; stage performance guard and source/pose reset remain, separate cpuOpticalSamples diagnostic, ordinary flight, GPU, all other optics and hull AA unchanged. Two alternating 67-frame isolated draws+resolve medians at 480/760/880 baseline→AA (ms) .51→1.30/.67→2.07/.77→2.44 and .38→.91/1.00→2.74/.78→2.48; not device FPS. Native actual stage pixel/exit/slow/source/readiness tests and actual full UI/lifecycle verification required before describing live.

2027-01-01: .222 candidate — actual .221 parked Gale aft-quarter at 1363×936 / 480×330 backing settled 33.5–35.9ms (cold 209ms); current orbital/optical AA guard >32ms correctly cannot be forced onto this scene. Native real measured Gale close/context + original NASA MARDI texture analogue + optional MOLA/CTX + actual source-projected pad shadow showed genuine light coverage loss across 3 views × 2 resolutions: 508 source-contributing samples absent at center, 0 absent in actual four spatial samples, 0 false; independent spatial2× corresponding phase depth/receivers exactly equal. Full actual source frame mean RGB error 1.05–2.07 center vs .025–.124 quarter, but actual ground visual dynamics and frame budget require separate qualification, not blindly reusing orbital history. Hold landed AA. Prerequisite: exact narrowly selected GALE_REGISTERED_USGS and GALE_REGISTERED_VISUAL_CONTEXT_12M opaque source raster path, removing only unused nearest-primary and unrelated globe/atlas/alpha branches; same native clamped linear mip, optional original repeated NASA MARDI near-detail luminance (<28m), source-scale fog, color, depth, receiver, projected shadow and no geometry/map changes. Unrecognized maps/materials/alpha/near filters/fog layers/degenerate triangle fall through. Actual native scene paired at 480 aft/forward/starboard medians old→new 27.59→26.32 /26.03→24.48 /18.08→16.59ms, 760 45.36→39.36 /51.73→45.84 /33.79→28.39ms; repeat 23.49→21.94 /27.45→25.14 /18.89→16.93, 44.23→39.70 /51.68→45.49 /32.93→27.22ms (isolated software drawing, not browser FPS; last repeat overlapped another brief experiment). Actual native exact RGBA/depth/receivers/stats/near detail across stopped, lifted, far context, night and genuine quarter samples, 12,564 actual fast source triangles and 2,415,684 scene fragments, 230 exact fast and 230 guarded randomized real-map cases. Existing HiRISE and ordinary moving path retained. Full exact suite and public game QA required; no claim landed AA is live.

2027-01-01: .223 candidate — rejected two measured optimizations rather than ship churn: actual .222 resident MOLA/CTX horizon blend specialization yielded only marginal/mixed isolated median change (480 aft22.81→22.66, forward24.47→24.45, starboard15.73→15.90; 76037.98→37.34/43.42→43.39/27.96→28.22ms) and unrolled registered clamped filter was consistently slower (e.g. 760 aft38.71→41.42ms). Neither change included. .222 actual landed aft/forward remained32–39ms, but starboard at480 had 24.1–25.8ms and port occasionally25.3ms: investigate only real headroom with an independent landed-history gate, never force the orbital resolver on moving ground. Actual registered measured Gale, MARDI detail, MOLA/CTX, source pad shadow and original source light geometry: starboard480 independent spatial2× phase depth/receiver exact; center missed62 source light pixels→0 true quarter, zero false, RGB contribution error25304.25→0. Actual ground game clock 30×, successive one game-second samples in four-phase cycle versus same-instant four samples mean channel difference0.000766 (max1), sustained three further cycles. Separate ground sampler only explicit authored landed camera, validated terrain, pads100% stopped, no crew/hatch/ramp/flight, normal/caution daylight≥.95, resident horizon/shadow, no reduced motion, no ground contact occluders; exact mesh/source (including secondary MARDI/context) and shadow texture versions, camera/viewport, shadow opacity and small sky/fog/direction drift bounds, new phase gap≤90ms and cycle≤220ms. Initial center remains displayed until full resolved image; never share orbital/optical history. Existing draw entry<25ms, >32ms fallback/5s cooldown, max760×522 guard. No changes to flight, original source meshes, rendering inputs, world clock, geometry, assets, ordinary center or savings. Actual isolated native paired draw+signature+resolve median at480 starboard24.17→27.30ms, port22.35→24.69, 528 starboard23.24→25.25; aft29.69→30.42 in a deliberately controlled native gate fixture (live budget must decide, not forced). Actual public side activation, fast/slow exit, flight and no stale samples required before reporting live.

2027-01-01: .224 candidate — .223 native qualified 1337 tests and public main/bytes deployed, actual first browser test had one recoverable module-fetch failure (no observed HTTP error; original Reload & recover restored unsaved mission/resumed). Actual ground default Balanced starboard480 transient24.9ms, then normal 27ms upshift increased to504/528/576 backing at27–30ms during 5s AA cooldown; port576 ~27–33ms, no four-sample activation. Existing Low test briefly493 draw22.6/517 draw24.2ms but increased to560 at26.5–32.9ms, no four samples. Restored Balanced, exact normal touchdown12.20→0m X0/Z0/HDG0 pads100%, actual orbital Saturn sample4/Sun/boost intact. The >32ms safety cutoff worked; do not claim .223 ground feature live-verified. Coordinate the two existing adaptive policies: only real validated stopped authored landed camera and resident actual daylight/ground shadow source may reserve its *current* already-rendered width after two consecutive measured <25ms frames, one attempt per actual pose/viewport/backing width/quality, 6.5s for cooldown and sample settle. No forced downshift, no different saved quality or source geometry, >32ms immediately releases, failed trial releases at deadline, actual four samples extend while within cap; moving, camera/viewport changes and other scenes return to original compatibility budget. Explicit QA diagnostics for eligibility/retained current backing size, no HUD change. Native exact source/drift and bounded reservation tests plus original orbital/mobile adaptive tests. Full exact suite and actual public activation/exit required.
