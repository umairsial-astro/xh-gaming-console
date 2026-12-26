import bpy, math, os, sys
from mathutils import Vector
D=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
os.makedirs(os.path.join(D,'assets','galley'),exist_ok=True)
os.makedirs(os.path.join(D,'preview'),exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal,rough):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
al=mat('GALLEY / bead-blasted aluminium',(.56,.59,.57),.78,.32);paint=mat('GALLEY / warm grey composite enamel',(.69,.72,.69),.16,.39);dark=mat('GALLEY / carbon polymer surround',(.035,.047,.049),.12,.65);rub=mat('GALLEY / rubber gasket',(.022,.026,.028),0,.88);steel=mat('GALLEY / satin stainless',(.39,.43,.44),.82,.25);brass=mat('GALLEY / golden nickel fasteners',(.57,.39,.14),.75,.30);teal=mat('GALLEY / potable label teal',(.055,.29,.30),.10,.48);blue=mat('GALLEY / reservoir coolant color',(.10,.55,.64),.05,.36);cloth=mat('GALLEY / heat sealed ration foil',(.60,.46,.24),.35,.54);seal=mat('GALLEY / foil seam',(.31,.30,.24),.5,.48);white=mat('GALLEY / paper label',(.80,.81,.76),0,.8)
def empty(n,loc,parent=None):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def finish(o,n,ma,p,bev=.004):
 o.name=n;o.parent=p;o.data.materials.append(ma)
 if bev:
  mod=o.modifiers.new('Precision edge radius','BEVEL');mod.width=bev;mod.segments=2;mod.affect='EDGES';mod=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
 return o
def box(n,p,ma,x,y,z,w,d,h,bev=.004):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,n,ma,p,bev)
def cyl(n,p,ma,a,b,r=.012,verts=12):
 a,b=Vector(a),Vector(b);v=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=v.length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return finish(o,n,ma,p,.001)
def bolts(p,xs,zs,y):
 for x in xs:
  for z in zs:
   cyl('flush screw',p,steel,(x,y-.003,z),(x,y+.003,z),.009,8)
   box('screw slot',p,dark,x,y-.0034,z,.008,.001,.001,0)
def casing(p,w,h):
 # freestanding integrated module footprint, fastened to deck by recessed frame
 box('rear structural panel',p,al,0,.268,h/2,w-.03,.065,h-.075,.007)
 for s in [-1,1]:
  box('composite wall panel',p,paint,s*(w/2-.040),.005,h/2,.060,.565,h-.05,.009)
  box('protective edge extrusion',p,al,s*(w/2-.046),-.268,h/2,.045,.052,h-.08,.007)
 for zz in [.052,h-.045]:box('structural cap',p,al,0,.002,zz,w-.055,.56,.065,.010)
 box('recessed mounting plinth',p,dark,0,.02,.018,w-.12,.48,.035,.004)
 bolts(p,[-w/2+.058,w/2-.058],[.12,h-.12],-.296)
def panel(p,n,z,h,w,ma=paint):
 box(n+' face',p,ma,0,-.267,z,w,.046,h,.009)
 box(n+' inset lip',p,al,0,-.293,z-h/2+.016,w-.04,.009,.012,.002)
def handle(p,n,x,z,w):
 cyl(n+' grip',p,steel,(x-w/2,-.296,z),(x+w/2,-.296,z),.013)
 for dx in [-w/2,w/2]:cyl(n+' bracket',p,steel,(x+dx,-.277,z),(x+dx,-.296,z),.012)
water=empty('GALLEY_WATER',(0,0,0));casing(water,.83,1.40)
panel(water,'lower service drawer',.30,.40,.67);handle(water,'service drawer',0,.37,.25)
panel(water,'upper instrumentation',1.18,.31,.67);box('instrument bezel',water,dark,-.065,-.294,1.21,.46,.026,.20,.008)
box('instrument readout mounting surface',water,rub,-.065,-.309,1.21,.438,.001,.175,0)
# display anchor follows the face normal +Z in Three after glTF export.
empty('WATER_SCREEN',(-.065,-.310,1.21),water)
for x in [-.25,.14]:cyl('status light socket',water,steel,(x,-.297,1.08),(x,-.309,1.08),.012)
# open dispenser well, no opaque face across interior
box('dispenser well rear',water,dark,-.046,-.03,.78,.54,.04,.45,.009)
for s in [-1,1]:box('dispenser side',water,steel,-.046+s*.272,-.135,.79,.024,.25,.45,.006)
box('nozzle rail upper',water,steel,-.046,-.14,1.005,.56,.25,.040,.004)
box('drip tray',water,steel,-.046,-.15,.565,.56,.25,.034,.005)
for j in range(13):box('tray drainage slot',water,rub,-.046,-.252+j*.016,.583,.49,.008,.003,0)
cyl('nozzle pipe',water,steel,(-.045,-.10,1.00),(-.045,-.20,.925),.019,16)
cyl('nozzle tip',water,dark,(-.045,-.20,.925),(-.045,-.20,.893),.015,16)
lever=empty('WATER_LEVER',(.165,-.18,.93),water);cyl('hinge',lever,steel,(0,0,0),(.032,0,0),.018)
box('dispense lever',lever,teal,.018,-.054,-.018,.035,.13,.025,.007)
# visible retained drinking vessel
cyl('retained steel cup',water,steel,(-.045,-.19,.584),(-.045,-.19,.733),.060,20)
cyl('cup upper lip',water,dark,(-.045,-.19,.724),(-.045,-.19,.735),.063,20)
cyl('cup rim inner',water,al,(-.045,-.19,.732),(-.045,-.19,.737),.050,20)
# tank gauge recess and physical moving level strip
box('gauge black channel',water,dark,.303,-.281,.78,.080,.046,.42,.008)
for j in range(9):box('gauge engraved tick',water,al,.349,-.305,.589+j*.047,.014,.002,.004,0)
level=empty('WATER_LEVEL',(.300,-.310,.585),water);box('visible level fill',level,blue,0,0,.195,.047,.006,.390,.002)
# food locker, open restraint magazine, two finite pouches
food=empty('GALLEY_FOOD',(1.1,0,0));casing(food,.88,1.64)
panel(food,'lower ration storage',.28,.36,.71);handle(food,'ration storage',0,.34,.28)
panel(food,'inventory header',1.43,.31,.71);box('inventory bezel',food,dark,0,-.294,1.44,.59,.026,.21,.008);box('inventory readout mount',food,rub,0,-.309,1.44,.565,.001,.184,0);empty('FOOD_SCREEN',(0,-.310,1.44),food)
box('magazine well back',food,dark,0,-.015,.93,.72,.035,.70,.007)
for z in [.55,.89,1.235]:box('magazine shelf',food,steel,0,-.139,z,.72,.26,.033,.005)
for side in [-1,1]:box('magazine side rail',food,al,side*.355,-.139,.90,.035,.26,.70,.005)
# retained packages in separate pivots, pouch shapes and foil seam
for i,z in enumerate([.72,1.065]):
 pouch=empty('RATION_'+str(i+1),(0,-.15,z),food)
 box('sealed ration body',pouch,cloth,0,0,0,.58,.17,.252,.028)
 for dz in [-.115,.115]:box('crimped foil seam',pouch,seal,0,-.008,dz,.56,.19,.023,.006)
 box('meal label',pouch,white,-.080,-.089,.020,.31,.004,.115,.002)
 for j in range(7):box('inventory barcode',pouch,dark,-.202+j*.035,-.092,.027,.009,.001,.055,0)
 box('tear notch',pouch,teal,.20,-.09,.079,.065,.005,.035,.003)
 for x in [-.25,.25]:box('retention strap',food,dark,x,-.257,z,.026,.027,.285,.003)
# Static casing mesh batches by material, preserving animation groups.
for root in [water,food,lever,level,bpy.data.objects['RATION_1'],bpy.data.objects['RATION_2']]:
 meshes=[o for o in root.children if o.type=='MESH'];groups={}
 for o in meshes:groups.setdefault(o.data.materials[0].name,[]).append(o)
 for ma,objs in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:
   o.select_set(True);bpy.context.view_layer.objects.active=o
   for mod in list(o.modifiers):
    try:bpy.ops.object.modifier_apply(modifier=mod.name)
    except:pass
  bpy.context.view_layer.objects.active=objs[0]
  bpy.ops.object.join();o=bpy.context.object;o.name=root.name+' / '+ma
bpy.ops.wm.save_as_mainfile(filepath=D+'/assets/galley/surveyor-galley.blend')
bpy.ops.export_scene.gltf(filepath=D+'/assets/galley/surveyor-galley.glb',export_format='GLB',export_materials='EXPORT',export_animations=False)
# preview render
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=1250;scene.render.resolution_y=900;scene.render.resolution_percentage=100
world=scene.world;world.color=(.15,.15,.15)
def area(loc,energy,size,point):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
area((-2,-3.2,4),220,4,(.5,0,.8));area((3,-1,3.5),170,3,(.5,0,.8));area((.5,1,3),160,2,(.5,0,.8))
bpy.ops.object.camera_add(location=(2.7,-4.2,2.4));cam=bpy.context.object;cam.rotation_euler=(Vector((.55,0,.82))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.76;scene.camera=cam
scene.render.filepath=D+'/preview/galley-blender.png';bpy.ops.render.render(write_still=True)
