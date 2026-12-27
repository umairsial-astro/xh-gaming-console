"""Run with Blender 4.3+: blender -b --factory-startup --disable-autoexec --python build_earth.py -- --source ... --textures ... --output ..."""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
parser.add_argument('--textures', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
args.output.mkdir(parents=True, exist_ok=True)

# Loading user material with auto-execution explicitly disabled.
bpy.ops.wm.open_mainfile(filepath=str(args.source), load_ui=False, use_scripts=False)
source_mesh = bpy.data.objects['plane'].data.copy()
source_cloud_mesh = bpy.data.objects['cloud'].data.copy()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for mesh in (source_mesh, source_cloud_mesh):
    mesh.materials.clear()

root = bpy.data.objects.new('Earth_Visual', None)
bpy.context.scene.collection.objects.link(root)
root['source'] = 'User supplied earth-8k.zip'
root['unit_radius'] = 'equatorial radius = 1; Y up after glTF export'
root['weather'] = 'archival cloud map with representative motion; not live meteorology'
root['map_vertical_datum'] = 'not supplied; relief is visual only'

def mesh_object(name, mesh, scale):
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = root
    ob.scale = scale
    ob.rotation_euler = (0,0,0)
    for poly in mesh.polygons:
        poly.use_smooth = True
    return ob

def image(path, data=False):
    im = bpy.data.images.load(str(args.textures / path), check_existing=False)
    im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    im.pack()
    return im

def pbr(name):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Metallic'].default_value = 0
    bsdf.inputs['Roughness'].default_value = .75
    return material, nodes, material.node_tree.links, bsdf

earth = mesh_object('Earth_Surface', source_mesh, (1,1,6356.752/6378.137))
mat,nodes,links,bsdf = pbr('Earth_Land_Ocean_Dielectric')
tex = nodes.new('ShaderNodeTexImage')
tex.image = image('earth-color.jpg')
links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
rough = nodes.new('ShaderNodeTexImage')
rough.image = image('earth-roughness.png', True)
links.new(rough.outputs['Color'], bsdf.inputs['Roughness'])
earth.data.materials.append(mat)
earth['equatorialRadiusKm'] = 6378.137
earth['polarRadiusKm'] = 6356.752
earth['surfaceRepresentation'] = 'Supplied optical map, smooth oblate spheroid, no invented georeferenced DEM'

clouds = mesh_object('Earth_Clouds', source_cloud_mesh, (1.0016,1.0016,6356.752/6378.137 + .0016))
mat,nodes,links,bsdf = pbr('Earth_Cloud_OpticalDepth')
tex = nodes.new('ShaderNodeTexImage')
tex.image = image('earth-clouds.png')
links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
bsdf.inputs['Roughness'].default_value = 1
mat.surface_render_method = 'DITHERED'
mat.use_backface_culling = True
clouds.data.materials.append(mat)
clouds['layerHeightKm'] = 10.2
clouds['motion'] = 'Apply separate climate visualization rotation in runtime; no frame-by-frame measured cloud data'

# Pack the optimized editable source without original unused Moon/atmosphere images.
for _ in range(3):
    bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(args.output / 'earth.blend'))
bpy.ops.export_scene.gltf(
    filepath=str(args.output / 'earth.glb'),
    export_format='GLB', export_yup=True, export_apply=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_image_format='AUTO',
)
receipt = {'asset':'earth.glb','source':'earth-8k.zip','triangles':sum(len(o.data.loop_triangles) for o in [earth,clouds]),'vertices':sum(len(o.data.vertices) for o in [earth,clouds]),'nodes':[earth.name,clouds.name],'bytes':(args.output/'earth.glb').stat().st_size,'localAxes':'Y up after glTF export; no axial tilt baked','equatorialDiameter':2,'cloudEquatorialDiameter':2.0032,'license':'Not supplied in user archive; retain user-source attribution.'}
(args.output/'build-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('EARTH_RECEIPT',json.dumps(receipt))
