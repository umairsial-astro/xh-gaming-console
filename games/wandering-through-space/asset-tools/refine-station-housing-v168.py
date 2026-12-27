"""Run after build-station-v168.py: blender -b --threads 2 --python this.py -- ASSET_DIRECTORY"""
import bpy,bmesh,sys
from pathlib import Path
base=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(base/'station-editable.blend'))
for old in list(bpy.context.scene.objects):
 if old.name.startswith(('XH_Raised_Crew_Hall','XH_Heat_Exchanger','XH_Pressure_Roof_Seam')):bpy.data.objects.remove(old,do_unlink=True)
o=bpy.data.objects.get('XH_Crew_Pressure_Module');o.dimensions=(44.3,16.7,5.4);o.location.z=9.75;bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
bm=bmesh.new();bm.from_mesh(o.data)
for x in [-7.5,9.3]:bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=(x,0,0),plane_no=(1,0,0),dist=.00001)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.z>.5 and -7.5<f.calc_center_median().x<9.3],context='FACES');bm.to_mesh(o.data);bm.free();o.data.update()
white=bpy.data.materials['XH_Pearl_White_Metal'];silver=bpy.data.materials['XH_Brushed_Silver'];dark=bpy.data.materials['XH_Charcoal_Deck']
def cube(name,pos,size,mat,bevel=.04):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);q=bpy.context.object;q.name=name;q.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);q.data.materials.append(mat)
 if bevel:
  b=q.modifiers.new('Machined edge','BEVEL');b.width=bevel;b.segments=3;bpy.ops.object.modifier_apply(modifier=b.name)
 return q
hall=cube('XH_Raised_Crew_Hall',(-9.1,0,13.9),(16.8,16.7,3.2),white,.3)
bm=bmesh.new();bm.from_mesh(hall.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.z<-.5],context='FACES');bm.to_mesh(hall.data);bm.free()
plate=bpy.data.objects['XH_Exterior_Nameplate'];plate.location.z=15.56;plate.dimensions=(13.2,2.7,.08)
logo=bpy.data.objects.get('XH_Exterior_Black_Wordmark')
if logo:logo.location.z=15.612;logo.scale=(1.55,1.55,1)
for x in [-27,-22,2,7]:
 for y in [-5.8,5.8]:
  cube('XH_Heat_Exchanger_Silver_Frame',(x,y,12.47),(3.8,2.2,.065),silver)
  for j in range(8):cube('XH_Heat_Exchanger_Dark_Fin',(x-1.5+j*.42,y,12.52),(.12,1.9,.055),dark,.01)
for x in [-30,-24,-18,-2,4,10]:cube('XH_Pressure_Roof_Seam',(x,0,12.47),(.025,15.2,.025),silver,0)
bpy.ops.object.select_all(action='DESELECT')
for q in bpy.context.scene.objects:q.select_set(q.type=='MESH' and q.name.startswith('XH_'))
bpy.ops.export_scene.gltf(filepath=str(base/'station-shell.glb'),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(base/'station-editable.blend'),compress=True)
print('PRESSURE_MODULE_PROFILE_COMPLETE')
