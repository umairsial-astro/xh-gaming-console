"""Append original, source-proportioned faint ring meshes without changing optical planet mesh or image bytes."""
import json, math, struct, hashlib
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parent;source=root/'jupiter-cassini-original.glb';b=source.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);raw=bytearray(b[20+n+8:]);radius=71492;segments=256
# NASA NSSDCA reference radial ranges and normal optical depths; display alpha is deliberately exposed, not calibrated radiance.
rows=[('Halo planar proxy',89400,123000,3e-6,10000,.005),('Main',123000,128940,5e-6,100,.018),('Amalthea gossamer',128940,181350,1e-7,2600,.0024),('Thebe gossamer',181350,221900,1e-7,8800,.0021),('Thebe extension',221900,280000,1e-7,8800,.0020)]
def store(arr,target,component,type_,bounds=False):
 while len(raw)%4:raw.append(0)
 d=arr.tobytes();v=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':len(raw),'byteLength':len(d),'target':target});raw.extend(d);a={'bufferView':v,'componentType':component,'count':len(arr),'type':type_};
 if bounds:a.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
 j=len(g['accessors']);g['accessors'].append(a);return j
for name,lo,hi,tau,thickness,alpha in rows:
 # Planar proxy in equatorial XZ; thickness appears only in metadata. No invented particles/lighting transfer.
 p=[];idx=[]
 for i in range(segments+1):
  a=2*math.pi*i/segments
  for r in [lo/radius,hi/radius]:p.append([r*math.cos(a),0,r*math.sin(a)])
 for i in range(segments):
  a=i*2;idx.extend([a,a+2,a+1,a+1,a+2,a+3])
 p=np.asarray(p,dtype='<f4');norm=np.repeat(np.asarray([[0,1,0]],dtype='<f4'),len(p),axis=0);ii=np.asarray(idx,dtype='<u2');
 a=store(p,34962,5126,'VEC3',True);nrm=store(norm,34962,5126,'VEC3');ix=store(ii,34963,5123,'SCALAR');mi=len(g['materials']);g['materials'].append({'name':'Jupiter ring '+name+' · exposure aid','pbrMetallicRoughness':{'baseColorFactor':[.48,.44,.40,alpha],'metallicFactor':0,'roughnessFactor':1},'alphaMode':'BLEND','doubleSided':True});me=len(g['meshes']);g['meshes'].append({'name':'Jupiter ring '+name,'primitives':[{'attributes':{'POSITION':a,'NORMAL':nrm},'indices':ix,'material':mi}]});node=len(g['nodes']);g['nodes'].append({'name':'Jupiter_Ring_'+name.replace(' ','_'),'mesh':me,'extras':{'radiusKm':[lo,hi],'normalOpticalDepth':tau,'referenceThicknessKm':thickness,'displayAlpha':alpha,'geometry':'equatorial planar appearance proxy; no volumetric dust or photometry'}});g['scenes'][0]['nodes'].append(node)
while len(raw)%4:raw.append(0)
g['buffers'][0]['byteLength']=len(raw);g['extras']['rings']={'reference':'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupringfact.html','model':'5 disjoint authored planar annuli; halo and gossamer thickness metadata only; artificial visibility exposure, not optical depth or phase function. No cloud mesh/image alteration.','displayAlphaMax':max(r[-1] for r in rows)};j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(raw))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(raw),0x004e4942)+raw;f=root/'jupiter-cassini-rings.glb';f.write_bytes(out);print(f.name,len(out),hashlib.sha256(out).hexdigest())
