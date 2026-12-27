"""Original globe geometry, historical Cassini raster. No supplied mesh reuse."""
from pathlib import Path
import math,json,struct,io,hashlib
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parent
source=ROOT/'PIA07782.jpg'; assert hashlib.sha256(source.read_bytes()).hexdigest()=='337781c2ca209f62b209b34b9a6646f7d3cf30d3d1c8e8a3f9ed13e3554d389f'
ratio=66854/71492; nx,ny=128,64
pos=[];norm=[];uv=[];idx=[]
for j in range(ny+1):
 lat=math.pi/2-math.pi*j/ny; c,s=math.cos(lat),math.sin(lat); r=1/math.sqrt(c*c+s*s/(ratio*ratio))
 for i in range(nx+1):
  theta=2*math.pi*i/nx; x,y,z=r*c*math.cos(theta),r*s,r*c*math.sin(theta); pos.append([x,y,z]); a=np.array([x,y/(ratio*ratio),z]);norm.append(a/np.linalg.norm(a));uv.append([i/nx,j/ny])
for j in range(ny):
 for i in range(nx):
  a=j*(nx+1)+i;b=a+1;c=a+nx+1;d=c+1
  if j!=ny-1:idx.extend([a,c,d])
  if j!=0:idx.extend([a,d,b])
p,n,u=np.asarray(pos,dtype='<f4'),np.asarray(norm,dtype='<f4'),np.asarray(uv,dtype='<f4'); ii=np.array(idx,dtype='<u2').reshape(-1,3)
# Check outward face orientation and correct based on consistent coordinate frame.
cross=np.cross(p[ii[:,1]]-p[ii[:,0]],p[ii[:,2]]-p[ii[:,0]]);dot=np.einsum('ij,ij->i',cross,p[ii].mean(axis=1));
if np.all(dot<0):ii=ii[:,[0,2,1]].copy();dot=-dot
assert np.all(dot>1e-10), (dot.min(),dot.max())
assert np.allclose(p.reshape(ny+1,nx+1,3)[:,0],p.reshape(ny+1,nx+1,3)[:,-1],atol=1e-6)
assert np.allclose(np.abs(p).max(axis=0),[1,ratio,1]);assert np.allclose(np.linalg.norm(n,axis=1),1,atol=1e-6)
# Planetocentric lat is exactly source's equirectangular latitude, not geodetic latitude.
assert np.max(np.abs(np.rad2deg(np.arctan2(p[:,1],np.hypot(p[:,0],p[:,2])))-(90-180*u[:,1])))<1e-4
im=Image.open(source).convert('RGB').resize((2048,1024),Image.Resampling.LANCZOS); jpeg=io.BytesIO();im.save(jpeg,'JPEG',quality=94,subsampling=0,optimize=True)
raw=bytearray();views=[]
for data,target in [(p.tobytes(),34962),(n.tobytes(),34962),(u.tobytes(),34962),(ii.tobytes(),34963),(jpeg.getvalue(),None)]:
 while len(raw)%4:raw.append(0)
 v={'buffer':0,'byteOffset':len(raw),'byteLength':len(data)}
 if target:v['target']=target
 views.append(v);raw.extend(data)
while len(raw)%4:raw.append(0)
acc=[{'bufferView':0,'componentType':5126,'count':len(p),'type':'VEC3','min':p.min(axis=0).tolist(),'max':p.max(axis=0).tolist()},{'bufferView':1,'componentType':5126,'count':len(n),'type':'VEC3'},{'bufferView':2,'componentType':5126,'count':len(u),'type':'VEC2'},{'bufferView':3,'componentType':5123,'count':ii.size,'type':'SCALAR'}]
gltf={'asset':{'version':'2.0','generator':'X HORIZON original planetocentric oblate globe mesh','copyright':'Original geometry: X HORIZON integration; historical optical imagery: NASA/JPL/Space Science Institute (PIA07782), terms https://www.jpl.nasa.gov/jpl-image-use-policy/'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'Jupiter_Cloud_Deck','mesh':0}],'meshes':[{'name':'Jupiter_Cassini_2000_Cloud_Deck','primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'TEXCOORD_0':2},'indices':3,'material':0}]}],'materials':[{'name':'Historical Cassini optical deck (not physical terrain)','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':33071}],'images':[{'name':'PIA07782 2000 cloud mosaic','bufferView':4,'mimeType':'image/jpeg'}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(raw)}],'extras':{'source':'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/','epoch':'2000-12-11/12','projection':'planetocentric lat/lon; not registered to a verified prime meridian, source left seam retained','polarToEquatorialRatio':ratio,'solidSurface':False,'liveWeather':False,'textureCredit':'NASA/JPL/Space Science Institute','geometry':'Original radial oblate ellipsoid, no imported model/bump map'}}
js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*((-len(js))%4);glb=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(raw),0x004e4942)+raw
out=ROOT/'jupiter-cassini-original.glb';out.write_bytes(glb);print(json.dumps({'file':out.name,'bytes':len(glb),'sha256':hashlib.sha256(glb).hexdigest(),'vertices':len(p),'triangles':len(ii),'radii':np.abs(p).max(axis=0).tolist(),'embeddedJPEG':len(jpeg.getvalue()),'orientation':'north at v=0; source seam, no prime meridian claim'},indent=2))
