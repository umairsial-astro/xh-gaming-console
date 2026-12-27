"""Extract the original Pluto upload into deterministic build inputs.
Usage: python3 prepare_source.py /path/to/pluto.zip
Requires NumPy and Pillow. Blender rebuild uses only the outputs.
"""
from pathlib import Path
import io, json, sys, zipfile
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parent
with zipfile.ZipFile(sys.argv[1]) as outer:
    with zipfile.ZipFile(io.BytesIO(outer.read('source/Pluto.zip.zip'))) as inner:
        obj=inner.read('pluto.obj').decode('utf-8')
    image_bytes=outer.read('textures/pluto.jpeg')
vertices=[];triangles=[]
for line in obj.splitlines():
    if line.startswith('v '):vertices.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('f '):
        face=[int(x.split('/')[0])-1 for x in line.split()[1:]]
        for i in range(1,len(face)-1):triangles.append([face[0],face[i],face[i+1]])
v=np.array(vertices,dtype=np.float32);v-=(v.min(0)+v.max(0))/2;v/=np.linalg.norm(v,axis=1).mean()
np.savez_compressed(ROOT/'source-globe.npz',vertices=v,triangles=np.array(triangles,dtype=np.int32))
im=Image.open(io.BytesIO(image_bytes)).convert('RGB').resize((2048,1024),Image.Resampling.LANCZOS)
im.save(ROOT/'pluto-supplied-2k.jpg',quality=92,optimize=True)
a=np.array(im);missing=a.max(2)<10;a[missing]=[36,37,39]
Image.fromarray(a).save(ROOT/'pluto-color-2k.jpg',quality=92,optimize=True)
Image.fromarray((~missing*255).astype(np.uint8)).save(ROOT/'pluto-coverage.png',optimize=True)
print('Source globe prepared:',len(v),'vertices,',len(triangles),'triangles')
