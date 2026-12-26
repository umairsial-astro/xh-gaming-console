# Mars orbit v123 genuine optical detail

Copy only four actual files:
- src/mars-orbit-detail-v123.mjs
- src/mars-globe-optical-v123.mjs
- src/manual-space-art-v123.mjs (based on existing v120; replace old import in active manual class)
- src/software-raster-orbit-v123.mjs (based on root's software-raster-opt-v120; change only active raster import in render-stage-opt-v120 or equivalent)
- assets/mars-orbit/Gale-orbit-atlas-{high,low}.webp
- assets/mars-orbit/{manifest.json,close-manifest.json,orbit-atlas-manifest.json}
Other intermediate source imagery not required at runtime; exact remote URLs and checksums preserved in source manifests. No gameplay changes. Source level5 45° width ~1.3km/pix, level7 center 11.25° width ~325m native, packed high center 1536px ~433m/pix; level5 outer compressed atlas bands, smooth 1.40625° source seam and outer 5.625° crossfade to existing global. No new geometry, fake terrain or shell. Shared MOLA globe remains exactly original physical scale/vertices. Optical processed map includes photographed illumination, not realtime terrain relief/true color.
GPU blends on same stock material. CPU raster existing path modified ONLY for flagged Mars atlas/global textures: exact geographic per-fragment piecewise mapping and bilinear sampling. All other texture paths unchanged. Runtime high atlas 795KB, low 230KB. CPU high atlas decoded up to 2048 (16MB RGBA); mips retained except region sampling uses full high; can optimize later.

Validation: node qa/render-atlas.mjs actual current source geometry + CPU code, physical 120km nadir, 960x540, 518409 fragments each, 455820 pixel differences, positions byte-for-byte identical. Visually compare qa/base-atlas.png vs qa/detail-atlas.png. Shader patch inspected and uniform verified, no browser/GPU live claim. Original source map images are level 5/7 NASA Trek MDIM2.1 official, 128 actual tile URLs/checksums. Do not include raw QA or symlink files in deployment.
