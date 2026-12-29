#!/usr/bin/env python3
"""Offline reproducible map pack from verified official NASA PIA18668 JPEG.
Usage: python build-triton-voyager-v265.py /path/PIA18668.jpg /path/output
Tested Pillow 13.0.0, SciPy 1.17.0. No network reads.
"""
import hashlib, sys, json
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label, binary_dilation
orig,out=Path(sys.argv[1]),Path(sys.argv[2])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(orig)=='eabcd1c5e4170a271d09cd4a525e838063f470ec88844265f916f42b8dfbd2cc'
Image.MAX_IMAGE_PIXELS=100_000_000
source=Image.open(orig).convert('RGB')
assert source.size==(14138,7069)
out.mkdir(parents=True,exist_ok=True)
for tier,w in [('low',1024),('high',2048)]:
 h=w//2
 a=np.array(source.resize((w,h),Image.Resampling.BOX))
 labels,_=label(a.max(axis=2)<12)
 miss=np.isin(labels,np.unique(labels[0][labels[0]>0]))
 miss=binary_dilation(miss,iterations=1)
 a[miss]=[35,39,43]
 a=np.roll(a,w//2,axis=1)
 m=np.roll((~miss).astype(np.uint8)*255,w//2,axis=1)
 img=out/f'triton-voyager-{tier}.webp'
 mask=out/f'coverage-{tier}.png'
 Image.fromarray(a).save(img,format='WEBP',lossless=True,method=6)
 Image.fromarray(m).save(mask,format='PNG',optimize=True)
 weights=np.cos((.5-(np.arange(h)+.5)/h)*np.pi)
 cov=((m>0)*weights[:,None]).sum()/(weights.sum()*w)
 print(json.dumps({'tier':tier,'size':[w,h],'sha256':sha(img),'bytes':img.stat().st_size,'maskSHA256':sha(mask),'sphereCoverage':float(cov)}))
