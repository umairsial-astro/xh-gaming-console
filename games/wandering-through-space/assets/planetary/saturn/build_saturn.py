"""Portable Blender rebuild from the user supplied Saturn archive.
Usage: blender --background --threads 2 --python build_saturn.py -- --source /path/to/saturn-20-major-moons-8k.zip --output /path/to/assets/planetary/saturn [--render]
All geometry is normalized in Blender Z-up, exported glTF Y-up; no axial tilt.
"""
import bpy, math, json, argparse, sys, zipfile, tempfile
from pathlib import Path
from mathutils import Vector, Matrix
p=argparse.ArgumentParser(); p.add_argument('--source',required=True); p.add_argument('--output',default=str(Path(__file__).parent)); p.add_argument('--render',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]); out=Path(a.output).resolve(); out.mkdir(parents=True,exist_ok=True); (out/'moons').mkdir(exist_ok=True)
source=Path(a.source).resolve(); scratch=None
if source.is_file() and source.suffix.lower()=='.zip':
 scratch=tempfile.TemporaryDirectory(prefix='saturn-build-'); source_dir=Path(scratch.name)
 with zipfile.ZipFile(source) as z:
  for info in z.infolist():
   dest=(source_dir/info.filename).resolve()
   if not dest.is_relative_to(source_dir): raise ValueError('Unsafe archive path')
  z.extractall(source_dir)
else: source_dir=source
model=next(source_dir.rglob('Saturn_System_Final_Emissive_Ring.glb')); textures=next(source_dir.rglob('8k_saturn..jpg')).parent
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(model))
# Keep copies of provided mesh data, discard all source view/orbit transforms and emission.
names=['Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus','Hyperion','Phoebe','Janus','Epimetheus','Prometheus','Pandora','Atlas','Pan','Helene','Telesto','Calypso','Daphnis','Methone']
original={n:bpy.data.objects[n].data.copy() for n in ['Saturn']+names}
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
for m in list(bpy.data.materials): bpy.data.materials.remove(m)
for im in list(bpy.data.images): bpy.data.images.remove(im)
for act in list(bpy.data.actions): bpy.data.actions.remove(act)
sc=bpy.context.scene; sc.name='SATURN_REFERENCE_ASSETS'; sc.world=bpy.data.worlds.new('Dark_space')
clouds=bpy.data.collections.new('Saturn_globe'); sc.collection.children.link(clouds)
moons=bpy.data.collections.new('Optional_moons_no_ephemerides'); sc.collection.children.link(moons)

def image(src,dest):
 im=bpy.data.images.load(str(textures/src),check_existing=False); w,h=im.size; scale=min(1,2048/max(w,h)); im.scale(round(w*scale),round(h*scale)); im.filepath_raw=str(out/dest); im.file_format='JPEG'; im.save(); im.pack(); return im

def material(name,color=(.65,.63,.57,1),im=None,alpha=False):
 m=bpy.data.materials.new(name); m.use_nodes=True; m.diffuse_color=color; m.use_backface_culling=False
 bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=color; bs.inputs['Metallic'].default_value=0; bs.inputs['Roughness'].default_value=.95; bs.inputs['Specular IOR Level'].default_value=.08
 if im:
  t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.links.new(t.outputs['Color'],bs.inputs['Base Color'])
  if alpha:m.node_tree.links.new(t.outputs['Alpha'],bs.inputs['Alpha'])
 else: bs.inputs['Alpha'].default_value=color[3]
 if alpha:
  m.surface_render_method='DITHERED'; m.use_transparency_overlap=False
 return m

def object_mesh(name,data,collection):
 o=bpy.data.objects.new(name,data); collection.objects.link(o); o.data.materials.clear()
 for f in o.data.polygons:f.use_smooth=True
 return o

def export(objects,path):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.hide_set(False); o.hide_viewport=False; o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_image_format='AUTO')

sat=object_mesh('Saturn_Cloud_Deck',original['Saturn'],clouds)
# Imported glTF data is already converted to Blender Z-up. Strip inherited node scale.
for v in sat.data.vertices: v.co.z*=54364/60268
sat.data.materials.append(material('Saturn_Opaque_Clouds',im=image('8k_saturn..jpg','saturn-clouds-2k.jpg')))
sat['opaqueCloudBase']=True; sat['landable']=False; sat['tiltBaked']=False; sat['mapRegistration']='Unknown source longitude and epoch'
# NASA PDS ring radial boundaries. Fine variation is illustrative, not an occultation profile.
rmin,rmax=66900,140612; width=2048; height=8
ringim=bpy.data.images.new('Saturn_Radial_Optical_Profile',width=width,height=height,alpha=True)
pixels=[]
def optical(r):
 tau=0; col=(.65,.61,.53)
 if r<74491:tau=.0002;col=(.37,.35,.31)
 elif r<91975:tau=.17+.08*math.sin(r/730)+.035*math.sin(r/93);col=(.62,.59,.53)
 elif r<117570:tau=1.25+.55*math.sin(r/1700)+.20*math.sin(r/153);col=(.83,.79,.70)
 elif r<122050:tau=.035+.025*math.sin(r/380)**2;col=(.50,.47,.42)
 elif r<136770:tau=.62+.16*math.sin(r/790)+.07*math.sin(r/72);col=(.75,.72,.66)
 elif r<139826:tau=.0001;col=(.49,.47,.42)
 else:tau=.025+.14*math.exp(-((r-140224)/70)**2);col=(.80,.77,.70)
 for lo,hi in [(77748,77926),(87343,87610),(117570,117930),(133423,133745),(136487,136522)]:
  if lo<=r<=hi:tau=0
 # Add broad approximations of the Titan and Maxwell ringlets only where resolved.
 if 77867<=r<=77890 or 87480<=r<=87539:tau=1.5
 fine=.97+.03*math.sin(r/43)
 return tuple(c*fine for c in col)+(1-math.exp(-max(0,tau)),)
row=[optical(rmin+(rmax-rmin)*i/(width-1)) for i in range(width)]
for y in range(height):
 for c in row:pixels.extend(c)
ringim.pixels.foreach_set(pixels); ringim.filepath_raw=str(out/'saturn-rings-radial-2k.png'); ringim.file_format='PNG';ringim.save();ringim.pack()
# Adaptive radial geometry at important discontinuities; alpha also samples ringlets.
radii=sorted(set([rmin,rmax,74491,91975,117570,122050,133423,133745,136487,136522,136770,139826]+[rmin+(rmax-rmin)*i/16 for i in range(17)]))
verts=[];faces=[];uvs=[];n=256
for r in radii:
 for i in range(n+1):
  t=i/n*math.tau; verts.append((math.cos(t)*r/60268,math.sin(t)*r/60268,0));uvs.append(((r-rmin)/(rmax-rmin),.5))
for j in range(len(radii)-1):
 mid=(radii[j]+radii[j+1])/2
 if 133423<mid<133745 or 136487<mid<136522:continue
 for i in range(n):
  k=j*(n+1)+i;faces.append((k,k+n+1,k+n+2,k+1))
mesh=bpy.data.meshes.new('Reference_annuli');mesh.from_pydata(verts,[],faces);mesh.update();uv=mesh.uv_layers.new(name='Radial_profile')
for f in mesh.polygons:
 for li in f.loop_indices:uv.data[li].uv=uvs[mesh.loops[li].vertex_index]
ring=object_mesh('Saturn_Rings',mesh,clouds);ring.data.materials.append(material('Reflective_icy_rings_no_emission',im=ringim,alpha=True));ring['radialReference']='NASA PDS Ring-Moon Systems Node';ring['opticalSampling']='Illustrative opacity within published reference ranges';ring['tiltBaked']=False
# Faint illustrative atmospheric polar jet, separate from the mandatory opaque deck.
verts=[];faces=[];n=192
for edge in [-1,1]:
 for i in range(n+1):
  lon=i/n*math.tau; lat=math.radians(78+.8*math.cos(lon*6)+edge*.65); r=1.003
  verts.append((r*math.cos(lat)*math.cos(lon),r*math.cos(lat)*math.sin(lon),r*(54364/60268)*math.sin(lat)))
for i in range(n):faces.append((i,i+1,i+n+2,i+n+1))
mesh=bpy.data.meshes.new('Polar_hexagonal_wave');mesh.from_pydata(verts,[],faces);mesh.update();polar=object_mesh('Saturn_Polar_Atmosphere',mesh,clouds);polar.data.materials.append(material('Illustrative_polar_jet',(.22,.31,.29,.22),alpha=True));polar['registration']='Illustrative, not epoch or longitude registered';polar['optionalWeatherLayer']=True
# Preserve each supplied moon as an independent asset. No source orbit phase survives.
mapfiles={'Mimas':'mimas.jpg','Enceladus':'enc.jpg','Tethys':'tethys_1.jpg','Dione':'Dione_Color_Map.jpg','Rhea':'rhea_color_.1.jpg','Titan':'titan_map_improved_by_mapperpro_dfygq2l.png','Iapetus':'lapi.jpg'}
semiaxes={'Mimas':[208,197,191],'Enceladus':[257,251,248],'Tethys':[538,528,526],'Dione':[563,561,560],'Rhea':[765,763,762],'Titan':[2575]*3,'Iapetus':[746,746,712],'Hyperion':[180,133,103],'Phoebe':[109,109,102],'Janus':[102,93,76],'Epimetheus':[65,57,53],'Prometheus':[68,40,30],'Pandora':[52,41,32],'Atlas':[20,18,9],'Pan':[17,16,10],'Helene':[22,19,13],'Telesto':[16,12,10],'Calypso':[15,12,7],'Daphnis':[4.3,4.1,3.2],'Methone':[1.6]*3}
records=[]
for name in names:
 o=object_mesh(name,original[name],moons); pts=[v.co.copy() for v in o.data.vertices]; center=Vector([(min(pt[k] for pt in pts)+max(pt[k] for pt in pts))/2 for k in range(3)]); rad=max((pt-center).length for pt in pts)
 for v in o.data.vertices:v.co=(v.co-center)/rad
 # Source irregular shapes retained. Major spherical mesh axes use reference triaxial radii.
 if name in mapfiles:
  ax=semiaxes[name]; maxi=max(ax)
  for v in o.data.vertices:v.co.x*=ax[0]/maxi;v.co.y*=ax[1]/maxi;v.co.z*=ax[2]/maxi
 im=image(mapfiles[name],'moons/'+name.lower()+'-2k.jpg') if name in mapfiles else None
 o.data.materials.append(material(name+'_provided_appearance',(.56,.54,.49,1),im));o['normalizedAsset']=True;o['orbitPhaseKnown']=False;o['surfaceRegistration']='Unverified supplied map/shape; not a geodetic reconstruction'
 export([o],out/'moons'/f'{name.lower()}.glb');o.hide_render=True;o.hide_set(True)
 records.append({'name':name,'asset':'moons/'+name.lower()+'.glb','maxRadiusKm':max(semiaxes[name]),'referenceSemiaxesKm':semiaxes[name],'sourceTexture':mapfiles.get(name),'mapEpoch':None,'longitudeRegistered':False,'shape':'supplied sphere adjusted to reference axes' if name in mapfiles else 'supplied illustrative irregular mesh','ephemeris':None,'enabledByDefault':False})
(out/'moons.json').write_text(json.dumps({'source':'User supplied saturn-20-major-moons-8k.zip','reference':'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html','note':'20 supplied named moon assets, not a count of all known Saturnian moons. Normalized independent models; no factual orbital positions or phases implied. Titan texture shows a surface interpretation, not the usual visible-light haze envelope.','moons':records},indent=2)+'\n')
export([sat,ring,polar],out/'saturn.glb')
# Preview setup and editable source: only camera is tilted, no planet transform.
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.007,.011,.019,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.14
ld=bpy.data.lights.new('Sun','SUN');lo=bpy.data.objects.new('Sun',ld);sc.collection.objects.link(lo);ld.energy=2.7;lo.rotation_euler=(math.radians(25),math.radians(-32),math.radians(-35));ld.angle=math.radians(.05)
ld=bpy.data.lights.new('Studio_fill_for_inspection','AREA');lo=bpy.data.objects.new('Studio_fill_for_inspection',ld);sc.collection.objects.link(lo);lo.location=(3,-4,3);lo.rotation_euler=(Vector((0,0,0))-lo.location).to_track_quat('-Z','Y').to_euler();ld.energy=35;ld.shape='DISK';ld.size=6
camdata=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',camdata);sc.collection.objects.link(cam);cam.location=(4.8,-7.7,4.7);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=5.3;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.render.resolution_x=1000;sc.render.resolution_y=700;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'saturn-preview.png');sc.view_settings.view_transform='AgX'
# Unused imported data must not bloat the editable project.
for data in list(bpy.data.meshes):
 if data.users==0:bpy.data.meshes.remove(data)
for data in list(bpy.data.materials):
 if data.users==0:bpy.data.materials.remove(data)
for data in list(bpy.data.images):
 if data.users==0:bpy.data.images.remove(data)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'saturn.blend'),compress=True)
for o in [sat,ring,polar]:o.data.calc_loop_triangles()
manifest={'globe':'saturn.glb','globeBytes':(out/'saturn.glb').stat().st_size,'globeTriangles':sum(len(o.data.loop_triangles) for o in [sat,ring,polar]),'upAxis':'Y','equatorialRadius':1,'polarRadius':54364/60268,'ringsOuterRadius':rmax/60268,'tiltBaked':False,'texturesMaxDimension':2048,'moonsCount':len(records),'allMaterialsNonEmissive':True,'sourceArchive':'saturn-20-major-moons-8k.zip','referenceScale':'km divided by 60268 for main model; moons independently normalized'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if a.render:bpy.ops.render.render(write_still=True)
print('SATURN_BUILD_DONE',json.dumps(manifest))
