"""Reproduce the Noctis reference-only comparison from archived source grids."""
from pathlib import Path
import gzip, json, math, struct, hashlib
ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'assets/planetary/mars/noctis-reference'
m={k:json.loads((A/f'{k}-manifest.json').read_text()) for k in ('ctx','hirise')}
for k in m:
 for f in ('ortho.png','dem-areoid.f32le.gz'):
  b=(A/f'{k}-{f}').read_bytes();meta=m[k]['files'][f]
  assert len(b)==meta['bytes'] and hashlib.sha256(b).hexdigest()==meta['sha256']
def grid(k):return struct.unpack('<66049f',gzip.decompress((A/f'{k}-dem-areoid.f32le.gz').read_bytes()))
ctx,hi=grid('ctx'),grid('hirise')
cp=m['ctx']['projection'];hp=m['hirise']['projection'];o=m['hirise']['sourceRegistration']['ortho_4']
cb=cp['outerPixelProjectedBoundsM'];tr=o['transform'];r,col=o['cropRowCol'];ny,nx=o['cropShape']
hb=[tr[0]+col*tr[1],tr[3]+(r+ny)*tr[5],tr[0]+(col+nx)*tr[1],tr[3]+r*tr[5]]
rect=[(hb[0]-cb[0])/(cb[2]-cb[0]),(cb[3]-hb[3])/(cb[3]-cb[1]),(hb[2]-hb[0])/(cb[2]-cb[0]),(hb[3]-hb[1])/(cb[3]-cb[1])]
assert all(0<x<1 for x in rect) and rect[0]+rect[2]<1 and rect[1]+rect[3]<1
spacing=cp['projectedPostingM'];his=hp['projectedPostingM'];cx=hp['centerProjectedM'][0];cy=hp['centerProjectedM'][1]
def bilinear(x,y):
 u=(x-cb[0])/spacing-.5;v=(cb[3]-y)/spacing-.5;i,j=math.floor(u),math.floor(v);a,b=u-i,v-j
 assert 0<=i<256 and 0<=j<256
 return (1-b)*((1-a)*ctx[j*257+i]+a*ctx[j*257+i+1])+b*((1-a)*ctx[(j+1)*257+i]+a*ctx[(j+1)*257+i+1])
scale=math.cos(math.radians(hp['centerDeg'][0]))
points=[]
for c in range(0,257,8):
 x=cx+(c-128)*his;points.append([round(c*his*scale,6),round(bilinear(x,cy),6),round(hi[128*257+c],6)])
assert len(points)==33
out={'sourceCommit':'d566b98da3b4a8a8216de91aa94f33aa09ed01c3','centerLatLonDeg':hp['centerDeg'],'ctxOpticalBoundsProjectedM':cb,'hiriseOpticalBoundsProjectedM':hb,'opticalFootprintInCtx':rect,'ctxPostingM':spacing,'hiriseElevationPostingM':his,'hiriseOpticalPostingM':o['postingM'],'ctxReliefM':round(max(ctx)-min(ctx),6),'hiriseReliefM':round(max(hi)-min(hi),6),'profileRow':128,'profileColumnStep':8,'samples':points,'sourceNested81':m['hirise']['nestedCTXComparison'],'sourceMola128':m['hirise']['mola128Comparison']}
print('profile endpoints/range:',points[0],points[-1],min(x[2]-x[1] for x in points),max(x[2]-x[1] for x in points))
text='// Generated from the exact archived Noctis source grids by asset-tools/noctis-reference-profile-v316.py.\nexport const NOCTIS_REFERENCE=Object.freeze('+json.dumps(out,separators=(',',':'),ensure_ascii=False)+');\n'
(ROOT/'src/noctis-reference-profile-v316.mjs').write_text(text)
