# X HORIZON station · v168

The exterior uses the user's `star-wars-millennium-falcon-space-ship.zip` / `source/Start Wars.fbx`. Its supplied silhouette and detail are retained, with welded vertices, recalculated normals and a browser mesh reduction. Native dock, garage, forward glazing and lower-deck passages are cut clear. A stepped pressure enclosure covers the existing crew rooms and bridge lift.

The neutral finish follows the user's two reference images: pearl white metal, brushed silver, charcoal flooring, white lights and black branding. The circular Cyber Hover service ring, wall frames, ceiling service ribs, strip lights and roof heat exchangers are original additions. The game retains its existing physical doors, movement controls, collisions and connected interior route.

`x-horizon-original.webp` is the user's original `Logo.webp`, copied without changing its pixels. Its light foreground is traced into the black mesh inlay named `XH_Exterior_Original_Logo`, preserving the actual X HORIZON mark.

| File | Purpose |
| --- | --- |
| `station-shell.glb` | Exterior, pressure housing and exact black logo mesh |
| `station-shell-low.glb` | Lighter CPU/mobile exterior with unchanged housing/logo geometry |
| `station-interior-detail.glb` | Garage service ring, wall panels, lights and corridor ribs |
| `station-editable.blend` | Editable exterior and interior additions |
| `manifest.json` | Provenance, palette and geometry checks |
| `x-horizon-original.webp` | Unmodified source branding |

## Rebuild

From the game directory, with Blender 4.3.2 and the extracted uploaded FBX:

```sh
blender -b --threads 2 --python asset-tools/build-station-v168.py -- /path/to/uploaded-hull.fbx assets/station-v168
blender -b --threads 2 --python asset-tools/refine-station-housing-v168.py -- assets/station-v168
blender -b --threads 2 --python asset-tools/add-station-logo-v168.py -- assets/station-v168
blender -b --threads 2 --python asset-tools/build-station-lod-v168.py
```

The original logo must be present before the third command. Blender backup files are not runtime assets and are not included in the release.

## Source rights and scope

The uploaded ship archive did not include a license or author credit. Its filename and recognizable supplied geometry are retained in the provenance; this pack does not assert that the ship is original X HORIZON artwork, NASA material or public domain. The logo is user-provided branding. Existing independently credited interior and vehicle sources keep their original credits elsewhere in the game.

The station is fictional game architecture, not a physically validated pressure vessel or operational spacecraft design. One shared navigation pose drives the computer, manual flight and exterior sky. Warp is an explicitly fictional time/travel control.

## Geometry validation

`tests/station-hull-v168.test.mjs` loads the exported hull and native rooms. It checks 105 compartments at 945 roof sample points, the bridge-lift roof and the native garage walking doorway. The minimum sampled roof clearance is 0.289 m. This is a sampled enclosure check, not a complete solid-body intersection proof. Browser rendering and frame-rate checks are separate.
