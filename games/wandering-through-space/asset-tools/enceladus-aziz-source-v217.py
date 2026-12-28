from pathlib import Path
import urllib.request as u, hashlib as h, struct, math, argparse
parser=argparse.ArgumentParser(description='Reproduce bounded historical Enceladus source crops from fixed USGS archive byte ranges; verify exact source and crop hashes.')
parser.add_argument('--output',type=Path,required=True)
out=parser.parse_args().output.resolve();out.mkdir(parents=True,exist_ok=True)
base='https://asc-astropedia.s3.us-west-2.amazonaws.com/Enceladus/Cassini/'
rows=[
('dem','Enceladus_Cassini_DEM_global_200m_schenk2024.tif',129613723,24823,8049,1576,207,101,'54880d9da833e852d50ba32349b284b9bac9fdad9a6ba96c0b60ca371581478e','ff4e779a2e72dcd473c2dcad38db889f4248cf650e5d7d398bae81057e24d95a'),
('optical','Enceladus_Cassini_mosaic_global_100m_schenk2024.tif',518340175,48967,16098,3151,413,202,'5a3483048df41b7fcb643d5df956a82812857b4507ecade34b330bf66031658e','65d2ff0cdf0a6065278fbd39bf504bf25636156e681b99811db680793981d83d')]
for tag,n,total,offset,w,r,c,k,rawsha,cropsha in rows:
 a=offset+r*w*4;b=offset+(r+k)*w*4-1
 with u.urlopen(u.Request(base+n,headers={'Range':f'bytes={a}-{b}','Accept-Encoding':'identity'}),timeout=40) as reply:
  assert reply.status==206 and reply.headers.get('Content-Range')==f'bytes {a}-{b}/{total}'
  raw=reply.read(b-a+1)
 assert len(raw)==b-a+1 and h.sha256(raw).hexdigest()==rawsha
 crop=b''.join(raw[(i*w+c)*4:(i*w+c+k)*4] for i in range(k));assert h.sha256(crop).hexdigest()==cropsha
 vals=struct.unpack('<'+'f'*(k*k),crop);assert all(math.isfinite(v) and v>-1e30 for v in vals)
 (out/(tag+'.f32le')).write_bytes(crop)
 print(tag,k,len(crop),min(vals),max(vals),cropsha,flush=True)
