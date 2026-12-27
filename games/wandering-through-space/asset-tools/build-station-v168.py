"""Blender build: supplied hull plus neutral white/silver reference details.
blender -b --python build-station-v168.py -- INPUT_FBX OUTPUT_DIRECTORY
Source archive has no supplied license. Original additions are identified.
Ship metres (Three Y-up) converted to Blender coordinates.
"""
import bpy, sys, math, json, bmesh
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]; source=Path(args[0]); out=Path(args[1]); out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,c,metal=0,rough=.45,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*c,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
 if emission:n.inputs['Emission Color'].default_value=(*c,1);n.inputs['Emission Strength'].default_value=emission
 return m
white=material('XH_Pearl_White_Metal',(.76,.78,.80),.55,.31);silver=material('XH_Brushed_Silver',(.39,.41,.43),.82,.32);dark=material('XH_Charcoal_Deck',(.035,.039,.043),.42,.49);black=material('XH_Black_Logo',(.003,.003,.004),.05,.50);light=material('XH_White_Light',(.96,.97,1),.1,.24,2.6)
def coord(p):return (p[0],-p[2],p[1])
def cube(name,p,size,mat,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=coord(p));o=bpy.context.object;o.name=name;o.dimensions=(size[0],size[2],size[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  m=o.modifiers.new('Soft machined edge','BEVEL');m.width=bevel;m.segments=2;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 return o
def ring(name,p,r,width,mat):
 bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=6,location=coord(p),major_radius=r,minor_radius=width);o=bpy.context.object;o.name=name;o.data.materials.append(mat);return o
def label(name,text,p,size,rotation=(0,0,0)):
 bpy.ops.object.select_all(action='DESELECT');cu=bpy.data.curves.new(name,'FONT');cu.body=text;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.0015;o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.location=coord(p);o.rotation_euler=rotation;o.data.materials.append(black);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return o
def export(name,objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
bpy.ops.import_scene.fbx(filepath=str(source));meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in meshes:
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
lo=Vector([min((o.matrix_world@v.co)[i] for o in meshes for v in o.data.vertices) for i in range(3)]);hi=Vector([max((o.matrix_world@v.co)[i] for o in meshes for v in o.data.vertices) for i in range(3)]);center=(lo+hi)/2;scale=85/(hi.x-lo.x)
for o in meshes:
 for v in o.data.vertices:v.co=(o.matrix_world@v.co-center)*scale+Vector((-10,0,6))
 o.matrix_world.identity();o.name='XH_Supplied_Hull_White_Metal';bpy.context.view_layer.objects.active=o
 o.data.update();bpy.context.view_layer.update()
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.005);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();o.data.validate();o.data.update();bpy.context.view_layer.update()
 dec=o.modifiers.new('Browser LOD','DECIMATE');dec.ratio=min(1,85000/max(1,len(o.data.polygons)));bpy.ops.object.modifier_apply(modifier=dec.name)
 o.data.materials.clear();o.data.materials.append(white);o.data.materials.append(silver)
 for face in o.data.polygons:face.material_index=1 if face.normal.z<.24 else 0
 # Plane-split clipping preserves the supplied open surface topology.
 bm=bmesh.new();bm.from_mesh(o.data)
 for name,p,sz in [('Main_dock_clearance',(-48,3.5,0),(62,7.5,12.5)),('Hover_garage_clearance',(-47,1.6,8.6),(43,3.6,5.6)),('Bridge_glazing_clearance',(27,1.55,0),(23,3.3,6.3)),('Connected_lower_deck',(-.5,1.6,0),(33.5,3.4,6.8)),('Crew_pressure_module',(-10,11.2,0),(42.4,8.4,16.8))]:
  cp=Vector(coord(p));ss=Vector((sz[0],sz[2],sz[1]));low=cp-ss/2;high=cp+ss/2
  for ax in range(3):
   for edge in [low[ax],high[ax]]:
    point=Vector((0,0,0));point[ax]=edge;normal=Vector((0,0,0));normal[ax]=1
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=point,plane_no=normal,clear_outer=False,clear_inner=False)
  inside=[f for f in bm.faces if all(low[i]-.0001<=f.calc_center_median()[i]<=high[i]+.0001 for i in range(3))]
  bmesh.ops.delete(bm,geom=inside,context='FACES')
 bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
 o.data.validate(verbose=True);o.data.update()
 for face in o.data.polygons:face.use_smooth=True
shell=meshes[:]
# Pressure enclosure explicitly contains all 100 suites and the crew hall.
shell.append(cube('XH_Crew_Pressure_Module',(-10,11.15,0),(42.3,8.3,16.7),white,.8))
for z in [-8.39,8.39]:
 shell.append(cube('XH_Crew_Silver_Outer_Rail',(-10,10.1,z),(40.5,.26,.10),silver,.03))
 shell.append(cube('XH_Crew_White_Outer_Light',(-10,10.4,z),(37.5,.045,.035),light))
hit,loc,normal,face=meshes[0].ray_cast(Vector((-10,0,50)),Vector((0,0,-1)))
height=15.35
shell.append(cube('XH_Exterior_Nameplate',(-10,height,0),(10.8,.08,2.5),white,.04))
shell.append(label('XH_Exterior_Black_Wordmark','X HORIZON',(-10,height+.048,0),1.1))
export('station-shell',shell)
detail=[ring('Cyber_Hover_White_Service_Ring',(-30.2,.027,9.05),1.86,.032,light),ring('Cyber_Hover_Silver_Service_Rim',(-30.2,.013,9.05),1.98,.035,silver),cube('Cyber_Hover_Service_Center',(-30.2,.012,9.05),(3.6,.018,2.65),dark,.015)]
for z in [6.24,10.99]:
 for x in [-33.7,-31.7,-29.7,-27.7]:
  # Leave the walk-through hatch at x=-29.3, z=6 completely clear.
  if z<7 and -30.6<x<-28:continue
  detail.append(cube('Garage_White_Panel',(x,1.70,z),(1.84,1.98,.045),white,.035));detail.append(cube('Garage_Frame',(x-.92,1.55,z-.035 if z>9 else z+.035),(.07,2.5,.07),silver,.01));detail.append(cube('Garage_Vertical_White_Light',(x-.86,1.55,z-.08 if z>9 else z+.08),(.028,1.8,.025),light))
 detail.append(cube('Garage_Ceiling_Line',(-30.1,3.12,z),(9.1,.038,.052),light));detail.append(cube('Garage_Floor_Line',(-30.1,.025,z),(9.1,.018,.044),light))
for x in [-33.8,-26.5]:detail.append(cube('Garage_Overhead_Service_Rib',(x,2.99,8.6),(.19,.30,4.6),silver,.03))
detail.append(label('Cyber_Hover_Label','CYBER HOVER / SERVICE BAY',(-25.62,2.63,8.6),.24,(math.pi/2,0,-math.pi/2)))
for a,b,width,h in [(-17,-7.4,6,3),(-7.4,7.4,3.2,3.18),(7.4,15.8,6,3)]:
 for z in [-width/2+.08,width/2-.08]:
  detail.append(cube('Interior_Ceiling_White_Strip',((a+b)/2,h-.07,z),(b-a-.5,.035,.065),light));detail.append(cube('Interior_Floor_White_Strip',((a+b)/2,.026,z),(b-a-.5,.018,.035),light))
 for x in range(math.ceil(a)+1,math.floor(b),2):detail.append(cube('Interior_Ceiling_Silver_Rib',(x,h-.1,0),(.045,.09,width-.22),silver))
export('station-interior-detail',detail);bpy.ops.wm.save_as_mainfile(filepath=str(out/'station-editable.blend'),compress=True)
manifest={'version':168,'sourceArchive':'star-wars-millennium-falcon-space-ship.zip','sourceLicense':'Not supplied in uploaded archive; no public-domain claim','authoring':'Blender '+bpy.app.version_string,'coordinates':'glTF Y-up, ship metres','palette':['pearl white metallic','brushed silver','charcoal','white lights','black X HORIZON wordmark'],'openings':['main dock','hover garage','bridge forward glazing'],'originalAdditions':['X HORIZON wordmark geometry','neutral garage service circle and panels','corridor strip lights and ribs'],'referenceImages':['Screenshot 2026-12-27 113741.webp','Screenshot 2026-12-27 113816.webp']};(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print('STATION_BUILD_COMPLETE',[(p.name,p.stat().st_size) for p in out.iterdir() if p.is_file()])
