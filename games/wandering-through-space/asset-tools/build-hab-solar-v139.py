import bpy,math
from mathutils import Vector
from pathlib import Path
D=str(Path(__file__).resolve().parent.parent)
Path(D,'assets','hab-solar').mkdir(parents=True,exist_ok=True)
Path(D,'preview').mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal,rough):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
al=mat('ARRAY / brushed aluminium',(.51,.55,.58),.8,.29);paint=mat('ARRAY / insulated composite backsheet',(.59,.62,.60),.12,.46);black=mat('ARRAY / black encapsulating gasket',(.018,.023,.025),.05,.78);cellA=mat('ARRAY / midnight blue photovoltaic film',(.025,.065,.13),.52,.22);cellB=mat('ARRAY / blue-violet film',(.033,.074,.145),.52,.24);cellC=mat('ARRAY / deep indigo film',(.018,.047,.108),.46,.20);nickel=mat('ARRAY / satin contacts',(.48,.50,.50),.86,.25);orange=mat('ARRAY / safety-orange latch',(.64,.22,.055),.15,.45);dark=mat('ARRAY / cable sleeve',(.045,.058,.061),.14,.65)
def empty(n,loc,parent=None):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def finish(o,n,ma,p,bev=.004):
 o.name=n;o.parent=p;o.data.materials.append(ma)
 if bev:
  m=o.modifiers.new('Machined edge radius','BEVEL');m.width=bev;m.segments=2;m.affect='EDGES';o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
 return o
def box(n,p,ma,x,y,z,w,d,h,bev=.004):
 verts=[(-w/2,-d/2,-h/2),(w/2,-d/2,-h/2),(w/2,d/2,-h/2),(-w/2,d/2,-h/2),(-w/2,-d/2,h/2),(w/2,-d/2,h/2),(w/2,d/2,h/2),(-w/2,d/2,h/2)]
 faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);o.location=(x,y,z);return finish(o,n,ma,p,0 if n=='thin film cell' else bev)
def cyl(n,p,ma,a,b,r=.012,verts=12):
 a,b=Vector(a),Vector(b);v=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=v.length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return finish(o,n,ma,p,.001)
r=empty('HAB_SOLAR_ROOT',(0,0,0));# roof mounting rails flush at bottom, separate original visual chassis
for y in [-.94,.94]:
 box('roof attachment rail',r,al,0,y,.028,2.46,.17,.056,.009)
 for x in [-1.08,-.62,.62,1.08]:
  box('mounting shoe',r,paint,x,y,.059,.19,.20,.020,.005)
  cyl('retained roof bolt',r,nickel,(x,y,.069),(x,y,.078),.023,8)
box('folded array tray',r,paint,0,0,.124,2.30,2.06,.144,.020);box('tray gasket',r,black,0,0,.202,2.24,2.00,.018,.006);box('folded array platform',r,al,0,0,.225,2.20,1.97,.035,.006)
for sx in [-1,1]:
 box('tray impact cap',r,dark,sx*1.158,0,.141,.055,2.05,.146,.011)
 for y in [-.75,.75]:box('bright tie-down',r,orange,sx*1.183,y,.171,.042,.19,.052,.005)
for y in [-1.05,1.05]:
 for x in [-.88,0,.88]:
  box('hinge support foot',r,al,x,y,.222,.20,.14,.12,.008)
  cyl('fixed hinge barrel',r,nickel,(x-.105,y,.285),(x+.105,y,.285),.033,16)
# two original PV leaves in deployed orientation; source hinge anchors retained
for i,sy in enumerate([-1,1]):
 p=empty('LEAF_'+str(i+1),(0,sy*1.05,.285),r)
 # horizontal deployed leaf extends out from long hinge; fold 180 onto separate tray half
 box('sandwich panel backplate',p,paint,0,sy*.485,0,2.17,.97,.040,.012)
 box('laminated dark panel surface',p,black,0,sy*.485,.025,2.11,.918,.014,.008)
 for x in [-1.071,1.071]:box('aluminium perimeter extrusion',p,al,x,sy*.485,.008,.034,.97,.047,.006)
 for y in [0.015,.955]:box('end perimeter extrusion',p,al,0,sy*y,.008,2.17,.032,.047,.006)
 # medium-scale source cell mosaic, original non-photographic material variations
 for a in range(12):
  for b in range(5):
   x=-.966+a*.1755;y=sy*(.105+b*.171)
   box('thin film cell',p,[cellA,cellB,cellC][(a*7+b*3+i)%3],x,y,.034,.166,.162,.006,.002)
   # subtle narrow silver conductor lines only cosmetic
   for j in [-1,1]:box('surface metallization',p,nickel,x+j*.036,y,.038,.002,.153,.001,0)
 for x in [-.88,0,.88]:
  cyl('moving hinge knuckle',p,al,(x-.078,0,0),(x+.078,0,0),.028,14)
  box('leaf hinge bracket',p,al,x,sy*.064,-.017,.125,.118,.027,.005)
 # backing ribs visible when stowed
 for x in [-.78,-.26,.26,.78]:box('backsheet reinforcement',p,al,x,sy*.485,-.023,.027,.85,.014,.003)
 box('orange locking tab',p,orange,0,sy*.913,-.019,.15,.052,.025,.006)
# integrated fictional connector housing on central tray edge, decorative only
box('sealed module base',r,dark,1.186,0,.215,.082,1.70,.055,.008)
for y in [-.78,.78]:
 cyl('sleeved connector',r,dark,(1.186,y,.215),(1.186,y+.07,.19),.025,12)
# Keep leaves actually independent; merge static source materials per root for efficient browser render.
for root in [r,bpy.data.objects['LEAF_1'],bpy.data.objects['LEAF_2']]:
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
bpy.ops.wm.save_as_mainfile(filepath=D+'/assets/hab-solar/hab-solar-expansion.blend')
bpy.ops.export_scene.gltf(filepath=D+'/assets/hab-solar/hab-solar-expansion.glb',export_format='GLB',export_materials='EXPORT',export_animations=False)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=1000;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.world.color=(.15,.15,.15)
def light(loc,energy,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.3))-o.location).to_track_quat('-Z','Y').to_euler()
light((-4,-4,6),560,4);light((4,-3,5),400,4);light((.5,4,6),340,3)
bpy.ops.object.camera_add(location=(4.0,-6.2,5.2));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.35))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=5.1;scene.camera=cam
scene.render.filepath=D+'/preview/solar-blender-open.png';bpy.ops.render.render(write_still=True)
