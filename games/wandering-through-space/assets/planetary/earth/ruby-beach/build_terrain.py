import bpy,json,struct,math
from pathlib import Path
Q=Path(__file__).parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
vals=struct.unpack('<6561f',(Q/'height-grid.bin').read_bytes());verts=[];faces=[]
for j in range(81):
 for i in range(81):
  # Native game X east, Z south, Y up. Blender X,-Z,Y.
  verts.append((i*4-160,160-j*4,vals[j*81+i]))
for j in range(80):
 for i in range(80):
  a=j*81+i;b=a+1;c=a+81;d=c+1;faces.extend([(a,c,b),(b,c,d)])
mesh=bpy.data.meshes.new('Ruby Beach USGS DEM 4m sampled source lattice');mesh.from_pydata(verts,[],faces);mesh.update()
ob=bpy.data.objects.new('EARTH_RUBY_BEACH_MEASURED_320M',mesh);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
uv=mesh.uv_layers.new(name='Exact NAIP orthorectified source')
for p in mesh.polygons:
 p.use_smooth=True
 for li in p.loop_indices:
  vi=mesh.loops[li].vertex_index;i=vi%81;j=vi//81;uv.data[li].uv=(i/80,1-j/80)
m=bpy.data.materials.new('USDA NAIP 2017 aerial colour · no invented texture');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.92;im=m.node_tree.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(Q/'orthophoto.jpg'));im.image.pack();im.extension='CLIP';m.node_tree.links.new(im.outputs['Color'],bs.inputs['Base Color']);ob.data.materials.append(m)
ob['source']='USGS 3DEP lidar + USDA NAIP historical orthophoto, locked source IDs 40916/207897, see manifest';ob['no_bathymetry']=True
bpy.ops.wm.save_as_mainfile(filepath=str(Q/'earth-ruby-beach.blend'))
bpy.ops.export_scene.gltf(filepath=str(Q/'earth-ruby-beach.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True)
