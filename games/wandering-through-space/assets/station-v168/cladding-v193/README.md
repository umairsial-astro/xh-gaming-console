# Original X HORIZON station cladding · v193

Two original fictional exterior atlases for the independently authored v168
pressure enclosure and raised crew hall, not the user's supplied ship model.

- `pressure-module-cladding.png` — existing `XH_Crew_Pressure_Module`
- `crew-hall-cladding.png` — existing `XH_Raised_Crew_Hall`

The artwork aligns to the source enclosure's existing UV0 islands and the
existing roof seam/radiator positions, preserves the actual black X HORIZON
logo geometry, native rail lights, hull, doors, interiors and collisions.
The restrained silver-gray panels, inset cladding labels and yellow artwork
are decorative fictional design only, not real pressure-vessel engineering,
operable hatches, NASA imagery, technical guidance or safety certification.

Each 1024×1024 lossless atlas is original artwork. The exact source low/high
architecture geometry is unchanged. The renderer loads the maps only for an
actual exterior/nearby view and shares them across concurrent source owners.
The original source material remains if the optional artwork is unavailable;
there is no substitute hull or asset replacement.

Rebuild from the existing published source `station-shell-low.glb` with
Python, Pillow and NumPy:

```
python asset-tools/build-station-cladding-v193.py assets/station-v168/station-shell-low.glb assets/station-v168/cladding-v193
```

`manifest.json` records the measured original planar UV fits, node geometry
fingerprints, texture dimensions, byte sizes and SHA-256. No raw third-party
FBX or new derivative model mesh is included in this artwork pack. The
existing v168 station provenance and third-party source-rights limitations
remain unchanged.
