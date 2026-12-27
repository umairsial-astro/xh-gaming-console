#!/usr/bin/env python3
"""Extract the supplied USDZ globe and atlas, preserving embedded attribution.
Requires Python 3 + usd-core, numpy, Pillow. This does not fetch any source assets.
python prepare_neptune.py --input /path/to/Neptune.usdz --out ./assets
"""
import argparse,gzip,json,zipfile
from pathlib import Path
import numpy as np
from PIL import Image
from pxr import Usd,UsdGeom,UsdShade
p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--out',type=Path,default=Path(__file__).resolve().parent);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
stage=Usd.Stage.Open(str(a.input.resolve()))
meshes=[UsdGeom.Mesh(p) for p in stage.Traverse() if p.IsA(UsdGeom.Mesh) and '/neptune1_A/' in str(p.GetPath())]
if len(meshes)!=1:raise RuntimeError('Expected one identified Neptune cloud mesh')
m=meshes[0];pts=np.array(m.GetPointsAttr().Get(),dtype=np.float64);pv=UsdGeom.PrimvarsAPI(m).GetPrimvar('st0');uv=np.array(pv.ComputeFlattened(),dtype=np.float64)
if str(pv.GetInterpolation())!='vertex':raise RuntimeError('Unexpected source UV interpolation')
counts=list(m.GetFaceVertexCountsAttr().Get());indices=list(m.GetFaceVertexIndicesAttr().Get());faces=[];offset=0
for n in counts:faces.append(indices[offset:offset+n]);offset+=n
payload={'points':pts.tolist(),'faces':faces,'uv':uv.tolist(),'sourcePrim':str(m.GetPath()),'note':'Source local mesh coordinates; globe and original ring plane show local Z as rotation axis. Full USD transform contains presentation tilt and is deliberately omitted.'}
with gzip.open(a.out/'source-globe.json.gz','wt') as f:json.dump(payload,f,separators=(',',':'))
metadata={'input':a.input.name,'stageUpAxis':str(stage.GetMetadata('upAxis')),'metersPerUnit':stage.GetMetadata('metersPerUnit'),'customLayerData':dict(stage.GetRootLayer().customLayerData),'meshPoints':len(pts),'meshFaces':len(faces),'sourceUV':'vertex atlas with polar islands','sourceProjection':'not geographically calibrated','sourceWorldTransform':str(UsdGeom.Xformable(m).ComputeLocalToWorldTransform(Usd.TimeCode.Default()))}
(a.out/'source-metadata.json').write_text(json.dumps(metadata,indent=2)+'\n')
with zipfile.ZipFile(a.input) as z:(a.out/'neptune-original-atlas-2k.jpg').write_bytes(z.read('0/neptune1_A_baseColor.jpg'))
im=Image.open(a.out/'neptune-original-atlas-2k.jpg').convert('RGB');im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
x=np.array(im,dtype=np.float32)/255;luma=x@np.array([.2126,.7152,.0722]);detail=(luma-np.median(luma))*.50
# A display adaptation only, not a spectral or photometric calibration.
y=np.clip(np.array([.55,.73,.78])[None,None,:]+detail[...,None],0,1)
Image.fromarray((y*255+.5).astype('uint8')).save(a.out/'neptune-clouds-2k.jpg',quality=94,subsampling=0)
print(json.dumps(metadata,indent=2))
