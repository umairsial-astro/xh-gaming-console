#!/usr/bin/env python3
"""Hash fit-relevant GLB inputs, separately from shading-only tangent data.

Positions, topology, scene/node transforms, hierarchy, morph targets, skins,
weights and animation values are covered. Tangents/normals/materials/textures
are intentionally excluded because they do not change sampled mesh positions.
"""
from pathlib import Path
import json,struct,hashlib,argparse
import numpy as np
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
SZ={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
def hash_json(value):return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def signature(path):
 raw=Path(path).read_bytes();magic,version,length=struct.unpack_from('<III',raw)
 if magic!=0x46546c67 or version!=2 or length!=len(raw):raise ValueError('Invalid GLB')
 off=12;doc=None;binary=None
 while off<len(raw):
  size,kind=struct.unpack_from('<II',raw,off);block=raw[off+8:off+8+size];off+=8+size
  if kind==0x4e4f534a:doc=json.loads(block.decode())
  if kind==0x004e4942:binary=block
 def acc(idx):
  a=doc['accessors'][idx]
  if 'sparse'in a:raise ValueError('Sparse accessors require explicit support')
  view=doc['bufferViews'][a['bufferView']];dtype=np.dtype(DT[a['componentType']]);n=SZ[a['type']];pos=view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',dtype.itemsize*n)
  if view.get('buffer',0)!=0:raise ValueError('External buffer')
  out=np.ndarray((a['count'],n),dtype=dtype,buffer=binary,offset=pos,strides=(stride,dtype.itemsize)).copy()
  return {'componentType':a['componentType'],'count':a['count'],'type':a['type'],'normalized':a.get('normalized',False),'value_sha256':hashlib.sha256(out.tobytes()).hexdigest()}
 nodes=[{k:n[k]for k in ['name','children','mesh','skin','matrix','rotation','translation','scale','weights']if k in n}for n in doc.get('nodes',[])]
 meshes=[]
 for mesh in doc.get('meshes',[]):
  prims=[]
  for p in mesh['primitives']:
   a={'mode':p.get('mode',4),'position':acc(p['attributes']['POSITION'])}
   if 'indices'in p:a['indices']=acc(p['indices'])
   for field in ['JOINTS_0','WEIGHTS_0','JOINTS_1','WEIGHTS_1']:
    if field in p['attributes']:a[field]=acc(p['attributes'][field])
   if 'targets'in p:a['targets']=[{k:acc(v)for k,v in t.items()if k=='POSITION'}for t in p['targets']]
   prims.append(a)
  meshes.append({'name':mesh.get('name'),'weights':mesh.get('weights'),'primitives':prims})
 anims=[]
 for a in doc.get('animations',[]):
  anims.append({'name':a.get('name'),'channels':a['channels'],'samplers':[{'input':acc(s['input']),'output':acc(s['output']),'interpolation':s.get('interpolation','LINEAR')}for s in a['samplers']]})
 skins=[]
 for s in doc.get('skins',[]):
  row={k:s[k]for k in ['name','joints','skeleton']if k in s}
  if 'inverseBindMatrices'in s:row['inverseBindMatrices']=acc(s['inverseBindMatrices'])
  skins.append(row)
 semantic={'scene':doc.get('scene',0),'scenes':doc.get('scenes',[]),'nodes':nodes,'meshes':meshes,'animations':anims,'skins':skins}
 def local(n):
  if 'matrix'in n:return np.array(n['matrix'],dtype=float).reshape(4,4).T
  q=np.array(n.get('rotation',[0,0,0,1]),dtype=float);q/=np.linalg.norm(q);x,y,z,w=q
  rot=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
  m=np.eye(4);m[:3,:3]=rot@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
 world={}
 def visit(i,parent):
  world[i]=parent@local(doc['nodes'][i])
  for child in doc['nodes'][i].get('children',[]):visit(child,world[i])
 for i in doc.get('scenes',[{}])[doc.get('scene',0)].get('nodes',[]):visit(i,np.eye(4))
 mesh_world=[{'node':i,'name':doc['nodes'][i].get('name'),'mesh':doc['nodes'][i]['mesh'],'world_matrix':m.tolist()}for i,m in sorted(world.items())if 'mesh'in doc['nodes'][i]]
 return {'file':str(path),'file_sha256':hashlib.sha256(raw).hexdigest(),'fit_input_sha256':hash_json(semantic),'scene_nodes_sha256':hash_json({'scene':semantic['scene'],'scenes':semantic['scenes'],'nodes':nodes}),'positions_topology_sha256':hash_json(meshes),'animations_sha256':hash_json(anims),'skins_sha256':hash_json(skins),'mesh_world_transforms_sha256':hash_json(mesh_world),'meshes':len(meshes),'nodes':len(nodes),'animations':len(anims)}
def main():
 p=argparse.ArgumentParser();p.add_argument('--glb',action='append',required=True);p.add_argument('--output',required=True);a=p.parse_args()
 out={'schema_version':1,'method':'SHA-256 over canonical semantic GLB fit inputs. Positions, indices, hierarchy/TRS, scenes, mesh weights, skin joints and animation input/output values included. Shading normals/tangents/materials/textures excluded.','results':[signature(x)for x in a.glb]};Path(a.output).write_text(json.dumps(out,indent=2)+'\n')
 print(json.dumps(out,indent=2))
if __name__=='__main__':main()
