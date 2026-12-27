"""Blender 4.3+ builder for the supplied Moon globe and existing measured Apollo 11 crop.
Run: blender --background --threads 2 --python build_moon.py -- /path/moon.zip [output_dir]
Requires system Python 3 + Pillow for texture compression. No network access.
The FBX atlas is ray-reprojected without guessing it is an equirectangular map.
"""
from pathlib import Path
import sys, math, json, zipfile, tempfile, subprocess, shutil
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
args=sys.argv[sys.argv.index('--')+1:]
reuse_map='--reuse-map' in args;args=[a for a in args if a!='--reuse-map']
source=Path(args[0]).resolve();out=Path(args[1]).resolve() if len(args)>1 else Path(__file__).resolve().parent
out.mkdir(parents=True,exist_ok=True)
work=Path(tempfile.mkdtemp(prefix='xh-moon-'))
if source.suffix.lower()=='.zip':
 with zipfile.ZipFile(source) as z:
  for info in z.infolist():
   p=(work/info.filename).resolve()
   if not p.is_relative_to(work):raise ValueError('Unsafe archive path')
  z.extractall(work)
else:work=source
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(work/'source/moon.fbx'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH');o.name='Moon_Surface'
bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for v in o.data.vertices:v.co.normalize()
# Original source atlas has north/south polar islands, retained for the model.
subprocess.run([shutil.which('python3') or 'python3','-c',"from PIL import Image;from pathlib import Path;import sys;p=Path(sys.argv[1]);q=Path(sys.argv[2]);[(Image.open(p/('moon_'+n+'.png')).convert('RGB' if n!='rough' else 'L').resize((2048,2048) if n=='color' else (1024,1024),Image.Resampling.LANCZOS).save(q/('moon-'+n+'-atlas.jpg'),quality=88 if n=='color' else 85,subsampling=0 if n=='normal' else 2)) for n in ['color','normal','rough']]",str(work/'textures'),str(out)],check=True)
mat=bpy.data.materials.new('Moon_Regolith_Atlas');mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=1;bs.inputs['Specular IOR Level'].default_value=.12
for suffix,socket in [('color','Base Color'),('rough','Roughness'),('normal',None)]:
 node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(out/f'moon-{suffix}-atlas.jpg'));node.extension='REPEAT'
 if suffix!='color':node.image.colorspace_settings.name='Non-Color'
 if suffix=='normal':
  n=mat.node_tree.nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.4
  mat.node_tree.links.new(node.outputs['Color'],n.inputs['Color']);mat.node_tree.links.new(n.outputs['Normal'],bs.inputs['Normal'])
 else:mat.node_tree.links.new(node.outputs['Color'],bs.inputs[socket])
o.data.materials.clear();o.data.materials.append(mat)
# Reproject the actual FBX UV atlas via ray intersection. Output maps the same
# +X,+Z,-Y orientation used after Blender's glTF Y-up conversion. No geodetic
# longitude registration or source epoch is claimed.
if not (reuse_map and (out/'moon-color-equirectangular.jpg').exists()):
 verts=[v.co.copy() for v in o.data.vertices];faces=[list(f.vertices) for f in o.data.polygons]
 bvh=BVHTree.FromPolygons(verts,faces,all_triangles=True)
 uvlayer=o.data.uv_layers.active.data
 face_uv=[[Vector((*uvlayer[i].uv,0)) for i in f.loop_indices] for f in o.data.polygons]
 source_im=bpy.data.images.load(str(work/'textures/moon_color.png'))
 w,h=source_im.size;atlas=np.asarray(source_im.pixels[:],dtype=np.float32).reshape(h,w,4)
 width,height=2048,1024
 pixels=np.zeros((height,width,4),dtype=np.float32);pixels[:,:,3]=1
 miss=0
 for y in range(height):
  theta=math.pi*(y+.5)/height;st=math.sin(theta);ct=math.cos(theta)
  for x in range(width):
   phi=2*math.pi*(x+.5)/width
   d=Vector((-math.cos(phi)*st,-math.sin(phi)*st,ct))
   loc,n,fi,dist=bvh.ray_cast(Vector((0,0,0)),d,2)
   if fi is None:miss+=1;continue
   a,b,c=[verts[j] for j in faces[fi]];ua,ub,uc=face_uv[fi]
   uv=barycentric_transform(loc,a,b,c,ua,ub,uc)
   sx=(uv.x%1)*w-.5;sy=min(h-1,max(0,uv.y*h-.5));i=int(math.floor(sx));j=int(math.floor(sy));fx=sx-i;fy=sy-j
   v=(atlas[j,i%w]*(1-fx)+atlas[j,(i+1)%w]*fx)*(1-fy)+(atlas[min(j+1,h-1),i%w]*(1-fx)+atlas[min(j+1,h-1),(i+1)%w]*fx)*fy
   pixels[height-1-y,x]=v
 im=bpy.data.images.new('Moon_Equirectangular_2k',width,height,alpha=False)
 im.pixels.foreach_set(pixels.ravel());im.filepath_raw=str(out/'moon-color-equirectangular.png');im.file_format='PNG';im.save()
 subprocess.run([shutil.which('python3') or 'python3','-c',"from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=90,subsampling=2)",str(out/'moon-color-equirectangular.png'),str(out/'moon-color-equirectangular.jpg')],check=True)
 (out/'moon-color-equirectangular.png').unlink()
 bpy.data.images.remove(im);bpy.data.images.remove(source_im)
 print('REPROJECT_MISSED',miss,flush=True)
# Subdivide the original triangles once for a smoother silhouette, preserving UV.
mod=o.modifiers.new('Refined_Source_Surface','SUBSURF');mod.subdivision_type='SIMPLE';mod.levels=1
bpy.ops.object.modifier_apply(modifier=mod.name)
for v in o.data.vertices:
 v.co.normalize();v.co.z*=1736.0/1738.1
for p in o.data.polygons:p.use_smooth=True
bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'moon.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_extras=True)
# Save globe before creating metric terrain, so runtime has no transform baking.
for m in list(bpy.data.materials):
 if not m.users:bpy.data.materials.remove(m)
for image in list(bpy.data.images):
 if not image.users:bpy.data.images.remove(image)
 elif image.filepath and Path(image.filepath).exists():image.pack()
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'moon.blend'),compress=True)
# Measured Apollo 11 NAC crop; use exact existing sampler convention. Source
# pixels are at cell centers and edge interpolation clamps within measured crop.
bpy.data.objects.remove(o,do_unlink=True)
for m in list(bpy.data.materials):
 if not m.users:bpy.data.materials.remove(m)
for image in list(bpy.data.images):
 if not image.users:bpy.data.images.remove(image)
game=Path(__file__).resolve().parents[3]
data=game/'assets/moon-apollo11-local';meta=json.loads((data/'manifest.json').read_text());hh=np.fromfile(data/'height.bin',dtype='<f4').reshape(meta['grid'][1],meta['grid'][0])
left,top,right,bottom=meta['heightBoundsRelativeM'];oa,ob,oc,od=meta['orthoBoundsRelativeM'];N=128
left=max(left,oa);right=min(right,oc);top=max(top,ob);bottom=min(bottom,od)
def sample(x,z):
 w,h=meta['grid'];a,b,c,d=meta['heightBoundsRelativeM'];px=min(w-1,max(0,(x-a)/(c-a)*w-.5));py=min(h-1,max(0,(z-b)/(d-b)*h-.5));i,j=int(px),int(py);fx,fy=px-i,py-j
 return float((hh[j,i]*(1-fx)+hh[j,min(i+1,w-1)]*fx)*(1-fy)+(hh[min(j+1,h-1),i]*(1-fx)+hh[min(j+1,h-1),min(i+1,w-1)]*fx)*fy)
vs=[];fs=[];uvs=[]
for j in range(N+1):
 for i in range(N+1):
  x=left+(right-left)*i/N;z=top+(bottom-top)*j/N
  vs.append((x,-z,sample(x,z)));uvs.append(((x-oa)/(oc-oa),1-(z-ob)/(od-ob)))
for j in range(N):
 for i in range(N):
  a=j*(N+1)+i;b=a+1;c=a+N+1;d=c+1;fs.extend([(a,c,b),(b,c,d)])
mesh=bpy.data.meshes.new('Apollo11_NAC_DTM_4m');mesh.from_pydata(vs,[],fs);mesh.update();terrain=bpy.data.objects.new('Moon_Apollo11_Measured_Terrain',mesh);bpy.context.scene.collection.objects.link(terrain)
uv=mesh.uv_layers.new(name='Apollo11_NAC_Orthophoto')
for f in mesh.polygons:
 for l in f.loop_indices:uv.data[l].uv=uvs[mesh.loops[l].vertex_index]
 f.use_smooth=True
subprocess.run([shutil.which('python3') or 'python3','-c',"from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=97,subsampling=0)",str(data/'ortho.webp'),str(out/'apollo11-ortho.jpg')],check=True)
tm=bpy.data.materials.new('Apollo11_NAC_Measured_Grayscale');tm.use_nodes=True;pb=tm.node_tree.nodes.get('Principled BSDF');pb.inputs['Roughness'].default_value=1;pb.inputs['Specular IOR Level'].default_value=.08
tex=tm.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(out/'apollo11-ortho.jpg'));tex.extension='EXTEND';tm.node_tree.links.new(tex.outputs['Color'],pb.inputs['Base Color']);terrain.data.materials.append(tm)
terrain['source']='NASA/GSFC/ASU LRO LROC NAC_DTM_APOLLO11 and M150368601 orthophoto';terrain['datumElevationM']=meta['datumElevationM'];terrain['visualPostingM']=4;terrain['sourcePostingM']=2;terrain['notCurrent']=True
bpy.ops.object.select_all(action='DESELECT');terrain.select_set(True);bpy.context.view_layer.objects.active=terrain
bpy.ops.export_scene.gltf(filepath=str(out/'apollo11-terrain.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_extras=True)
tex.image.pack();bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'apollo11-terrain.blend'),compress=True)
(out/'terrain-manifest.json').write_text(json.dumps({'name':'Measured Apollo 11 NAC terrain derivative','boundsM':[left,top,right,bottom],'upAxis':'Y','xDirection':'east','zDirection':'south','units':'metres','centerLatLon':meta['centerLatLon'],'datumElevationM':meta['datumElevationM'],'sourceGrid':meta['grid'],'sourcePostingM':meta['sampleM'],'visualGrid':[129,129],'visualPostingM':4,'heightRangeRelativeM':[min(v[2] for v in vs),max(v[2] for v in vs)],'sourceMetadata':'../../moon-apollo11-local/manifest.json','sourceHeights':'../../moon-apollo11-local/height.bin','sourceCredit':meta['credit'],'limits':meta['limitations']},indent=2))
print('DONE',out,flush=True)
