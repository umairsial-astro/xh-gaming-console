# ASTRA runtime integration registry (26 December 2026)

## Verified remote branches
Authorized repository: umairsial-astro/xh-gaming-console. Actual remote branch searches returned only astra-atmosphere and astra-audio. Earlier astra-assets, astra-geology, astra-animations, astra-machinery and astra-cockpit are not currently published branches; local supplied assets exist and must not be confused with missing remote branches.

- **Audio** commit 4374659afabb823575ce3658e18232f1f85473c6. Main 26/26 exact branch files already present (same Git blob SHAs). Runtime modules astra-audio-pack-v120 and surface-audio-astra-v120 use the 16 original non-musical OGGs. Sound is contextual, not calibrated mission audio. Exterior vacuum sound disabled; no music.
- **Atmosphere** commit 480bd5a1b771ae1317c66bb3d0fbecafacdc064d. Before this registry, main 17/113 exact source files, no differing files. The 96 missing existing blob references include 84 images (60 sky/stars, 12 cloud density, 10 LUTs, 2 particle masks), 12 source/provenance/preview/validation/tool files. Entire original 97-texture pack = 1,651,990 declared image bytes. All source, checksums and reproducibility retained; build/validation scripts do not run at game startup. Branch manifests match pinned commits. Sky art is an authored approximation; no NASA/ESA photos in this pack.
- Options / Object Library opens the atmosphere reference only on explicit action, loads one world/tier/context plus suitable maps, cancels old requests and releases bitmaps. Preview is not playable terrain, measured radiance, real weather or navigation. Airless Moon/Mercury allow only contact-ballistic dust. Gas giants have no walkable ground here. Venus/Titan low observer stars occluded; maps synthetic.

## Existing supplied and credited runtime groups
| Group | Existing active usage |
| --- | --- |
| Authored rig movement | Antropik 71-joint CC BY 4.0 credited source; antropik-motion-v113 + assets/astronaut-animations/astra-motion-clips-v113, FPP/TPP and pickup. |
| Carrier and hovercar | astra-original-carrier-v116, native carrier state/art, assets/carrier and models. Original replacement hull and supplied/credited corridor, cockpit/hovercar; franchise hull excluded due unresolved underlying rights. |
| Habitat and equipment | astra-hab-native-material-v117, astra-equipment-material-v117; assets/habitat and equipment. Native models and selected LOD/PBR; MDRS original scan plus walkable extension. |
| Machinery | astra-machines-v113, machine-state-v113; assets/machinery; original finite game-only station interaction. |
| Geology | astra-geology-art-v117, astra-geology-detail-v118; assets/geology; original analog rock model art, not registered in-situ measurements. |
| Known planet data | astra-planets-v104, mars-globe-optical-v123, local Mars terrain source modules; assets/planets, mars-globe, mars-orbit, terrain. Actual NASA/USGS source maps and data resolution metadata, distinct from fictional gameplay. |
| Mars atmospheric scene | astra-mars-sky-v119/weather modules, selected source panorama + dust. Other world art is available as reference preview, not all playable. |

Raw editable scenes, USDZ archives, source WAV takes, backups, unverified rights assets and unnecessary obsolete versions are not linked merely to claim completeness. Compact credited derivatives are used. This is a verified repository audit, not itself a deployment or perceptual hardware QA claim.
