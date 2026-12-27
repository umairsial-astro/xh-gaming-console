"""Actual NASA Photojournal public map. Conservative no-data only, no synthetic fills."""
from PIL import Image
from pathlib import Path
import argparse,hashlib,json,numpy as np
# Download the original historical source from the manifest's exact NASA URL.
# The prior mask is the existing repository source asset, not a new download.
B=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',type=Path,required=True,help='NASA PIA11707.jpg original 5926x2963')
parser.add_argument('--prior-mask',type=Path,default=B/'assets/planetary/pluto/pluto-coverage.png')
parser.add_argument('--output',type=Path,default=B/'assets/planetary/pluto/pia11707')
args=parser.parse_args();src=args.source;D=args.output;D.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(src)=='e36f3daa1b3b0e911418ff830ddccf8b63e10a082c6ccc96eb7d8170991962d6','Unexpected original NASA image'
assert sha(args.prior_mask)=='54a6cdbcfddc8cccdb7536a17af5c7ca3a1b6bf4928a2a1eac726b757105dcc3','Unexpected prior coverage source'
im=Image.open(src).convert('RGB');assert im.size==(5926,2963)
a=np.array(im);m=np.max(a,axis=2)>8
# No-data in JPEG black regions. Conservative interpretation of <=8 as absent
# including compression-border dark pixels. Avoid mixing unknown into known.
old=Image.open(args.prior_mask).convert('L')
def frac(ma):
 w=np.cos(np.deg2rad(90-(np.arange(ma.shape[0])+.5)*180/ma.shape[0]));return {'raster':float(ma.mean()),'sphereArea':float(np.sum(ma.mean(axis=1)*w)/sum(w))}
meta={'id':'pluto-new-horizons-pia11707-v1','source':'https://science.nasa.gov/photojournal/pluto-color-map/','originalURL':'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia11/pia11707/PIA11707.jpg','credit':'NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute','sourceEpoch':'New Horizons MVIC 2015 July; NASA Photojournal 2017-01-19','originalSize':[5926,2963],'originalSha256':sha(src),'projection':'North-up 2:1 equirectangular 0–360° east, nominal 180° central meridian. Alignment from same mission primary colour map labeled grid and landmark checks; illustrative spin, not epoch orientation or position accuracy.','orientationEvidence':['https://doi.org/10.3847/1538-3881/aa965b (Olkin et al. 2017, Figure 3 east-longitude map)','https://planetarynames.wr.usgs.gov/Feature/15669 (Sputnik Planitia)','https://planetarynames.wr.usgs.gov/Feature/15680 (Burney)','https://docs.planetary-coverage.org/stable/maps/index.html (independent exact PIA11707 orientation/dimensions corroboration)'],'colourMeaning':'Processed MVIC multi-filter historical color. Not calibrated natural human-eye color, live conditions or local material assignments. Resolution varies strongly; no claim uniform 1.26 km resolved detail.','noData':'Black source region interpreted conservatively: max RGB <=8 threshold, only target pixels with at least 99.9% source-observed support retained; unknown rendered charcoal [35,39,43]. No geographic content invented; approximate visible source coverage, not authoritative geospatial mask.','reuse':'NASA published imagery for educational use with exact credit; NASA media guidelines https://www.nasa.gov/nasa-brand-center/images-and-media/ and JPL image policy https://www.jpl.nasa.gov/jpl-image-use-policy/. No agency affiliation or endorsement.','originalSourceCoverageEstimate':frac(m),'priorSourceCoverageMaskEstimate':frac(np.array(old)>127),'files':{}}
for k,(W,H) in [('high',(2048,1024)),('low',(1024,512))]:
 # Area averaging from original source data. We reject any mixed corner,
 # no unknown pixels become apparent surface coloration.
 f=np.array(Image.fromarray(m.astype('float32'),'F').resize((W,H),Image.Resampling.BOX),dtype=float)
 known=f>=.999
 out=np.zeros((H,W,3),dtype=np.uint8)
 for c in range(3):
  q=np.array(Image.fromarray((a[:,:,c]*m).astype('float32'),'F').resize((W,H),Image.Resampling.BOX),dtype=float)
  out[:,:,c]=(np.clip(q/np.maximum(1.e-10,f),0,255)+.5).astype(np.uint8)
 out[~known]=[35,39,43];name='pluto-mvic-'+k+'.webp';Image.fromarray(out,'RGB').save(D/name,lossless=True,method=6)
 maskfile='coverage-'+k+'.png';Image.fromarray(known.astype('uint8')*255,'L').save(D/maskfile,optimize=True)
 meta['files'][k]={'image':name,'size':[W,H],'bytes':(D/name).stat().st_size,'sha256':sha(D/name),'coverageMask':maskfile,'maskSHA256':sha(D/maskfile),'estimatedCoverage':frac(known)}
# Full source known-color map only retained outside raw local workspace.
(D/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
