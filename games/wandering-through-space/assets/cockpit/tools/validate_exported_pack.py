"""Independent GLB structural, anchor and animation checks. No Blender required."""
import argparse, hashlib, io, json, math, struct
from pathlib import Path
import numpy as np
from PIL import Image

DTYPES={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
NCOMP={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}

def load(path):
 b=path.read_bytes();magic,version,length=struct.unpack_from('<4sII',b)
 assert magic==b'glTF' and version==2 and length==len(b)
 offset=12;g=None;binary=b''
 while offset<len(b):
  length,kind=struct.unpack_from('<II',b,offset);offset+=8
  assert length%4==0 and offset+length<=len(b)
  if kind==0x4E4F534A:g=json.loads(b[offset:offset+length])
  elif kind==0x004E4942:binary=b[offset:offset+length]
  else:raise AssertionError('Unexpected GLB chunk')
  offset+=length
 assert g and len(g['buffers'])==1 and g['buffers'][0].get('uri') is None
 assert g['buffers'][0]['byteLength']<=len(binary)<=g['buffers'][0]['byteLength']+3
 for view in g.get('bufferViews',[]):
  assert view.get('buffer',0)==0
  assert view.get('byteOffset',0)+view['byteLength']<=len(binary)
 return g,binary,hashlib.sha256(b).hexdigest()

def accessor(g,b,idx):
 a=g['accessors'][idx];view=g['bufferViews'][a['bufferView']]
 assert 'sparse' not in a
 dtype=np.dtype(DTYPES[a['componentType']]);n=NCOMP[a['type']]
 stride=view.get('byteStride',dtype.itemsize*n)
 off=view.get('byteOffset',0)+a.get('byteOffset',0)
 end=a.get('byteOffset',0)+stride*(a['count']-1)+dtype.itemsize*n
 assert end<=view['byteLength'],(idx,end,view['byteLength'])
 arr=np.ndarray((a['count'],n),dtype=dtype,buffer=b,offset=off,strides=(stride,dtype.itemsize)).copy()
 assert np.isfinite(arr).all(),idx
 return arr

def quat(q):
 x,y,z,w=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                  [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                  [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])

def local(n):
 if 'matrix' in n:return np.array(n['matrix']).reshape((4,4),order='F')
 m=np.eye(4);m[:3,:3]=quat(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
 return m

def check(path,metadata=None):
 g,b,digest=load(path);nodes=g.get('nodes',[])
 names={n['name']:i for i,n in enumerate(nodes) if n.get('name')}
 assert len(names)==sum(bool(n.get('name')) for n in nodes),'Repeated node names'
 parents={}
 for i,n in enumerate(nodes):
  for c in n.get('children',[]):
   assert 0<=c<len(nodes) and c not in parents and c!=i
   parents[c]=i
  assert np.isfinite(local(n)).all()
  if 'rotation' in n:assert abs(np.linalg.norm(n['rotation'])-1)<1e-5
 worlds={}
 def world(i,seen=()):
  assert i not in seen,'Node cycle'
  if i not in worlds:worlds[i]=(world(parents[i],seen+(i,)) if i in parents else np.eye(4))@local(nodes[i])
  return worlds[i]
 for i in range(len(nodes)):world(i)
 for i in range(len(g.get('accessors',[]))):accessor(g,b,i)
 triangles=0;missing_tangents=0;normal_max_error=0;geometry_points=[];degenerate_triangles=0
 for i,n in enumerate(nodes):
  if 'mesh' not in n:continue
  mesh=g['meshes'][n['mesh']]
  for p in mesh['primitives']:
   assert p.get('mode',4)==4
   a=p['attributes'];pos=accessor(g,b,a['POSITION'])
   assert pos.shape[1]==3
   inds=accessor(g,b,p['indices']).reshape(-1)
   assert len(inds)%3==0 and inds.min()>=0 and inds.max()<len(pos)
   triangles+=len(inds)//3
   tri=pos[inds.reshape((-1,3))].astype(np.float64)
   area2=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
   degenerate_triangles+=int(np.sum(area2<1e-12))
   for key,idx in a.items():assert len(accessor(g,b,idx))==len(pos),(key,idx)
   assert 'NORMAL' in a and 'TEXCOORD_0' in a
   normals=accessor(g,b,a['NORMAL']);err=float(np.max(np.abs(np.linalg.norm(normals,axis=1)-1)));normal_max_error=max(err,normal_max_error)
   assert err<2e-4,err
   assert 0<=p['material']<len(g['materials'])
   if 'normalTexture' in g['materials'][p['material']] and 'TANGENT' not in a:missing_tangents+=1
   if 'TANGENT' in a:
    tan=accessor(g,b,a['TANGENT']);assert tan.shape[1]==4
    assert np.max(np.abs(np.linalg.norm(tan[:,:3],axis=1)-1))<2e-4
    assert np.max(np.abs(np.abs(tan[:,3])-1))<2e-5
    assert np.max(np.abs(np.sum(tan[:,:3]*normals,axis=1)))<2e-4,'Tangent is not orthogonal to the exported corner normal'
   homogeneous=np.c_[pos,np.ones(len(pos))]
   geometry_points.append((world(i)@homogeneous.T).T[:,:3])
 image_records=[]
 for im in g.get('images',[]):
  assert 'uri' not in im and im['mimeType'] in ('image/png','image/jpeg')
  v=g['bufferViews'][im['bufferView']];start=v.get('byteOffset',0);raw=b[start:start+v['byteLength']]
  img=Image.open(io.BytesIO(raw));img.load();image_records.append({'name':im.get('name'),'size':list(img.size),'bytes':len(raw)})
 animation_records=[];times_issues=[];value_issues=[];rest_issues=[]
 anims=g.get('animations',[]);animnames=[a['name'] for a in anims]
 assert len(animnames)==len(set(animnames))
 specs={c['name']:c for c in metadata.get('animations',[])} if metadata else {}
 if metadata:assert set(specs)==set(animnames),(set(specs)-set(animnames),set(animnames)-set(specs))
 for a in anims:
  assert len(a['channels'])==1,(a['name'],len(a['channels']))
  channel=a['channels'][0];target=channel['target'];sampler=a['samplers'][channel['sampler']]
  assert target['node']<len(nodes) and target['path'] in ('rotation','translation','scale')
  times=accessor(g,b,sampler['input']).reshape(-1);values=accessor(g,b,sampler['output'])
  assert len(times)==len(values) and len(times)>=2 and np.all(np.diff(times)>0) and min(times)>=0
  assert sampler.get('interpolation','LINEAR')=='LINEAR'
  if target['path']=='rotation':assert np.max(np.abs(np.linalg.norm(values,axis=1)-1))<1e-4
  movement=float(np.max(np.ptp(values,axis=0)));assert movement>1e-5,(a['name'],'No actual movement')
  rec={'name':a['name'],'node':nodes[target['node']]['name'],'path':target['path'],'duration_s':float(times[-1]-times[0]),'samples':len(times),'maximum_channel_change':movement}
  if a['name'] in specs:
   c=specs[a['name']];assert nodes[target['node']]['name']==c['target']
   axis={0:0,1:2,2:1}[c['index']];sign=-1 if c['index']==1 else 1
   assert target['path']==('rotation' if c['path']=='rotation_euler' else 'translation')
   neutral=sign*c['neutral']
   if target['path']=='rotation':
    q=np.array([0.,0.,0.,math.cos(neutral/2)]);q[axis]=math.sin(neutral/2)
    rest=np.array(nodes[target['node']].get('rotation',[0,0,0,1]));err=min(np.linalg.norm(q-rest),np.linalg.norm(q+rest))
   else:err=abs(nodes[target['node']].get('translation',[0,0,0])[axis]-neutral)
   if err>2e-5:rest_issues.append({'clip':a['name'],'error':float(err)})
   for t,v in c['keyframes']:
    j=int(np.argmin(np.abs(times-t)));dt=abs(float(times[j])-t)
    if dt>2e-5:
     times_issues.append({'clip':a['name'],'authored_time':t,'nearest_exported_time':float(times[j]),'delta':dt})
     continue
    if target['path']=='rotation':
     q=np.array([0.,0.,0.,math.cos(v/2)]);q[axis]=sign*math.sin(v/2)
     err=min(np.linalg.norm(q-values[j]),np.linalg.norm(q+values[j]))
    else:err=abs(values[j,axis]-sign*v)
    if err>3e-5:value_issues.append({'clip':a['name'],'time':t,'value_error':float(err)})
  animation_records.append(rec)
 anchors={n['name']:world(i)[:3,3].tolist() for i,n in enumerate(nodes) if n.get('extras',{}).get('asset_role')=='anchor'}
 anchor_errors=[]
 if metadata:
  expected={a['name']:a for a in metadata['anchors']}
  assert set(anchors)==set(expected),(set(anchors)-set(expected),set(expected)-set(anchors))
  for name,anchor in expected.items():
   err=float(np.linalg.norm(np.array(anchors[name])-np.array(anchor['hull_position_m'])))
   if err>3e-5:anchor_errors.append({'name':name,'error_m':err})
  for c in metadata['components']:assert c['id'] in names,c['id']
 assert not rest_issues,rest_issues
 assert not anchor_errors,anchor_errors
 points=np.concatenate(geometry_points)
 return {'file':path.name,'sha256':digest,'bytes':path.stat().st_size,'nodes':len(nodes),'meshes':len(g['meshes']),'triangles':triangles,'degenerate_triangles':degenerate_triangles,'materials':len(g['materials']),'images':image_records,'animations':animation_records,'animation_count':len(anims),'anchors':anchors,'anchor_count':len(anchors),'neutral_transform_errors':rest_issues,'anchor_position_errors':anchor_errors,'unsampled_authored_key_times':times_issues,'key_value_errors':value_issues,'normal_max_unit_error':normal_max_error,'normal_mapped_primitives_without_tangents':missing_tangents,'world_bounds_m':{'min':points.min(axis=0).tolist(),'max':points.max(axis=0).tolist()},'extensions':g.get('extensionsUsed',[]),'status':'PASS' if not(times_issues or value_issues or missing_tangents or degenerate_triangles) else 'REVIEW'}

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('pack',type=Path);parser.add_argument('--output',type=Path);args=parser.parse_args()
 args.output=args.output or args.pack/'reports/export_validation.json'
 meta=json.loads((args.pack/'controls.json').read_text())
 reports=[]
 for p in sorted((args.pack/'models').glob('*.glb')):reports.append(check(p,meta))
 for p in sorted((args.pack/'modules').glob('*.glb')):reports.append(check(p))
 args.output.parent.mkdir(parents=True,exist_ok=True)
 args.output.write_text(json.dumps(reports,indent=2)+'\n')
 print(json.dumps([{k:r[k] for k in ('file','status','bytes','triangles','nodes','meshes','animation_count','anchor_count','normal_mapped_primitives_without_tangents')}|{'unsampled_keys':len(r['unsampled_authored_key_times']),'key_value_errors':len(r['key_value_errors'])} for r in reports],indent=2))
