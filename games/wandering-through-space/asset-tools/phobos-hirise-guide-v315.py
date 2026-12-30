"""Reproduce the fixed HiRISE reference JPEG; use the exact original from NASA.
Run python asset-tools/phobos-hirise-guide-v315.py /path/to/PIA10369.jpg /tmp/reproduced.jpg.
"""
import hashlib
import json
from pathlib import Path
import sys
from PIL import Image

manifest = json.loads((Path(__file__).resolve().parents[1] / "assets/planetary/phobos/PROVENANCE-hirise-guide-v315.json").read_text())
original, output = (Path(x) for x in sys.argv[1:])
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert original.stat().st_size == manifest["sourceBytes"] and sha(original) == manifest["sourceSha256"]
image = Image.open(original).convert("RGB")
assert list(image.size) == manifest["sourceDimensions"]
image.resize(tuple(manifest["derivativeDimensions"]), Image.Resampling.LANCZOS).save(output, "JPEG", quality=96, subsampling=0, optimize=True)
assert sha(output) == manifest["derivativeSha256"] and output.stat().st_size == manifest["derivativeBytes"]
assert hashlib.sha256(Image.open(output).convert("RGB").tobytes()).hexdigest() == manifest["derivativeDecodedRGBSha256"]
print("Exact derivative reproduced:", sha(output))
