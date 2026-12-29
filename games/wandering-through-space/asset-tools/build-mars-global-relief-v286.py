#!/usr/bin/env python3
"""Source-only topographic chart from the existing exact PDS MOLA16 global tiles.
No network I/O. Colors and relief shading are a chart visualization, not optical imagery."""
import hashlib,json,zlib,struct
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent.parent
source=root/'assets/mars-global-16ppd'
meta=json.loads((source/'manifest.json').read_text())
W,H=meta['sourceGrid']; p=meta['interiorPx']; n=p+2
grid=np.empty((H,W),dtype='<i2')
for key, item in meta['tiles'].items():
 r,c=map(int,key.split(':'))
 b=(source/item['file']).read_bytes()
 assert len(b)==item['bytes'] and hashlib.sha256(b).hexdigest()==item['sha256'],key
 raw=zlib.decompress(b)
 assert raw[:4]==b'M16T' and struct.unpack('<BBHH',raw[4:10])==(r,c,n,n),key
 a=np.cumsum(np.frombuffer(raw[10:],dtype='<i2').reshape(n,n),axis=1,dtype=np.int32)
 assert [int(a.min()),int(a.max())]==item['rangeM'],key
 grid[r*p:(r+1)*p,c*p:(c+1)*p]=a[1:-1,1:-1]
sha=hashlib.sha256(grid.tobytes()).hexdigest()
assert sha==meta['reindexedSignedLE_SHA256'],sha
v=grid.reshape(H//2,2,W//2,2).astype(np.float32).mean(axis=(1,3))
levels=np.array([-8200,-5000,-2500,0,2500,5000,10000,15000,21200],dtype=np.float32)
colors=np.array([[17,25,59],[37,62,100],[65,117,140],[129,114,92],[159,115,83],[193,134,85],[219,176,115],[230,218,181],[250,250,241]],dtype=np.float32)
rgb=np.stack([np.interp(v,levels,colors[:,i]) for i in range(3)],axis=-1)
# Grid metric for derived relief; use latitude-adjusted east-west spacing
# with a stable pole cap, not a claim about sunlight or observed optical color.
lat=np.deg2rad(90-(np.arange(v.shape[0])+.5)*.125)
dx=np.maximum(np.cos(lat),.08)[:,None]*7410.0
gx=(np.roll(v,-1,axis=1)-np.roll(v,1,axis=1))/(2*dx)
gy=np.gradient(v,7410.0,axis=0)
# Neutral NW synthetic hillshade, modest contrast, capped so values remain legible.
norm=np.sqrt(1+gx*gx+gy*gy)
illum=(.78+.44*gx-.44*gy)/norm
shade=np.clip(.74+.33*illum,.62,1.10)
rgb=np.clip(rgb*shade[...,None],0,255).astype(np.uint8)
out=source/'relief';out.mkdir(exist_ok=True)
img=out/'mars-mola16-relief.webp';Image.fromarray(rgb).save(img,format='WEBP',quality=93,method=6)
manifest={'source':meta['source'],'credit':meta['credit'],'sourceId':meta['id'],'tileCount':len(meta['tiles']),'nativeGrid':meta['sourceGrid'],'nativePostingM':meta['sourcePostingM'],'sourceReindexedSHA256':sha,'displayGrid':[int(v.shape[1]),int(v.shape[0])],'displayPostingMEquatorial':7410,'projection':'North-up equirectangular, planetocentric east-longitude, -180..180; each output pixel is mean of 2×2 exact registered MOLA16 source cells.','meaning':'Elevation relative to Mars areoid; synthetic shaded relief and hypsometric colors, not photograph or measured detail finer than source. Source interpolated unsampled bins retained. Chart only; no collision or movement.', 'rangeM':[int(grid.min()),int(grid.max())],'paletteLevelsM':levels.astype(int).tolist(),'paletteRGB':colors.astype(int).tolist(),'webpSHA256':hashlib.sha256(img.read_bytes()).hexdigest(),'bytes':img.stat().st_size}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
