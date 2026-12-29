#!/usr/bin/env python3
"""Reproduce exact bounded scientific Gale IRB crop, not simulated RGB.
Requires Python GDAL, requests, numpy, Pillow. Reads a tiny COG window only.
Usage: python rebuild-gale-irb-v299.py OUTPUT [--local-dn PATH]
PATH optional exact .npy band-major crop from the official window for offline repeat.
"""
import sys,json,math,hashlib,pathlib
import numpy as np
from PIL import Image
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest(); base='https://astrogeo-ard.s3-us-west-2.amazonaws.com/mars/mro/hirise/controlled/dtm/ESP_018854_1755_ESP_018920_1755/ESP_018920_1755_IRB_A_01_ORTHO'
url=base+'.tif'; label=base+'.LBL'; rawHash='a01165873182d113d2da8a763873862c019ff61a1ad341b10c595de952216dd7'; headerHash='544ad09512110b10e005ea1adaf355cb5917ae38a5825187c5440b57251c2d93'; labelHash='e6ae4d428d1ee8f77e2f512b92fc8a74bb68b65d58382d0a748f75f3f6bc0129'
gt=[8142562.35738203,0.25294075413540845,0.,-264484.3378022648,0.,-0.25294075413540845]; scale=.0006720737013377;offset=.0382479342352873
# Exact measured .297 DTM terrain vertex bounds, not extrapolated image footprint.
bounds=[8144213.428154649,-272793.06216448115,8144472.439486884,-272534.05083224655];center=[-4.599999120892271,137.39999146547297];step=gt[1];x=math.floor((bounds[0]-gt[0])/step);y=math.floor((gt[3]-bounds[3])/step);w=math.ceil((bounds[2]-gt[0])/step)-x;h=math.ceil((gt[3]-bounds[1])/step)-y;assert (x,y,w,h)==(6527,31824,1025,1025)
checks=[]
if '--local-dn' in sys.argv:
 a=np.load(sys.argv[sys.argv.index('--local-dn')+1])
else:
 import requests
 from osgeo import gdal
 gdal.UseExceptions();gdal.SetConfigOption('GDAL_DISABLE_READDIR_ON_OPEN','EMPTY_DIR');gdal.SetConfigOption('CPL_VSIL_CURL_ALLOWED_EXTENSIONS','.tif');gdal.SetConfigOption('GDAL_HTTP_TIMEOUT','25')
 header=requests.get(url,headers={'Range':'bytes=0-16383'},timeout=25);assert header.status_code==206 and header.headers['Content-Range']=='bytes 0-16383/444900638' and sha(header.content)==headerHash
 l=requests.get(label,timeout=25);l.raise_for_status();assert sha(l.content)==labelHash and b'("NEAR-INFRARED", "RED", "BLUE-GREEN")' in l.content
 d=gdal.Open('/vsicurl/'+url);assert list(d.GetGeoTransform())==gt and (d.RasterXSize,d.RasterYSize,d.RasterCount)==(12024,58339,3) and '3396190,0' in d.GetProjection();assert 'central_meridian",0' in d.GetProjection()
 for i in range(1,4):
  b=d.GetRasterBand(i);assert b.GetNoDataValue()==0 and b.GetScale()==scale and b.GetOffset()==offset
 a=d.ReadAsArray(x,y,w,h)
 for c,r in [(0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,h//2)]:
  assert np.array_equal(d.ReadAsArray(x+c,y+r,1,1).reshape(3),a[:,r,c])
 assert sha(a.transpose(1,2,0).astype('<u2').tobytes())==rawHash
# Original PDS sample is eight-bit, USGS GeoTIFF stores UInt16; verify no null or saturation.
assert a.shape==(3,h,w) and a.dtype==np.uint16 and np.all((a>1)&(a<255));a=a.transpose(1,2,0);assert sha(a.astype('<u2').tobytes())==rawHash
for c,r in [(0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,h//2),(321,700),(700,321)]:checks.append({'sourceWindowColumnRow':[c,r],'dn':a[r,c].tolist()})
left=gt[0]+x*step;top=gt[3]-y*step;right=left+w*step;bottom=top-h*step
uv=[(bounds[0]-left)/(w*step),(top-bounds[3])/(h*step),(bounds[2]-left)/(w*step),(top-bounds[1])/(h*step)];assert all(0<=v<=1 for v in uv)
m={'sourceId':'ESP_018920_1755_IRB_A_01_ORTHO','dtmId':'DTEEC_018854_1755_018920_1755_U01','sourceURL':url,'sourceLabelURL':label,'sourceHeaderSHA256':headerHash,'sourceHeaderRange':'bytes 0-16383/444900638','sourceLabelSHA256':labelHash,'sourceRawInterleavedUInt16LECropSHA256':rawHash,'sourceLicense':'CC0-1.0 (USGS ARD STAC), HiRISE public-domain imagery policy','sourceCredit':'NASA/JPL-Caltech/UArizona · USGS Astrogeology Science Center','sourceAcquiredDate':'2010-08-09','sourceObservationPage':'https://www.uahirise.org/ESP_018920_1755','sourceDataset':'https://stac.astrogeology.usgs.gov/docs/data/mars/hirise_dtms/','sourceStac':'https://g6goyz4w56.execute-api.us-west-2.amazonaws.com/prod/collections/mro_hirise_socet_dtms/items/DTEEC_018854_1755_018920_1755_U01','sourceColorMethodReference':'https://www.uahirise.org/pdf/color-products.pdf','sourceGeometry':{'projection':'Mars 2015 sphere ocentric equirectangular, local source PDS center meridian 137.4E transformed by USGS COG to longitude0 origin, north-up','radiusM':3396190,'transform':gt,'sourceShape':[58339,12024,3],'nativePixelProjectedM':step,'sourceWindowRowCol':[y,x],'sourceWindowShape':[h,w,3],'imageBoundsProjectedM':[left,bottom,right,top],'terrainVertexBoundsProjectedM':bounds,'terrainCenterLatLon':center,'terrainApproxExtentM':[258.17702557103166,259.0113322346507],'terrainUVTopLeftBounds':uv},'sourceData':{'sourceDNType':'UInt16 COG from 8-bit original PDS DN','bands':['NEAR-INFRARED 900nm','RED 700nm','BLUE-GREEN 500nm'],'IFScale':scale,'IFOffset':offset,'nodata':0,'validPixelCount':h*w,'totalPixelCount':h*w,'dnMin':a.min((0,1)).tolist(),'dnMax':a.max((0,1)).tolist(),'independentSamples':checks},'display':'Historical assigned false-color IRB, NOT calibrated human-visible RGB, not current ground or live weather. Source I/F derived exactly using label scale/offset; common sRGB transfer clips 0..1, no arbitrary tint, per-band contrast, color balance or inferred pixels. Original grayscale RED layer remains untouched; this is optional source-only data. Observation source original image scale28.5cm/pixel with features about86cm across resolved in original RED; color CCDs can be coarser/resampled, cannot claim 0.253m effective color detail. Source shadows/illumination are historical.','outputs':{}}
for W in [1025,512]:
 ix=np.floor((np.arange(W)+.5)*w/W).astype(int);iy=np.floor((np.arange(W)+.5)*h/W).astype(int);sample=a[iy[:,None],ix[None,:]];lin=sample*scale+offset;assert lin.min()>0 and lin.max()<1
 rgb=np.rint(np.where(lin<=.0031308,lin*12.92,1.055*lin**(1/2.4)-.055)*255).astype('u1');p=out/f'gale-esp018920-irb-{W}.webp';Image.fromarray(rgb).save(p,lossless=True,method=6);decoded=np.array(Image.open(p));assert np.array_equal(rgb,decoded)
 m['outputs'][p.name]={'width':W,'height':W,'sourceBoundsProjectedM':[left,bottom,right,top],'projectedPixelM':w*step/W,'bytes':p.stat().st_size,'sha256':sha(p.read_bytes()),'decodedRGB_SHA256':sha(rgb.tobytes()),'displayRGBMin':rgb.min((0,1)).tolist(),'displayRGBMax':rgb.max((0,1)).tolist(),'sampleMethod':'exact native source nearest pixel to output center; no interpolation or invented color','sampleChecks':[{'outputColumnRow':[c,r],'sourceWindowColumnRow':[int(ix[c]),int(iy[r])],'dn':sample[r,c].tolist(),'rgb':rgb[r,c].tolist()} for c,r in [(0,0),(W-1,0),(0,W-1),(W-1,W-1),(W//2,W//2)]]}
 print(p,m['outputs'][p.name],flush=True)
(out/'PROVENANCE-gale-irb-v299.json').write_text(json.dumps(m,indent=2)+'\n')
