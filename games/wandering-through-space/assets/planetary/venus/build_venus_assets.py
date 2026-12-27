"""Blender 4.3: retain supplied globe, add separate cloud shell and tessera study.
blender -b -t 2 --python build_venus_assets.py -- UPLOADED_GLB OUTPUT_DIRECTORY
Run prepare_textures.py first. Terrain is an original reconstruction, not a DEM.
"""
import bpy,math,sys,json,random
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];src=Path(args[0]);out=Path(args[1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.preferences.filepaths.save_version=0
def mat(name,color,path=None,rough=1):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1);n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=0
 if path:
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(path));tex.image.pack();m.node_tree.links.new(tex.outputs['Color'],n.inputs['Base Color'])
 return m
surface=mat('Venus_Surface_Radar_Visualization',(.44,.30,.17),out/'venus-radar-color-2k.jpg')
cloud=mat('Venus_Opaque_Sulfuric_Acid_Clouds',(.89,.855,.765),out/'venus-cloud-visible-2k.jpg')
basalt=[mat('Venus_Basalt_'+str(i),c) for i,c in enumerate([(.20,.17,.13),(.26,.22,.16),(.17,.15,.12),(.32,.28,.21)])]
grain=bpy.data.images.load(str(out/'venus-basalt-grain.jpg'));grain.pack();tex=basalt[0].node_tree.nodes.new('ShaderNodeTexImage');tex.image=grain;basalt[0].node_tree.links.new(tex.outputs['Color'],basalt[0].node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
bpy.ops.import_scene.gltf(filepath=str(src));sources=[o for o in bpy.context.scene.objects if o.type=='MESH']
# Flatten source hierarchy while preserving its supplied UV layout.
for o in sources:
 world=o.matrix_world.copy()
 for v in o.data.vertices:v.co=world@v.co
 o.parent=None;o.matrix_world.identity()
lo=Vector([min(v.co[i] for o in sources for v in o.data.vertices) for i in range(3)]);hi=Vector([max(v.co[i] for o in sources for v in o.data.vertices) for i in range(3)]);center=(lo+hi)/2;r=max((v.co-center).length for o in sources for v in o.data.vertices)
for o in sources:
 for v in o.data.vertices:v.co=(v.co-center)/r
 o.name='Venus_Surface';o.data.materials.clear();o.data.materials.append(surface)
 for p in o.data.polygons:p.material_index=0;p.use_smooth=True
 o['source']='Akshat / CC-BY-4.0 / uploaded venus.glb';o['imageInterpretation']='Radar-style false color; not visible-light surface from orbit'
for o in list(bpy.context.scene.objects):
 if o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1+65/6051.8)
shell=bpy.context.object;shell.name='Venus_Clouds';shell.data.materials.append(cloud)
for p in shell.data.polygons:p.use_smooth=True
shell['reconstruction']='Opaque pale visible clouds at representative 65 km altitude; pattern not measured'
def export(name,objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.export_scene.gltf(filepath=str(out/name),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
export('globe.glb',sources+[shell])
# A separate 240 m tessera-like basalt field. Cross-cut folds, shallow troughs
# and partly buried angular blocks are deliberately Venus-specific geometry.
def height(x,y):
 fold=1.1*(math.sin(x*.10+.45*math.sin(y*.028))**4)+.85*(math.sin((x*.37+y)*.087)**6)
 broad=.65*math.sin(x*.024)*math.cos(y*.018)+.24*math.sin(x*.17+y*.06)
 edge=min(1,max(0,(120-abs(x))/18),max(0,(120-abs(y))/18));return (fold+broad)*edge
N=90;verts=[];faces=[]
for j in range(N+1):
 for i in range(N+1):
  x=-120+240*i/N;y=-120+240*j/N;verts.append((x,y,height(x,y)))
for j in range(N):
 for i in range(N):
  a=j*(N+1)+i;faces.extend([(a,a+1,a+N+2),(a,a+N+2,a+N+1)])
mesh=bpy.data.meshes.new('Venus_Tessera_Reconstruction');mesh.from_pydata(verts,[],faces);mesh.update();terrain=bpy.data.objects.new('Venus_Tessera_Reconstruction_240m',mesh);bpy.context.collection.objects.link(terrain)
for m in basalt:mesh.materials.append(m)
rng=random.Random(60518);uv=mesh.uv_layers.new(name='MetreScaleBasalt')
for p in mesh.polygons:
 p.material_index=0;p.use_smooth=True
 for li in p.loop_indices:
  v=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=((v.x+120)/12,(v.y+120)/12)
rocks=[]
for i in range(150):
 x=rng.uniform(-108,108);y=rng.uniform(-108,108);r=.18+rng.random()**3*1.4
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,y,height(x,y)+r*.18));o=bpy.context.object;o.name='Venus_Partly_Buried_Basalt';o.scale=(1+rng.random()*.7,.6+rng.random()*.6,.24+rng.random()*.20);o.rotation_euler.z=rng.random()*math.tau;o.data.materials.append(basalt[rng.randrange(1,4)]);rocks.append(o)
terrain['provenance']='Original basalt/tessera reconstruction informed by NASA geology, not a surveyed location';terrain['footprintMetres']='240 x 240'
terrainTriangles=len(faces)+sum(len(o.data.polygons) for o in rocks)
# Merge the static rocks into the terrain; four finishes, four draw calls.
bpy.ops.object.select_all(action='DESELECT')
for o in [terrain]+rocks:o.select_set(True)
bpy.context.view_layer.objects.active=terrain;bpy.ops.object.join();export('tessera-terrain.glb',[terrain])
# Remove the imported, now unused 8K image/material and pack only working maps.
bpy.data.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
for name,objects in [('Venus Orbital Globe',sources+[shell]),('Venus Tessera Study',[terrain])]:
 coll=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(coll)
 for o in objects:
  for old in list(o.users_collection):old.objects.unlink(o)
  coll.objects.link(o)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'venus-editable.blend'),compress=True)
receipt={'blender':bpy.app.version_string,'globeFrame':'glTF Y-up; surface radius 1; cloud radius 1.01074; axial tilt not baked','globeSurfaceTriangles':sum(len(o.data.polygons) for o in sources),'terrainTriangles':terrainTriangles,'terrainDrawCalls':4,'terrainGeoreferenced':False,'files':{p.name:p.stat().st_size for p in out.iterdir() if p.suffix in ['.glb','.blend','.jpg']}}
(out/'build-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print('VENUS_COMPLETE',json.dumps(receipt))
