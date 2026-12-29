#!/usr/bin/env python3
"""Historical OPAL 2014b Uranus source-only RGB reference. Reproject calibrated
planetographic FITS grid to planetocentric angular sample centers on oblate globe.
No contrast adjustment or color balancing. Explicit conservative south limb mask.
Input files from exact manifest URL, CC BY 4.0. Never use this as live weather.
"""
import sys,pathlib,json,hashlib
import numpy as np
from PIL import Image
src,out=map(pathlib.Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest(); files=[]; arr=[]
base='https://mast.stsci.edu/api/v0.1/Download/file?uri=mast:HLSP/opal/cycle22/uranus/'
filters=[('F658N',.00127,.57,'5043814aa208e34ae84e211ac0b759320b8198a3589131ea2fa8d11bb6082633'),('F547M',.00260,.80,'d27fd531dcdcf54d622395f203e0f8566ea14806f6ecb32505f27ef4371138b4'),('F467M',.00325,.85,'5f2ecd9270fe23a4fd01ef973c140c94bdd5a5bbef7ce8fe964515c634aa627f')]
for f,k,m,digest in filters:
 name=f'hlsp_opal_hst_wfc3-uvis_uranus-2014b_{f.lower()}_v1_globalmap.fits';local=src/name
 if not local.exists():local=src/(f.lower()+'.fits')
 raw=local.read_bytes();assert len(raw)==1045440 and sha(raw)==digest
 header=raw[:2880].decode('ascii'); assert "-32" in header and '721' in header and '361' in header and f in header
 a=np.frombuffer(raw,offset=2880,count=721*361,dtype='>f4').reshape(361,721);assert np.array_equal(a[:,0],a[:,-1]);arr.append(a)
 files.append({'filter':f,'filename':name,'url':base+name,'sha256':digest,'bytes':len(raw),'IF_scale':k,'Minnaert_k':m})
a=np.stack(arr,axis=-1); valid=np.isfinite(a).all(-1)&(a>0).all(-1); assert valid[:251].all()
preview=src/'color-preview.tif';assert sha(preview.read_bytes())=='33f9b4a6a15343f74aa1c3bcbf2c1c09ce58fe306687c9a4d5abe595444dce8c';b=np.array(Image.open(preview).convert('RGB'));assert b.shape==a.shape
readme=src/'readme.txt';assert sha(readme.read_bytes())=='2afaaae8a90e701c7c6474bcf3b902fdc479208a2782f0b53b6b0632abeb00f3'
compare={}
for ry in (False,True):
 for rx in (False,True):
  z=a[::-1 if ry else 1,::-1 if rx else 1];v=(z>0).all(-1); mask=(b.max(-1)>0)&v
  compare[f'reverseY={ry},reverseX={rx}']={'validMaskAgreement':float(np.mean((b.max(-1)>0)==v)),'channelCorrelation':[float(np.corrcoef(b[:,:,i][mask],z[:,:,i][mask])[0,1]) for i in range(3)]}
assert min(compare['reverseY=False,reverseX=False']['channelCorrelation'])>.97 and min(compare['reverseY=False,reverseX=True']['channelCorrelation'])<.8
assert compare['reverseY=True,reverseX=False']['validMaskAgreement']<.7
scale=np.array([v[1] for v in filters]); linear=a*scale
maskRGB=np.array([38,43,53],np.uint8); eq,pol=25559,24973
manifest={'sourceProject':'HST OPAL, PI Amy Simon GO13937, NASA/ESA/STScI/AURA','sourceDOI':'https://doi.org/10.17909/T9G593','sourceArchive':'https://archive.stsci.edu/hlsp/opal/opal-uranus-cycle-22','sourceLicense':'CC BY 4.0, https://creativecommons.org/licenses/by/4.0/','sourceLicenseStatement':'https://archive.stsci.edu/hlsp/opal','sourceDataUse':'https://archive.stsci.edu/publishing/data-use','sourceEpochUTC':['2014-11-09T05:27:00Z','2014-11-09T18:55:00Z'],'sourceCalibrationReadme':{'url':base+'hlsp_opal_hst_wfc3-uvis_uranus-2014_all_v2_readme.txt','sha256':sha(readme.read_bytes())},'sourcePreviewOnlyForOrientation':{'url':base+'hlsp_opal_hst_wfc3-uvis_uranus-2014b_f467m-f547m-f658n_v1_globalmap.tif','sha256':sha(preview.read_bytes()),'comparison':compare},'sourceFiles':files,'sourceGrid':[721,361],'sourceAngularPostingDeg':.5,'sourcePostingOversamplesOpticalResolution':True,'sourceCoordinates':'north-up planetographic latitude +90 to -90, east longitude 0 to 360, duplicated longitudinal endpoint','sourceAxesKm':[eq,eq,pol],'sourceCommonFinitePositiveCount':int(valid.sum()),'sourceGridCount':valid.size,'sourceMinimumConservativePlanetographicLatitude':-35,'maskReason':'All longitudes >= -35 planetographic have complete three-band coverage. Southern limb progressively darkens and becomes incomplete; all south of -35 deliberately withheld. Slate is excluded/no robust observed common data, NOT physical shadow or cloud. No invented fill.','sourceIFMedianLinearRGB':np.median(linear[valid],axis=0).tolist(),'outputCoordinates':'north up planetocentric latitude, east longitude 0..360, output angular pixel centers. Ellipsoid geodetic map conversion phi_graphic=atan2(a*a*sin(phi_c),b*b*cos(phi_c)). Nearest source sample, no geographic extrapolation.','displayColor':'Assigned R/G/B from visible F658N/F547M/F467M, calibrated archive I/F then common sRGB transfer, clipped at [0,1]. Approximate three-band reflectance display, no true colorimetry or radiometric scene brightness implied. No balancing, contrast enhancement, image interpolation or extra tone mapping.','maskRGB':maskRGB.tolist(),'outputs':{}}
for w,h in [(720,360),(360,180)]:
 lon=(np.arange(w)+.5)*360/w;lat=90-(np.arange(h)+.5)*180/h;la=np.deg2rad(lat);phi=np.rad2deg(np.arctan2(eq*eq*np.sin(la),pol*pol*np.cos(la)))
 xx=np.rint(lon*2).astype(int)%720; yy=np.rint((90-phi)*2).astype(int);s=linear[yy[:,None],xx[None,:]];m=valid[yy[:,None],xx[None,:]]&(phi[:,None]>=-35)&(yy[:,None]<=250)
 assert m.sum() and np.all(m[:100]);rgb=np.full((h,w,3),maskRGB,np.uint8);c=np.clip(s[m],0,1);srgb=np.where(c<=.0031308,12.92*c,1.055*np.power(c,1/2.4)-.055);rgb[m]=np.rint(255*srgb).astype(np.uint8)
 file=out/f'uranus-opal-2014b-{w}.webp';Image.fromarray(rgb).save(file,lossless=True,method=6);dec=np.array(Image.open(file));assert np.array_equal(rgb,dec);assert np.array_equal(dec[m],np.rint(255*srgb).astype(np.uint8));assert np.all(dec[~m]==maskRGB)
 manifest['outputs'][file.name]={'width':w,'height':h,'postingDeg':360/w,'validPixelCount':int(m.sum()),'totalPixels':m.size,'bytes':file.stat().st_size,'sha256':sha(file.read_bytes()),'decodedRGB_SHA256':sha(rgb.tobytes()),'clippedValidChannels':int(np.count_nonzero(s[m]>1)),'northmostValidLatitudeCenterPlanetocentricDeg':float(lat[np.where(m.all(1))[0][0]]),'southmostValidLatitudeCenterPlanetocentricDeg':float(lat[np.where(m.all(1))[0][-1]])}
 print(file,manifest['outputs'][file.name]);
(out/'PROVENANCE-uranus-opal-v294.json').write_text(json.dumps(manifest,indent=2)+'\n')
