# Official source search record

Search date: 2026-12-26. Scope: reusable original official NASA 3D spacecraft
assets for stationary historical Mars exhibits. This record describes the
sources checked; it does not claim that no additional source exists anywhere.

## Included source families

### InSight

- Requested official page: <https://science.nasa.gov/3d-resources/insight-cruise-lander/>
- This NASA resource supplies an arm-deployed visualization variant. The exact
  downloadable file used, its hash, attribution, scale calibration and any
  conversion changes are recorded in the InSight asset metadata.
- The supplied illustration geometry is used as a static exhibit. It must not be
  interpreted as a surveyed model of the lander's final dust coverage, final arm
  pose, exact local slope or the final locations of deployed surface instruments.

### Viking 1 and Viking 2

- Official model page: <https://science.nasa.gov/3d-resources/viking-lander/>
- Original GLB: <https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/viking-lander/Viking%20Lander.glb>
- Source credit on the official page: **NASA/Michael D. Carbajal**.
- NASA repository records 1,849,384 bytes for the original GLB.
- Official repository directory: <https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Viking%20Lander>
- NASA's page describes the two Viking spacecraft as identical. A common
  spacecraft model can therefore serve two exhibit instances with different
  mission identifiers and landing coordinates. It does not establish separate
  mission-specific surface condition, antenna pose, azimuth or damage geometry.
- A separate printable resource exists at
  <https://science.nasa.gov/3d-resources/viking-lander-2/>. The `-2` URL suffix is
  a resource-page identifier, **not evidence that the printable model represents
  a distinct Viking 2 configuration**. The original GLB is the selected source.

## Excluded geometry: Mars Pathfinder and Sojourner

**An authentic reusable official NASA 3D model of Mars Pathfinder or Sojourner
was not located in the sources checked. No fabricated or third-party substitute
geometry has been created for this pack.**

Checks performed:

1. Targeted searches of NASA's 3D Resources catalog and NASA/JPL pages for
   Pathfinder, Sojourner, GLB, OBJ, 3DS, VRML and downloadable 3D models.
2. The full recursive file tree of NASA's official `NASA-3D-Resources`
   repository, retrieved from
   <https://api.github.com/repos/nasa/NASA-3D-Resources/git/trees/master?recursive=1>.
   That response contained 1,583 entries with `truncated: false`. It contained
   the Viking lander assets but no Sojourner entry and no Mars Pathfinder entry.
   The name “Pathfinder” matched only the unrelated CALIPSO satellite.
3. NASA's Eyes for Museums resource page at
   <https://science.nasa.gov/eyes/museums/>. Its “digital spacecraft models” link
   led to the NASA Solar System resource catalog; no additional qualifying
   Pathfinder/Sojourner download was located.
4. Official mission and image resources listed below. Stereo images and
   photographs were not mislabeled as editable polygon models.

Relevant official references, **not included meshes**:

- Mission: <https://science.nasa.gov/mission/mars-pathfinder/>
- NASA/JPL surface photo showing the rover, lander petal and airbags:
  <https://science.nasa.gov/resource/pathfinders-rover-airbags-martian-terrain/>
- Stereo anaglyph of Sojourner:
  <https://science.nasa.gov/resource/sojourner-near-barnacle-bill-3-d/>
- Research terrain reconstruction description and overhead image:
  <https://science.nasa.gov/resource/overhead-view-of-area-surrounding-pathfinder/>
  This describes an original VR reconstruction but the inspected resource did
  not provide reusable downloadable lander/rover geometry.

The omission is intentional. Historical location records may still identify
Pathfinder's landing site, but they do not authorize displaying a placeholder
as an authentic NASA spacecraft model. Sojourner travelled away from the lander;
its position must not automatically be treated as the lander's touchdown point.

## Reuse and attribution sources

- NASA 3D Resources: <https://science.nasa.gov/3d-resources/> — the hub describes
  these assets as free to download and use.
- NASA repository README: <https://github.com/nasa/NASA-3D-Resources> — describes
  the collection as free and without copyright and links to NASA usage guidance.
- NASA images/media guidance:
  <https://www.nasa.gov/nasa-brand-center/images-and-media/>

Keep the original source credits and per-asset source URLs with redistributed
derivatives. NASA identifiers remain subject to NASA's usage guidance; this
conversion pack is not presented as NASA-endorsed. Conversion, optimization,
collision proxies and preview staging are derivative preparation work; they
are not additional NASA mission data or engineering certification.

No GitHub push or publication is part of this deliverable.
