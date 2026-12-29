"""Verify the full lossless Titan guide plate against the official source TIFF.

Download the manifest sourceFile (PIA14602.tif) from NASA, then run:
  python tests/titan-cassini-source-reproduce-v274.py /path/to/PIA14602.tif
No network calls, image remapping or color correction occur in this check.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source_tiff", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent / "assets/planetary/titan"
manifest = json.loads((root / "PROVENANCE-titan-cassini-guide-v274.json").read_text())
sha = lambda data: hashlib.sha256(data).hexdigest()
assert args.source_tiff.stat().st_size == manifest["sourceBytes"]
assert sha(args.source_tiff.read_bytes()) == manifest["sourceSha256"]
png = root / manifest["derivative"]
assert png.stat().st_size == manifest["derivativeBytes"]
assert sha(png.read_bytes()) == manifest["derivativeSha256"]
with Image.open(args.source_tiff) as source, Image.open(png) as derivative:
    assert source.mode == derivative.mode == "RGB"
    assert list(source.size) == list(derivative.size) == manifest["dimensions"]
    assert source.tobytes() == derivative.tobytes()
    assert sha(source.tobytes()) == manifest["rgbSha256"]
print("PASS original NASA TIFF SHA, complete unchanged RGB pixels, dimensions and browser PNG SHA")
