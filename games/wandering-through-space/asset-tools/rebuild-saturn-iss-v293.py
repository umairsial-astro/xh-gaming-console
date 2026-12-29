#!/usr/bin/env python3
"""Convert official historical Saturn RGB scientific FITS observations, not an article image.
Input: Cassini_ISS_RGB_Saturn_global_color_map_original.fits from PDS (CC0, DOI 10.17189/rkkb-6y30).
Source dimensions include duplicated angular endpoint. Output pixel centers are exact native grid nodes.
No interpolation, contrast enhancement, invented fill, color adjustment or baked illumination.
Browser-ready optional historical reference only. Slate RGB=(38,43,53) means withheld source.
"""
import sys,hashlib,json,pathlib
import numpy as np
from PIL import Image
src,browse,out=map(pathlib.Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
raw=src.read_bytes(); assert len(raw)==77829120, len(raw)
assert hashlib.sha256(raw).hexdigest()=="32a62eca9b82255c7dd763ba0752cee1664ae73d5ec4d5d5260227deecd422af"
assert hashlib.sha256(browse.read_bytes()).hexdigest()=="0b572f70ddc6620fd11f3c39a2e38b62c9e0006aece82da1d1ed328db8736bd7"
heading=raw[:2880].decode('ascii'); fields={heading[i:i+8].strip():heading[i+10:i+80].split(' /')[0].strip() for i in range(0,2880,80) if heading[i+8:i+9]=='='}
assert fields['BITPIX']=='-32' and [int(fields['NAXIS'+str(i)]) for i in (1,2,3)]==[3601,1801,3]
assert fields['LAT_C']=="'-90:0.1:90'" and fields['LON_W']=="'360.0:-0.1:0.0'"
# Stored FITS band-major. Header LAT_C says -90:0.1:90 but official
# matching PDS browse and published southern ring shadow prove row0 is north.
a=np.frombuffer(raw,offset=2880,count=3601*1801*3,dtype='>f4').reshape(3,1801,3601).transpose(1,2,0)
assert a.shape==(1801,3601,3)
# Validate the archive's actual orientation independently against the official browse.
# Crop is only for validation, never used to generate textures. Browse also includes
# annotated axes and is not itself the source of the output RGB.
b=np.array(Image.open(browse).convert('RGB'))[175:613,205:1079,:]
y=np.rint((np.arange(b.shape[0])+.5)*1800/b.shape[0]).astype(int); x=np.rint((np.arange(b.shape[1])+.5)*3600/b.shape[1]).astype(int)
comparison={}
for reverse_y in (False,True):
 for reverse_x in (False,True):
  d=a[(1800-y if reverse_y else y)[:,None],(3600-x if reverse_x else x)[None,:]]
  bv=b.max(axis=2)>100; dv=d.max(axis=2)>100; both=bv&dv
  comparison[f'reverseY={reverse_y},reverseX={reverse_x}']={'allPixelMAE':float(abs(b.astype(float)-d).mean()),'maskAgreement':float(np.mean(bv==dv)),'validRGB_MAE':float(abs(b.astype(float)-d)[both].mean())}
assert comparison['reverseY=False,reverseX=False']['maskAgreement']>.99
assert comparison['reverseY=False,reverseX=False']['validRGB_MAE']<.9
assert comparison['reverseY=True,reverseX=False']['validRGB_MAE']>4
assert comparison['reverseY=False,reverseX=True']['validRGB_MAE']>1.3
mask=np.isfinite(a).all(axis=-1)&(a>=0).all(axis=-1)&(a<=255).all(axis=-1)&np.any(a!=0,axis=-1)
valid=a[mask]; assert np.all(valid==np.rint(valid))
# No-data includes literal all-zero RGB in source (despite XML invalid_constant -999.9).
print('source valid count',np.count_nonzero(mask),'of',mask.size,'range',valid.min(axis=0),valid.max(axis=0))
rows=np.where(~mask.any(axis=1))[0]; intervals=np.split(rows,np.where(np.diff(rows)!=1)[0]+1)
print('all-longitude no-data rows [degrees south to north]',[(round(90-r[-1]*.1,2),round(90-r[0]*.1,2)) for r in intervals if len(r)])
man={'source':'https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/data_derived/Cassini_ISS_RGB_Saturn_global_color_map_original.fits','sourceDOI':'10.17189/rkkb-6y30','sourceLicense':'CC0-1.0, DataCite registered rights','sourceRightsURL':'https://api.datacite.org/dois/10.17189/rkkb-6y30','sourceCredit':'Li, Liming; West, Robert; Jiang, Xun; Knowles, Benjamin (2023), Cassini ISS Global Maps of Jupiter and Saturn, NASA Planetary Data System. Cassini NASA/ESA/ASI mission.','sourceSHA256':hashlib.sha256(raw).hexdigest(),'sourceSizeBytes':len(raw),'sourceShape':[3601,1801,3],'sourcePostingDeg':.1,'sourceOpticalResolutionKm':161,'sourceUTCWindow':['2011-08-11T03:05:09.695Z','2011-08-11T11:40:11.412Z'],'coordinates':{'projection':'equirectangular','latitude':'planetocentric, north up in output','longitude':'positive east from 0 to 360 left to right (= source west 360 to 0)','sourceReferenceAxesKm':[60268,60268,54364]},'sourceValidPixelCount':int(mask.sum()),'sourcePixelCount':mask.size,'sourceOrientationValidation':{'headerConflict':'LAT_C says -90:0.1:90, but raw row0 north is independently established by same PDS browse (axis labels), paper Southern shadow, and raw-to-browse RGB comparison. No flip of FITS array. East increases from 0 to 360.','browseURL':'https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/browse/Browse_Cassini_ISS_RGB_Saturn_global_color_map_original.png','browseSHA256':hashlib.sha256(browse.read_bytes()).hexdigest(),'browseCompareResults':comparison},'sourceAllLongitudesNoDataLatitudeIntervalsDeg':[[round(90-r[-1]*.1,2),round(90-r[0]*.1,2)] for r in intervals if len(r)],'noDataRGB':[38,43,53],'note':'Historical stitched RGB cloud appearance, not live weather, current globe or solid terrain. No-data includes pole gaps, ring obstruction and shadow; slate signals no observation. The dataset-registered CC0 license applies to this scientific FITS, not the separate research article figure. No historical phase geometry applied to game.','outputs':{}}
for w,h in [(1800,900),(900,450)]:
 k=3600//w; assert k*h==1800 and k%2==0
 xx=np.arange(w)*k+k//2; yy=np.arange(h)*k+k//2
 sampled=a[yy[:,None],xx[None,:]]; m=mask[yy[:,None],xx[None,:]]
 rgb=np.full((h,w,3),[38,43,53],np.uint8);rgb[m]=sampled[m].astype(np.uint8)
 # exact source samples; lossless WebP browser output.
 p=out/f'saturn-iss-2011-{w}.webp';Image.fromarray(rgb,'RGB').save(p,lossless=True,method=6)
 reopened=np.array(Image.open(p));assert np.array_equal(rgb,reopened)
 assert np.array_equal(reopened[m],sampled[m]);assert np.all(reopened[~m]==[38,43,53]);assert not np.any(np.all(reopened[m]==[38,43,53],axis=1))
 man['outputs'][p.name]={'width':w,'height':h,'postingDeg':k*.1,'validPixelCount':int(m.sum()),'totalPixels':w*h,'sourceSampleIndexStep':k,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'decodedRGB_SHA256':hashlib.sha256(rgb.tobytes()).hexdigest()}
 print(p,man['outputs'][p.name]);
(out/'PROVENANCE-saturn-iss-v293.json').write_text(json.dumps(man,indent=2)+'\n')
