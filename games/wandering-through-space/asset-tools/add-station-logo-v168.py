"""Apply the user's exact X HORIZON mark as black mesh inlay.
Run after refine-station-housing-v168.py:
blender -b --threads 2 --python add-station-logo-v168.py -- ASSET_DIRECTORY
The original Library logo is preserved verbatim as x-horizon-original.webp.
Only its light foreground is traced to geometry; no new logo is invented.
"""
import bpy,sys
from pathlib import Path
base=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(base/'station-editable.blend'))
for old in list(bpy.context.scene.objects):
 if old.name in ('XH_Exterior_Black_Wordmark','XH_Exterior_Original_Logo'):
  bpy.data.objects.remove(old,do_unlink=True)
image=bpy.data.images.load(str(base/'x-horizon-original.webp'),check_existing=False)
w,h=image.size;rgba=list(image.pixels)
runs=[]
for y in range(h):
 start=None
 for x in range(w+1):
  visible=x<w and sum(rgba[(y*w+x)*4:(y*w+x)*4+3])>1.5
  if visible and start is None:start=x
  if not visible and start is not None:runs.append((start,x,y,y+1));start=None
assert runs,'Source mark contains no light foreground'
loX=min(a for a,b,c,d in runs);hiX=max(b for a,b,c,d in runs)
loY=min(c for a,b,c,d in runs);hiY=max(d for a,b,c,d in runs)
scale=12.7/(hiX-loX);cx=(loX+hiX)/2;cy=(loY+hiY)/2
vertices=[];faces=[]
for a,b,c,d in runs:
 i=len(vertices)
 vertices.extend([(-10+(a-cx)*scale,(c-cy)*scale,15.613),(-10+(b-cx)*scale,(c-cy)*scale,15.613),(-10+(b-cx)*scale,(d-cy)*scale,15.613),(-10+(a-cx)*scale,(d-cy)*scale,15.613)])
 faces.append((i,i+1,i+2,i+3))
mesh=bpy.data.meshes.new('Exact source logo foreground');mesh.from_pydata(vertices,[],faces);mesh.update()
logo=bpy.data.objects.new('XH_Exterior_Original_Logo',mesh);bpy.context.collection.objects.link(logo)
mesh.materials.append(bpy.data.materials['XH_Black_Logo'])
logo['source']='User Library Logo.webp; exact foreground scanline mesh, black material'
plate=bpy.data.objects['XH_Exterior_Nameplate'];plate.dimensions=(13.4,(hiY-loY)*scale+.45,.08);plate.location.z=15.56
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:o.select_set(o.type=='MESH' and o.name.startswith('XH_'))
bpy.ops.export_scene.gltf(filepath=str(base/'station-shell.glb'),export_format='GLB',use_selection=True,export_yup=True,export_cameras=False,export_lights=False)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(base/'station-editable.blend'),compress=True)
print('ORIGINAL_X_HORIZON_LOGO_COMPLETE',len(faces)*2,'triangles')
