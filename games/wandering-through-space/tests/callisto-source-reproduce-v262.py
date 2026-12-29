"""Offline source pixel verification; no network access.
Save published tile URLs from manifest as row-col.png in raw_tiles:
python tests/callisto-source-reproduce-v262.py raw_tiles [--out NEW_DIRECTORY]
Requires Pillow and numpy. --out creates lossless WebP replicas, never overwrites.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
arg=argparse.ArgumentParser(__doc__);arg.add_argument('raw_tiles',type=Path);arg.add_argument('--out',type=Path);a=arg.parse_args()
source=Path(__file__).resolve().parent.parent/'assets/planetary/callisto';manifest=json.loads((source/'PROVENANCE-callisto-v262.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();W,H=2048,1024
raw=np.empty((H,W,4),np.uint8);reference=Image.new('RGBA',(W,H));seen=set()
for t in manifest['tiles']:
 r,c=t['row'],t['col'];assert 0<=r<4 and 0<=c<8 and (r,c) not in seen;seen.add((r,c))
 p=a.raw_tiles/f'{r}-{c}.png';assert p.stat().st_size==t['bytes'] and sha(p)==t['sha256'],t['url']
 with Image.open(p) as im:
  assert im.mode=='LA' and im.size==(256,256);raw[r*256:(r+1)*256,c*256:(c+1)*256]=np.array(im.convert('RGBA'));reference.paste(im.convert('RGBA'),(c*256,r*256))
assert len(seen)==32 and np.array_equal(raw[:,:,0],raw[:,:,1]) and np.array_equal(raw[:,:,1],raw[:,:,2])
alpha=np.where(raw[:,:,3]==255,255,0).astype(np.uint8);slate=np.array(manifest['mask']['rgb'],np.uint8)
assert (int((raw[:,:,3]==255).sum()),int(((raw[:,:,3]>0)&(raw[:,:,3]<255)).sum()),int((raw[:,:,3]==0).sum()))==(2003684,19742,73726)
high=np.where(alpha[...,None]==255,raw[:,:,:3],slate)
reference.putalpha(Image.fromarray(alpha));check=np.array(Image.alpha_composite(Image.new('RGBA',(W,H),(*slate.tolist(),255)),reference).convert('RGB'));assert np.array_equal(check,high)
# Independent integer sum and four-corner valid mask.
v=(alpha[::2,::2]==255)&(alpha[1::2,::2]==255)&(alpha[::2,1::2]==255)&(alpha[1::2,1::2]==255)
z=check.astype(np.uint16);low=((z[::2,::2]+z[1::2,::2]+z[::2,1::2]+z[1::2,1::2]+2)//4).astype(np.uint8);low[~v]=slate
assert int(v.sum())==498903
for feature in manifest['orientationChecks'].values():
 x,y=feature['pixel'];mx,my=feature['mirrorPixel'];assert y==my
 assert float(raw[y-16:y+16,x-16:x+16,0].mean())==feature['mean32x32Brightness']
 assert float(raw[y-16:y+16,mx-16:mx+16,0].mean())==feature['mirroredMean32x32Brightness']
outputs={'galileo-voyager-high.webp':high,'galileo-voyager-low.webp':low,'source-coverage-alpha.webp':alpha}
if a.out:a.out.mkdir(parents=True,exist_ok=False)
for name,pix in outputs.items():
 f=manifest['files'][name];p=source/name;assert p.stat().st_size==f['bytes'] and sha(p)==f['sha256'];mode='L' if pix.ndim==2 else 'RGB'
 with Image.open(p) as im:assert list(im.size)==f['dimensions'] and np.array_equal(np.array(im.convert(mode)),pix)
 if a.out:
  dst=a.out/name;Image.fromarray(pix).save(dst,lossless=True,method=6)
  with Image.open(dst) as im:assert np.array_equal(np.array(im.convert(mode)),pix)
  print(name,sha(dst),'byte-exact' if sha(dst)==f['sha256'] else 'pixel exact; encoder bytes differ')
print('PASS 32 original PNG SHA, exact 2,097,152 high pixels; 2,003,684 retained; 93,468 explicit no-data; low 498,903 fully covered pixels, no partial fill; Valhalla/Asgard orientation; original output SHA')
