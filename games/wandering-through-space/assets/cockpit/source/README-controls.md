# Surveyor original cockpit component source

`controls.py` is an original, procedural Blender 4.3 component builder created for X HORIZON. It does not load external meshes, reference artwork, fonts, motion capture, telemetry or game code. Every component is editable mesh geometry, transforms and named empties. It creates no animation handlers and changes no game input bindings.

## Coordinates and materials

Local metres, Blender Z up, X right, **+Y forward**. Standard glTF export produces Three.js X right / Y up / -Z forward. Components are independent modules rooted at their mounting point, with physically located moving pivots. Parent the returned root and set its local transform to place a component.

Material dictionary keys: `shell_white`, `panel_dark`, `metal`, `rubber`, `fabric`, `glass`, `emissive_white`, `emissive_amber`, `emissive_cyan`. Omitting a key creates a simple Principled review fallback. Production can supply the pack's original texture-backed material dictionary.

```python
from controls import create_seat, create_toggle, create_joystick

seat = create_seat('SEAT_PILOT', materials, lod=0,
                   cushion_top=.352, eye_height=1.22)
seat['root'].location = (.65, 3.10, .06)

switch = create_toggle('CTRL_POWER_A', materials, lod=0)
switch['root'].parent = panel_root
switch['root'].location = (.1, .03, 0)

stick = create_joystick('CTRL_PILOT_RIGHT', materials, lod=0)
```

The `.06 m` example floor offset and `.352 m` seat cushion give an absolute `.412 m` cushion top, while `eye_height=1.22` gives an absolute eye reference of `1.28 m`. These anchors are authored references, not an anthropometric certification.

## API

Every builder accepts `(name, materials, lod=0)` and returns:

- `root`: the module root empty.
- `pivots`: dictionary of actual moving parent objects.
- `anchors`: dictionary of named interaction/seat contact empties.
- `clips`: list of animation descriptions. Each includes a unique clip name, target object name, Blender property path, array index, `[seconds, value]` keys, neutral value and interpolation. Rotation values are radians; position values are metres.

Builders: `create_seat`, `create_toggle`, `create_knob`, `create_button`, `create_guard`, `create_joystick`, `create_throttle`, `create_pedal`. `build_component(kind, name, materials, lod=0, **kwargs)` is equivalent.

`create_seat` additionally accepts `cushion_top=.412` and `eye_height=1.28`. Seat-local origin is the floor below the cushion center. Seat shell, upholstered pads, headrest, rails, harness, and mechanical arms are separate editable pieces. The seat provides independent slide, recline and left/right arm-fold clip specifications.

## Animation construction

Builders deliberately leave action creation to the master exporter, so independently moving controls can become separately named glTF animation clips. Before keying, set the chosen pivot's indexed property to the clip's neutral value; insert the specified keys at the scene frame rate; export only the matching action/track as that named clip. Restore neutral values on all pivots after authoring. No controller binding, input listener or functional ship-state change is included.

Toggle, guard and throttle clips describe one-direction travel and can be reversed. Button, pedal and trigger clips are complete press-and-release cycles. Knob and grip-axis clips describe their independent authored ranges.

## LOD and export

Use LOD 0/1/2 for full, reduced and distant meshes. Every LOD preserves stable root/pivot/anchor names and clip definitions. LODs reduce bevel segments, round-part segments and small cosmetic details. Native geometry remains unmerged for editability. An export-only copy can join fixed meshes per parent and material; never merge across a moving pivot or delete anchor empties.

The authoring-component checks are recorded in `../reports/component_validation.json` for all eight types and three LODs. Those records describe source component geometry and unquantized template action definitions. Final export timing and values are recorded in `../controls.json` and `../reports/export_validation.json`.

From the pack directory, `python3 tools/validate_exported_pack.py .` verifies all delivered GLBs, while `python3 tools/validate_animation_sweeps.py . --output reports/animation_sweeps.json` verifies actual mesh motion through every exported keyframe. `blender -b -t 2 --python tools/validate_guard_clearance.py` checks toggle/guard intersections at all three component LODs. These tools only write validation reports.

## Credits and scope

Component geometry and motion specifications: original work generated for X HORIZON's Surveyor cockpit pack. Modelling software: Blender 4.3.2. There are no third-party mesh, sound, image, font or animation files in this module. Seat dimensions and control motions are fictional game-art choices constrained by the measured available hull envelope; they do not claim aerospace flightworthiness or measured human-factors certification.
