"""Reproducibly extract only the exact certified USGS New Horizons source byte ranges.
No full source files are downloaded; verify headers and tile ranges before decoding.
"""
from pathlib import Path
import urllib.request as u
import hashlib, json, math, concurrent.futures, sys
import numpy as np
p=Path(__file__).resolve().parent
source_cache=Path(sys.argv[1]) if len(sys.argv)>1 else None
base='https://asc-astropedia.s3.us-west-2.amazonaws.com/Pluto/NewHorizons/ancillary/'
files={
 'dem':('Pluto_NewHorizons_Global_DEM_300m_Jul2017_32bit.cub',1238940242,'ec3e7be280b2394980b6b020b96a814bce2fdb0d7838fa79b361fb9921f750ad',['6770c8ad350157693d5e6148ebd898f9d93078ad403261547c661e49b8d78ebe','25422d207ef3a7b675861fd7dc4bc1232b3b175dbeb6ddacf257798f97dd6c3b']),
 'optical':('Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_32bit.cub',1238942917,'6066ea45764635ba8b4a1d191bb81d3e6beb33bc5244dde0c5fc39037e548408',['0b69107d087bd8080ce603237835dc3b486b4b8a83d3d209fdf7dd38850ef8dd','230d5679b18f80a389e9ce4aa0cc6de38d047ae03d3b2f092c2362ce1273fc8a'])
}
def sha(v):return hashlib.sha256(v).hexdigest()
def get(tag,a,b,want,cache_name):
 name,total,*_=files[tag]
 q=source_cache/cache_name if source_cache else None
 if q and q.exists():data=q.read_bytes()
 else:
  request=u.Request(base+name,headers={'Range':f'bytes={a}-{b}','Accept-Encoding':'identity'})
  with u.urlopen(request,timeout=45) as r:
   assert r.status==206 and r.headers.get('Content-Range')==f'bytes {a}-{b}/{total}'
   data=r.read(b-a+1)
 assert len(data)==b-a+1 and sha(data)==want
 return data
R=1188300.;step=300.;n=129;r0,c0=7608,11712;tx,ty=488,366
assert list(range(r0//ty,(r0+n-1)//ty+1))==[20,21]
assert c0==24*tx
headers={tag:get(tag,0,65535,info[2],info[0]+'.header') for tag,info in files.items()}
for tag,h in headers.items():
 for f in [b'StartByte   = 65537',b'TileSamples = 488',b'TileLines   = 366',b'Samples = 24888',b'Lines   = 12444',b'Type       = Real',b'ByteOrder  = Lsb',b'UpperLeftCornerX   = -3733200.0',b'UpperLeftCornerY   = 1866600.0',b'PixelResolution    = 300.0']:
  assert f in h,(tag,f)
# Exact primary embedded history proves this delivered float cube already in meters.
tail=get('dem',1238890624,1238940241,'9b71aaac0d702f2c2b65c2eaaa59b00970ab90007d606312eac00f00eac8f7c7','dem.tail')
assert b'StartByte = 1238915370' in headers['dem'] and b'EQUATION = F1*1000' in tail and b'TO       = Pluto_NewHorizons_Global_DEM_300m_Jul2017.cub' in tail
def tile(tag,j):
 i=24;a=65536+(j*51+i)*tx*ty*4;b=a+tx*ty*4-1;want=files[tag][3][j-20]
 data=get(tag,a,b,want,f'{tag}-tile-{j:02}-{i:02}.f32le')
 return tag,j,np.frombuffer(data,dtype='<f4').reshape(ty,tx),{'rowTile':j,'columnTile':i,'range':[a,b],'rangeBytes':len(data),'sha256':want}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:rows=list(ex.map(lambda t:tile(*t),[(tag,j) for tag in files for j in [20,21]]))
meta={}
for tag in files:
 tiles=[a for t,j,a,info in rows if t==tag];raster=np.vstack(tiles)[r0-20*ty:r0-20*ty+n,:n]
 assert raster.shape==(n,n) and np.isfinite(raster).all() and (np.abs(raster)<1e30).all()
 data=raster.astype('<f4').tobytes();(p/f'{tag}-wright.f32le').write_bytes(data)
 meta[tag]={'sourceURL':base+files[tag][0],'sourceBytes':files[tag][1],'headerSHA256':files[tag][2],'tileRanges':[info for t,j,a,info in rows if t==tag],'cropSHA256':sha(data),'cropBytes':len(data),'validSamples':raster.size,'min':float(raster.min()),'max':float(raster.max()),'units':'m source relative elevation' if tag=='dem' else 'original grayscale mosaic floating values; not a true color or calibrated local reflectance interpretation'}
 if tag=='optical':meta[tag]['fractionAbove0_05']=float(np.mean(raster>.05))
lx=(c0+.5)*step-3733200;rx=(c0+n-.5)*step-3733200;uy=1866600-(r0+.5)*step;by=1866600-(r0+n-.5)*step
cent=(math.degrees((uy+by)/2/R),180+math.degrees((lx+rx)/2/R))
outer=[lx-step/2,by-step/2,rx+step/2,uy+step/2]
report={'site':'Wright Mons western flank vicinity · bounded historical source crop','siteIAU':'https://planetarynames.wr.usgs.gov/Feature/15835','row0':r0,'column0':c0,'samples':[n,n],'radiusM':R,'postingProjectedM':step,'projection':'SimpleCylindrical, planetographic=planetocentric on source sphere, east-positive 0..360, central lon180, north-up','gridCellCenterBoundsProjectedM':[lx,by,rx,uy],'gridOuterBoundsProjectedM':outer,'centerLatLonDeg':cent,'cellCenterBoundsLatLonDeg':[math.degrees(by/R),180+math.degrees(lx/R),math.degrees(uy/R),180+math.degrees(rx/R)],'outerBoundsLatLonDeg':[math.degrees(outer[1]/R),180+math.degrees(outer[0]/R),math.degrees(outer[3]/R),180+math.degrees(outer[2]/R)],'nominalCenterSpherePostingM':[step*math.cos(math.radians(cent[0])),step], 'sourcePerPixel':meta,'totalRequestedTileBytes':sum(info['rangeBytes'] for t,j,a,info in rows),'sourceHistory':{'range':[1238890624,1238940241],'sha256':sha(tail),'historyStartByte1Based':1238915370,'historyBytes':24873,'finalEquation':'F1*1000','input':'Pluto_DEM.cub','output':'Pluto_NewHorizons_Global_DEM_300m_Jul2017.cub','unitDecision':'delivered cube already meter-converted; do not multiply again'}}
(p/'extraction.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
