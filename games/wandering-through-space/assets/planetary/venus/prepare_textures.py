"""Extract the user's CC-BY GLB image and create an original Venus cloud study.
python prepare_textures.py UPLOADED_VENUS_GLB OUTPUT_DIRECTORY
The pale cloud image is a scientific visualization, not a spacecraft map.
"""
import struct,json,io,sys
from pathlib import Path
from PIL import Image
import numpy as np
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
raw=source.read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);pos=20+n;bsize,btype=struct.unpack_from('<II',raw,pos);blob=raw[pos+8:pos+8+bsize]
view=doc['bufferViews'][doc['images'][0]['bufferView']];offset=view.get('byteOffset',0)
im=Image.open(io.BytesIO(blob[offset:offset+view['byteLength']])).convert('RGB')
im.resize((2048,1024),Image.Resampling.LANCZOS).save(out/'venus-radar-color-2k.jpg',quality=91,optimize=True)
# Seamless low-contrast visible cloud approximation. Real cloud markings are
# strongest in UV; this visible rendering deliberately remains pale and opaque.
w,h=2048,1024;lon=np.linspace(-np.pi,np.pi,w,endpoint=False)[None,:];lat=np.linspace(np.pi/2,-np.pi/2,h)[:,None]
ct=np.cos(lat);x=ct*np.cos(lon);y=np.sin(lat)+np.zeros_like(lon);z=ct*np.sin(lon)
swirl=0
for k,amp in [(2.5,.42),(5.8,.24),(12.7,.13),(27.2,.07)]:
 swirl+=amp*np.sin(k*x+3*np.sin(2.1*z)+1.7*y)*np.cos(k*.81*z+2.8*y)
streak=np.sin(18*lat+1.8*swirl+1.6*np.sin(3*lon)*ct)
contrast=(.012*streak+.025*swirl)*(ct**1.4)
base=np.array([.89,.855,.765]);rgb=np.clip(base[None,None,:]+contrast[:,:,None],0,1)
Image.fromarray((rgb*255).astype(np.uint8)).save(out/'venus-cloud-visible-2k.jpg',quality=90,optimize=True)
# Seamless original basalt grain; no radar brightness is used as local colour.
g=512;u=np.linspace(0,np.pi*2,g,endpoint=False)[None,:];v=np.linspace(0,np.pi*2,g,endpoint=False)[:,None]
grain=.012*np.sin(23*u+3*np.sin(7*v))+.009*np.sin(47*v+2*np.sin(11*u))+.006*np.sin(109*u+83*v)
ground=np.clip(np.array([.29,.26,.215])[None,None,:]+grain[:,:,None],0,1)
Image.fromarray((ground*255).astype(np.uint8)).save(out/'venus-basalt-grain.jpg',quality=89,optimize=True)
(out/'source-extras.json').write_text(json.dumps(doc.get('asset',{}),indent=2)+'\n')
print('TEXTURES_READY',[(p.name,p.stat().st_size) for p in out.glob('*.jpg')])
