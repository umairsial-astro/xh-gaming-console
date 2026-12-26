"""Verify every compressed source tile, halo and reconstructed exact original raster."""
import argparse,pathlib,json,hashlib,struct,zlib,numpy as np
arg=argparse.ArgumentParser();arg.add_argument('original');arg.add_argument('assetdir');a=arg.parse_args()
base=pathlib.Path(a.assetdir);m=json.loads((base/'manifest.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
raw=pathlib.Path(a.original).read_bytes();assert len(raw)==33177600 and sha(raw)==m['sourceSha256']
arr=np.roll(np.frombuffer(raw,dtype='>i2').reshape(2880,5760),-2880,axis=1).astype(np.int16);reconstructed=np.empty_like(arr)
for key,v in m['tiles'].items():
 row,col=map(int,key.split(':'));b=(base/v['file']).read_bytes();assert sha(b)==v['sha256'] and len(b)==v['bytes']
 d=zlib.decompress(b);magic,rr,cc,h,w=struct.unpack('<4sBBHH',d[:10]);assert (magic,rr,cc,h,w)==(b'M16T',row,col,242,242)
 data=np.cumsum(np.frombuffer(d[10:],dtype='<i2').reshape(242,242).astype(np.int32),axis=1).astype(np.int16)
 ys=np.clip(np.arange(row*240-1,row*240+241),0,2879);xs=np.mod(np.arange(col*240-1,col*240+241),5760)
 assert np.array_equal(data,arr[np.ix_(ys,xs)]),key
 reconstructed[row*240:(row+1)*240,col*240:(col+1)*240]=data[1:-1,1:-1]
assert np.array_equal(reconstructed,arr)
assert sha(reconstructed.astype('<i2').tobytes())==m['reindexedSignedLE_SHA256']
assert len(m['tiles'])==288
assert arr[0].mean()==m['poleRingMeansM']['north'] and arr[-1].mean()==m['poleRingMeansM']['south']
print('PASS 288/288 tiles, all 16,588,800 original source cells reconstructed bit-identically, all 1-pixel halos exact, polar ring means exact, per-file SHA256 checked.')
