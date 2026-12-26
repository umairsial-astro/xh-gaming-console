"""Verify glTF animation targets have geometry that moves through their samples."""
import argparse,json
from pathlib import Path
import numpy as np
from validate_exported_pack import load,accessor,local

def check(path):
 g,b,sha=load(path);nodes=g['nodes'];parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
 meshes={}
 for i,n in enumerate(nodes):
  if 'mesh' not in n:continue
  positions=np.concatenate([accessor(g,b,p['attributes']['POSITION']) for p in g['meshes'][n['mesh']]['primitives']])
  meshes[i]=np.c_[positions,np.ones(len(positions))]
 def descendants(i):
  out=[i]
  for c in nodes[i].get('children',[]):out+=descendants(c)
  return out
 def worlds(override=None):
  out={}
  def calc(i):
   if i not in out:
    n=override[1] if override and override[0]==i else nodes[i]
    out[i]=(calc(parents[i]) if i in parents else np.eye(4))@local(n)
   return out[i]
  for i in range(len(nodes)):calc(i)
  return out
 rest=worlds();reports=[]
 for anim in g['animations']:
  channel=anim['channels'][0];target=channel['target'];idx=target['node'];sampler=anim['samplers'][channel['sampler']]
  times=accessor(g,b,sampler['input']).reshape(-1);values=accessor(g,b,sampler['output'])
  branch=descendants(idx);moving_meshes=[i for i in branch if i in meshes]
  anchors=[i for i in branch if nodes[i].get('extras',{}).get('asset_role')=='anchor']
  assert moving_meshes,(anim['name'],'Animation affects no geometry')
  restpositions={i:(rest[i]@meshes[i].T).T[:,:3] for i in moving_meshes}
  allpts=[];maxshift=0;maxanchor=0;maxpivotshift=0
  for time,value in zip(times,values):
   n=dict(nodes[idx]);n[target['path']]=value.tolist();w=worlds((idx,n))
   maxpivotshift=max(maxpivotshift,float(np.linalg.norm(w[idx][:3,3]-rest[idx][:3,3])))
   for i in moving_meshes:
    pts=(w[i]@meshes[i].T).T[:,:3]
    maxshift=max(maxshift,float(np.linalg.norm(pts-restpositions[i],axis=1).max()))
    allpts.append(pts)
   for i in anchors:maxanchor=max(maxanchor,float(np.linalg.norm(w[i][:3,3]-rest[i][:3,3])))
  assert maxshift>1e-5,(anim['name'],'Geometry does not move')
  if target['path']=='rotation':assert maxpivotshift<2e-6,(anim['name'],'Rotation hinge origin drifts')
  pts=np.concatenate(allpts)
  reports.append({'name':anim['name'],'target':nodes[idx]['name'],'path':target['path'],'samples_checked':len(times),'descendant_meshes':len(moving_meshes),'descendant_anchors':len(anchors),'maximum_vertex_displacement_from_rest_m':maxshift,'maximum_anchor_displacement_from_rest_m':maxanchor,'maximum_pivot_displacement_from_rest_m':maxpivotshift,'swept_world_bounds_m':{'min':pts.min(axis=0).tolist(),'max':pts.max(axis=0).tolist()},'status':'PASS'})
 return {'file':path.name,'sha256':sha,'clip_count':len(reports),'sample_count':sum(r['samples_checked'] for r in reports),'scope':'Each clip individually, with unrelated controls at neutral. Checks actual descendant mesh movement and fixed rotation origins; not a full multi-control collision simulation.','clips':reports,'status':'PASS'}

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('pack',type=Path);parser.add_argument('--output',type=Path,required=True);args=parser.parse_args()
 reports=[check(p) for p in sorted((args.pack/'models').glob('*.glb'))]+[check(p) for p in sorted((args.pack/'modules').glob('*.glb'))]
 args.output.write_text(json.dumps(reports,indent=2))
 print(json.dumps([{k:r[k] for k in ('file','clip_count','sample_count','status')} for r in reports],indent=2))
