"""Rebuild Pluto using Blender 4.3+: blender -b --threads 2 --python build_pluto.py
The included source-globe.npz contains the normalized supplied OBJ geometry.
No external downloads are required. All terrain is an original reconstruction.
"""
import bpy, math, json, random
import numpy as np
from pathlib import Path
from mathutils import Vector, noise
ROOT=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
random.seed(11883)

def material(name,color,rough=.9):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=0;return m
def mesh(name,vertices,faces,mat):
 d=bpy.data.meshes.new(name);d.from_pydata(vertices,[],faces);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);d.materials.append(mat);return o
def selected(objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
def export(name,objects):
 selected(objects);bpy.ops.export_scene.gltf(filepath=str(ROOT/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_cameras=False,export_lights=False)
def uv_map(o):
 uv=o.data.uv_layers.new(name='Geographic_equirectangular')
 for f in o.data.polygons:
  values=[]
  for li in f.loop_indices:
   co=o.data.vertices[o.data.loops[li].vertex_index].co.normalized();values.append([(math.atan2(co.y,co.x)/(2*math.pi)+.5)%1,.5+math.asin(max(-1,min(1,co.z)))/math.pi])
  if max(x[0] for x in values)-min(x[0] for x in values)>.5:
   for x in values:
    if x[0]<.5:x[0]+=1
  for i,x in enumerate(values):
   if x[1]<.00001 or x[1]>.99999:x[0]=sum(v[0] for j,v in enumerate(values) if j!=i)/max(1,len(values)-1)
  for li,x in zip(f.loop_indices,values):uv.data[li].uv=x
 return uv

src=np.load(ROOT/'source-globe.npz');v=src['vertices'];vertices=[(float(x),float(-z),float(y)) for x,y,z in v]
surfaceMat=material('Pluto_Supplied_Color_With_NoData_Mask',(1,1,1));image=bpy.data.images.load(str(ROOT/'pluto-color-2k.jpg'));image.pack();tex=surfaceMat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image;surfaceMat.node_tree.links.new(tex.outputs['Color'],surfaceMat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
globe=mesh('Pluto_Surface',vertices,src['triangles'].tolist(),surfaceMat);uv_map(globe)
for f in globe.data.polygons:f.use_smooth=True
globe['provenance']='Supplied Pluto OBJ sphere with repaired geographic UV/material binding. Charcoal denotes absent map coverage.';globe['tiltBaked']=False;globe['equatorialRadius']=1
export('pluto',[globe])

ice=material('Pluto_Nitrogen_Ice',(0.63,.59,.51),.94);dirty=material('Pluto_Water_Ice_Organic_Dust',(.23,.19,.16),.87);frost=material('Pluto_Water_Ice_Frost',(.54,.55,.54),.86)
ice.use_nodes=True;vertex=ice.node_tree.nodes.new('ShaderNodeVertexColor');vertex.layer_name='Terrain_Color';ice.node_tree.links.new(vertex.outputs['Color'],ice.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
pits=[(random.uniform(-115,115),random.uniform(-115,115),random.uniform(1.2,4.2),random.uniform(.15,.6)) for _ in range(95)]
def local_height(x,y):
 # One fragment of a margin. Actual 16–40 km convection cells are not shrunk.
 margin=x-42-7*math.sin(y/63)
 z=.002*x+.003*y+.22*noise.noise(Vector((x*.035,y*.035,4)))+.07*noise.noise(Vector((x*.31,y*.31,14)))-1.7*math.exp(-(margin/9)**2)+.32*math.exp(-((abs(margin)-15)/3.5)**2)
 for px,py,r,d in pits:
  q=((x-px)**2+(y-py)**2)/(r*r)
  if q<12:z-=d*math.exp(-q)
 return z
n=121;verts=[];faces=[];colors=[]
for j in range(n):
 for i in range(n):
  x=-120+i*2;y=-120+j*2;z=local_height(x,y);verts.append((x,y,z));grain=.055*noise.noise(Vector((x*.18,y*.18,14)))+.025*noise.noise(Vector((x*.71,y*.71,4)));margin=math.exp(-((x-42-7*math.sin(y/63))/8)**2);colors.append((.63+grain-.18*margin,.60+grain-.19*margin,.53+grain-.17*margin,1))
for j in range(n-1):
 for i in range(n-1):a=j*n+i;faces.extend([(a,a+1,a+n),(a+1,a+n+1,a+n)])
terrain=mesh('Pluto_Nitrogen_Ice_Margin',verts,faces,ice);c=terrain.data.color_attributes.new(name='Terrain_Color',type='FLOAT_COLOR',domain='POINT')
for i,color in enumerate(colors):c.data[i].color=color
for f in terrain.data.polygons:f.use_smooth=True
terrain['georeferenced']=False;terrain['extentMetres']=240;terrain['meaning']='Original local margin reconstruction, not a shrunk entire convection cell.'
blocks=[]
for i in range(24):
 x=42+random.uniform(-16,16);y=random.uniform(-115,115);radius=random.uniform(.7,3.6)
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(x,y,local_height(x,y)+radius*.31));o=bpy.context.object;o.name='Pluto_Water_Ice_Fragment_%02d'%i;o.scale=(radius*1.35,radius*.8,radius*.7);o.rotation_euler=(random.uniform(-.4,.4),random.uniform(-.5,.5),random.random()*6.28);o.data.materials.append(dirty);o.data.materials.append(frost)
 for f in o.data.polygons:f.material_index=1 if f.normal.z>.3 else 0
 blocks.append(o)
selected(blocks);bpy.ops.object.join();joined=bpy.context.object;joined.name='Pluto_Water_Ice_Fragments';bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);blocks=[joined]
export('pluto-ice-terrain',[terrain]+blocks)

# Optional region viewer: actual kilometre scale, not used as the local walking tile.
sites=[(x*22000+random.uniform(-5000,5000),y*22000+random.uniform(-5000,5000)) for x in range(-3,4) for y in range(-3,4)]
rn=121;rv=[];rf=[];rc=[]
for j in range(rn):
 for i in range(rn):
  x=-40000+i*80000/(rn-1);y=-40000+j*80000/(rn-1);dist=sorted(math.hypot(x-a,y-b) for a,b in sites);edge=(dist[1]-dist[0])*.5
  h=60*(1-math.exp(-edge/3200))-30*math.exp(-(edge/400)**2)+5*math.sin(x/9000)*math.cos(y/11000)
  rv.append((x,y,h));shade=.52+.16*(1-math.exp(-edge/2000));rc.append((shade,shade*.96,shade*.86,1))
for j in range(rn-1):
 for i in range(rn-1):a=j*rn+i;rf.extend([(a,a+1,a+rn),(a+1,a+rn+1,a+rn)])
regional=mesh('Pluto_Cellular_Ice_Region_80km',rv,rf,ice);c=regional.data.color_attributes.new(name='Terrain_Color',type='FLOAT_COLOR',domain='POINT')
for i,color in enumerate(rc):c.data[i].color=color
for f in regional.data.polygons:f.use_smooth=True
regional['georeferenced']=False;regional['extentMetres']=80000;regional['cellScaleMetres']='approximately 16000–40000';regional['meaning']='Illustrative regional context; not a measured DEM'
export('pluto-cellular-region',[regional])

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.world=bpy.data.worlds.new('Pluto dark sky');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.015,.015,.015,1)
bpy.ops.object.light_add(type='SUN',location=(5,-5,8));sun=bpy.context.object;sun.name='Inspection Sun';sun.data.energy=2.5;sun.data.angle=.005;sun.rotation_euler=(-Vector((4,-6,6))).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3.2,-1.6,1.5));cam=bpy.context.object;cam.name='Inspection Camera';cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.7;scene.camera=cam
scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100
for o in [terrain,regional]+blocks:o.hide_render=True
selected([globe]);bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'pluto.blend'),compress=True)
scene.render.filepath=str(ROOT/'pluto-preview.png');bpy.ops.render.render(write_still=True)
globe.hide_render=True;terrain.hide_render=False
for o in blocks:o.hide_render=False
cam.location=(170,-190,125);cam.rotation_euler=(Vector((15,0,-.2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=295;cam.data.clip_end=1000
scene.render.filepath=str(ROOT/'pluto-terrain-preview.png');bpy.ops.render.render(write_still=True)
manifest={'authoring':'Blender '+bpy.app.version_string,'globe':{'nodes':['Pluto_Surface'],'radius':1,'up':'Y','tiltBaked':False,'triangles':len(src['triangles']),'textureSize':[2048,1024]},'localTerrain':{'nodes':['Pluto_Nitrogen_Ice_Margin']+[o.name for o in blocks],'metreFootprint':[240,240],'georeferenced':False,'triangles':len(faces)+sum(len(o.data.polygons) for o in blocks)},'region':{'metreFootprint':[80000,80000],'georeferenced':False,'triangles':len(rf)},'sourceLimits':'Absent image coverage is a charcoal mask. Terrain is original reconstruction.'}
(ROOT/'build-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('PLUTO_COMPLETE',[(p.name,p.stat().st_size) for p in ROOT.glob('*.glb')],flush=True)
