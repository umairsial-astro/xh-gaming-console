"""Reconcile final assets, material data and existing fit evidence.

Run: python3 tools/validate_final_reports.py
No geometry is changed. This rechecks current hashes and fit-input signatures;
it does not repeat the millions of source-hull surface samples.
"""
from pathlib import Path
import argparse, hashlib, json, math
import numpy as np
from PIL import Image
from geometry_signature import signature
from validate_exported_pack import load
from measure_source import locate_repo


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--pack', type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument('--repo')
    args = parser.parse_args()
    pack = args.pack.resolve()
    repo = locate_repo(args.repo)
    reports = pack / 'reports'
    source_checks = []
    for report_name, key in [('source-provenance.json', 'sources'),
                             ('measurement-report.json', 'source_files'),
                             ('helmet-clearance-reference.json', 'source_files')]:
        data = json.loads((reports / report_name).read_text())
        for row in data[key]:
            actual = digest(repo / row['path'])
            assert actual == row['sha256'], ('Source changed', report_name, row['path'])
            source_checks.append({'report': report_name, 'path': row['path'],
                                  'sha256': actual, 'status': 'PASS'})

    geometry_proof = json.loads((reports / 'fit-geometry-equivalence.json').read_text())
    light_proof = json.loads((reports / 'fit-light-equivalence.json').read_text())
    fit_checks = []
    for lod in range(3):
        path = pack / 'models' / f'surveyor-cockpit-lod{lod}.glb'
        current = signature(path)
        prior_fit = json.loads((reports / f'fit-lod{lod}.json').read_text())['results'][0]
        prior_geometry = geometry_proof['results'][lod]
        prior_light = light_proof['results'][lod]
        assert current['file_sha256'] == prior_fit['file_sha256']
        assert current['file_sha256'] == prior_geometry['final_file_sha256'] == prior_light['final_file_sha256']
        assert current['fit_input_sha256'] == prior_geometry['fit_input_sha256'] == prior_light['final_all_nodes_signature']
        for field in ['mesh_world_transforms_sha256', 'positions_topology_sha256', 'animations_sha256']:
            assert current[field] == prior_light[field], (path.name, field)
        _, binary, _ = load(path)
        assert hashlib.sha256(binary).hexdigest() == prior_light['raw_bin_sha256']
        assert prior_fit['status'] == prior_geometry['status'] == prior_light['status'] == 'PASS'
        assert prior_fit['outside_envelope_samples'] == prior_fit['missing_ray_samples'] == 0
        fit_checks.append({'file': path.relative_to(pack).as_posix(),
                           'sha256': current['file_sha256'],
                           'fit_input_sha256': current['fit_input_sha256'],
                           'retained_surface_samples': prior_fit['sample_count'],
                           'minimum_sampled_directional_gap_m': prior_fit['minimum_signed_axis_gap_m'],
                           'status': 'PASS'})

    texture_report = json.loads((reports / 'texture_validation.json').read_text())
    texture_checks = []
    assert set(texture_report['files']) == {p.name for p in (pack / 'textures').glob('*.png')}
    for name, row in texture_report['files'].items():
        path = pack / 'textures' / name
        image = Image.open(path)
        image.load()
        assert digest(path) == row['sha256']
        assert list(image.size) == row['dimensions'] and image.mode == row['mode']
        assert path.stat().st_size == row['size_bytes']
        if name not in ['display_atlas.png', 'labels_atlas.png']:
            pixels = np.asarray(image)
            assert np.array_equal(pixels[:, 0], pixels[:, -1])
            assert np.array_equal(pixels[0], pixels[-1])
        texture_checks.append({'file': 'textures/' + name, 'sha256': row['sha256'], 'status': 'PASS'})

    material_files = []
    for path in sorted((pack / 'models').glob('*.glb')) + sorted((pack / 'modules').glob('*.glb')):
        gltf, _, sha = load(path)
        textures = gltf.get('textures', [])
        images = gltf.get('images', [])
        for texture in textures:
            assert 0 <= texture['source'] < len(images)
        materials = []
        for material in gltf.get('materials', []):
            pbr = material.get('pbrMetallicRoughness', {})
            for field in ['metallicFactor', 'roughnessFactor']:
                value = pbr.get(field, 1)
                assert math.isfinite(value) and 0 <= value <= 1
            assert all(math.isfinite(v) and 0 <= v <= 1 for v in pbr.get('baseColorFactor', [1, 1, 1, 1]))
            for owner, fields in [(pbr, ['baseColorTexture', 'metallicRoughnessTexture']),
                                   (material, ['normalTexture', 'occlusionTexture', 'emissiveTexture'])]:
                for field in fields:
                    if field in owner:
                        assert 0 <= owner[field]['index'] < len(textures)
            materials.append({'name': material.get('name'),
                              'alpha_mode': material.get('alphaMode', 'OPAQUE'),
                              'extensions': material.get('extensions', {}),
                              'has_metallic_roughness_texture': 'metallicRoughnessTexture' in pbr,
                              'has_normal_map': 'normalTexture' in material})
        assert all('uri' not in image and 'bufferView' in image for image in images)
        material_files.append({'file': path.relative_to(pack).as_posix(), 'sha256': sha,
                               'generator': gltf['asset'].get('generator'),
                               'materials': materials, 'material_count': len(materials),
                               'texture_count': len(textures), 'image_count': len(images),
                               'all_images_embedded': True,
                               'extensions_used': gltf.get('extensionsUsed', []), 'status': 'PASS'})
    primary = material_files[0]
    material_report = {'schema_version': 2, 'gltf_version': '2.0',
                       'method': 'Decode every final GLB; verify material factor ranges, texture references and embedded image references. See export_validation.json for image decoding and tangent checks.',
                       'materials': primary['materials'],
                       'texture_count': primary['texture_count'],
                       'extensions_used': primary['extensions_used'],
                       'all_images_embedded': True, 'files': material_files, 'status': 'PASS'}
    (reports / 'material_validation.json').write_text(json.dumps(material_report, indent=2) + '\n')
    result = {'schema_version': 1, 'status': 'PASS',
              'method': 'Read-only comparison of current files with retained validation evidence and independently recomputed fit-input signatures. Does not rerun the dense surface sampling.',
              'controls_sha256': digest(pack / 'controls.json'),
              'source_checks': source_checks, 'fit_checks': fit_checks,
              'texture_checks': texture_checks,
              'material_files_checked': len(material_files),
              'retained_surface_sample_count': sum(x['retained_surface_samples'] for x in fit_checks)}
    (reports / 'final_asset_audit.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps({'status': 'PASS', 'source_hash_checks': len(source_checks),
                      'full_lods': len(fit_checks), 'material_files': len(material_files),
                      'texture_files': len(texture_checks),
                      'retained_surface_samples': result['retained_surface_sample_count']}))


if __name__ == '__main__':
    main()
