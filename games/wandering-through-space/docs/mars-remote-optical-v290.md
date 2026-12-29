# Unqualified source increment: two remote optical regions

Candidate only. Not a release or full Mars surface redesign.
Syrtis (8.5°N 69.5°E) and Elysium east (7.5°N 170°E) each retain
the existing measured MOLA elevation, terrain triangles, collision,
mission position and Surveyor owner. Historical uncontrolled CTX
Beta01 luminance is registered on the existing Mars source sphere,
combined with historical NASA/USGS assigned Viking color. No new
physical topography or ground objects. Exact source/credit/geometry
metadata and all input checksums are in the asset manifest.

Each box covers approximately 15.6km in latitude and longitude at
its reference radius. Native source level11 posting ~10.175m;
compatibility low tier ~20.35m. Texture load occurs only at geographic
entry into the box and is retired when leaving; existing opt-in
online CTX takes precedence. No runtime external request added.
All outside regions retain previous actual mapped source.

Native actual source renderer comparisons at 480×270 show modest
pixel differences, not a meaningful sub-metre surface redesign.
Syrtis 1.68/70/150m camera mean absolute RGB change 0.319/0.403/0.290;
Elysium 1.506/0.355/0.247. Depth and geometry arrays unchanged.
Cold decode + UV demand in two Syrtis fixtures was 77.5–100.6ms;
native full-frame timings varied in opposite directions, no device
FPS or startup speed claim. Raw historical tiles and screenshots
are local QA only, not included in branch.
