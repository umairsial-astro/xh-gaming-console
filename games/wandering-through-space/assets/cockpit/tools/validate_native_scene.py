"""Read-only validation of the editable Blender source.

Run: blender -b -t 2 --python tools/validate_native_scene.py
This opens the source without executing embedded scripts and never saves it.
"""
from pathlib import Path
import argparse, collections, hashlib, json, math, sys
import bpy

PACK = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=PACK / 'reports/native_scene_validation.json')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
source = PACK / 'source/surveyor-cockpit.blend'
before = hashlib.sha256(source.read_bytes()).hexdigest()
metadata = json.loads((PACK / 'controls.json').read_text())
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
bpy.context.scene.frame_set(0)
bpy.context.view_layer.update()
root = bpy.data.objects['MOUNT_SurveyorHull']
objects = [root] + list(root.children_recursive)
counts = dict(collections.Counter(ob.type for ob in objects))
assert not bpy.data.libraries, 'Native file has external library dependencies'
assert bpy.context.scene.unit_settings.system == 'METRIC'
assert abs(bpy.context.scene.unit_settings.scale_length - 1) < 1e-6
assert bpy.context.scene.render.fps == 30
for component in metadata['components']:
    assert component['id'] in bpy.data.objects, component['id']
for ob in objects:
    assert ob.library is None
    if ob.type == 'MESH':
        assert ob.data.library is None and len(ob.data.vertices) and len(ob.data.polygons)
        assert len(ob.data.uv_layers) > 0, ob.name
        assert all(math.isfinite(value) for vertex in ob.data.vertices for value in vertex.co)

anchors = []
for expected in metadata['anchors']:
    ob = bpy.data.objects[expected['name']]
    assert ob.type == 'EMPTY' and ob.get('asset_role') == 'anchor'
    p = ob.matrix_world.translation
    actual = [p.x, p.z, -p.y]
    error = math.sqrt(sum((a-b)**2 for a, b in zip(actual, expected['hull_position_m'])))
    assert error < 3e-5, (ob.name, error)
    anchors.append({'name': ob.name, 'position_error_m': error})

clips = []
for expected in metadata['animations']:
    ob = bpy.data.objects[expected['target']]
    action = bpy.data.actions[expected['name']]
    assert action.library is None and action.use_fake_user
    assert ob.animation_data is not None
    tracks = [track for track in ob.animation_data.nla_tracks if track.name == expected['name']]
    assert len(tracks) == 1 and len(tracks[0].strips) == 1
    assert tracks[0].strips[0].action == action and tracks[0].mute
    curves = [curve for curve in action.fcurves
              if curve.data_path == expected['path'] and curve.array_index == expected['index']]
    assert len(curves) == 1
    keys = curves[0].keyframe_points
    assert len(keys) == len(expected['keyframes'])
    for actual, (seconds, value) in zip(keys, expected['keyframes']):
        assert abs(actual.co.x - seconds * 30) < 2e-5
        assert abs(actual.co.y - value) < 2e-5
        assert actual.interpolation == 'LINEAR'
    assert abs(getattr(ob, expected['path'])[expected['index']] - expected['neutral']) < 2e-5
    clips.append({'name': expected['name'], 'target': ob.name, 'keys': len(keys), 'status': 'PASS'})

images = []
for image in bpy.data.images:
    if image.source in {'VIEWER', 'GENERATED'}:
        continue
    assert image.packed_file is not None, ('Unpacked image', image.name)
    assert image.size[0] > 0 and image.size[1] > 0, image.name
    images.append({'name': image.name, 'dimensions': list(image.size),
                   'packed_bytes': image.packed_file.size,
                   'color_space': image.colorspace_settings.name})
assert len(images) >= 17
assert counts.get('MESH', 0) > 133, 'Native editable parts were unexpectedly export-batched'
after = hashlib.sha256(source.read_bytes()).hexdigest()
assert after == before, 'Native source changed during read-only validation'
report = {'schema_version': 1, 'status': 'PASS', 'file': 'source/surveyor-cockpit.blend',
          'sha256': before, 'blender_version': bpy.app.version_string,
          'method': 'Read-only Blender open; verify local editable mesh data, UVs, packed file images, all component IDs, all 53 neutral anchors, and all 39 separate muted NLA actions against controls.json.',
          'controls_sha256': hashlib.sha256((PACK / 'controls.json').read_bytes()).hexdigest(),
          'source_unchanged': True, 'external_libraries': 0, 'object_counts': counts,
          'components': len(metadata['components']), 'anchors': anchors,
          'clips': clips, 'packed_images': images,
          'scope': 'Native data integrity and authored neutral poses; does not certify game input behavior or simultaneous-control collision handling.'}
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'status': 'PASS', 'sha256': before, 'objects': counts,
                  'components': report['components'], 'anchors': len(anchors),
                  'clips': len(clips), 'packed_images': len(images)}))
