"""Checksum existing source derivatives; no network, writes, or terrain edits."""
import pathlib,json,hashlib,base64,struct
ROOT=pathlib.Path(__file__).resolve().parent.parent/'assets'
def sha(b):return hashlib.sha256(b).hexdigest()
def readj(path):return json.loads((ROOT/path).read_text())
def readmodule(path):return json.loads((ROOT/path).read_text().removeprefix('export default ').strip().removesuffix(';'))
checked=[]
for rel in ['mars-gale-local/manifest.json','mars-gale-context/manifest.json','mars-globe/mdim21-manifest.json','mars-globe/manifest.json']:
 doc=readj(rel)
 for name,meta in doc['files'].items():
  f=ROOT/pathlib.Path(rel).parent/name;b=f.read_bytes()
  assert len(b)==meta['bytes'] and sha(b)==meta['sha256'],str(f)
  checked.append(str(pathlib.Path(rel).parent/name))
for dr,f,m in [('mars-regional-32ppd','mola32-height.bin','mola32-manifest.json'),('mars-wide-playable','mola-height.bin','mola-manifest.json')]:
 b=(ROOT/dr/f).read_bytes();assert sha(b)==readj(f'{dr}/{m}')['outputSHA256'];checked.append(f'{dr}/{f}')
globalm=readj('mars-global-4ppd/mola4-manifest.json');globald=readmodule('mars-global-4ppd/mola4-grid-v132.mjs');raw=base64.b64decode(globald['data']);assert sha(raw)==globalm['encodingSHA256'];checked.append('mars-global-4ppd/mola4-grid-v132.mjs (decoded source encoding)')
def decode_delta(raw,w,h):
 p=0;out=bytearray()
 for _ in range(h):
  last=0
  for c in range(w):
   u=shift=0
   while True:
    b=raw[p];p+=1;u|=(b&127)<<shift
    if not b&128:break
    shift+=7
   last+=(u>>1)^-(u&1);out+=struct.pack('<h',last)
 assert p==len(raw)
 return bytes(out)
assert sha(decode_delta(raw,*globald['grid']))==globalm['derivativeSignedLE_SHA256']
regional=readmodule('mars-regional-32ppd/mola32-grid-v129.mjs');rb=decode_delta(base64.b64decode(regional['rowDeltaZigzagVarint']),*regional['grid']);assert sha(rb)==readj('mars-regional-32ppd/mola32-manifest.json')['outputSHA256'];checked.append('mars-regional-32ppd/mola32-grid-v129.mjs (decoded raster)')
wide=readmodule('mars-wide-playable/mola-grid-v126.mjs');assert sha(base64.b64decode(wide['height']))==readj('mars-wide-playable/mola-manifest.json')['outputSHA256'];checked.append('mars-wide-playable/mola-grid-v126.mjs (decoded raster)')
print(f'PASS {len(checked)} local source/derivative checksum records')
for n in checked:print(n)
