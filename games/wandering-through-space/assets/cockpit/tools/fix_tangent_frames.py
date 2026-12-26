"""Repair glTF tangent frames without changing geometry, UVs, images or animation.

Blender/MikkTSpace can emit a fallback tangent parallel to a custom normal on
collapsed UV triangles. Gram-Schmidt projects it into the normal's tangent
plane, then normalizes it. If that projection has zero length, choose a stable
axis least aligned with the normal. The UV map is intentionally unchanged.

Only the first three float32 components of TANGENT accessors may change.
Handedness W and every other byte must remain identical. Pure Python stdlib.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import struct


def _parse(raw):
    if len(raw) < 20:
        raise ValueError('Truncated GLB')
    magic, version, length = struct.unpack_from('<4sII', raw)
    if magic != b'glTF' or version != 2 or length != len(raw):
        raise ValueError('Expected a complete glTF 2.0 GLB')
    pos = 12
    document = None
    binary_offset = None
    binary_length = None
    while pos < len(raw):
        size, kind = struct.unpack_from('<II', raw, pos)
        pos += 8
        if size % 4 or pos + size > len(raw):
            raise ValueError('Invalid GLB chunk')
        if kind == 0x4E4F534A:
            document = json.loads(raw[pos:pos+size])
        elif kind == 0x004E4942:
            binary_offset, binary_length = pos, size
        pos += size
    if document is None or binary_offset is None:
        raise ValueError('GLB JSON and BIN chunks are required')
    if len(document.get('buffers', [])) != 1 or document['buffers'][0].get('uri'):
        raise ValueError('Only one embedded GLB buffer is supported')
    return document, binary_offset, binary_length


def _accessor(document, idx, binary_offset, binary_length, kind):
    accessor = document['accessors'][idx]
    if accessor.get('sparse') or accessor['componentType'] != 5126 or accessor['type'] != kind:
        raise ValueError(f'Accessor {idx} must be a dense float32 {kind}')
    view = document['bufferViews'][accessor['bufferView']]
    count = accessor['count']
    width = 12 if kind == 'VEC3' else 16
    stride = view.get('byteStride', width)
    relative = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    if view.get('buffer', 0) != 0 or count < 1 or stride < width:
        raise ValueError('Invalid accessor buffer/count/stride')
    if accessor.get('byteOffset', 0) + (count-1)*stride + width > view['byteLength']:
        raise ValueError('Accessor overruns its buffer view')
    if relative + (count-1)*stride + width > binary_length:
        raise ValueError('Accessor overruns the GLB buffer')
    return count, binary_offset + relative, stride


def _normal(v):
    length = math.sqrt(sum(x*x for x in v))
    if not math.isfinite(length) or length < 1e-12:
        raise ValueError('Invalid zero/non-finite normal or tangent')
    return tuple(x/length for x in v), length


def repair_glb(path, tolerance=1e-6, dry_run=False):
    """Return a byte-level audit. Repeating this repair is idempotent."""
    path = Path(path)
    original = path.read_bytes()
    document, binary_offset, binary_length = _parse(original)
    revised = bytearray(original)
    pairs = {}
    for mesh in document.get('meshes', []):
        for primitive in mesh['primitives']:
            attributes = primitive['attributes']
            if 'TANGENT' not in attributes:
                continue
            if 'NORMAL' not in attributes:
                raise ValueError('A tangent primitive has no normal attribute')
            tangent_idx, normal_idx = attributes['TANGENT'], attributes['NORMAL']
            if tangent_idx in pairs and pairs[tangent_idx] != normal_idx:
                raise ValueError('Tangent accessor shared with different normal accessors')
            pairs[tangent_idx] = normal_idx

    changed_vertices = 0
    fallback_vertices = 0
    checked_vertices = 0
    severe_vertices = 0
    maximum_before = 0.
    maximum_after = 0.
    tangent_ranges = []
    for tangent_idx, normal_idx in sorted(pairs.items()):
        tc, to, ts = _accessor(document, tangent_idx, binary_offset, binary_length, 'VEC4')
        nc, no, ns = _accessor(document, normal_idx, binary_offset, binary_length, 'VEC3')
        if tc != nc:
            raise ValueError('Normal and tangent vertex counts differ')
        for i in range(tc):
            checked_vertices += 1
            n, _ = _normal(struct.unpack_from('<fff', original, no+i*ns))
            t = struct.unpack_from('<fff', original, to+i*ts)
            unit_t, t_length = _normal(t)
            dot = sum(n[j]*unit_t[j] for j in range(3))
            maximum_before = max(maximum_before, abs(dot))
            if abs(dot) > 2e-4:
                severe_vertices += 1
            offset = to+i*ts
            tangent_ranges.append((offset, offset+12))
            if abs(dot) > tolerance or abs(t_length-1) > tolerance:
                projected = tuple(unit_t[j]-n[j]*dot for j in range(3))
                length = math.sqrt(sum(x*x for x in projected))
                if length < 1e-8:
                    fallback_vertices += 1
                    axis = min(range(3), key=lambda j: abs(n[j]))
                    basis = tuple(1. if j == axis else 0. for j in range(3))
                    projected = tuple(basis[j]-n[j]*n[axis] for j in range(3))
                repaired, _ = _normal(projected)
                struct.pack_into('<fff', revised, offset, *repaired)
                changed_vertices += 1
            actual, _ = _normal(struct.unpack_from('<fff', revised, offset))
            maximum_after = max(maximum_after, abs(sum(n[j]*actual[j] for j in range(3))))

    # This invariant covers the whole JSON, indices, positions, UVs, normals,
    # texture bytes, transforms, animation buffers and each tangent W byte.
    masked_before = bytearray(original)
    masked_after = bytearray(revised)
    for start, end in tangent_ranges:
        masked_before[start:end] = b'\0' * (end-start)
        masked_after[start:end] = b'\0' * (end-start)
    invariant_before = hashlib.sha256(masked_before).hexdigest()
    invariant_after = hashlib.sha256(masked_after).hexdigest()
    if invariant_before != invariant_after:
        raise AssertionError('Repair changed bytes outside tangent XYZ')
    if maximum_after > max(tolerance*1.2, 1e-7):
        raise AssertionError('Tangent orthogonality repair did not converge')
    before_sha = hashlib.sha256(original).hexdigest()
    after_sha = hashlib.sha256(revised).hexdigest()
    if not dry_run and before_sha != after_sha:
        path.write_bytes(revised)
    return {
        'file': path.name, 'bytes': len(original),
        'sha256_before': before_sha, 'sha256_after': after_sha,
        'invariant_sha256_excluding_tangent_xyz': invariant_before,
        'all_non_tangent_xyz_bytes_unchanged': True,
        'checked_tangent_vertices': checked_vertices,
        'corrected_tangent_vertices': changed_vertices,
        'severe_nonorthogonal_vertices_before': severe_vertices,
        'least_aligned_axis_fallback_vertices': fallback_vertices,
        'max_abs_normal_dot_tangent_before': maximum_before,
        'max_abs_normal_dot_tangent_after': maximum_after,
        'tolerance': tolerance, 'dry_run': dry_run,
        'uv_mapping_changed': False,
        'scope': 'Tangent XYZ frame repair only. Constant-texel faces with collapsed UVs retain their original UV mapping; all geometry, normal data, handedness, textures and animation bytes are unchanged.',
        'status': 'PASS'
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', nargs='+', type=Path)
    parser.add_argument('--report', type=Path)
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    reports = [repair_glb(path, dry_run=args.dry_run) for path in args.files]
    if args.report:
        args.report.write_text(json.dumps(reports, indent=2)+'\n')
    print(json.dumps(reports, indent=2))
