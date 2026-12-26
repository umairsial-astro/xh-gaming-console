# Credits and reuse

## Original geometry

| Asset | Original credit | Official source |
| --- | --- | --- |
| InSight | NASA/Brian E. Kumanchik | [InSight Cruise Lander](https://science.nasa.gov/3d-resources/insight-cruise-lander/) — arm-deployed landed configuration |
| Viking, shared by both exhibit entries | NASA/Michael D. Carbajal | [Viking Lander](https://science.nasa.gov/3d-resources/viking-lander/) |

Official originals are retained unchanged in the source directories. Exact source URLs, dates, contributor credits and physical/reference data are in `metadata/sources.json`; file digests and measured export statistics are in each asset's metadata and `SHA256SUMS.txt`.

## Adaptations for this package

Metre calibration, origin normalization, static GLB conversion, LOD simplification, material consolidation, conservative collision boxes, source-based metadata, documentation, and new studio renders were prepared for X HORIZON. These adaptations were not reviewed or certified by NASA. Collision boxes and preview floors are package utilities, not historical spacecraft or Martian terrain.

Viking original diffuse colors/roughness were preserved while invalid source specular extension values were replaced with standard core-PBR dielectric specular. InSight retains the original texture images and material distinctions, including the unlit foil material. Baked shading is not relabeled as measured physically based data.

## Usage terms

The [NASA 3D Resources hub](https://science.nasa.gov/3d-resources/) makes the assets available for reuse under the linked [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Credit NASA and the named contributors. Preserve applicable original notices, and do not imply NASA/JPL/Caltech endorsement. Separately identified third-party material is not automatically covered by general NASA permissions. NASA identifiers are not granted as independent product branding. This package does not invent a blanket CC0 or Creative Commons licence over NASA's originals.

Scientific metadata is attributed through its source register. No copyrighted research figures or paper copies are included. Pathfinder/Sojourner have no geometry in this package because no qualifying official source was located in the checked catalogs; see `metadata/SOURCE_SEARCH.md`.

Checked 26 December 2026. NASA repository links are provenance only; no GitHub push was made.
