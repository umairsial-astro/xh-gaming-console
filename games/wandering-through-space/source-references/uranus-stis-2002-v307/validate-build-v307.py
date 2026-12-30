"""Extract exact sampled arrays from bounded official FITS HTTP206 chunks.
No interpolation, symmetric fill, time mixing, texture mapping or global map."""
from pathlib import Path
import math,hashlib,json,datetime
import numpy as np
D=Path(__file__).resolve().parent
URL='https://archive.stsci.edu/hlsps/uranus-stis/hlsp_uranus-stis_hst_stis_uranus-2002_g430l-g750l_v1_hsi.fits'
TOTAL=81357120
SOURCES={'source-header':(0,11519),'source-header2':(11520,46079),'sci-header':(46080,51839),'coordinate-tail':(81051840,81357119),'visible-547p6nm':(27861840,27906839),'methane-930nm':(70881840,70926839)}
headers={'source-header':'header-response','source-header2':'header2-response','sci-header':'sci-header-response'}
sha=lambda b:hashlib.sha256(b).hexdigest()
raw={};source=[]
for name,(a,z) in SOURCES.items():
 b=(D/(name+'.bin')).read_bytes();assert len(b)==z-a+1
 h=(D/(headers.get(name,name+'-response')+'.txt')).read_text().lower()
 assert f'content-range: bytes {a}-{z}/{TOTAL}' in h and '206' in h
 raw[name]=b;source.append({'file':name+'.bin','offsetInclusive':[a,z],'bytes':len(b),'sha256':sha(b)})
def read_header(b,o):
 h={};i=o
 while i<len(b):
  s=b[i:i+80].decode('ascii');k=s[:8].strip();i+=80
  if k=='END':return h,((i+2879)//2880)*2880
  if s[8:10]=='= ': h[k]=s[10:].split('/')[0].strip().strip("'").strip()
 raise ValueError('No FITS END')
primary,end=read_header(raw['source-header']+raw['source-header2'],0);assert end==46080
sci,off=read_header(raw['sci-header'],0)
assert off==5760 and sci['EXTNAME']=='SCI' and [int(sci[k]) for k in ('BITPIX','NAXIS1','NAXIS2','NAXIS3')]==[-32,75,150,1800]
b=raw['coordinate-tail'];o=0;arr={};ext=[]
while o<len(b):
 h,start=read_header(b,o);shape=tuple(int(h['NAXIS'+str(j)]) for j in range(1,int(h['NAXIS'])+1));bit=int(h['BITPIX']);assert bit==-32;size=math.prod(shape)*4
 data=b[start:start+size];assert len(data)==size;name=h['EXTNAME'];arr[name]=np.frombuffer(data,dtype='>f4').reshape(shape[::-1])
 ext.append({'name':name,'dataOffset':81051840+start,'shapeFITS':shape,'bytes':size,'sha256':sha(data)})
 o=start+((size+2879)//2880)*2880
assert o==len(b)
assert abs(float(arr['WAVELENGTH'][618])-547.6)<1e-4 and abs(float(arr['WAVELENGTH'][1574])-930)<1e-4
assert SOURCES['visible-547p6nm'][0]==51840+618*45000 and SOURCES['methane-930nm'][0]==51840+1574*45000
arr['IF_547P6_NM']=np.frombuffer(raw['visible-547p6nm'],dtype='>f4').reshape(150,75)
arr['IF_930_NM']=np.frombuffer(raw['methane-930nm'],dtype='>f4').reshape(150,75)
mu=arr['MU_OBS_COS'];valid=np.isfinite(mu)&(mu>=0)&(mu<=1.00001)
assert valid.sum()==6910 and np.all(arr['MUZ_SUN_COS'][valid]>0)
assert np.all(np.isclose(mu[~valid],-9.9999))
keys=['IF_547P6_NM','IF_930_NM','LAT_CENTRIC','LAT_GRAPHIC','REL_LON_EAST','MU_OBS_COS','MUZ_SUN_COS','AZIMUTH']
payload=bytearray();fields=[]
for k in keys:
 a=arr[k];assert a.shape==(150,75) and np.all(np.isfinite(a[valid]))
 v=a.astype('<f4',copy=True).tobytes(order='C')
 assert np.array_equal(np.frombuffer(v,dtype='<f4').view('<u4').reshape(150,75),a.astype('<f4').view('<u4'))
 fields.append({'name':k,'offset':len(payload),'bytes':len(v),'type':'float32-le','observedMin':float(a[valid].min()),'observedMax':float(a[valid].max()),'sha256':sha(v)});payload.extend(v)
v=valid.astype('u1').tobytes(order='C');fields.append({'name':'OBSERVED_MASK','offset':len(payload),'bytes':len(v),'type':'uint8','sha256':sha(v)});payload.extend(v)
(D/'uranus-stis-2002-halfdisk-v307.bin').write_bytes(payload)
exp=[float(v) for k,v in primary.items() if k.startswith('EXPSTT')];ends=[float(v) for k,v in primary.items() if k.startswith('EXPEND')]
mjdzero=datetime.datetime(1858,11,17,tzinfo=datetime.timezone.utc)
iso=lambda x:(mjdzero+datetime.timedelta(days=x)).isoformat()
lat=arr['LAT_GRAPHIC'];summary={'observedPixels':int(valid.sum()),'totalPixels':valid.size,'planetographicLatRangeDeg':[float(lat[valid].min()),float(lat[valid].max())],'southernBelow35':int((valid&(lat<-35)).sum()),'southernBelow60':int((valid&(lat<-60)).sum()),'southernBelow80':int((valid&(lat<-80)).sum()),'southernBelow80MuGt0p2':int((valid&(lat<-80)&(mu>.2)).sum())}
manifest={'title':'Historical 2002 HST/STIS Uranus half-disk spectral reference','source':URL,'sourceBytesTotal':TOTAL,'doi':'10.17909/T9KQ4N','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','archivePage':'https://archive.stsci.edu/prepds/uranus-stis/index.html','reference':'Karkoschka & Tomasko (2009), Icarus 202, 287–309, DOI 10.1016/j.icarus.2009.02.010','credit':'NASA/ESA HST STIS; Uranus-STIS HLSP, contributor Patrick M. Fry, STScI/MAST; GO 9035','observationUTC':[iso(min(exp)),iso(max(ends))],'exposureGroups':len(exp),'subobserverLatitudeDeg':-20.5,'shapeRowsCols':[150,75],'orientation':'row 0 south; row index northward; column index increases from limb toward disk centre; relative longitude per native FITS extension, not common absolute epoch','samplingArcsec':0.0277,'postingKmImagePlane':383.325,'spectralSamplingNm':0.4,'notes':'Native resampled postings are not optical resolution. Published study used ~0.1 arcsec spatial and ~1 nm spectral resolution. More than 45 degree rotation during data collection; half-disk only, not simultaneous full longitude/global atmospheric map. No ring absorption/scattering correction. Source mask derived from documented MU_OBS_COS sentinel. Preserve negative outside-disk data in raw arrays but mask from display. No extrapolation, false natural color, or overlay on 2014 OPAL/current game atmosphere. Two separately displayed grayscale calibrated I/F wavelength slices, not a visible-color composite.','sourceRanges':source,'sourceExtensions':ext,'fetchedBytes':sum(x['bytes'] for x in source),'packedFile':'uranus-stis-2002-halfdisk-v307.bin','packedBytes':len(payload),'packedSha256':sha(payload),'fields':fields,'coverage':summary}
(D/'PROVENANCE-uranus-stis-v307.json').write_text(json.dumps(manifest,indent=2)+'\n')
# Data-only scientific visualization. No invented missing pixels.
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.size':10,'font.family':'DejaVu Sans','text.color':'#ffffff','axes.labelcolor':'#dce3e8','xtick.color':'#dce3e8','ytick.color':'#dce3e8'})
fig,axs=plt.subplots(1,3,figsize=(10.7,7.3),facecolor='#10151b');fig.subplots_adjust(left=.08,right=.97,top=.81,bottom=.20,wspace=.45)
for ax,k,title,lim,cmap in zip(axs,keys[:2]+['LAT_GRAPHIC'],['547.6 nm · visible band','930.0 nm · infrared methane band','Source planetographic latitude'],[(0,.7),(0,.7),(-90,90)],['gray','gray','coolwarm']):
 a=np.ma.array(arr[k],mask=~valid);cm=plt.get_cmap(cmap).copy();cm.set_bad('#26313a')
 im=ax.imshow(a,origin='lower',interpolation='nearest',vmin=lim[0],vmax=lim[1],cmap=cm,aspect='equal')
 ax.set_facecolor('#26313a');ax.set_title(title,color='white',fontsize=11);ax.set_ylabel('Source row → north');ax.set_xticks([0,37,74]);ax.set_yticks([0,37,75,112,149]);
 cb=fig.colorbar(im,ax=ax,orientation='horizontal',shrink=.86,pad=.08);cb.set_label('Calibrated I/F (same scale)' if k!='LAT_GRAPHIC' else 'Latitude (degrees)')
fig.suptitle('URANUS · 19 AUGUST 2002 · HST/STIS HALF-DISK\nTwo measured spectral slices and independent source registration',fontsize=15,color='white')
fig.text(.5,.035,'Slate = no observed disk pixel. Source columns increase toward disk centre. No mirrored half or current clouds.\nNASA/ESA HST · Uranus-STIS HLSP · STScI/MAST · DOI 10.17909/T9KQ4N · CC BY 4.0',ha='center',color='#cdd6df',fontsize=9)
fig.savefig(D/'uranus-stis-2002-source-preview-v307.png',dpi=150,bbox_inches='tight',facecolor=fig.get_facecolor());plt.close(fig)
print(json.dumps({'coverage':summary,'fetchedBytes':manifest['fetchedBytes'],'packedBytes':len(payload),'sha256':sha(payload),'date':manifest['observationUTC']},indent=2))
