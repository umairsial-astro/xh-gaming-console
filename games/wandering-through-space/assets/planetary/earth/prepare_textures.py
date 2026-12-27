"""Downsample the Earth textures supplied in earth-8k.zip; no network access."""
from pathlib import Path
import argparse
import hashlib
import json
import numpy as np
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

def reduced(name, size, mode):
    image = Image.open(args.source / name).convert(mode)
    image.thumbnail(size, Image.Resampling.LANCZOS)
    return image

reduced('earth8k.jpeg', (2048, 1024), 'RGB').save(args.output / 'earth-color.jpg', quality=90, optimize=True)
reduced('displ_8k.jpg', (1024, 512), 'L').save(args.output / 'earth-relative-relief.jpg', quality=87, optimize=True)
clouds = reduced('8k_earth_clouds.png', (2048, 1024), 'RGBA')
indexed_clouds = Image.fromarray(np.asarray(clouds)[:,:,3], 'P')
indexed_clouds.putpalette([255,255,255]*256)
indexed_clouds.info['transparency'] = bytes(range(256))
indexed_clouds.save(args.output / 'earth-clouds.png', optimize=True)
spec = np.asarray(reduced('8k_earth_specular_map2@channels=G.png', (1024, 512), 'L'), dtype=np.float32) / 255.
# The supplied map is bright over ocean; dielectric roughness, never metallic.
roughness = np.clip(.86 - .61 * spec, .23, .86)
Image.fromarray((roughness * 255).astype(np.uint8), 'L').save(args.output / 'earth-roughness.png', optimize=True)
# Displacement JPEG has no documented vertical datum; provide relative samples only.
relief = np.asarray(reduced('displ_8k.jpg', (128, 64), 'L'))
colour = np.asarray(reduced('earth8k.jpeg', (128, 64), 'RGB'))
mask = np.asarray(reduced('8k_earth_specular_map2@channels=G.png', (128, 64), 'L'))
grid = {
    'projection': 'equirectangular', 'width':128, 'height':64,
    'origin':[-180,90], 'stepDegrees':[360/128,-180/64],
    'heightUnits':'relative byte; not calibrated meters',
    'source':'user-provided earth-8k.zip/textures/displ_8k.jpg',
    'relief':relief.ravel().tolist(),
    'oceanReflectance':mask.ravel().tolist(),
    'rgb':colour.ravel().tolist()
}
(args.output / 'earth-map-samples.json').write_text(json.dumps(grid,separators=(',',':')))
receipt = []
for path in sorted(args.output.iterdir()):
    if path.is_file(): receipt.append({'name':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(args.output / 'texture-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))
