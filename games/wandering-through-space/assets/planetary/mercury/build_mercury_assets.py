"""Blender 4.3+ Mercury build. Arguments: upload directory, output directory.

The large uploaded relief GLB is resampled before authoring a browser mesh.
This keeps the source heights/UVs, rather than inventing random lunar terrain.
It does not establish physical units or latitude/longitude for the source.
Use the repository's existing natural-looking 2K map for the default globe;
the supplied globe's vivid map is retained separately as enhanced colour.
"""
import bpy, json, math, struct, sys, zipfile, tempfile, shutil
import numpy as np
from pathlib import Path

args=sys.argv[sys.argv.index('--')+1:]
upload=Path(args[0]).resolve();out=Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True)

# These are model texture conversions under the requested Blender workflow.
with zipfile.ZipFile(upload/'mercury.zip') as archive, tempfile.TemporaryDirectory() as scratch:
    for source,destination in [('textures/01_-_Default_baseColor.jpeg','mercury-color-2k.jpg'),('textures/01_-_Default_normal.png','mercury-normal-2k.jpg')]:
        local=Path(scratch)/Path(source).name;local.write_bytes(archive.read(source))
        image=bpy.data.images.load(str(local));w,h=image.size
        image.scale(int(w*2048/max(w,h)),int(h*2048/max(w,h)))
        image.filepath_raw=str(out/destination);image.file_format='JPEG';image.save()
        bpy.data.images.remove(image)
natural=out.parent.parent/'astronomy/2k_mercury.jpg'
if natural.exists():shutil.copyfile(natural,out/'mercury-natural-2k.jpg')
if not (out/'mercury-natural-2k.jpg').exists():
    raise FileNotFoundError('Provide existing credited assets/astronomy/2k_mercury.jpg; never substitute enhanced colour as natural.')

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,image,normal=None):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;links=m.node_tree.links;p=nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.96
    t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(image));links.new(t.outputs['Color'],p.inputs['Base Color'])
    if normal:
        n=nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(normal));n.image.colorspace_settings.name='Non-Color'
        v=nodes.new('ShaderNodeNormalMap');v.inputs['Strength'].default_value=.27
        links.new(n.outputs['Color'],v.inputs['Color']);links.new(v.outputs['Normal'],p.inputs['Normal'])
    return m
def save(name):
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False)

reset()
bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=1)
o=bpy.context.object;o.name='Mercury_Unit_Radius_Y_Up'
for p in o.data.polygons:p.use_smooth=True
o.data.materials.append(mat('Mercury nonmetallic regolith',out/'mercury-natural-2k.jpg',out/'mercury-normal-2k.jpg'))
save('globe')

# Parse only geometry arrays from the supplied GLB. Importing five million
# triangles before decimation would waste memory on low-end build machines.
raw=(upload/'mercury_surface_topography.glb').read_bytes()
n,typ=struct.unpack_from('<II',raw,12);g=json.loads(raw[20:20+n])
off=20+n;bn,bt=struct.unpack_from('<II',raw,off);binary=memoryview(raw)[off+8:off+8+bn]
types={5126:np.float32,5125:np.uint32,5123:np.uint16,5122:np.int16,5121:np.uint8}
width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def accessor(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dtype=np.dtype(types[a['componentType']]);k=width[a['type']]
    start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dtype.itemsize*k)
    return np.ndarray((a['count'],k),dtype=dtype,buffer=binary,offset=start,strides=(stride,dtype.itemsize))
positions=[];uvs=[]
for m in g['meshes']:
    for p in m['primitives']:
        positions.append(accessor(p['attributes']['POSITION']))
        uvs.append(accessor(p['attributes']['TEXCOORD_0']))
lo=np.min(np.asarray([p.min(axis=0) for p in positions]),axis=0);hi=np.max(np.asarray([p.max(axis=0) for p in positions]),axis=0)
nx,ny=121,81;count=nx*ny;total=np.zeros((count,3));weights=np.zeros(count)
for p,uv in zip(positions,uvs):
    ij=np.rint((p[:,:2]-lo[:2])/(hi[:2]-lo[:2])*[nx-1,ny-1]).astype(int);ij=np.clip(ij,[0,0],[nx-1,ny-1]);idx=ij[:,1]*nx+ij[:,0]
    np.add.at(weights,idx,1)
    for c,a in enumerate([p[:,2],uv[:,0],uv[:,1]]):np.add.at(total[:,c],idx,a)
valid=weights>0;total[valid]/=weights[valid,None]
valididx=np.flatnonzero(valid)
for i in np.flatnonzero(~valid):
    d=(valididx%nx-i%nx)**2+(valididx//nx-i//nx)**2;total[i]=total[valididx[d.argmin()]]
# A 160 m exhibit width is a GAME placement scale, not a physical data claim.
scale=160/(hi[0]-lo[0]);center=(hi+lo)*.5
verts=[((lo[0]+i%(nx)*(hi[0]-lo[0])/(nx-1)-center[0])*scale,(lo[1]+i//nx*(hi[1]-lo[1])/(ny-1)-center[1])*scale,(total[i,0]-lo[2])*scale) for i in range(count)]
faces=[]
for y in range(ny-1):
    for x in range(nx-1):
        a=y*nx+x;faces.extend([(a,a+1,a+nx+1),(a,a+nx+1,a+nx)])
view=g['bufferViews'][g['images'][0]['bufferView']]
imagedata=bytes(binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']])
sourceimg=out/'source-relief-texture.jpg';sourceimg.write_bytes(imagedata)
reset();im=bpy.data.images.load(str(sourceimg));w,h=im.size
if max(w,h)>2048:im.scale(int(w*2048/max(w,h)),int(h*2048/max(w,h)))
im.filepath_raw=str(out/'mercury-relief-2k.jpg');im.file_format='JPEG';im.save();sourceimg.unlink()
mesh=bpy.data.meshes.new('Uploaded_Mercury_Relief_Resampled');mesh.from_pydata(verts,[],faces);mesh.update()
o=bpy.data.objects.new('Mercury_Uploaded_Relief_Patch_160_Game_Metres',mesh);bpy.context.collection.objects.link(o)
layer=mesh.uv_layers.new(name='SourceUV')
for face in mesh.polygons:
    face.use_smooth=True
    for loop in face.loop_indices:
        idx=mesh.loops[loop].vertex_index;layer.data[loop].uv=(total[idx,1],1-total[idx,2])
mesh.materials.append(mat('Uploaded Mercury relief nonmetallic',out/'mercury-relief-2k.jpg'))
save('topography-exhibit')
mesh.materials.clear()
neutral=bpy.data.materials.new('Mercury neutral rock; elevation colours excluded');neutral.use_nodes=True
bsdf=neutral.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.24,.23,.22,1)
bsdf.inputs['Metallic'].default_value=0;bsdf.inputs['Roughness'].default_value=.96
mesh.materials.append(neutral)
save('terrain')
meta={'source':'mercury_surface_topography.glb','author':'GeoLan 3D','license':'CC BY 4.0','sourceBounds':{'minimum':lo.tolist(),'maximum':hi.tolist()},'sourceVertexCount':sum(len(p) for p in positions),'outputTriangles':len(faces),'outputGrid':[nx,ny],'gameWidthM':160,'physicalUnitsKnown':False,'georeferenced':False,'method':'source height and UV values averaged within regular bins; empty bins use nearest populated bin; no procedural crater insertion'}
(out/'terrain-build.json').write_text(json.dumps(meta,indent=2)+'\n')
print('MERCURY_COMPLETE',meta)
