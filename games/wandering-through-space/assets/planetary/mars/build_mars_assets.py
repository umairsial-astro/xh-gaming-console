"""Build browser-sized derivatives of the user's Mars GLBs with Blender 4.x.
Original model credits are written to CREDITS.md; surface meshes are artistic
assets and are not a measured DEM. Usage: blender -b --python build_mars.py
"""
import bpy, os, json, math, argparse, sys, tempfile, zipfile
from pathlib import Path
from mathutils import Vector
args=argparse.ArgumentParser()
args.add_argument('--inputs',required=True,help='Directory containing original user uploads')
args.add_argument('--output',default=str(Path(__file__).parent))
config=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
INPUTS=Path(config.inputs).resolve(); OUT=Path(config.output).resolve(); OUT.mkdir(exist_ok=True,parents=True)
WORK=Path(tempfile.mkdtemp(prefix='xh-mars-build-'))
for archive,sub in [('mars-8k.zip','source-globe'),('mars_surface_terrain_model..zip','source-terrain')]:
 with zipfile.ZipFile(INPUTS/archive) as z:
  target=WORK/sub; target.mkdir()
  for entry in z.infolist():
   if not (target/entry.filename).resolve().is_relative_to(target): raise ValueError('Unsafe archive path')
  z.extractall(target)
JOBS=[
('landscape',INPUTS/'mars_landscape.glb',24000,180.0),
('olympus-mons',INPUTS/'mars_-_olympus_mons.glb',14000,160.0),
('surface-terrain',WORK/'source-terrain/scene.gltf',24000,180.0),
]
report=[]
for key,source,target_tris,width in JOBS:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(source))
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 # Imported GLTF is converted into Blender Z-up. Bake transforms before deriving bounds.
 bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:o.select_set(True)
 if meshes:
  bpy.context.view_layer.objects.active=meshes[0]
  bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
 total=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
 for o in meshes:
  nt=sum(len(p.vertices)-2 for p in o.data.polygons)
  if total>target_tris and nt>100:
   d=o.modifiers.new('Browser triangle budget','DECIMATE'); d.ratio=target_tris/total
   bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=d.name)
  # Keep texture interpolation and normals but avoid metallic/fake polished ground.
  for slot in o.material_slots:
   m=slot.material
   if m and m.use_nodes:
    for n in m.node_tree.nodes:
     if n.type=='BSDF_PRINCIPLED':
      n.inputs['Metallic'].default_value=0
      n.inputs['Roughness'].default_value=.94
 # Textures: preserve source colors, downsample only; no new painted content.
 for image in list(bpy.data.images):
  if image.size[0]<=0 or image.type!='IMAGE':continue
  maxdim=max(image.size)
  if maxdim>2048:image.scale(round(image.size[0]*2048/maxdim),round(image.size[1]*2048/maxdim))
  image.file_format='JPEG'
  image.filepath_raw=str(WORK/(key+'-'+str(len(report))+'-'+str(image.as_pointer())+'.jpg'))
  image.save(); image.pack()
 # Make a normalized patch: centred horizontally; lowest point at zero.
 pts=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
 mins=Vector(tuple(min(v[i] for v in pts) for i in range(3)))
 maxs=Vector(tuple(max(v[i] for v in pts) for i in range(3)))
 scale=width/max(maxs.x-mins.x,maxs.y-mins.y)
 center=Vector(((maxs.x+mins.x)/2,(maxs.y+mins.y)/2,mins.z))
 # Bake each mesh into world space directly; remove parenting so scaling is reliable.
 for o in meshes:
  mat=o.matrix_world.copy()
  o.parent=None; o.matrix_world.identity()
  for v in o.data.vertices:v.co=(mat@v.co-center)*scale
  o.name='Mars_'+key+'_'+o.name
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 bpy.ops.object.select_all(action='SELECT')
 bpy.context.scene['description']='User-supplied Mars visual terrain, decimated and scaled for browser. Not a registered DEM.'
 bpy.context.scene['source_asset']=source.name
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(key+'.blend')),compress=True)
 bpy.ops.export_scene.gltf(filepath=str(OUT/(key+'.glb')),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=86,export_texcoords=True,export_normals=True,export_yup=True,export_extras=True)
 tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
 report.append(dict(asset=key,source=source.name,sourceTriangles=total,triangles=tris,bytes=(OUT/(key+'.glb')).stat().st_size,widthMeters=width,textureMax=2048,measuredDEM=False))
 (OUT/'build-report.json').write_text(json.dumps(report,indent=2))
 print('MARS_BUILD',json.dumps(report[-1]),flush=True)
print('MARS_COMPLETE',flush=True)

# Unit-radius orbital globe with separate diffuse fallback.
bpy.ops.wm.read_factory_settings(use_empty=True)
image=bpy.data.images.load(str(WORK/'source-globe/textures/8k_mars.jpeg'))
image.scale(2048,1024);image.file_format='JPEG';image.filepath_raw=str(OUT/'mars-color-2k.jpg');image.save();image.pack()
bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=1)
sphere=bpy.context.object;sphere.name='Mars_UnitRadius_VisualGlobe'
for p in sphere.data.polygons:p.use_smooth=True
mat=bpy.data.materials.new('Mars_user_supplied_diffuse');mat.use_nodes=True
bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.93;bsdf.inputs['Metallic'].default_value=0
node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image
mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color']);sphere.data.materials.append(mat)
sphere['provenance']='User-supplied mars-8k.zip, texture source not independently authenticated.'
sphere['radius']='Unit radius, no exaggerated global relief'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'globe.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'globe.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=90,export_extras=True,export_yup=True)
print('GLOBE_DONE', (OUT/'globe.glb').stat().st_size)
