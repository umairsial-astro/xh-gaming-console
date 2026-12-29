"""Offline original Io source conversion/check. No network access.
Use the 32 published PNG tile URLs and SHA256 from PROVENANCE-io-v220.json;
save each as row-col.png in raw_tiles, then run:
python tests/io-source-reproduce-v261.py raw_tiles [--out NEW_DIRECTORY]
Requires Pillow and numpy. --out optionally recreates lossless WebPs; source
pixel/coverage comparison is exact even if libwebp encoding differs.
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
arg=argparse.ArgumentParser(__doc__);arg.add_argument("raw_tiles",type=Path);arg.add_argument("--out",type=Path);a=arg.parse_args()
source=Path(__file__).resolve().parent.parent/"assets/planetary/io"
manifest=json.loads((source/"PROVENANCE-io-v220.json").read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
W,H=2048,1024
raw=np.empty((H,W,4),np.uint8);reference=Image.new("RGBA",(W,H))
seen=set()
for t in manifest["tiles"]:
    r,c=t["row"],t["col"];assert 0<=r<4 and 0<=c<8 and (r,c) not in seen;seen.add((r,c))
    p=a.raw_tiles/f"{r}-{c}.png"
    assert p.stat().st_size==t["bytes"] and sha(p)==t["sha256"],t["url"]
    with Image.open(p) as im:
        assert im.mode=="RGBA" and im.size==(256,256)
        raw[r*256:(r+1)*256,c*256:(c+1)*256]=np.array(im)
        reference.paste(im,(c*256,r*256))
assert len(seen)==32 and (raw[:,:,3]==255).all()
alpha=raw[:,:,3].copy();alpha[np.abs(90-(np.arange(H)+.5)*180/H)>85]=0
rgb=np.array(manifest["mask"]["rgb"],np.uint32);mask=alpha.astype(np.uint32)[...,None]
high=((raw[:,:,:3].astype(np.uint32)*mask+rgb*(255-mask)+127)//255).astype(np.uint8)
low=np.floor(high.reshape(H//2,2,W//2,2,3).mean((1,3))+.5).astype(np.uint8)
# Independent Pillow alpha composition and independent integer BOX check.
reference.putalpha(Image.fromarray(alpha))
check=np.array(Image.alpha_composite(Image.new("RGBA",(W,H),(*rgb.tolist(),255)),reference).convert("RGB"))
assert np.array_equal(check,high)
z=check.astype(np.uint16);checklow=((z[::2,::2]+z[1::2,::2]+z[::2,1::2]+z[1::2,1::2]+2)//4).astype(np.uint8)
assert np.array_equal(checklow,low)
assert int((alpha==255).sum())==1982464 and int((alpha==0).sum())==114688
outputs={"galileo-voyager-merged-high.webp":high,"galileo-voyager-merged-low.webp":low,"source-coverage-alpha.webp":alpha}
if a.out:a.out.mkdir(parents=True,exist_ok=False)
for name,pixels in outputs.items():
    f=manifest["files"][name];p=source/name;assert p.stat().st_size==f["bytes"] and sha(p)==f["sha256"]
    mode="L" if pixels.ndim==2 else "RGB"
    with Image.open(p) as im:assert list(im.size)==f["dimensions"] and np.array_equal(np.array(im.convert(mode)),pixels)
    if a.out:
        dst=a.out/name;Image.fromarray(pixels).save(dst,lossless=True,method=6)
        with Image.open(dst) as im:assert np.array_equal(np.array(im.convert(mode)),pixels)
        print(name,sha(dst),"byte-exact" if sha(dst)==f["sha256"] else "pixel-exact; encoder bytes differ")
print("PASS 32 original PNG checksums, exact 2,097,152 high pixels, 1,982,464 retained source, 114,688 explicit no-data, exact integer BOX, original asset SHA")
