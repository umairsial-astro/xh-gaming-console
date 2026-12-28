"""Rebuild exact local tangent mesh from the source-only registered float crops.
No synthetic noise, upscaling, fabricated missing terrain, or RCS/flight model.
"""
from pathlib import Path
import math, hashlib, json
import numpy as np
from PIL import Image
p=Path(__file__).resolve().parent
s=129;R=1188300.;step=300.;r0,c0=7608,11712
h=np.fromfile(p/'dem-wright.f32le',dtype='<f4').reshape(s,s).astype(float)
o=np.fromfile(p/'optical-wright.f32le',dtype='<f4').reshape(s,s).astype(float)
valid=np.isfinite(h)&np.isfinite(o)&(np.abs(h)<1e30)&(np.abs(o)<1e30)
assert valid.all()
la=(1866600.-(r0+np.arange(s)+.5)*step)/R
lo=math.pi+((c0+np.arange(s)+.5)*step-3733200.)/R
lat,lon=np.meshgrid(la,lo,indexing='ij')
def unit(a,b):return np.stack([np.cos(a)*np.cos(b),np.cos(a)*np.sin(b),np.sin(a)],axis=-1)
c=s//2;la0=la[c];lo0=lo[c]
up=unit(np.array(la0),np.array(lo0));east=np.array([-math.sin(lo0),math.cos(lo0),0.])
north=np.array([-math.sin(la0)*math.cos(lo0),-math.sin(la0)*math.sin(lo0),math.cos(la0)])
transform=np.stack([east,up,-north],axis=1)
assert np.max(np.abs(transform.T@transform-np.eye(3)))<1e-12
# Center vertex is actual sampled elevation; preserve physical angular curvature and heights.
origin=up*(R+h[c,c]);xyz=unit(lat,lon)*(R+h)[...,None];local=(xyz-origin)@transform
assert np.max(np.abs(local[c,c]))<1e-8
pos=local.astype('<f4');reconstructed=pos.astype(float)@transform.T+origin
error=np.linalg.norm(reconstructed,axis=-1)-R-h;maxerror=float(np.max(np.abs(error)))
assert maxerror<.003
pos.tofile(p/'mesh-pos-enu-south.f32le')
indices=[]
for j in range(s-1):
 for i in range(s-1):
  a=j*s+i;b=a+1;c0i=a+s;d=c0i+1
  indices.extend((a,c0i,b,b,c0i,d))
ix=np.asarray(indices,dtype='<u2').reshape(-1,3)
assert ix.max()==s*s-1 and len(ix)==2*(s-1)**2
v=pos.reshape(-1,3).astype(float)[ix]
cr=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]);assert (cr[:,1]>0).all()
areas=np.linalg.norm(cr,axis=1)/2;assert (areas>0).all()
slope=np.degrees(np.arccos(np.clip(cr[:,1]/np.linalg.norm(cr,axis=1),-1,1)))
ix.tofile(p/'mesh-index.u16le')
# UV positions match pixel centers exactly; row 0 maps to v=1 in ordinary
# bottom-origin mesh convention; source image stored north-up.
u=(np.arange(s)+.5)/s;v=1-(np.arange(s)+.5)/s
vv,uu=np.meshgrid(v,u,indexing='ij');uv=np.stack([uu,vv],axis=-1).astype('<f4')
uv.tofile(p/'mesh-uv.f32le')
valid.astype(np.uint8).astype('u1').tofile(p/'joint-valid-mask.u8')
# USGS documented 8bit public display stretch, strictly output 1..255.
# No normalization affects archived source optical floating values.
disp=np.clip(np.rint(1+254*(o-.03344)/(.99981-.03344)),1,255).astype('u1')
Image.fromarray(disp,'L').save(p/'optical-display.png')
report={'geometryConvention':'x east, y up, z south; center sample origin, exact sphere radial source relative elevations; no vertical exaggeration','originLatLonDeg':[math.degrees(la0),math.degrees(lo0)],'originSourceElevationM':float(h[c,c]),'originECEFM':origin.tolist(),'basisColumnsEastUpSouth':transform.tolist(),'vertices':s*s,'triangles':len(ix),'indexType':'little-endian Uint16','positions':'little-endian Float32 metre local tangent coordinates','uv':'little-endian Float32, optical pixel centres, row0 north and mesh v top','validSamples':int(valid.sum()),'missingSamples':int((~valid).sum()),'radialReconstructionMaxFloat32ErrorM':maxerror,'boundsLocalM':{'min':local.reshape(-1,3).min(axis=0).tolist(),'max':local.reshape(-1,3).max(axis=0).tolist()},'sourceHeightM':{'min':float(h.min()),'max':float(h.max()),'relief':float(h.max()-h.min())},'triangleSlopeDeg':{str(q):float(np.percentile(slope,q)) for q in [0,10,50,90,99,100]},'triangleMinAreaM2':float(areas.min()),'northSouthCenterSpacingM':float(np.linalg.norm(local[c+1,c]-local[c,c])),'eastWestCenterSpacingM':float(np.linalg.norm(local[c,c+1]-local[c,c])),'displayStretch':'USGS 0.03344..0.99981 maps 1..255; north-up grayscale display only, not true color or calibrated per-pixel reflectance','geometryWarning':'Triangles are interpolation of 300m map postings. Local source effective resolution ~0.945–1.44km, vertical precision ~90–230m; no claim of metre-scale microtopography, landing clearance, present-day weather, global coverage or exact pixelwise independent observation.'}
for f in ['dem-wright.f32le','optical-wright.f32le','mesh-pos-enu-south.f32le','mesh-index.u16le','mesh-uv.f32le','joint-valid-mask.u8','optical-display.png']:
 d=(p/f).read_bytes();report.setdefault('files',{})[f]={'bytes':len(d),'sha256':hashlib.sha256(d).hexdigest()}
(p/'geometry-validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
