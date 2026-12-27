# Astra lower-deck crew services — v199

Original artwork prepared for X HORIZON Wandering Through Space: two fitted independently authored civilian interiors, editable Blender source, original geometry, original faceplate atlas and labels. No external image, original transit/crew mesh or unverified hull model incorporated into these GLBs. The existing station hull, native transit/crew source and separately credited original source materials remain unchanged. Fictional game architecture/props only, not operational aerospace design or real spacecraft hardware.

The exact new room fit was verified against combined low/high original crew deck v104 and transit v110 source meshes and existing v105 collision layout. The genuine original cargo is in the transit section; it is retained unchanged, including existing reserved collision. The new tool rack sits in clear source volume above it, with no duplicate cargo or new material assignment. The galley and equipment inspection report only current existing game carried water/rations/repair packs and suit/helmet conditions, never creating supplies or repairs. Physical doors protect occupied doorways and preserve source access and saved state.

- `astra-crew-services-low.glb`: room-local material batches and selected machined edges, original atlas embedded, actual door groups.
- `astra-crew-services-high.glb`: richer machined edges, same physical layout, original atlas embedded.
- `astra-crew-services.blend`: editable original native art with packed original atlas and separate named parts.
- `crew-surface-atlas-v196.png`: original artwork source, deterministic builder `asset-tools/build-crew-surface-atlas-v196.py`; printed labels authored for game (DejaVu font family rendered into artwork, no font redistribution). Runtime does not fetch source PNG separately.
- `asset-tools/build-crew-services-v199.py`: deterministic original Blender generator. `manifest.json`: source verification and asset checksums, physical anchors and bounds.

Original room source loads only near the actual Crew entry; native hatch stays physically closed until real source is ready and the player explicitly interacts again. The actual new room door jamb seals and separately batched far-wall furniture enable exact software corridor occlusion, never hiding existing source models, room walls, doors, lighting, source cargo or visible furnishings. Existing v198 source cargo material restoration is separately sourced and not part of these assets.

Revision 200: physically offset original new front partition returns to join the existing Hatch 2 side pocket and keep the complete old native doorway aperture. Tool-store door shifted .08 m aft within verified clear original cargo aisle, maintaining actual door gap, source cargo and all native source hull/deck geometry. No old source model or user save changed.
