#!/usr/bin/env python3
"""Offline recreation of the checked historical Europa source image. Requires NumPy and Pillow."""
from pathlib import Path
import argparse, hashlib, json
import numpy as np
from PIL import Image
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--tiles',type=Path,required=True,help='Original WMTS matrix2 tiles, row-col.png; exact URLs/hashes in manifest')
p.add_argument('--manifest',type=Path,required=True,help='Original checked PROVENANCE-europa-v216.json')
p.add_argument('--out',type=Path,required=True,help='Separate output directory')
a=p.parse_args();m=json.loads(a.manifest.read_text());a.out.mkdir(parents=True,exist_ok=True)
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
W,H=2048,1024;rgba=np.zeros((H,W,4),'u1');assert len(m['tiles'])==32;seen=set()
for t in m['tiles']:
 r,c=t['row'],t['col'];assert 0<=r<4 and 0<=c<8 and (r,c) not in seen;seen.add((r,c))
 f=a.tiles/f'{r}-{c}.png';assert f.stat().st_size==t['bytes'] and sha(f)==t['sha256']
 pixels=np.array(Image.open(f).convert('RGBA'));assert pixels.shape==(256,256,4)
 rgba[r*256:(r+1)*256,c*256:(c+1)*256]=pixels
lat=90-(np.arange(H)+.5)*180/H
alpha=rgba[:,:,3].copy();alpha[lat<-83]=0
mask=np.array([31,37,43],np.uint32);A=alpha.astype(np.uint32)[...,None];rgb=rgba[:,:,:3].astype(np.uint32)
high=((rgb*A+mask*(255-A)+127)//255).astype('u1')
assert np.array_equal(high[alpha==255],rgba[alpha==255][:,:3]);assert np.all(high[alpha==0]==mask)
low=np.floor(high.reshape(512,2,1024,2,3).mean((1,3))+.5).astype('u1')
assert np.all(alpha[:983,1023]==251) and np.count_nonzero(np.any(high[:983,1023]!=mask,axis=1))==983
for name,arr in [('galileo-voyager-500m-high.webp',high),('galileo-voyager-500m-low.webp',low),('source-alpha-mask.webp',alpha)]:
 f=a.out/name;Image.fromarray(arr).save(f,lossless=True,method=6)
 mode='L' if arr.ndim==2 else 'RGB'
 assert np.array_equal(np.array(Image.open(f).convert(mode)),arr)
 original=a.manifest.parent/name
 assert sha(original)==m['files'][name]['sha256'] and original.stat().st_size==m['files'][name]['bytes']
 assert np.array_equal(np.array(Image.open(original).convert(mode)),arr)
 print(name,sha(f),'exact encoded bytes' if sha(f)==sha(original) else 'exact decoded pixels (encoder bytes differ)',flush=True)
print('PASS exact source alpha, source BOX downsample and original source tile/assets hashes')
