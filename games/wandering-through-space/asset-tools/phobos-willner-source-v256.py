"""Extract bounded source terrain observation from NASA/NAIF Phobos DSK.
No optical/albedo, no fabricated fine relief, no navigation/operational usage.
Run with Python 3.12, numpy 2.3.5, spiceypy 8.0.0.
"""
from pathlib import Path
import hashlib,json,struct,gzip
import numpy as np
import spiceypy as sp
ROOT=Path(__file__).parent
DSK=ROOT/'source/phobos_2014_09_22.bds'
OUT=ROOT/'assets'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert DSK.stat().st_size==10460160 and sha(DSK)=='8f8fe4ea2dc97355d37279ee8136a974015a0d1b5f1199f43678ba5ad03fd2b6'
handle=sp.dasopr(str(DSK));desc=sp.dlabfs(handle);dsk=sp.dskgd(handle,desc);nv,np_=sp.dskz02(handle,desc)
assert (dsk.center,dsk.frmcde,nv,np_)==(401,10021,137439,274874)
source=sp.dskv02(handle,desc,1,nv);source_tri=sp.dskp02(handle,desc,1,np_)-1
assert source.shape==(nv,3) and source_tri.shape==(np_,3)
assert np.isfinite(source).all() and source_tri.min()==0 and source_tri.max()==nv-1
def make_grid(nlon,nlat):
    # A fixed source radial observation surface with exact NAIF source
    # intersections. Ray from outside because plate interception is one-sided.
    def sample(lat,lon):
        p,q=np.deg2rad([lat,lon]);d=np.array([np.cos(p)*np.cos(q),np.cos(p)*np.sin(q),np.sin(p)])
        k,v,ok=sp.dskx02(handle,desc,d*30,-d)
        assert ok and k>0 and np.dot(v,d)>0 and np.linalg.norm(np.cross(v,d))<1e-8
        return v
    verts=[sample(-90,0)]
    for j in range(1,nlat):
        for i in range(nlon): verts.append(sample(-90+180*j/nlat,360*i/nlon))
    verts.append(sample(90,0))
    V=np.array(verts)
    def ix(j,i):
        return 0 if j==0 else len(V)-1 if j==nlat else 1+(j-1)*nlon+(i%nlon)
    cells=np.full((nlat,nlon,2,3),-1,dtype=np.int32)
    faces=[]
    for j in range(nlat):
        for i in range(nlon):
            a,b,c,e=ix(j,i),ix(j,i+1),ix(j+1,i),ix(j+1,i+1)
            tri=[(a,b,c),(b,e,c)]
            for k,t in enumerate(tri):
                if len(set(t))<3:continue
                t=list(t);u,v,w=V[t]
                if np.dot(np.cross(v-u,w-u),u+v+w)<0:t[1],t[2]=t[2],t[1]
                cells[j,i,k]=t;faces.append(t)
    F=np.array(faces,dtype=np.uint32)
    edge=np.sort(np.concatenate((F[:,[0,1]],F[:,[1,2]],F[:,[2,0]])),axis=1)
    assert np.all(np.unique(edge,axis=0,return_counts=True)[1]==2),'source display mesh must be closed'
    return V,F,cells
def radial_error(V,cells,points):
    # Exact ray-plane triangle intersections over same angular cell and
    # immediate neighbours, with actual source vertex/plate-centroid rays.
    R=np.linalg.norm(points,axis=1);D=points/R[:,None]
    nl,nn=cells.shape[:2]
    rows=np.clip(np.floor((np.arcsin(np.clip(D[:,2],-1,1))+np.pi/2)/np.pi*nl).astype(int),0,nl-1)
    cols=np.floor(np.mod(np.arctan2(D[:,1],D[:,0]),2*np.pi)/(2*np.pi)*nn).astype(int)%nn
    out=np.full(len(points),-np.inf)
    for dr in (-1,0,1):
        for dc in (-1,0,1):
            for k in (0,1):
                tri=cells[np.clip(rows+dr,0,nl-1),(cols+dc)%nn,k];valid=tri[:,0]>=0
                a,b,c=np.moveaxis(V[np.maximum(tri,0)],1,0);e1=b-a;e2=c-a
                h=np.cross(D,e2);det=np.einsum('ij,ij->i',e1,h);valid&=np.abs(det)>1e-12
                with np.errstate(divide='ignore',invalid='ignore'):
                    inv=np.divide(1,det,out=np.zeros_like(det),where=valid)
                    t=-a;u=np.einsum('ij,ij->i',t,h)*inv;q=np.cross(t,e1);v=np.einsum('ij,ij->i',D,q)*inv;ray=np.einsum('ij,ij->i',e2,q)*inv
                ok=valid&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(ray>0)
                out[ok]=np.maximum(out[ok],ray[ok])
    assert np.isfinite(out).all(),f'missing source directions: {(~np.isfinite(out)).sum()}'
    err=(out-R)*1000;absE=np.abs(err)
    return {'samples':len(points),'rmsM':float(np.sqrt(np.mean(err**2))),'medianAbsM':float(np.median(absE)),'p95AbsM':float(np.percentile(absE,95)),'maxAbsM':float(absE.max()),'signedMeanM':float(err.mean())}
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
    model={'asset':{'version':'2.0','generator':'X HORIZON source radial display / NASA NAIF DSK; see manifest'},'scene':0,'scenes':[{'nodes':[0]}],
           'nodes':[{'mesh':0,'name':'Phobos DLR/NAIF measured shape approximation'}],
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
records=[]
centroids=source[source_tri[::17]].mean(axis=1)
for tier,nlon,nlat in [('low',96,48),('high',192,96)]:
    v,f,cells=make_grid(nlon,nlat)
    rec=glb(OUT/f'phobos-relief-{tier}.glb',v,f)
    rec.update({'tier':tier,'longitudeCells':nlon,'latitudeCells':nlat,'angularSampleDegrees':360/nlon,'nativeVertexRadialError':radial_error(v,cells,source),'nativePlateCentroidRadialError':radial_error(v,cells,centroids)})
    records.append(rec); print(json.dumps(rec),flush=True)
sp.dascls(handle)
manifest={'id':'phobos-willner-2014','body':'Phobos','use':'Historical measured shape observation; neutral relief only. No landing/walking, actual trajectory or live appearance claim.',
 'source':{'url':'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/phobos_2014_09_22.bds','metadata':'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/phobos_2014_09_22.cmt','paper':'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/willner_etal_phobos.pdf','credit':'Thomas Roatsch and Konrad Willner (DLR); Willner, Shi & Oberst (2014), ESA Mars Express HRSC and NASA Viking Orbiter stereo imagery; NASA/JPL NAIF archive. Derived radial display by X HORIZON, not original kernel.',
 'rights':'Public NAIF data freely usable; acknowledge source and modification, no endorsement; https://naif.jpl.nasa.gov/naif/rules.html and https://naif.jpl.nasa.gov/naif/credit.html',
 'sourceModelDate':'2014-09-22','sourceBytes':DSK.stat().st_size,'sourceSHA256':sha(DSK),'vertices':nv,'triangles':np_,'bodyId':dsk.center,'frameId':dsk.frmcde,'frame':'IAU_PHOBOS','sourceCoordinateUnits':'km','sourceBoundsKm':[source.min(axis=0).tolist(),source.max(axis=0).tolist()],'sourceRadiusRangeKm':[float(np.linalg.norm(source,axis=1).min()),float(np.linalg.norm(source,axis=1).max())],
 'sourceLimit':'Published stereo DTM ~100m/pixel; this derived body mesh is bounded sparse angular resampling (not 100m local terrain). Source shape model itself is reconstructed from imagery, not direct every-vertex observations. Apparent shade chosen by exhibit, not optical spectrum or current lighting.'},
 'coordinates':{'projection':'No flattening; exact sampled IAU_PHOBOS body-fixed directions; right-handed glTF (X,Y,Z)=(IAU X, IAU Z, -IAU Y)×1000','units':'metres','center':'Original DSK origin, never recentered','range':'Full angular sphere; one outside-in nearest source intersection per direction. Overhangs and sub-grid features cannot be retained. No invented textures or color.'},
 'method':'spiceypy 8.0.0 CSPICE dskx02 native plate ray intersection; uniform latitude/longitude sampling, closed outward-wound mesh; native source vertices and every17th source plate centroid independently compared using derived triangle ray intersections. Errors are approximation relative to DSK, NOT actual physical ground accuracy.',
 'tiers':records}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('native source',nv,np_,'bounds km',source.min(axis=0),source.max(axis=0))
