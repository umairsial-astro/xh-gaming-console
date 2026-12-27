"""Rebuild editable Neptune and compact GLB using the supplied extracted mesh.
blender --background --factory-startup --threads 2 --python build_neptune.py -- --out DIR [--render]
Preparation from a new copy of the source USDZ: see prepare_neptune.py.
No download, no baked axial tilt; Blender Z-up becomes glTF Y-up.
"""
import argparse,gzip,json,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,default=Path(__file__).resolve().parent);p.add_argument('--render',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
a.out=a.out.resolve();bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.preferences.filepaths.save_version=0
with gzip.open(a.out/'source-globe.json.gz','rt') as f:src=json.load(f)
polar=24341/24764
verts=[]
for pnt in src['points']:
 v=Vector(pnt).normalized();verts.append((v.x,v.y,v.z*polar))
mesh=bpy.data.meshes.new('Neptune_Supplied_Cloud_Mesh');mesh.from_pydata(verts,[],src['faces']);mesh.update()
o=bpy.data.objects.new('Neptune_Cloud_Deck',mesh);bpy.context.collection.objects.link(o)
uv=mesh.uv_layers.new(name='UVMap')
for poly in mesh.polygons:
 poly.use_smooth=True
 for li in poly.loop_indices:uv.data[li].uv=src['uv'][mesh.loops[li].vertex_index]
# Keep cloud atlas topology exactly; most optimization removes 220k+ decorative ring triangles.
bpy.context.view_layer.objects.active=o;o.select_set(True)
# No collapse modifier: source polar island UVs require exact topology.
# Keep the surface an ellipsoid, rather than polygon chord positions after collapse.
for v in o.data.vertices:
 q=Vector((v.co.x,v.co.y,v.co.z/polar)).normalized();v.co=(q.x,q.y,q.z*polar)
for poly in o.data.polygons:poly.use_smooth=True
# Analytic ellipsoid normals eliminate artificial hard edges at duplicated atlas islands.
o.data.normals_split_custom_set_from_vertices([Vector((v.co.x,v.co.y,v.co.z/(polar*polar))).normalized() for v in o.data.vertices])
mat=bpy.data.materials.new('Neptune_Opaque_Pale_Clouds');mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=1;bs.inputs['Metallic'].default_value=0;bs.inputs['Specular IOR Level'].default_value=.15;bs.inputs['Alpha'].default_value=1
tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(a.out/'neptune-clouds-2k.jpg'));tex.image.colorspace_settings.name='sRGB';mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);o.data.materials.append(mat)
o['opaqueCloudBase']=True;o['landable']=False;o['equatorialRadiusKm']=24764;o['polarRadiusKm']=24341;o['referencePressurePa']=100000;o['tiltBaked']=False;o['colorCalibration']='illustrative pale-blue balance, not calibrated';o['sourceAuthor']='Nestaeric';o['sourceLicense']='CC-BY-4.0';o['sourceURL']='https://sketchfab.com/3d-models/neptune-2a6f9ccc5c724a709912774caa197b77';o['surfaceKind']='atmospheric-reference-ellipsoid'
root=bpy.data.objects.new('Neptune_Visual',None);bpy.context.collection.objects.link(root);o.parent=root
bands=[('Galle',40900,42900,.0001),('LeVerrier',53160,53240,.01),('Lassell',53200,57200,.0001),('Arago',57160,57240,.003),('Adams',62925.5,62940.5,.03)]
for name,r0,r1,tau in bands:
 vs=[];fs=[];n=384
 for i in range(n):
  ang=2*math.pi*i/n
  for r in [r0/24764,r1/24764]:vs.append((r*math.cos(ang),r*math.sin(ang),0))
 for i in range(n):j=(i+1)%n;fs.append((2*i,2*j,2*j+1,2*i+1))
 me=bpy.data.meshes.new('Neptune_'+name+'_Ring');me.from_pydata(vs,[],fs);me.update();ob=bpy.data.objects.new('Neptune_Ring_'+name,me);bpy.context.collection.objects.link(ob);ob.parent=root
 rm=bpy.data.materials.new('Neptune_'+name+'_Dark_Dust');rm.use_nodes=True;pr=rm.node_tree.nodes.get('Principled BSDF');pr.inputs['Base Color'].default_value=(.10,.09,.085,1);pr.inputs['Roughness'].default_value=1;pr.inputs['Alpha'].default_value=1-math.exp(-tau);rm.surface_render_method='DITHERED';rm.use_backface_culling=False;ob.data.materials.append(rm)
 ob['referenceRadiusKm']=(r0+r1)/2;ob['displayTau']=tau;ob['tiltBaked']=False;ob['note']='Faint illustrative scattering; no current arc locations inferred.'
root['sourceAuthor']='Nestaeric';root['sourceLicense']='CC-BY-4.0';root['sourceURL']='https://sketchfab.com/3d-models/neptune-2a6f9ccc5c724a709912774caa197b77';root['axialTiltAppliedByRuntimeDeg']=28.32;root['upAxisOnExport']='Y';root['globeEquatorialRadius']=1
for im in bpy.data.images:
 if im.source=='FILE':im.pack()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(a.out/'neptune.glb'),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_cameras=False,export_lights=False,export_animations=False)
# Preview scene remains editable in .blend, while lamps/cameras are excluded from GLB.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=False;scene.render.resolution_x=800;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Deep Space');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.003,.004,.006,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.12
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0
ld=bpy.data.lights.new('Sun','SUN');ld.energy=2.5;ld.angle=.025;lo=bpy.data.objects.new('Sun',ld);bpy.context.collection.objects.link(lo);lo.rotation_euler=Vector((-4,1,-5)).to_track_quat('-Z','Y').to_euler()
camd=bpy.data.cameras.new('Neptune_Review_Camera');cam=bpy.data.objects.new('Neptune_Review_Camera',camd);bpy.context.collection.objects.link(cam);cam.location=(6.0,3.0,2.0);cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler();camd.type='ORTHO';camd.ortho_scale=2.65;scene.camera=cam
# Slight fill is preview-only, preserving an opaque terminator.
filld=bpy.data.lights.new('Review_Fill','AREA');filld.energy=8;filld.shape='DISK';filld.size=4;fill=bpy.data.objects.new('Review_Fill',filld);bpy.context.collection.objects.link(fill);fill.location=(5,2,3);fill.rotation_euler=(-fill.location).to_track_quat('-Z','Y').to_euler()
scene['reviewLighting']='Illustrative neutral studio sun; not irradiance calibrated.';scene['scienceLimit']='No live weather; map is user-provided art. See research.md.'
bpy.ops.wm.save_as_mainfile(filepath=str(a.out/'neptune.blend'),compress=True)
report={'sourcePoints':len(src['points']),'sourceFaces':len(src['faces']),'outputGlobeVertices':len(o.data.vertices),'outputGlobeTriangles':sum(len(p.vertices)-2 for p in o.data.polygons),'globeEquatorialRadius':1,'globePolarRadius':polar,'upAxisGLB':'Y','tiltBaked':False,'textureDimensions':list(tex.image.size),'opaqueCloudDeck':True,'ringMeshes':len(bands),'glbBytes':(a.out/'neptune.glb').stat().st_size}
(a.out/'build-report.json').write_text(json.dumps(report,indent=2)+'\n');print('NEPTUNE_BUILD',json.dumps(report))
if a.render:
 scene.render.filepath=str(a.out/'neptune-preview.png');bpy.ops.render.render(write_still=True)
 camd.ortho_scale=5.9;scene.render.filepath=str(a.out/'neptune-rings-preview.png');bpy.ops.render.render(write_still=True)
