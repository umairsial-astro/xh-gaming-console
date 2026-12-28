from pathlib import Path
import hashlib,struct,json,urllib.request as u,concurrent.futures,sys
import numpy as np
p=Path(__file__).resolve().parent
url='https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Pluto_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif'
total=619512743
def get(a,b):
 req=u.Request(url,headers={'Range':f'bytes={a}-{b}','Accept-Encoding':'identity'})
 with u.urlopen(req,timeout=30) as q:
  assert q.status==206 and q.headers.get('Content-Range')==f'bytes {a}-{b}/{total}'
  d=q.read(b-a+1);assert len(d)==b-a+1
 return d
h=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else get(0,100255);assert len(h)==100256 and hashlib.sha256(h).hexdigest()=='2ab3bc56ca625b93f380cd252b117d2e0ccbd26555de8e69baf51451d4c6192c'
tags={struct.unpack_from('<HHII',h,10+12*i)[0]:struct.unpack_from('<HHII',h,10+12*i)[1:] for i in range(struct.unpack_from('<H',h,8)[0])}
assert tags[256][2]==24888 and tags[257][2]==12444 and tags[258][2]==16 and tags[259][2]==1 and tags[339][2]==2 and tags[278][2]==1
offsets=np.frombuffer(h,dtype='<u4',count=tags[273][1],offset=tags[273][2]);counts=np.frombuffer(h,dtype='<u4',count=tags[279][1],offset=tags[279][2]);assert (counts==24888*2).all()
scale=struct.unpack_from('<3d',h,tags[33550][2]);ties=struct.unpack_from('<6d',h,tags[33922][2]);assert scale[:2]==(300.,300.) and ties==(0.,0.,0.,-3733200.,1866600.,0.)
r0,c0=7608,11712;N=129;dem=np.fromfile(p/'dem-wright.f32le',dtype='<f4').reshape(N,N)
rows=[0,32,64,77,78,96,128] # include actual tile boundary row7686 (52)
def sample(j):
 a=int(offsets[r0+j])+c0*2;b=a+N*2-1;data=get(a,b);x=np.frombuffer(data,dtype='<i2')
 err=x.astype(float)-dem[j];return {'row':r0+j,'range':[a,b],'sha256':hashlib.sha256(data).hexdigest(),'count':len(x),'maxAbsDifferenceM':float(np.max(np.abs(err))),'min16':int(x.min()),'max16':int(x.max()),'equalTrunc':int(np.sum(x==np.trunc(dem[j]))),'equalNearest':int(np.sum(x==np.rint(dem[j])))}
with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool: out=list(pool.map(sample,rows))
assert max(r['maxAbsDifferenceM'] for r in out)<=.50001;assert sum(r['equalNearest'] for r in out)==903;reference=json.loads((p/'16bit-crosscheck.json').read_text());assert [r['sha256'] for r in out]==[r['sha256'] for r in reference['rows']]
report={'sourceURL':url,'sourceBytes':total,'metadataBytes':len(h),'metadataSHA256':hashlib.sha256(h).hexdigest(),'scale':scale,'ties':ties,'nMatched':sum(r['count'] for r in out),'maxAbsDifferenceM':max(r['maxAbsDifferenceM'] for r in out),'rows':out}
(p/'16bit-crosscheck-recomputed.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
