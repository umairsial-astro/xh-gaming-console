import bpy, math
from mathutils import Vector
from pathlib import Path
D=str(Path(__file__).resolve().parent.parent)
Path(D,'assets','locker').mkdir(parents=True,exist_ok=True)
Path(D,'preview').mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal,rough):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
al=mat('LOCKER / anodized aluminium',(.49,.53,.54),.80,.30);paint=mat('LOCKER / powder-coat composite',(.56,.61,.60),.15,.47);dark=mat('LOCKER / molded impact polymer',(.045,.055,.057),.14,.63);rub=mat('LOCKER / silicone gaskets',(.025,.029,.030),0,.86);steel=mat('LOCKER / satin steel fittings',(.38,.43,.46),.85,.27);orange=mat('LOCKER / emergency orange',(.70,.235,.055),.15,.42);gold=mat('LOCKER / identification ochre',(.57,.44,.20),.22,.47);paper=mat('LOCKER / inventory label',(.81,.83,.79),0,.8);black=mat('LOCKER / carbon label',(.027,.038,.039),.12,.75)
def empty(n,loc,parent=None):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def finish(o,n,ma,p,bev=.004):
 o.name=n;o.parent=p;o.data.materials.append(ma)
 if bev:
  m=o.modifiers.new('Machined edge radius','BEVEL');m.width=bev;m.segments=2;m.affect='EDGES';o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
 return o
def box(n,p,ma,x,y,z,w,d,h,bev=.004):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,n,ma,p,bev)
def cyl(n,p,ma,a,b,r=.012,verts=12):
 a,b=Vector(a),Vector(b);v=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=v.length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return finish(o,n,ma,p,.001)
def screw(p,x,z):
 cyl('flush retaining screw',p,steel,(x,-.204,z),(x,-.212,z),.009,8);box('screw slot',p,dark,x,-.2125,z,.008,.001,.001,0)
r=empty('EMERGENCY_LOCKER',(0,0,0));box('rear flange',r,al,0,.195,.865,1.12,.058,1.70,.008)
for s in [-1,1]:
 box('wall shell',r,paint,s*.548,.002,.865,.056,.413,1.70,.008)
 box('outer extrusion',r,al,s*.540,-.189,.865,.048,.046,1.70,.008)
 for z in [.11,.55,1.20,1.60]:screw(r,s*.538,z)
for z in [.045,1.704]:box('upper lower structure',r,al,0,.002,z,1.12,.413,.060,.008)
box('floor mounting shoe',r,dark,0,.01,.017,1.02,.34,.033,.004)
# Recessed header and genuine open repair case compartments
box('inventory readout header',r,paint,0,-.177,1.50,1.02,.060,.34,.012)
box('readout bezel',r,dark,0,-.213,1.51,.78,.027,.25,.008)
box('readout backing',r,rub,0,-.228,1.51,.752,.001,.218,0)
empty('LOCKER_SCREEN',(0,-.229,1.51),r)
box('upper open bay rear',r,dark,0,.135,.98,1.014,.055,.65,.008)
for z in [.665,1.28]:box('bay structural shelf',r,al,0,-.005,z,1.02,.38,.038,.005)
box('central bay divider',r,steel,0,.015,.98,.042,.35,.62,.004)
# Two original repair packs proportioned as retained hard cases; no real tools/electronics inside.
for i,x in enumerate([-.265,.265]):
 pack=empty('PACK_'+str(i+1),(x,-.015,.91),r)
 box('hard shell body',pack,dark,0,0,0,.425,.266,.344,.032)
 box('protective orange lid',pack,orange,0,-.083,0,.418,.102,.333,.028)
 box('split lid gasket',pack,rub,0,-.025,0,.425,.012,.345,.004)
 for dz in [-.145,.145]:
  box('reinforced rib',pack,black,0,-.126,dz,.38,.021,.033,.006)
 for sx in [-.17,.17]:
  box('side clasp',pack,steel,sx,-.140,.018,.044,.020,.061,.005)
  box('clasp release',pack,gold,sx,-.153,.015,.036,.010,.025,.004)
 box('service pack identifier',pack,paper,0,-.138,.030,.220,.002,.115,.004)
 for j in range(8):box('barcoded identifier',pack,black,-.086+j*.024,-.140,.031,.008,.002,.065,0)
 # Recessed physical carry grip across top, genuine connected brackets
 cyl('case handle steel grip',pack,steel,(-.08,-.045,.178),(.08,-.045,.178),.015)
 for dx in [-.08,.08]:cyl('handle bracket',pack,steel,(dx,-.045,.156),(dx,-.045,.178),.014)
 # Articulated single-axis retention latch, opens inward along outer wall
 side=-1 if i==0 else 1;hx=side*.501
 latch=empty('RETAINER_'+str(i+1),(hx,-.183,.95),r)
 cyl('retainer hinge pin',latch,steel,(0,0,-.065),(0,0,.065),.018,16)
 box('orange retention clamp',latch,orange,-side*.083,0,0,.166,.025,.070,.004)
 box('rubber grip face',latch,rub,-side*.087,.013,0,.137,.008,.042,.005)
 box('latch release',latch,gold,-side*.154,-.014,0,.036,.021,.046,.004)
 box('hinge mounting plate',r,steel,hx,-.176,.95,.038,.045,.126,.004)
# realistic lower service panel with latch; no fake second function.
box('lower panel gasket',r,rub,0,-.169,.35,1.016,.055,.51,.009)
box('lower service panel',r,paint,0,-.200,.35,.964,.034,.46,.009)
for s in [-1,1]:
 box('flush latch',r,steel,s*.34,-.220,.39,.085,.014,.055,.006)
 box('finger slot',r,dark,s*.34,-.229,.39,.059,.003,.022,.003)
for j in range(7):box('vent slot',r,dark,-.29+j*.096,-.219,.18,.065,.005,.012,.002)
# Merge static materials without flattening actual articulated hinge/pack pivots.
for root in [r]+[bpy.data.objects[n] for n in ['PACK_1','PACK_2','RETAINER_1','RETAINER_2']]:
 groups={}
 for o in root.children:
  if o.type=='MESH':groups.setdefault(o.data.materials[0].name,[]).append(o)
 for ma,objs in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:
   o.select_set(True);bpy.context.view_layer.objects.active=o
   for mod in list(o.modifiers):
    try:bpy.ops.object.modifier_apply(modifier=mod.name)
    except:pass
  bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();bpy.context.object.name=root.name+' / '+ma
bpy.ops.wm.save_as_mainfile(filepath=D+'/assets/locker/surveyor-locker.blend')
bpy.ops.export_scene.gltf(filepath=D+'/assets/locker/surveyor-locker.glb',export_format='GLB',export_materials='EXPORT',export_animations=False)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=980;scene.render.resolution_y=950;scene.render.resolution_percentage=100;scene.world.color=(.15,.15,.15)
def area(loc,energy,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
area((-2,-3,3),220,4);area((3,-2,3),150,3);area((.5,1,3),130,2);bpy.ops.object.camera_add(location=(2.2,-4.2,2.3));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.86))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.2;scene.camera=cam
scene.render.filepath=D+'/preview/locker-blender.png';bpy.ops.render.render(write_still=True)
