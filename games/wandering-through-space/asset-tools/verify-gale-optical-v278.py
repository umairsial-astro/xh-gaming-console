"""Reproduce/verify bounded NASA/USGS registered Gale optical crops.

Input directory contains local.png (1024x1024 native) and context.png
(768x768 nearest sample from 6144x6144 window). No raw mosaic committed.
Official source extraction, bounded GDAL /vsicurl ranges only:
export GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif
SRC=/vsicurl/https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/MSL_Gale_Orthophoto_Mosaic_25cm_v3.tif
gdal_translate -of PNG -srcwin 71872 125488 1024 1024 -outsize 1024 1024 -r nearest "$SRC" local.png
gdal_translate -of PNG -srcwin 69296 122928 6144 6144 -outsize 768 768 -r nearest "$SRC" context.png
This script verifies precise decoded pixels, not byte-equal codec output
across versions. It never downloads, writes, alters DEM or invents detail.
"""
from pathlib import Path
from PIL import Image
import numpy as np
import hashlib,json,sys
root=Path(__file__).resolve().parents[1]/'assets'
raw=Path(sys.argv[1])
def sha(b):return hashlib.sha256(b).hexdigest()
def pixels(p):return np.asarray(Image.open(p).convert('L'))
local=pixels(raw/'local.png')
assert local.shape==(1024,1024) and np.all(local>0)
context=pixels(raw/'context.png')
assert context.shape==(768,768) and np.all(context>0)
for region, arrays in [('local', {'ortho.webp':local[1::2,1::2],'ortho-high.webp':local}),('context', {'ortho.webp':context})]:
 d=root/('mars-gale-'+region);m=json.loads((d/'manifest.json').read_text())
 for name,a in arrays.items():
  assert np.array_equal(a,pixels(d/name))
  assert sha(a.tobytes())==m['files'][name]['decodedGreySHA256']
  assert sha((d/name).read_bytes())==m['files'][name]['sha256']
  print(region,name,a.shape,sha(a.tobytes()))
