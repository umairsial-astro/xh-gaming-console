#!/usr/bin/env python3
"""Check original cockpit GLB surface samples against the existing source hull.

Run with Blender's bundled Python/mathutils BVH:
  blender -b -t 1 --python tools/check_fit.py -- --glb models/surveyor-cockpit-lod0.glb --output /tmp/fit.json

Reads source mesh locally. No source geometry is written into the output.
This is a geometric envelope check on a non-watertight exterior art mesh,
not proof of volumetric containment, wall thickness, or engineering safety.
"""
from __future__ import annotations
import argparse,hashlib,json,math,struct,sys
from pathlib import Path
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(Path(__file__).resolve().parent))
from measure_source import locate_repo,load_source,SOURCE

DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
SZ={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

def read_glb(path):
    raw=Path(path).read_bytes();magic,version,length=struct.unpack_from('<III',raw)
    if magic!=0x46546c67 or version!=2 or length!=len(raw):raise ValueError('Invalid GLB header')
    off=12;doc=None;binary=None
    while off<len(raw):
        size,kind=struct.unpack_from('<II',raw,off);block=raw[off+8:off+8+size];off+=8+size
        if kind==0x4e4f534a:doc=json.loads(block.decode())
        if kind==0x004e4942:binary=block
    if doc is None or binary is None:raise ValueError('GLB requires JSON and BIN chunks')
    def accessor(idx):
        a=doc['accessors'][idx]
        if 'sparse'in a:raise ValueError('Sparse accessor unsupported; do not silently skip fit')
        view=doc['bufferViews'][a['bufferView']];dtype=np.dtype(DT[a['componentType']]);n=SZ[a['type']]
        if view.get('buffer',0)!=0:raise ValueError('External GLB buffer unsupported')
        pos=view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',dtype.itemsize*n)
        out=np.ndarray((a['count'],n),dtype=dtype,buffer=binary,offset=pos,strides=(stride,dtype.itemsize)).copy()
        return out
    accessor.file_sha256=hashlib.sha256(raw).hexdigest()
    return doc,accessor

def quat_matrix(q):
    q=np.asarray(q,dtype=float);q/=np.linalg.norm(q);x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)], [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)], [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])

def trs_matrix(n,override):
    if 'matrix'in n and not override:return np.asarray(n['matrix'],dtype=float).reshape(4,4).T
    m=np.eye(4);m[:3,:3]=quat_matrix(override.get('rotation',n.get('rotation',[0,0,0,1])))@np.diag(override.get('scale',n.get('scale',[1,1,1])))
    m[:3,3]=override.get('translation',n.get('translation',[0,0,0]));return m

def slerp(a,b,t):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);d=float(np.dot(a,b))
    if d<0:b=-b;d=-d
    d=min(1,max(-1,d))
    if d>.9995:q=a+(b-a)*t;return q/np.linalg.norm(q)
    ang=math.acos(d);return (math.sin((1-t)*ang)*a+math.sin(t*ang)*b)/math.sin(ang)

def sample_sampler(samp,t,path,accessor):
    times=accessor(samp['input']).reshape(-1).astype(float);values=accessor(samp['output']).astype(float);mode=samp.get('interpolation','LINEAR')
    if mode=='CUBICSPLINE':values=values.reshape(len(times),3,-1)
    if t<=times[0]:return values[0,1]if mode=='CUBICSPLINE'else values[0]
    if t>=times[-1]:return values[-1,1]if mode=='CUBICSPLINE'else values[-1]
    i=int(np.searchsorted(times,t,side='right')-1);dt=times[i+1]-times[i];u=(t-times[i])/dt
    if mode=='STEP':return values[i]
    if mode=='CUBICSPLINE':
        p0=values[i,1];m0=values[i,2]*dt;p1=values[i+1,1];m1=values[i+1,0]*dt
        q=(2*u**3-3*u**2+1)*p0+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*p1+(u**3-u*u)*m1
        return q/np.linalg.norm(q)if path=='rotation'else q
    if mode!='LINEAR':raise ValueError('Unsupported interpolation '+mode)
    return slerp(values[i],values[i+1],u)if path=='rotation'else values[i]*(1-u)+values[i+1]*u

class Checker:
    def __init__(self,repo,tol):
        v,f,_=load_source(repo);self.bvh=BVHTree.FromPolygons([Vector(x)for x in v],[tuple(x)for x in f],all_triangles=True,epsilon=0)
        self.tol=tol;self.vertical={};self.horizontal={}
    def ray(self,o,d):
        hit=self.bvh.ray_cast(Vector(o),Vector(d),40.)
        return hit[0]
    def envelope(self,p):
        x,y,z=map(float,p);kv=(round(x,5),round(z,5))
        if kv not in self.vertical:
            lo=self.ray((x,1.96,z),(0,-1,0));hi=self.ray((x,1.96,z),(0,1,0))
            self.vertical[kv]=(lo.y if lo is not None else None,hi.y if hi is not None else None)
        lo,hi=self.vertical[kv]
        kh=(round(y,5),round(z,5))
        if kh not in self.horizontal:
            le=self.ray((-.65,y,z),(-1,0,0));ri=self.ray((-.65,y,z),(1,0,0))
            self.horizontal[kh]=(le.x if le is not None else None,ri.x if ri is not None else None)
        le,ri=self.horizontal[kh]
        gaps=[]
        if lo is not None:gaps.append(y-lo)
        if hi is not None:gaps.append(hi-y)
        if le is not None:gaps.append(x-le)
        if ri is not None:gaps.append(ri-x)
        unknown=any(v is None for v in (lo,hi,le,ri))
        return min(gaps)if gaps else None,unknown,(lo,hi,le,ri)
    def check_points(self,points,name,label):
        bad=0;unknown=0;near=0;minimum=1e9;examples=[]
        # Consistent rounded dedup only reduces repeated shared vertices; gap precision is sub-mm.
        points=np.unique(np.round(points,6),axis=0)
        for p in points:
            gap,unk,bounds=self.envelope(p)
            unknown+=int(unk)
            if gap is None:bad+=1
            elif gap < -self.tol:bad+=1
            elif gap<.005:near+=1
            if gap is not None:minimum=min(minimum,gap)
            if (unk or gap is None or gap < -self.tol)and len(examples)<4:
                examples.append({'hull_m':p.tolist(),'deck_m':[-float(p[0]),float(p[1])-1.94,-float(p[2])],'gap_m':gap,'missing_ray':unk,'bounds_floor_roof_left_right':bounds})
        return {'node':name,'pose':label,'samples':len(points),'outside_envelope':bad,'missing_ray_samples':unknown,'within_5mm':near,'minimum_signed_axis_gap_m':minimum if minimum<1e8 else None,'examples':examples}

def check_glb(path,checker,static_only=False):
    doc,accessor=read_glb(path);nodes=doc['nodes'];root_ids=doc.get('scenes',[{}])[doc.get('scene',0)].get('nodes',[])
    mesh_points={};primitives_count=0
    for mid,mesh in enumerate(doc.get('meshes',[])):
        samples=[]
        for prim in mesh['primitives']:
            if prim.get('mode',4)!=4:raise ValueError('Fit checker requires triangles')
            pos=accessor(prim['attributes']['POSITION']).astype(float)
            idx=accessor(prim['indices']).reshape(-1).astype(int)if 'indices'in prim else np.arange(len(pos))
            tri=pos[idx.reshape(-1,3)]
            samples.extend([pos,tri.mean(axis=1),(tri[:,0]+tri[:,1])*.5,(tri[:,1]+tri[:,2])*.5,(tri[:,2]+tri[:,0])*.5]);primitives_count+=1
        mesh_points[mid]=np.vstack(samples)
    def worlds(overrides={}):
        matrices={}
        def visit(idx,parent):
            m=parent@trs_matrix(nodes[idx],overrides.get(idx,{}));matrices[idx]=m
            for c in nodes[idx].get('children',[]):visit(c,m)
        for root in root_ids:visit(root,np.eye(4))
        return matrices
    def descendants(idx):
        result={idx}
        for c in nodes[idx].get('children',[]):result|=descendants(c)
        return result
    rows=[]
    def evaluate(label,ov={},affected=None):
        for ni,m in worlds(ov).items():
            node=nodes[ni]
            if 'mesh'not in node or(affected is not None and ni not in affected):continue
            p=mesh_points[node['mesh']];world=p@m[:3,:3].T+m[:3,3]
            rows.append(checker.check_points(world,node.get('name','node_'+str(ni)),label))
    evaluate('rest')
    print(json.dumps({'stage':'rest-complete','file':str(path),'samples':sum(r['samples']for r in rows),'outside':sum(r['outside_envelope']for r in rows),'missing':sum(r['missing_ray_samples']for r in rows)}),flush=True)
    animations=[]
    for ai,anim in enumerate([] if static_only else doc.get('animations',[])):
        times=set([0.]);affected=set()
        for ch in anim['channels']:
            target=ch['target'];path_name=target['path']
            if path_name=='weights':raise ValueError('Morph animations require explicit fit support')
            affected|=descendants(target['node']);samp=anim['samplers'][ch['sampler']];keys=accessor(samp['input']).reshape(-1)
            times.update(map(float,keys))
            for a,b in zip(keys,keys[1:]):
                times.update(float(a+(b-a)*u)for u in [.25,.5,.75])
        name=anim.get('name','animation_'+str(ai));animations.append({'name':name,'sample_times_s':sorted(times),'affected_nodes':len(affected)})
        for t in sorted(times):
            ov={}
            for ch in anim['channels']:
                target=ch['target'];ov.setdefault(target['node'],{})[target['path']]=sample_sampler(anim['samplers'][ch['sampler']],t,target['path'],accessor)
            evaluate(f'{name}@{t:.5f}',ov,affected)
        if ai%8==7:print(json.dumps({'stage':'motion-progress','clips_finished':ai+1,'clips_total':len(doc.get('animations',[]))}),flush=True)
    out={'file':str(path),'file_sha256':accessor.file_sha256,'static_only':static_only,'nodes':len(nodes),'meshes':len(mesh_points),'primitives':primitives_count,'animations':animations,
         'sample_count':sum(r['samples']for r in rows),'outside_envelope_samples':sum(r['outside_envelope']for r in rows),'missing_ray_samples':sum(r['missing_ray_samples']for r in rows),'within_5mm_samples':sum(r['within_5mm']for r in rows),
         'minimum_signed_axis_gap_m':min((r['minimum_signed_axis_gap_m']for r in rows if r['minimum_signed_axis_gap_m']is not None),default=None),
         'problem_nodes':[r for r in rows if r['outside_envelope']or r['missing_ray_samples']],
         'rest_nodes':[r for r in rows if r['pose']=='rest']}
    out['status']='PASS'if not(out['outside_envelope_samples']or out['missing_ray_samples'])else'REVIEW'
    return out

def main():
    argv=sys.argv[sys.argv.index('--')+1:]if '--'in sys.argv else sys.argv[1:]
    ap=argparse.ArgumentParser();ap.add_argument('--repo');ap.add_argument('--glb',action='append',required=True);ap.add_argument('--output',default='fit-validation.json');ap.add_argument('--tolerance-mm',type=float,default=2.);ap.add_argument('--static-only',action='store_true')
    args=ap.parse_args(argv);repo=locate_repo(args.repo);checker=Checker(repo,args.tolerance_mm/1000.)
    report={'schema_version':1,'source':str(SOURCE),'tolerance_m':args.tolerance_mm/1000.,'method':'Source roof/floor ray envelope from hull Y1.96; side ray envelope from hull X-.65. Checks every unique mesh vertex, triangle centroid and edge midpoint at rest; same samples on animated descendant meshes at every keyframe and quarter intervals. GLB transforms are evaluated independently from the Blender authoring scene.','scope':'Dense sampled exterior-envelope fit. Non-watertight source art mesh prevents watertight containment or engineering certification claims. Missing ray coverage is REVIEW, never silently accepted. Axis gaps are directional sample gaps, not wall thickness.','results':[]}
    for p in args.glb:
        r=check_glb(p,checker,args.static_only);report['results'].append(r);print(json.dumps({k:r[k]for k in ['file','status','sample_count','outside_envelope_samples','missing_ray_samples','minimum_signed_axis_gap_m']}),flush=True)
    report['status']='PASS'if all(r['status']=='PASS'for r in report['results'])else'REVIEW';Path(args.output).write_text(json.dumps(report,indent=2)+'\n')
    print('Fit report written: '+args.output)
if __name__=='__main__':main()
