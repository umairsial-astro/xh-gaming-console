# Source plate conversion, no resampling.
from pathlib import Path
import hashlib,json,struct,gzip
import numpy as np
import spiceypy as sp
ROOT=Path(__file__).parent
DSK=ROOT/'source/deimos.bds'
OUT=ROOT/'assets/planetary/deimos'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(DSK)=='7580135c67da5a937d762d81531a9d0953d157544de95928375fcb103e377197'
h=sp.dasopr(str(DSK));d=sp.dlabfs(h);desc=sp.dskgd(h,d);nv,np_=sp.dskz02(h,d)
assert (desc.center,desc.frmcde,nv,np_)==(402,10022,2522,5040)
V=sp.dskv02(h,d,1,nv);F=sp.dskp02(h,d,1,np_)-1
sp.dascls(h)
assert np.isfinite(V).all() and F.min()==0 and F.max()==nv-1
edge=np.sort(np.concatenate((F[:,[0,1]],F[:,[1,2]],F[:,[2,0]])),axis=1)
assert np.all(np.unique(edge,axis=0,return_counts=True)[1]==2)
def glb(path,V,F):
    # Right-handed glTF X=east reference, Y=north, Z=-IAU Y.
    # Exact body-fixed source orientation in metres; not a current sky pose.
    pos=np.column_stack((V[:,0],V[:,2],-V[:,1]))*1000
    pos=pos.astype('<f4');f=F.astype('<u2')
    assert len(pos)<65536
    normals=np.zeros(pos.shape,dtype=np.float64);tri=pos[f].astype('f8');normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    for k in range(3):np.add.at(normals,f[:,k],normal)
    normals=(normals/np.linalg.norm(normals,axis=1)[:,None]).astype('<f4')
    assert np.isfinite(normals).all()
    data=[pos.tobytes(),normals.tobytes(),f.tobytes()]
    views=[];blob=b''
    for i,v in enumerate(data):
        views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(v),'target':34962 if i<2 else 34963});blob+=v+b'\x00'*((-len(v))%4)
    model={'asset':{'version':'2.0','generator':'X HORIZON source plate display / NASA NAIF DSK; see manifest'},'scene':0,'scenes':[{'nodes':[0]}],
           'nodes':[{'mesh':0,'name':'Deimos Thomas/ESA corrected source shape'}],
           'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1},'indices':2,'material':0}]}],
           'materials':[{'name':'Neutral relief; not optical albedo','pbrMetallicRoughness':{'baseColorFactor':[.45,.45,.45,1],'metallicFactor':0,'roughnessFactor':1}}],
           'buffers':[{'byteLength':len(blob)}],'bufferViews':views,
           'accessors':[{'bufferView':0,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()},
                        {'bufferView':1,'componentType':5126,'count':len(pos),'type':'VEC3'},
                        {'bufferView':2,'componentType':5123,'count':f.size,'type':'SCALAR','min':[0],'max':[len(pos)-1]}]}
    j=json.dumps(model,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    raw=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
    path.write_bytes(raw)
    return {'file':path.name,'bytes':len(raw),'gzipBytesForTransferEstimate':len(gzip.compress(raw,mtime=0)),'sha256':sha(path),'vertices':len(pos),'triangles':len(f),'boundsMetres':[pos.min(0).tolist(),pos.max(0).tolist()]}

rec=glb(OUT/'deimos-relief.glb',V,F)
manifest={'body':'Deimos','source':{'url':'https://naif.jpl.nasa.gov/pub/naif/MEX/kernels/dsk/DEIMOS_K005_THO_V02.BDS','sha256':sha(DSK),'bytes':DSK.stat().st_size,'credit':'Peter Thomas Viking Orbiter imagery PDS EAR-A-5-DDR-SHAPE-MODELS-V2.1; ESA SPICE Service Alfredo Escalante Lopez May 11 2023 corrected version 0.2; NASA JPL NAIF archive','rights':'https://naif.jpl.nasa.gov/naif/rules.html and https://naif.jpl.nasa.gov/naif/credit.html','frame':'IAU_DEIMOS','gridDegrees':5,'registrationCorrection':'2023 v0.2 corrects 180 degree model rotation and west-positive input longitude handling; retain corrected IAU_DEIMOS source coordinates.','radiusKm':[float(np.linalg.norm(V,axis=1).min()),float(np.linalg.norm(V,axis=1).max())],'sourceBoundsKm':[V.min(0).tolist(),V.max(0).tolist()]},'display':rec,'sourceConvertedFloat32PositionSha256':hashlib.sha256((np.column_stack((V[:,0],V[:,2],-V[:,1]))*1000).astype('<f4').tobytes()).hexdigest(),'sourcePlateIndexUint16Sha256':hashlib.sha256(F.astype('<u2').tobytes()).hexdigest(),'note':'Exact original vertex/plate indices; IEEE float32 metre coordinates (X,Z,-Y) with computed smooth vertex normals. No recenter, scale change, fabricated detail, optical imagery or live observation. Original coarse reconstructed Viking model has unknown physical uncertainty. Nominal IAU orientation model only.'}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest))
