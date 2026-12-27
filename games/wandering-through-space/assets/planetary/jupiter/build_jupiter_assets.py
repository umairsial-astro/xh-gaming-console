"""Blender 4.3+: derive the user-supplied Jupiter FBX without adding ground.
blender -b --threads 2 --python build_jupiter_assets.py -- INPUT_ZIP OUTPUT_DIR
"""
import bpy, json, sys, zipfile, tempfile, math
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
archive=Path(args[0]).resolve();out=Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.TemporaryDirectory(prefix='xh-jupiter-') as temp:
 temp=Path(temp)
 with zipfile.ZipFile(archive) as z:
  for item in z.infolist():
   target=(temp/item.filename).resolve()
   if not target.is_relative_to(temp):raise ValueError('Unsafe archive path')
   if item.is_dir():target.mkdir(parents=True,exist_ok=True)
   else:target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(z.read(item))
 bpy.ops.import_scene.fbx(filepath=str(temp/'source/Jupiter fbx.fbx'))
 sources=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in list(bpy.context.scene.objects):
  if o not in sources:bpy.data.objects.remove(o,do_unlink=True)
 image=bpy.data.images.load(str(temp/'textures/Jupiter_Map.jpeg'))
 image.scale(2048,1024);image.filepath_raw=str(out/'jupiter-clouds-2k.jpg');image.file_format='JPEG';image.save();image.pack()
 bump=bpy.data.images.load(str(temp/'textures/Jupiter_Bump.jpg'))
 bump.scale(2048,1024);bump.filepath_raw=str(out/'jupiter-optical-bump-2k.jpg');bump.file_format='JPEG';bump.save();bump.pack()
 root=bpy.data.objects.new('Jupiter_Visual',None);bpy.context.collection.objects.link(root)
 mat=bpy.data.materials.new('Jupiter_Hydrogen_Helium_Cloud_Deck');mat.use_nodes=True
 shader=mat.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.95;shader.inputs['Metallic'].default_value=0
 tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image;mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
 for o in sources:
  verts=[o.matrix_world@v.co for v in o.data.vertices]
  center=Vector([(max(v[i]for v in verts)+min(v[i]for v in verts))/2 for i in range(3)])
  radius=max((v-center).length for v in verts)
  for v,p in zip(o.data.vertices,verts):
   q=(p-center)/radius;q.z*=66854/71492;v.co=q
  o.matrix_world.identity();o.parent=root;o.name='Jupiter_Cloud_Deck';o.data.materials.clear();o.data.materials.append(mat)
  o.data.validate(verbose=False);o.data.update()
  for poly in o.data.polygons:poly.use_smooth=True;poly.material_index=0
  o['reference']='Cloud-top oblate ellipsoid; no accessible solid surface'
 # Ring geometry uses measured radial extents and extremely low optical depth.
 # The alpha approximates face-on optical depth; it is not a scattering solver.
 for name,inner,outer,tau in [('Main',123000,128940,5e-6),('Amalthea',128940,181350,1e-7),('Thebe',181350,221900,1e-7)]:
  n=128;vs=[];fs=[]
  for i in range(n):
   angle=2*math.pi*i/n
   for r in [inner/71492,outer/71492]:vs.append((r*math.cos(angle),r*math.sin(angle),0))
  for i in range(n):j=(i+1)%n;fs.append((2*i,2*j,2*j+1,2*i+1))
  mesh=bpy.data.meshes.new('Jupiter_'+name+'_Ring');mesh.from_pydata(vs,[],fs);mesh.update()
  obj=bpy.data.objects.new('Jupiter_'+name+'_Ring',mesh);bpy.context.collection.objects.link(obj);obj.parent=root
  rm=bpy.data.materials.new('Jupiter_'+name+'_Dust_OpticalDepth');rm.use_nodes=True;rm.surface_render_method='DITHERED'
  p=rm.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.17,.15,.13,1);p.inputs['Alpha'].default_value=tau;p.inputs['Roughness'].default_value=1;p.inputs['Metallic'].default_value=0;rm.diffuse_color=(.17,.15,.13,tau);obj.data.materials.append(rm);obj['normal_optical_depth']=tau
 root['source_archive']=archive.name;root['source_license']='Unspecified in supplied archive';root['equatorial_radius_normalized']=1;root['polar_radius_normalized']=66854/71492
 root['cloud_map_epoch']='Not documented in supplied archive';root['axial_tilt_baked']=False
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.export_scene.gltf(filepath=str(out/'jupiter.glb'),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'jupiter.blend'),compress=True)
 receipt={'inputArchive':archive.name,'inputMembers':['source/Jupiter fbx.fbx','textures/Jupiter_Map.jpeg','textures/Jupiter_Bump.jpg'],'sourceLicense':'No license or author declaration accompanied upload','generator':'Blender '+bpy.app.version_string,'normalizedEquatorialRadius':1,'normalizedPolarRadius':66854/71492,'upAxis':'Y','tiltBaked':False,'textureSize':[2048,1024],'cloudMapEpoch':'undocumented','mainNode':'Jupiter_Cloud_Deck','sourceMeshVertices':sum(len(o.data.vertices) for o in sources),'sourceMeshPolygons':sum(len(o.data.polygons) for o in sources),'modifications':['Normalize FBX mesh and correct oblateness','Downsample supplied cloud texture to 2K','Dielectric cloud material; no terrain displacement','Add ring annuli with reference radial extents and very low optical-depth alpha'],'solidTerrain':False}
 (out/'manifest.json').write_text(json.dumps(receipt,indent=2)+'\n')
 print('JUPITER_BUILD',json.dumps(receipt))
