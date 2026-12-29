"""Verify/rebuild bounded historical CTX source optical, with no network.
Usage: python asset-tools/rebuild-mars-remote-optical-v290.py RAW_TILE_DIR OUTPUT_DIR
RAW_TILE_DIR holds <site>-<row>-<column>.png downloaded from exact manifest URLs.
Never change source elevation, geographic placement, or generate ground relief.
"""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,sys
root=Path(__file__).resolve().parents[1]/'assets'
source=root/'mars-remote-optical-v290';raw=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((source/'manifest.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
for r in manifest['regions']:
 name=r['id'];rs=r['sourceTiles'];r0=min(x['row'] for x in rs);c0=min(x['column'] for x in rs)
 gray=np.zeros((1536,1536),np.uint8)
 for t in rs:
  p=raw/f'{name}-{t["row"]}-{t["column"]}.png';assert sha(p.read_bytes())==t['sha256']
  im=Image.open(p).convert('RGBA');assert im.size==(512,512) and np.all(np.asarray(im)[:,:,3]>0)
  y=(t['row']-r0)*512;x=(t['column']-c0)*512;gray[y:y+512,x:x+512]=np.asarray(im.convert('L'))
 assert sha(gray.tobytes())==r['sourceGraySHA256'];med=float(np.median(gray));assert med==r['medianGrey']
 bounds=r['bounds']
 for tier,n in [('low',768),('high',1536)]:
  sourceMap=root/'mars-globe'/f'Mars-MDIM21-{tier}.webp';a=np.asarray(Image.open(sourceMap).convert('RGB')).astype(float);H,W=a.shape[:2]
  yy,xx=np.mgrid[0:n,0:n];lon=bounds['west']+(xx+.5)/n*(bounds['east']-bounds['west']);lat=bounds['north']-(yy+.5)/n*(bounds['north']-bounds['south'])
  u=(lon+180)/360*W-.5;v=(90-lat)/180*H-.5;x0=np.floor(u).astype(int);y0=np.floor(v).astype(int);fx=(u-x0)[...,None];fy=(v-y0)[...,None];x1=(x0+1)%W;x0%=W;y1=np.clip(y0+1,0,H-1);y0=np.clip(y0,0,H-1)
  base=(a[y0,x0]*(1-fx)+a[y0,x1]*fx)*(1-fy)+(a[y1,x0]*(1-fx)+a[y1,x1]*fx)*fy
  g=np.asarray(Image.fromarray(gray).resize((n,n),Image.Resampling.BOX)).astype(float);edge=np.minimum.reduce([xx+.5,yy+.5,n-xx-.5,n-yy-.5]);t=np.clip(edge/(n*.125),0,1);t=t*t*(3-2*t)
  rgb=np.uint8(np.clip(np.rint(base*(1+(g/med-1)*t)[...,None]),0,255));f=r['files'][tier];p=out/f['file'];Image.fromarray(rgb).save(p,quality=92,method=6)
  assert sha(np.asarray(Image.open(p).convert('RGB')).tobytes())==f['decodedRGBSHA256'];assert sha(p.read_bytes())==f['sha256']
  print(name,tier,'verified',f['bytes'],f['sha256'])
