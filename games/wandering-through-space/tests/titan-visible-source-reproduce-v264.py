"""Verify exact official historical Cassini TIFF samples offline.
Save original source TIFFs from manifest fileURLs under folder as ID.tif.
python tests/titan-visible-source-reproduce-v264.py FOLDER
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
p=argparse.ArgumentParser(__doc__);p.add_argument('folder',type=Path);a=p.parse_args()
manifest=json.loads((Path(__file__).parent.parent/'assets/planetary/titan/PROVENANCE-titan-visible-v264.json').read_text())
for s in manifest['sources']:
 f=a.folder/(s['id']+'.tif');assert f.stat().st_size==s['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==s['sha256']
 with Image.open(f) as im:assert list(im.size)==s['dimensions'];q=np.array(im.convert('RGB'))
 for sample in s['samples']:
  x,y=sample['xy'];pixels=q[y-3:y+4,x-3:x+4];assert pixels.shape==(7,7,3)
  assert np.median(pixels,axis=(0,1)).tolist()==sample['medianRGB'] and pixels.min((0,1)).tolist()==sample['minRGB'] and pixels.max((0,1)).tolist()==sample['maxRGB']
  print(s['id'],sample['xy'],sample['medianRGB'])
print('PASS exact original source 4 RGB 7x7 region medians and channel bounds; historical displayed color only.')
