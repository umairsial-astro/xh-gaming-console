"""Reproject the supplied Neptune mesh/UV atlas to a full equirectangular map.

blender --background --factory-startup --threads 2 --python reproject_neptune.py -- --out DIR [--preview]

Uses Blender BVH intersections and source triangle UV interpolation. A ray is
sampled at every destination texel center, including both polar rows. Nothing
is extrapolated into missing coverage. The original GLB and Blender scene are
read-only inputs and are never overwritten.
"""
from pathlib import Path
import argparse, gzip, hashlib, json, math, shutil, subprocess, sys, tempfile
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ap=argparse.ArgumentParser()
ap.add_argument('--out',type=Path,default=Path(__file__).resolve().parent)
ap.add_argument('--preview',action='store_true')
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out=args.out.resolve();width,height=2048,1024;polar=24341/24764
source_path=out/'source-globe.json.gz';atlas_path=out/'neptune-clouds-2k.jpg'
glb_path=out/'neptune.glb';original_hash=hashlib.sha256(glb_path.read_bytes()).hexdigest()
python=shutil.which('python3') or 'python3'
with gzip.open(source_path,'rt') as f:source=json.load(f)
points=np.asarray(source['points'],dtype=np.float64)
points/=np.linalg.norm(points,axis=1)[:,None]
faces=np.asarray(source['faces'],dtype=np.int32)
source_uv=np.asarray(source['uv'],dtype=np.float64)
assert faces.shape[1]==3
bvh=BVHTree.FromPolygons([Vector(p) for p in points],faces.tolist(),all_triangles=True,epsilon=1e-8)
# Each triangle's affine barycentric UV map, including wrapped atlas islands.
p0,p1,p2=points[faces[:,0]],points[faces[:,1]],points[faces[:,2]]
e1,e2=p1-p0,p2-p0
g11=(e1*e1).sum(axis=1);g12=(e1*e2).sum(axis=1);g22=(e2*e2).sum(axis=1)
den=g11*g22-g12*g12
assert np.all(den>1e-24)
r1=(e1*g22[:,None]-e2*g12[:,None])/den[:,None]
r2=(e2*g11[:,None]-e1*g12[:,None])/den[:,None]
uv0,uv1,uv2=source_uv[faces[:,0]],source_uv[faces[:,1]],source_uv[faces[:,2]]
du=r1*(uv1[:,0]-uv0[:,0])[:,None]+r2*(uv2[:,0]-uv0[:,0])[:,None]
dv=r1*(uv1[:,1]-uv0[:,1])[:,None]+r2*(uv2[:,1]-uv0[:,1])[:,None]
cu=uv0[:,0]-(du*p0).sum(axis=1);cv=uv0[:,1]-(dv*p0).sum(axis=1)
coeff=np.concatenate([du,cu[:,None],dv,cv[:,None]],axis=1).tolist()
phi=2*math.pi*(np.arange(width,dtype=np.float64)+.5)/width
cp,sp=np.cos(phi),np.sin(phi)
tex_uv=np.empty((height,width,2),dtype=np.float32);misses=[];bvh_misses=0;precise_recoveries=0
plane_normals=np.cross(e1,e2);plane_offsets=(plane_normals*p0).sum(axis=1)
def precise_hit(direction):
 # Blender BVH is float precision. Recover only an actual double-precision
 # ray/triangle intersection at the same texel center, never a nearby pixel.
 d=np.asarray(direction,dtype=np.float64);denom=plane_normals@d
 t=np.divide(plane_offsets,denom,out=np.full_like(denom,np.inf),where=np.abs(denom)>1e-15)
 q=t[:,None]*d-p0
 a=(q*r1).sum(axis=1);b=(q*r2).sum(axis=1);c=1-a-b
 valid=np.isfinite(t)&(t>0)&(t<2)&(a>=-1e-12)&(b>=-1e-12)&(c>=-1e-12)
 ids=np.flatnonzero(valid)
 if not len(ids):return None,None
 face=int(ids[np.argmin(t[ids])]);return d*t[face],face
origin=Vector((0,0,0))
for y in range(height):
 theta=math.pi*(y+.5)/height;st=math.sin(theta);ct=math.cos(theta)
 for x in range(width):
  # Blender Z-up -> glTF (X,Z,-Y). Exactly Three SphereGeometry / space-view
  # atan(n.z,-n.x) convention. Row zero is the north pole; no axial tilt.
  direction=(-cp[x]*st,-sp[x]*st,ct)
  loc,normal,face,distance=bvh.ray_cast(origin,Vector(direction),2.0)
  if face is None:
   bvh_misses+=1;loc,face=precise_hit(direction)
   if face is None:misses.append([x,y]);continue
   precise_recoveries+=1
  c=coeff[face];xx,yy,zz=loc
  tex_uv[y,x,0]=c[0]*xx+c[1]*yy+c[2]*zz+c[3]
  tex_uv[y,x,1]=c[4]*xx+c[5]*yy+c[6]*zz+c[7]
 if y%128==0:print('NEPTUNE_REPROJECT_ROW',y,'/',height,flush=True)
if misses:
 (out/'projection-misses.json').write_text(json.dumps(misses))
 raise RuntimeError(f'{len(misses)} source ray misses; no image fill or invented polar data is permitted')
if not np.isfinite(tex_uv).all():raise RuntimeError('Nonfinite reprojected atlas coordinates')
(out/'projection-misses.json').unlink(missing_ok=True)
# Keep source colour encoding explicit. Interpolate in linear light, encode as
# sRGB JPEG. This changes projection only, not the original illustrative colour.
with tempfile.TemporaryDirectory(prefix='neptune-project-') as td:
 temp=Path(td);uvfile=temp/'uv.npy';np.save(uvfile,tex_uv)
 subprocess.run([python,'-c',r'''
import sys,numpy as np
from PIL import Image
atlas=np.asarray(Image.open(sys.argv[1]).convert('RGB'),dtype=np.float32)/255
atlas=np.where(atlas<=.04045,atlas/12.92,((atlas+.055)/1.055)**2.4)
uv=np.load(sys.argv[2]);h,w=atlas.shape[:2]
sx=(uv[:,:,0]%1)*w-.5;sy=np.clip((1-uv[:,:,1])*h-.5,0,h-1)
i=np.floor(sx).astype(np.int32);j=np.floor(sy).astype(np.int32);fx=(sx-i)[:,:,None];fy=(sy-j)[:,:,None]
a=atlas[j,i%w];b=atlas[j,(i+1)%w];c=atlas[np.minimum(j+1,h-1),i%w];d=atlas[np.minimum(j+1,h-1),(i+1)%w]
x=(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
x=np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,0)**(1/2.4)-.055)
Image.fromarray(np.rint(np.clip(x,0,1)*255).astype(np.uint8)).save(sys.argv[3],quality=96,subsampling=0)
''',str(atlas_path),str(uvfile),str(out/'neptune-equirectangular-2k.jpg')],check=True)

landmarks=[]
for name,uv in [('supplied-white-cloud-mark',[.43,.83]),('north-polar-atlas-island',[.75,.25]),('south-polar-atlas-island',[.25,.25])]:
 index=int(np.argmin(np.sum((source_uv-np.asarray(uv))**2,axis=1)))
 d=points[index];u=(math.atan2(-d[1],-d[0])/(2*math.pi))%1;v=math.acos(float(np.clip(d[2],-1,1)))/math.pi
 landmarks.append({'name':name,'nearestSourceVertex':index,'sourceAtlasUV':source_uv[index].tolist(),
  'equirectangularUVTopOrigin':[u,v],'latitudeDeg':math.degrees(math.asin(d[2])),
  'glTFUnitDirection':[float(d[0]),float(d[2]),float(-d[1])],
  'note':'Source-art landmark only; planetary longitude and epoch are not calibrated.'})
report={'projection':'north-up equirectangular','size':[width,height],
 'source':'source-globe.json.gz and neptune-clouds-2k.jpg','sourceTriangleCount':len(faces),
 'method':'Blender BVH radial intersection at every output texel center, then barycentric source-atlas UV interpolation',
 'sampledTexels':width*height,'bvhPrecisionMisses':bvh_misses,'sameRayDoublePrecisionRecoveries':precise_recoveries,'rayMisses':0,'filledOrInventedPixels':0,
 'polarRowsFullySampled':True,'longitudeWrap':'repeat','latitudeSampling':'north at top; texel-center polar sampling',
 'glTFMapping':'n=(-cos(2pi*u)*sin(pi*vTop), cos(pi*vTop), sin(2pi*u)*sin(pi*vTop))',
 'spaceViewMapping':'u=fract(atan(n.z,-n.x)/(2*pi)); vTexture=1-acos(n.y)/pi',
 'calibrated':False,'geographicLongitudeRegistered':False,'colorChanges':'none beyond linear-light resampling and JPEG encoding',
 'glbUnchanged':hashlib.sha256(glb_path.read_bytes()).hexdigest()==original_hash,'glbSHA256':original_hash,
 'landmarks':landmarks}
assert report['glbUnchanged']
(out/'projection-report.json').write_text(json.dumps(report,indent=2)+'\n')
print('NEPTUNE_REPROJECT_COMPLETE',json.dumps({k:v for k,v in report.items() if k!='landmarks'}),flush=True)

if args.preview:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 # Two independent geometries verify the source atlas against the map on a
 # Three-style longitude/latitude sphere. The existing GLB is not modified.
 def material(name,path):
  m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear()
  tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(path));tex.image.colorspace_settings.name='sRGB';tex.extension='REPEAT'
  emit=n.new('ShaderNodeEmission');m.node_tree.links.new(tex.outputs['Color'],emit.inputs['Color'])
  output=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(emit.outputs['Emission'],output.inputs['Surface']);return m
 def mesh_object(name,verts,polys,uvs):
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],polys);mesh.update();obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
  layer=mesh.uv_layers.new(name='UVMap')
  for f in mesh.polygons:
   for li in f.loop_indices:layer.data[li].uv=uvs[mesh.loops[li].vertex_index]
   f.use_smooth=True
  mesh.normals_split_custom_set_from_vertices([Vector((v.co.x,v.co.y,v.co.z/(polar*polar))).normalized() for v in mesh.vertices]);return obj
 original=mesh_object('Original_Supplied_Atlas',[(p[0],p[1],p[2]*polar) for p in points],faces.tolist(),source_uv)
 original.data.materials.append(material('Original_Atlas',atlas_path))
 vv=[];uu=[];ff=[];cols,rows=128,64
 for j in range(rows+1):
  theta=math.pi*j/rows
  for i in range(cols+1):
   phi=2*math.pi*i/cols
   vv.append((-math.cos(phi)*math.sin(theta),-math.sin(phi)*math.sin(theta),polar*math.cos(theta)))
   uu.append((i/cols,1-j/rows))
 for j in range(rows):
  for i in range(cols):
   a=j*(cols+1)+i;b=a+1;c=a+cols+1;d=c+1
   if j!=0:ff.append((a,c,b))
   if j!=rows-1:ff.append((b,c,d))
 mapped=mesh_object('Equirectangular_Reference_Sphere',vv,ff,uu);mapped.data.materials.append(material('Equirectangular_Map',out/'neptune-equirectangular-2k.jpg'))
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4;scene.cycles.use_denoising=False
 scene.render.resolution_x=480;scene.render.resolution_y=480;scene.render.resolution_percentage=100
 scene.render.film_transparent=False;scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 scene.world=bpy.data.worlds.new('Verification_Black');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[1].default_value=0
 camd=bpy.data.cameras.new('Projection_Check');cam=bpy.data.objects.new('Projection_Check',camd);bpy.context.collection.objects.link(cam);camd.type='ORTHO';camd.ortho_scale=2.15;scene.camera=cam
 views=[('cloud-mark',(6,3,.8)),('north-pole',(1,-.5,7)),('south-pole',(1,-.5,-7))]
 with tempfile.TemporaryDirectory(prefix='neptune-check-') as td:
  temp=Path(td)
  for name,position in views:
   cam.location=position;cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
   for is_map in [False,True]:
    original.hide_render=is_map;mapped.hide_render=not is_map
    scene.render.filepath=str(temp/(name+('-map.png' if is_map else '-source.png')));bpy.ops.render.render(write_still=True)
  subprocess.run([python,'-c',r'''
import json,sys,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw
p=Path(sys.argv[1]);out=Path(sys.argv[2]);names=['cloud-mark','north-pole','south-pole'];canvas=Image.new('RGB',(960,1512),'#111820');draw=ImageDraw.Draw(canvas);rows=[]
for i,name in enumerate(names):
 a=Image.open(p/(name+'-source.png')).convert('RGB');b=Image.open(p/(name+'-map.png')).convert('RGB');top=i*504+24;canvas.paste(a,(0,top));canvas.paste(b,(480,top));draw.text((12,top-19),name+' / original atlas',fill='white');draw.text((492,top-19),name+' / equirectangular map',fill='white')
 x=np.asarray(a,dtype=float);y=np.asarray(b,dtype=float);yy,xx=np.mgrid[:480,:480];body=(xx-239.5)**2+(yy-239.5)**2<205**2;delta=np.abs(x-y)[body]
 rows.append({'view':name,'bodyMeanAbsoluteRGBError255':float(delta.mean()),'body99thPercentileRGBError255':float(np.percentile(delta,99))})
canvas.save(out/'neptune-projection-preview.png');report=json.loads((out/'projection-report.json').read_text());report['renderComparisons']=rows;report['preview']='neptune-projection-preview.png';(out/'projection-report.json').write_text(json.dumps(report,indent=2)+'\n');print('NEPTUNE_PROJECTION_RENDER_CHECK',json.dumps(rows))
''',str(temp),str(out)],check=True)
assert hashlib.sha256(glb_path.read_bytes()).hexdigest()==original_hash
