#!/usr/bin/env python3
"""Create the station's CPU/mobile LOD without rewriting the release originals.

Run with Blender 4.3 or later:
  blender --background --factory-startup --python asset-tools/build-station-lod-v168.py

Only XH_Supplied_Hull_White_Metal is decimated. Its exported geometry is spliced
into a copy of the finalized GLB, so every other node, transform, material,
pressure opening and original-logo triangle retains its original data.
Temporary Blender exports are removed automatically; no .blend is saved.
"""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import struct
import sys
import tempfile

import bmesh
import bpy


HULL = 'XH_Supplied_Hull_White_Metal'
GAME = Path(__file__).resolve().parents[1]
COMPONENT_BYTES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
COMPONENTS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT2': 4, 'MAT3': 9, 'MAT4': 16}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_glb(path):
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from('<4sII', raw)
    assert magic == b'glTF' and version == 2 and length == len(raw), 'Invalid GLB header'
    document, binary, offset = None, None, 12
    while offset < len(raw):
        size, kind = struct.unpack_from('<I4s', raw, offset)
        payload = raw[offset + 8:offset + 8 + size]
        assert len(payload) == size
        if kind == b'JSON':
            document = json.loads(payload)
        elif kind == b'BIN\x00':
            binary = payload
        else:
            raise ValueError('Unexpected GLB chunk; refusing to discard it')
        offset += 8 + size
    assert document is not None and binary is not None and offset == len(raw)
    assert len(document['buffers']) == 1 and 'uri' not in document['buffers'][0]
    return document, binary


def write_glb(path, document, binary):
    text = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    text += b' ' * (-len(text) % 4)
    binary += b'\x00' * (-len(binary) % 4)
    data = (struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(binary))
            + struct.pack('<I4s', len(text), b'JSON') + text
            + struct.pack('<I4s', len(binary), b'BIN\x00') + binary)
    path.write_bytes(data)


def hull_mesh_index(document):
    matches = [node for node in document['nodes'] if node.get('name') == HULL]
    assert len(matches) == 1, 'Expected one named exterior hull'
    return matches[0]['mesh']


def triangles(document, mesh=None):
    meshes = document['meshes'] if mesh is None else [document['meshes'][mesh]]
    count = 0
    for item in meshes:
        for primitive in item['primitives']:
            assert primitive.get('mode', 4) == 4, 'Expected triangle geometry'
            accessor = primitive.get('indices', primitive['attributes']['POSITION'])
            count += document['accessors'][accessor]['count'] // 3
    return count


def mesh_bounds(document, mesh):
    accessors = [document['accessors'][p['attributes']['POSITION']]
                 for p in document['meshes'][mesh]['primitives']]
    return ([min(a['min'][i] for a in accessors) for i in range(3)],
            [max(a['max'][i] for a in accessors) for i in range(3)])


def accessor_payload(document, binary, index):
    accessor = document['accessors'][index]
    assert 'sparse' not in accessor, 'Unexpected sparse source accessor'
    view = document['bufferViews'][accessor['bufferView']]
    width = COMPONENT_BYTES[accessor['componentType']] * COMPONENTS[accessor['type']]
    stride = view.get('byteStride', width)
    offset = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    data = b''.join(binary[offset + i * stride:offset + i * stride + width]
                    for i in range(accessor['count']))
    return ({key: value for key, value in accessor.items()
             if key not in ('bufferView', 'byteOffset')}, data)


def references(document):
    """Yield mutable accessor references for the standard glTF geometry model."""
    for mesh in document.get('meshes', []):
        for primitive in mesh['primitives']:
            for key in primitive['attributes']:
                yield primitive['attributes'], key
            if 'indices' in primitive:
                yield primitive, 'indices'
            for target in primitive.get('targets', []):
                for key in target:
                    yield target, key
    for skin in document.get('skins', []):
        if 'inverseBindMatrices' in skin:
            yield skin, 'inverseBindMatrices'
    for animation in document.get('animations', []):
        for sampler in animation['samplers']:
            yield sampler, 'input'
            yield sampler, 'output'


def replace_hull(source, source_binary, lod, lod_binary):
    document = copy.deepcopy(source)
    source_hull, lod_hull = hull_mesh_index(source), hull_mesh_index(lod)
    materials = {material['name']: i for i, material in enumerate(source['materials'])}
    accessor_offset = len(document['accessors'])
    view_offset = len(document['bufferViews'])
    for accessor in lod['accessors']:
        item = copy.deepcopy(accessor)
        assert 'sparse' not in item
        item['bufferView'] += view_offset
        document['accessors'].append(item)
    for view in lod['bufferViews']:
        item = copy.deepcopy(view)
        item['buffer'] = 1
        document['bufferViews'].append(item)
    replacement = copy.deepcopy(lod['meshes'][lod_hull]['primitives'])
    for primitive in replacement:
        assert 'extensions' not in primitive and 'targets' not in primitive
        for key in primitive['attributes']:
            primitive['attributes'][key] += accessor_offset
        if 'indices' in primitive:
            primitive['indices'] += accessor_offset
        if 'material' in primitive:
            name = lod['materials'][primitive['material']]['name']
            primitive['material'] = materials[name]
    document['meshes'][source_hull]['primitives'] = replacement

    # Remove only now-unreferenced hull storage. Every retained accessor keeps
    # its exact original bytes; offsets change solely to pack the smaller file.
    refs = list(references(document))
    used_accessors = sorted({container[key] for container, key in refs})
    accessor_map = {old: new for new, old in enumerate(used_accessors)}
    for container, key in refs:
        container[key] = accessor_map[container[key]]
    document['accessors'] = [document['accessors'][i] for i in used_accessors]
    assert all('sparse' not in a for a in document['accessors'])
    used_views = {a['bufferView'] for a in document['accessors']}
    used_views.update(image['bufferView'] for image in document.get('images', []) if 'bufferView' in image)
    view_map, packed, views = {}, bytearray(), []
    for old in sorted(used_views):
        view = copy.deepcopy(document['bufferViews'][old])
        binary = source_binary if view['buffer'] == 0 else lod_binary
        begin = view.get('byteOffset', 0)
        data = binary[begin:begin + view['byteLength']]
        assert len(data) == view['byteLength']
        packed.extend(b'\x00' * (-len(packed) % 4))
        view['buffer'], view['byteOffset'] = 0, len(packed)
        packed.extend(data)
        view_map[old] = len(views)
        views.append(view)
    for accessor in document['accessors']:
        accessor['bufferView'] = view_map[accessor['bufferView']]
    for image in document.get('images', []):
        if 'bufferView' in image:
            image['bufferView'] = view_map[image['bufferView']]
    document['bufferViews'] = views
    document['buffers'] = [{'byteLength': len(packed)}]
    document['asset'].setdefault('extras', {})['stationLOD'] = {
        'source': 'station-shell.glb', 'decimatedNode': HULL,
        'sourceHullTriangles': triangles(source, source_hull),
        'hullTriangles': triangles(document, source_hull),
        'architectureDataPreserved': True, 'units': 'metres', 'upAxis': 'Y',
        'process': 'Blender collapse decimation of supplied exterior only; immutable source architecture copied byte-for-byte.'
    }
    return document, bytes(packed)


def validate_preservation(source, source_binary, document, binary):
    hull = hull_mesh_index(source)
    assert document['nodes'] == source['nodes'], 'Node/transform mismatch'
    assert document['scenes'] == source['scenes'], 'Scene hierarchy mismatch'
    assert document['materials'] == source['materials'], 'Material/logo appearance mismatch'
    assert len(document['meshes']) == len(source['meshes'])
    preserved = 0
    for index, mesh in enumerate(source['meshes']):
        if index == hull:
            continue
        other = document['meshes'][index]
        assert {k: v for k, v in mesh.items() if k != 'primitives'} == {k: v for k, v in other.items() if k != 'primitives'}
        assert len(mesh['primitives']) == len(other['primitives'])
        for a, b in zip(mesh['primitives'], other['primitives']):
            assert {k: v for k, v in a.items() if k not in ('attributes', 'indices')} == {k: v for k, v in b.items() if k not in ('attributes', 'indices')}
            assert set(a['attributes']) == set(b['attributes'])
            for key in a['attributes']:
                assert accessor_payload(source, source_binary, a['attributes'][key]) == accessor_payload(document, binary, b['attributes'][key]), (mesh.get('name'), key)
            if 'indices' in a:
                assert accessor_payload(source, source_binary, a['indices']) == accessor_payload(document, binary, b['indices'])
        preserved += 1
    old_bounds, new_bounds = mesh_bounds(source, hull), mesh_bounds(document, hull)
    maximum_error = max(abs(a - b) for old, new in zip(old_bounds, new_bounds) for a, b in zip(old, new))
    assert maximum_error < 1e-5, ('Hull bounds changed', maximum_error)
    assert 20000 <= triangles(document, hull) <= 25000, 'Hull LOD outside 20k–25k triangle budget'
    return preserved, maximum_error


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=GAME / 'assets/station-v168/station-shell.glb')
    parser.add_argument('--output', type=Path, default=GAME / 'assets/station-v168/station-shell-low.glb')
    parser.add_argument('--target-triangles', type=int, default=23000)
    arguments = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    args = parser.parse_args(arguments)
    args.source, args.output = args.source.resolve(), args.output.resolve()
    assert args.source != args.output and args.output.name != 'station-shell.glb', 'Original release GLB is immutable'
    assert 20000 <= args.target_triangles <= 25000
    protected = [args.source]
    editable = args.source.with_name('station-editable.blend')
    if editable.exists():
        protected.append(editable)
    original_hashes = {path: digest(path) for path in protected}
    source, source_binary = read_glb(args.source)
    assert set(source.get('extensionsUsed', [])) <= {'KHR_materials_emissive_strength'}, 'Review new extensions before repacking'
    source_hull = hull_mesh_index(source)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    bpy.context.scene.unit_settings.scale_length = 1.0
    bpy.ops.import_scene.gltf(filepath=str(args.source))
    hull = bpy.data.objects.get(HULL)
    assert hull is not None and hull.type == 'MESH'
    original_bounds = ([min(v.co[i] for v in hull.data.vertices) for i in range(3)],
                       [max(v.co[i] for v in hull.data.vertices) for i in range(3)])
    hull.data.calc_loop_triangles()
    source_triangles = len(hull.data.loop_triangles)
    assert source_triangles == triangles(source, source_hull)
    # glTF splits vertices at normal/material seams. Restore coincident hull
    # connectivity before collapse, otherwise isolated thin details can vanish
    # even though their original continuous surface would constrain the error.
    imported_vertices = len(hull.data.vertices)
    topology = bmesh.new()
    topology.from_mesh(hull.data)
    bmesh.ops.remove_doubles(topology, verts=list(topology.verts), dist=1e-6)
    topology.to_mesh(hull.data)
    topology.free()
    hull.data.update()
    welded_vertices = len(hull.data.vertices)
    bpy.ops.object.select_all(action='DESELECT')
    hull.select_set(True)
    bpy.context.view_layer.objects.active = hull
    modifier = hull.modifiers.new('Exterior_CPU_Mobile_LOD', 'DECIMATE')
    modifier.decimate_type = 'COLLAPSE'
    modifier.ratio = args.target_triangles / source_triangles
    modifier.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    hull.data.calc_loop_triangles()
    assert 20000 <= len(hull.data.loop_triangles) <= 25000
    referenced = {index for triangle in hull.data.loop_triangles for index in triangle.vertices}
    reduced_bounds = ([min(hull.data.vertices[j].co[i] for j in referenced) for i in range(3)],
                      [max(hull.data.vertices[j].co[i] for j in referenced) for i in range(3)])
    # Collapse may move extreme hull vertices slightly. Restore the exterior's
    # exact original bounding box without changing its node transform.
    for index in referenced:
        vertex = hull.data.vertices[index]
        for axis in range(3):
            span = reduced_bounds[1][axis] - reduced_bounds[0][axis]
            fraction = (vertex.co[axis] - reduced_bounds[0][axis]) / span
            vertex.co[axis] = original_bounds[0][axis] + fraction * (original_bounds[1][axis] - original_bounds[0][axis])
    hull.data.update()
    with tempfile.TemporaryDirectory(prefix='xh-station-lod-') as directory:
        intermediate = Path(directory) / 'exterior-only.glb'
        bpy.ops.export_scene.gltf(filepath=str(intermediate), export_format='GLB', use_selection=True,
                                  export_yup=True, export_animations=False, export_cameras=False,
                                  export_lights=False, export_extras=True)
        lod, lod_binary = read_glb(intermediate)
        document, binary = replace_hull(source, source_binary, lod, lod_binary)
        preserved, bounds_error = validate_preservation(source, source_binary, document, binary)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        write_glb(args.output, document, binary)
    written, written_binary = read_glb(args.output)
    validate_preservation(source, source_binary, written, written_binary)
    for path, before in original_hashes.items():
        assert digest(path) == before, f'Immutable source unexpectedly changed: {path.name}'
    assert args.output.stat().st_size < args.source.stat().st_size
    print(json.dumps({'output': str(args.output), 'originalHullTriangles': source_triangles,
                      'importedHullVertices': imported_vertices, 'weldedHullVertices': welded_vertices,
                      'lodHullTriangles': triangles(written, source_hull),
                      'originalTotalTriangles': triangles(source), 'lodTotalTriangles': triangles(written),
                      'originalBytes': args.source.stat().st_size, 'lodBytes': args.output.stat().st_size,
                      'unchangedArchitectureMeshes': preserved, 'hullBounds': mesh_bounds(written, source_hull),
                      'maximumBoundsErrorM': bounds_error, 'originalFilesUnchanged': True}, indent=2))


if __name__ == '__main__':
    main()
