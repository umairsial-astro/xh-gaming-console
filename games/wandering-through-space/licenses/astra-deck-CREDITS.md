# Astra carrier deck — source attribution and scope

This package converts independently authored added deck, connected cabin, corridor and cockpit architecture from owner-provided astra-assets(1).zip. Only the functional added deck is included.

Original third-party models (owner-provided sources):
- Spaceship Corridor by the_table — https://sketchfab.com/3d-models/spaceship-corridor-1cdd1db557b8428892af4773bdada913 — CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
- Spaceship Cockpit + Seat by sparshgupta — https://sketchfab.com/3d-models/spaceship-cockpit-seat-8fe765ad88bf4da4a32e3656dfbe9133 — CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

Modifications: original corridor/seat meshes were already scaled, placed, reduced and textures packed in the provided Blender files. This conversion retains those independently licensed geometry and material images, preserves supplied LODs, converts coordinates to Three Y-up, quantizes vertex positions, normals and UVs, separates animated door geometry, and adds a game capsule collision interface derived from the supplied layout.

Excluded: all WideFoot USS Enterprise XCV-330 hull mesh/material/texture nodes and keel mounts attaching the deck to that hull. The source archive states underlying Star Trek franchise rights have not been cleared. No original or derivative franchise hull is included. Old JazOone Surveyor display mesh also excluded; use separate leveled, source-credited runtime model instead.

No real spaceflight, docking or pressure boundary engineering is implemented.

## Additional original shell and side garage (v105)
New original segmented carrier shell, attached side garage, sliding hatch and corresponding dock aperture were authored specifically for X HORIZON using original Blender geometry and materials. No WideFoot Star Trek hull geometry, textures, silhouette or derivative was used. Door aperture modification preserves independently authored deck geometry outside the actual cut. Source-model hovercar and leveled Surveyor are separately loaded under their own applicable licenses. Garage is fictional visual game architecture, no aerospace engineering.

## Connected gameplay aperture correction (v110)
The supplied corridor's solid original mesh endcap at x=7.152 m was clipped only inside the exact control-room opening (1.8 × 2.4 m) in both source LODs. Original geometry outside the cut and original UVs/normal vectors are preserved. 25 horizontal ray checks per LOD sample a 5 × 5 clear opening grid. The previous downward floor checks alone did not establish actual through-door visibility.
