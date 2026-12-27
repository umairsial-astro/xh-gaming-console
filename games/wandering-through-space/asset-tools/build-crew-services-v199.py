import bpy, math, sys, json, os
from mathutils import Vector, Quaternion
A=sys.argv[sys.argv.index('--')+1:]; OUT=A[0]; LOW=A[1]=='low'; bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# All authored dimensions in actual existing game metre frame. Blender coordinates (X,-Z,Y).
M={}; static=[]; door_parts={}; active=None; col=[]; anchors={}
def mat(n,rgb,metal=0.,rough=.4,em=0.):
 m=bpy.data.materials.new(n);m.diffuse_color=(*rgb,1);m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
 if em:b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=em
 M[n]=m;return m
mat('Service Pearl Ceramic',(.56,.62,.65),.12,.47);mat('Service Brushed Silver',(.36,.44,.48),.78,.28);mat('Service Dark Graphite',(.039,.050,.055),.38,.46);mat('Service Rubber Deck',(.095,.107,.117),.02,.73);mat('Service Yellow Trim',(.88,.59,.035),.25,.34);mat('Service Warm Tube',(.99,.76,.24),.03,.24,1.4);mat('Service Ivory Labels',(.91,.91,.86),.0,.55);mat('Service Dark Labels',(.025,.032,.038),.01,.5);mat('Service Tool Anodized',(.16,.22,.24),.55,.36);mat('Service Container White',(.74,.79,.76),.12,.42);mat('Service Container Copper',(.62,.36,.18),.35,.45);mat('Service Display Glass',(.025,.06,.075),.1,.30);mat('Service Display Ink',(.43,.72,.72),.05,.44,.14)
# One authored original 1024×512 faceplate atlas, packed into editable .blend and embedded in GLB.
ATLAS='Service Original Faceplate Atlas';atlas=mat(ATLAS,(1,1,1),.48,.44)
img=bpy.data.images.load(os.path.join(os.path.dirname(OUT),'carrier-services','crew-surface-atlas-v196.png') if not os.path.exists(os.path.join(OUT,'crew-surface-atlas-v196.png')) else os.path.join(OUT,'crew-surface-atlas-v196.png'));img.pack();atlas.node_tree.links.new(atlas.node_tree.nodes.new('ShaderNodeTexImage').outputs['Color'],atlas.node_tree.nodes.get('Principled BSDF').inputs['Base Color']);node=next(n for n in atlas.node_tree.nodes if n.type=='TEX_IMAGE');node.image=img;node.interpolation='Linear'
def cv(v):return (v[0],-v[2],v[1])
def add(o,n,m):
 o.name=n;o.data.materials.append(M[m]);(door_parts.setdefault(active,[]) if active else static).append(o);return o
def box(n,c,s,m,bev=.014,collision=False):
 bpy.ops.mesh.primitive_cube_add(size=1,location=cv(c));o=bpy.context.object;o.dimensions=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bev and (not LOW or min(s)>.05 and any(k in n for k in ('drawer','low door','upper door','worktop machined','transport case','service bin','rack shelf','Light socket','Leaf'))):
  b=o.modifiers.new('Machined edges','BEVEL');b.width=min(bev,min(s)*.22);b.segments=1 if LOW else 2;bpy.ops.object.modifier_apply(modifier=b.name)
  w=o.modifiers.new('Weighted face normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=w.name)
 if collision:col.append(dict(id=n,center=c,size=s))
 return add(o,n,m)
def cyl(n,c,r,len_,axis,m,verts=None):
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts or (8 if LOW else 16),radius=r,depth=len_,location=cv(c));o=bpy.context.object;v=Vector(cv(axis));o.rotation_euler=Vector((0,0,1)).rotation_difference(v).to_euler();return add(o,n,m)
def text(n,txt,c,scale,face,m='Service Dark Labels'):
 # Text baseline horizontal X, vertical Y; outward normal is +Z or -Z.
 bpy.ops.object.text_add(location=cv(c));o=bpy.context.object;o.data.body=txt;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=scale;o.data.extrude=0;o.data.resolution_u=2;o.data.fill_mode='BOTH';o.rotation_euler=(math.pi/2,0,0) if face>0 else (math.pi/2,0,math.pi)
 bpy.ops.object.convert(target='MESH');return add(bpy.context.object,n,m)
def plate(n,c,w,h,tile,face,region=None):
 # Physically mounted printed plate on existing surface. UVs from actual viewing direction; no billboard.
 x,y,z=c;verts=[cv((x-face*w/2,y-h/2,z)),cv((x+face*w/2,y-h/2,z)),cv((x+face*w/2,y+h/2,z)),cv((x-face*w/2,y+h/2,z))];mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new();ix=(tile%4)*256;iy=(tile//4)*256;u0,v0,u1,v1=region or (2,2,254,254);coords=[((ix+u0)/1024,1-(iy+v1)/512),((ix+u1)/1024,1-(iy+v1)/512),((ix+u1)/1024,1-(iy+v0)/512),((ix+u0)/1024,1-(iy+v0)/512)]
 for i,loop in enumerate(uv.data):loop.uv=coords[i]
 o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);return add(o,n,ATLAS)
def topplate(n,c,w,h,tile):
 x,y,z=c;verts=[cv((x-w/2,y,z+h/2)),cv((x+w/2,y,z+h/2)),cv((x+w/2,y,z-h/2)),cv((x-w/2,y,z-h/2))];mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new();ix=(tile%4)*256;iy=(tile//4)*256;coords=[((ix+2)/1024,1-(iy+254)/512),((ix+254)/1024,1-(iy+254)/512),((ix+254)/1024,1-(iy+2)/512),((ix+2)/1024,1-(iy+2)/512)]
 for i,loop in enumerate(uv.data):loop.uv=coords[i]
 o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);return add(o,n,ATLAS)
def anchor(n,c):
 o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.location=cv(c);anchors[n]=list(c);return o
S='Service Brushed Silver';P='Service Pearl Ceramic';D='Service Dark Graphite';Y='Service Yellow Trim';L='Service Warm Tube';R='Service Rubber Deck';I='Service Ivory Labels';B='Service Dark Labels';T='Service Tool Anodized'
def tube(n,a,b,r,m):
 v=Vector([b[i]-a[i] for i in range(3)]);return cyl(n,tuple((a[i]+b[i])/2 for i in range(3)),r,v.length,v.normalized(),m)
def partition(s,gap0,gap1,name):
 z=s*.8
 for i,(a,b) in enumerate([(-10.40,gap0),(gap1,-7.78)]):
  if b-a>.04:
   box(name+' / Bulkhead '+str(i),((a+b)/2,1.5,z),(b-a,3,.14),P,collision=True)
   # Native corridor finish only on actual closed bulkhead face, not across the physical opening.
   if b-a>.37:
    n=max(1,math.ceil((b-a)/.77));step=(b-a)/n
    for j in range(n):plate(name+' / Corridor inset panel',(a+step*(j+.5),1.48,z-s*.073),step-.055,2.32,6,-s)

 # Offset the new forward wall into the existing Hatch 2 side pocket, preserving the entire original native doorway capsule clearance.
 # Physical offset connector aligns exactly with forward jamb, and the final side panel joins source pocket at z±.9.
 box(name+' / Forward offset return',(-7.745,1.5,s*.90),(.07,3,.34),P,collision=True)
 box(name+' / Native hatch pocket return',(-7.625,1.5,s*1.00),(.17,3,.14),P,collision=True)
 box(name+' / Header',((gap0+gap1)/2,2.675,z),(gap1-gap0,.65,.14),S,collision=True)
 for x in [gap0-.035,gap1+.035]:box(name+' / Frame jamb',(x,1.15,z),( .07,2.3,.21),S,collision=True)
 box(name+' / Recess sill',((gap0+gap1)/2,.008,z),(gap1-gap0,.016,.22),D,0)
 box(name+' / Door sign',((gap0+gap1)/2,2.56,z-s*.083),(gap1-gap0-.05,.25,.015),D)
 text(name+' / ID',name,((gap0+gap1)/2,2.56,z-s*.095),.115,-s,I)
 # Warm lighting attached to original ceiling, facing inside and visible in low native renderer.
 for x in [-9.95,-8.05]:
  box(name+' / Light rail',(x,2.90,s*1.83),(.12,.10,1.64),D)
  cyl(name+' / Warm tube',(x,2.82,s*1.83),.037,1.46,(0,0,1),L)
  for zz in [s*1.1,s*2.56]:box(name+' / Light socket',(x,2.83,zz),(.13,.15,.12),S)
 # Trim panels never intrude actor passage. Decorative finish only, original floor retained.
 for xx in [-10.12,-9.34,-8.56,-7.78]:
  box(name+' / Service wall panel',(xx,1.98,s*2.86),(.74,1.66,.065),P)
  plate(name+' / Native service wall inset',(xx,1.98,s*2.824),.71,1.60,6,-s)
  box(name+' / Wall shadow reveal',(xx,1.13,s*2.81),(.72,.035,.035),D)
 # Preserve actual source Cargo floor contact: tool-store mat covers only the verified free aisle, not reserved cargo footprint.
 mx,mw,edges=(-8.98,2.66,[-10.23,-7.73]) if s>0 else (-8.08,.82,[-8.46,-7.70])
 box(name+' / Floor non slip',(mx,.007,s*1.77),(mw,.014,1.83),R,0)
 for xx in edges:box(name+' / Floor safety edge',(xx,.016,s*1.77),(.035,.007,1.71),Y,0)
 for j in range(7):box(name+' / Anti-slip grooved strip',(mx,.016,s*(1.04+j*.24)),(mw-.12,.004,.018),D,0)
 # Rear and forward wall returns already supplied by adjacent room and hatch pocket. No new wall through original source.
 for xx in [-10.39,-7.56]:box(name+' / Interior trim',(xx,1.5,s*1.88),(.035,2.85,1.91),S)
partition(1,-9.87,-8.55,'GALLEY 03')
partition(-1,-8.58,-7.78,'TOOL STORE 04')
# Galley, source-fit compact crew kitchenette. Full-size 1.80m counter, no fake real systems.
# Actual open cabinet interior, inset sink well and machined worktop sections; collision retains exact original furniture envelopes.
col.extend([dict(id='Galley / cabinet carcass',center=(-9.13,.45,2.58),size=(2.10,.90,.56)),dict(id='Galley / worktop',center=(-9.13,.94,2.56),size=(2.16,.08,.65))])
for x in [-10.17,-8.09]:box('Galley / cabinet end panel',(x,.45,2.58),(.045,.90,.56),S)
box('Galley / cabinet back',(-9.13,.45,2.845),(2.10,.90,.03),S)
box('Galley / cabinet toe kick',(-9.13,.07,2.58),(2.1,.14,.56),D)
# Opening x[-9.98,-9.46] z[2.34,2.76]; visually recessed, no false flat sink plate.
for a,b,c,d in [(-10.21,-9.98,2.235,2.885),(-9.46,-8.05,2.235,2.885),(-9.98,-9.46,2.235,2.34),(-9.98,-9.46,2.76,2.885)]:box('Galley / worktop machined segment',((a+b)/2,.94,(c+d)/2),(b-a,.08,d-c),D)

for i,x in enumerate([-9.83,-9.14,-8.45]):
 box('Galley / recessed drawer '+str(i),(x,.65,2.286),(.65,.32,.028),S)
 plate('Galley / secured drawer face',(x,.65,2.2685),.60,.285,3,-1,(2,2,254,126))
 # Flush captive handle with visible anchor blocks rather than household pull bars.
 for dx in [-.105,.105]:box('Galley / drawer handle anchor',(x+dx,.635,2.246),(.046,.056,.03),D)
 tube('Galley / captive pull',(x-.108,.635,2.234),(x+.108,.635,2.234),.017,S)
 box('Galley / low door',(x,.25,2.286),(.65,.43,.028),S)
 plate('Galley / stow cassette plate',(x,.25,2.2685),.60,.39,3,-1,(2,130,254,254))
 cyl('Galley / captive latch base',(x+.20,.24,2.249),.052,.027,(0,0,1),D)
 box('Galley / yellow latch lever',(x+.20,.24,2.231),(.022,.076,.021),Y,.006)
 for dy in [-.115,.115]:box('Galley / visible hinge',(x-.287,.25+dy,2.251),(.036,.058,.025),S)
 box('Galley / compartment plate',(x-.11,.29,2.253),(.20,.075,.008),D)
 text('Galley / compartment marking',f'G-{i+1:02}',(x-.11,.29,2.247),.048,-1,I)
# Existing galley prep table and basin form physically readable props.
for x in [-9.982,-9.458]:box('Galley / sink flange',(x,.986,2.55),(.032,.024,.45),S)
for z in [2.323,2.777]:box('Galley / sink flange',(-9.72,.986,z),(.55,.024,.032),S)
# Tapered actual bowl geometry, independently authored game prop. Inner surface slopes to a visible recessed base.
verts=[cv(v) for v in [(-9.966,.975,2.34),(-9.474,.975,2.34),(-9.474,.975,2.76),(-9.966,.975,2.76),(-9.887,.805,2.41),(-9.553,.805,2.41),(-9.553,.805,2.69),(-9.887,.805,2.69)]]
mesh=bpy.data.meshes.new('Basin sloped metal well');mesh.from_pydata(verts,[],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]);mesh.update();o=bpy.data.objects.new('Galley / actual basin well',mesh);bpy.context.collection.objects.link(o);add(o,o.name,S)
cyl('Galley / visible drain',(-9.72,.808,2.55),.033,.006,(0,1,0),D)
for dz in [-.018,0,.018]:box('Galley / drain slot',(-9.72,.813,2.55+dz),(.035,.004,.005),S,0)

# Low profile mounted utility fixture, purely visual fictional galley equipment.
box('Galley / secured utility fixture',(-9.72,1.075,2.79),(.25,.16,.095),S)
cyl('Galley / captive nozzle pivot',(-9.72,1.15,2.735),.038,.045,(0,0,1),D)
tube('Galley / secured nozzle',(-9.72,1.15,2.71),(-9.72,1.10,2.64),.027,S)
# Physical basin guard and captive cover rail: no loose kitchen utensil props.
for x in [-9.96,-9.48]:tube('Galley / basin capture rail',(x,1.015,2.36),(x,1.015,2.74),.011,S)
box('Galley / preparation surface',(-8.92,1.006,2.55),(.66,.026,.44),D)
topplate('Galley / marked captive prep board',(-8.92,1.021,2.55),.60,.38,7)
for x in [-9.225,-8.615]:tube('Galley / work surface restraint rail',(x,1.067,2.36),(x,1.067,2.74),.012,S)
for x in [-9.225,-8.615]:
 for z in [2.36,2.74]:cyl('Galley / work rail mount',(x,1.040,z),.023,.046,(0,1,0),D)
# Visible dock cups and physical transport straps holding both sealed containers in place.
box('Galley / secured container dock',(-8.40,1.025,2.56),(.39,.055,.27),D)
for i,x in enumerate([-8.51,-8.29]):
 cyl('Galley / lower docking collar',(x,1.067,2.56),.093,.05,(0,1,0),S)
 cyl('Galley / captive drink container',(x,1.178,2.56),.066,.24,(0,1,0),'Service Container White');cyl('Galley / sealed cap',(x,1.31,2.56),.049,.035,(0,1,0),D)
 cyl('Galley / visible restraint collar',(x,1.18,2.56),.073,.038,(0,1,0),Y)
 for dx in [-.075,.075]:box('Galley / docking bracket',(x+dx,1.13,2.56),(.025,.145,.046),S)
 box('Galley / fixed retention catch',(x,1.18,2.485),(.043,.038,.018),D)

# Wall cabinets with individual actual seams and handles; clearance beneath counter.
box('Galley / upper wall cabinet',(-9.17,2.16,2.67),(2.12,.64,.40),S,collision=True)
for i,x in enumerate([-9.86,-9.16,-8.46]):
 box('Galley / upper equipment frame',(x,2.16,2.45),(.65,.58,.034),S)
 plate('Galley / actual equipment fascia',(x,2.16,2.43),.61,.54,[1,0,2][i],-1)
 if i==0:
  for j in range(6):box('Galley / actual meal cassette vent fin',(x,2.196-j*.026,2.414),(.408,.007,.015),D,.002)
 elif i==1:
  # Actual recessed-looking inspection frame, preserving printed static identity inside.
  for dx in [-.223,.223]:box('Galley / meal module window frame',(x+dx,2.147,2.416),(.014,.208,.021),S,.003)
  for yy in [2.254,2.040]:box('Galley / meal module window frame',(x,yy,2.416),(.448,.012,.021),S,.003)
 # Frame metal and captive visual latch catch, no invented operating system.
 for dx in [-.304,.304]:box('Galley / equipment metal rail',(x+dx,2.16,2.423),(.022,.54,.024),D)
 for dy in [-.263,.263]:box('Galley / equipment metal rail',(x,2.16+dy,2.423),(.61,.022,.024),D)
 cyl('Galley / upper captive latch',(x+.215,1.98,2.398),.045,.025,(0,0,1),D)
 box('Galley / upper latch yellow lever',(x+.215,1.98,2.38),(.018,.065,.023),Y,.004)
box('Galley / recessed stores identification plate',(-9.16,1.53,2.808),(1.34,.20,.035),D)
text('Galley / stores label','GALLEY / RESTRAIN STORES',(-9.16,1.53,2.786),.066,-1,I)
# Under-cabinet practical light, physically attached inside previous cabinet envelope.
box('Galley / work light rail',(-9.16,1.815,2.60),(1.80,.035,.08),D)
tube('Galley / warm work tube',(-10.02,1.788,2.60),(-8.30,1.788,2.60),.018,L)

# Actual existing source cargo belongs to the transit hall mesh, not crew section.
# Keep every original cargo face and the reserved v105 collision untouched. New storage props only occupy the verified clear rack above it.
# Tall slim tool shadow board above existing reserved crate floor collision. Added collision encompasses this rack only.
box('Tool store / vertical rack back',(-9.27,1.80,-2.70),(1.45,1.66,.16),D,collision=True)
plate('Tool store / actual tool board face',(-9.27,1.95,-2.616),1.36,.55,4,1)
for x in [-9.96,-8.58]:box('Tool store / rack upright',(x,1.8,-2.60),(.07,1.66,.09),S)
for y in [1.13,1.67,2.24]:box('Tool store / rack shelf',(-9.27,y,-2.50),(1.42,.055,.33),S,collision=True)
for i,x in enumerate([-9.73,-9.40,-9.07,-8.74]):
 box('Tool store / service bin',(x,1.32,-2.49),(.29,.30,.28),'Service Container Copper' if i==2 else 'Service Container White')
 box('Tool store / drawer tab',(x,1.32,-2.336),(.095,.05,.026),D)
 box('Tool store / bin restraint catch',(x+.085,1.40,-2.334),(.055,.06,.024),Y)
 box('Tool store / bin printed panel',(x,1.22,-2.336),(.19,.06,.008),D)
 text('Tool store / bin ID',f'T-{i+1:02}',(x,1.22,-2.329),.044,1,I)
# Four distinct recognisable hand-tool silhouettes, nonoperational visual props.
def hexring(n,x,y,z,r,inner):
 pts=[];f=[];segments=6 if LOW else 12
 for Z in [z-.018,z+.018]:
  for rad in [r,inner]:
   for k in range(segments):a=2*math.pi*k/segments;pts.append(cv((x+rad*math.cos(a),y+rad*math.sin(a),Z)))
 N=segments
 for k in range(N):j=(k+1)%N;f.extend([(k,j,N+j,N+k),(2*N+k,3*N+k,3*N+j,2*N+j),(k,2*N+k,2*N+j,j),(N+k,N+j,3*N+j,3*N+k)])
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(pts,[],f);mesh.update();o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);add(o,n,S)
# ring spanner
x=-9.72;tube('Tool / ring spanner shaft',(x,1.79,-2.57),(x,2.06,-2.57),.026,S);hexring('Tool / spanner ring',x,2.08,-2.57,.062,.032);hexring('Tool / small spanner ring',x,1.76,-2.57,.05,.025)
# ratchet handle with cylindrical socket silhouette
x=-9.43;tube('Tool / ratchet shaft',(x,1.78,-2.57),(x,2.04,-2.57),.027,T);cyl('Tool / ratchet circular head',(x,2.075,-2.57),.061,.043,(0,0,1),S);cyl('Tool / ratchet square-drive cap',(x,2.075,-2.539),.022,.022,(0,0,1),D,4)
# soft-face hammer
x=-9.14;tube('Tool / hammer handle',(x,1.78,-2.57),(x,2.06,-2.57),.024,T);tube('Tool / hammer head',(x-.076,2.085,-2.57),(x+.076,2.085,-2.57),.039,S);cyl('Tool / hammer end cap',(x+.075,2.085,-2.57),.042,.026,(1,0,0),D)
# simple measuring caliper silhouette
x=-8.85;box('Tool / caliper scale',(x,1.92,-2.57),(.035,.31,.025),S);box('Tool / caliper fixed jaw',(x+.043,2.068,-2.57),(.11,.023,.027),S);box('Tool / caliper movable jaw',(x+.043,1.90,-2.57),(.11,.022,.027),S);box('Tool / caliper movable slide',(x,1.90,-2.535),(.068,.07,.043),T)
for x in [-9.72,-9.43,-9.14,-8.85]:box('Tool store / secured retainer',(x,1.84,-2.525),(.105,.068,.055),Y)

box('Tool store / storage label',(-9.26,2.44,-2.60),(1.30,.23,.035),D)
text('Tool store / storage ID','EQUIPMENT 04',(-9.26,2.44,-2.576),.10,1,I)
# Actual overhead corridor practicals fit the verified empty native crew ceiling span x−10.3..−7.65,z±.49,y2.76..2.94; source floor/ceiling and door collision unchanged.
for side,n in [(1,'Galley'),(-1,'Tool store')]:
 box(n+' / Corridor practical rail',(-8.98,2.950,side*.49),(2.38,.085,.10),D,.004)
 tube(n+' / Corridor warm tube',(-10.08,2.875,side*.49),(-7.88,2.875,side*.49),.031,L)
 for x in [-10.12,-7.84]:box(n+' / Corridor practical socket',(x,2.908,side*.49),(.10,.135,.12),S,.005)
# Physical inspection position inside the accessible source aisle.
anchor('ANCHOR_galley_entry',(-9.21,0,1.14));anchor('ANCHOR_galley_counter',(-9.21,0,1.80));anchor('ANCHOR_tool_store_entry',(-8.18,0,-1.15));anchor('ANCHOR_tool_store_inspect',(-8.10,0,-1.80))
# Animated door leaves: split pocket on galley, single sliding leaf on tool store.
for id,x,w,s in [('Galley_L',-9.54,.66,1),('Galley_R',-8.88,.66,1),('Tool_Leaf',-8.18,.80,-1)]:
 active=id;z=s*.80;box(id+' / Leaf',(x,1.15,z),(w-.025,2.27,.10),S)
 if id=='Galley_L':
  box(id+' / Centre seal',(-9.21,1.15,z),(.040,2.27,.09),D,0)
  box(id+' / Aft closed-jamb seal',(-9.864,1.15,z),(.040,2.27,.09),D,0)
 elif id=='Galley_R':box(id+' / Forward closed-jamb seal',(-8.556,1.15,z),(.040,2.27,.09),D,0)
 else:
  for xx in [-8.574,-7.786]:box(id+' / Closed-jamb seal',(xx,1.15,z),(.040,2.27,.09),D,0)

 box(id+' / Outer panel',(x,1.15,z-s*.059),(w-.10,2.08,.02),P)
 box(id+' / Inner panel',(x,1.15,z+s*.059),(w-.10,2.08,.02),P)
 for zz in [z-.078,z+.078]:
  box(id+' / Pull',(x,1.13,zz),(.04,.25,.032),D)
  box(id+' / Low caution',(x,.34,zz),(w-.12,.048,.012),Y)
 active=None
# Keep editable native source separate objects in .blend. Export merged material batches for browser.
bpy.context.scene.world.color=(.24,.24,.24)
if not LOW:bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'astra-crew-services.blend'))
def merge_group(obs,name,parent=None):
 buckets={}
 for o in obs:buckets.setdefault(o.data.materials[0].name,[]).append(o)
 for material,select in sorted(buckets.items()):
  bpy.ops.object.select_all(action='DESELECT')
  for o in select:o.select_set(True)
  bpy.context.view_layer.objects.active=select[0];bpy.ops.object.join();o=bpy.context.object;o.name=name+' / '+material
  if parent:
   world=o.matrix_world.copy();o.parent=parent;o.matrix_world=world
# Separate room-local batches, allowing ordinary source frustum culling without hiding geometry.
# Separate only actual furnished rear-wall assets from physical opaque room enclosure.
# Exact door, source corridor, floor, wall finishes, tube lighting and rack room boundary always remain present.
galley_fixed=[o for o in static if o.name.startswith('GALLEY 03') or o.name.startswith('Galley / Corridor')]
tools_fixed=[o for o in static if o.name.startswith('TOOL STORE 04') or o.name.startswith('Tool store / Corridor')]
galley_furn=[o for o in static if o not in galley_fixed and o not in tools_fixed and o.name.startswith('Galley /')]
tools_furn=[o for o in static if o not in galley_fixed and o not in tools_fixed and o not in galley_furn]
merge_group(galley_fixed,'Galley fixed');merge_group(tools_fixed,'Tool store fixed')
for id,obs in [('galley',galley_furn),('tools',tools_furn)]:
 parent=bpy.data.objects.new('SERVICE_FURNITURE_'+id,None);bpy.context.collection.objects.link(parent);merge_group(obs,id+' furniture',parent)

for n,obs in door_parts.items():
 p=bpy.data.objects.new('DOOR_'+n,None);bpy.context.collection.objects.link(p);merge_group(obs,n,p)
out=os.path.join(OUT,'astra-crew-services-'+('low' if LOW else 'high')+'.glb');bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_apply=True)
json.dump(dict(anchors=anchors,collision=col),open(os.path.join(OUT,'layout-'+('low' if LOW else 'high')+'.json'),'w'),indent=2)
print('DONE',out)
