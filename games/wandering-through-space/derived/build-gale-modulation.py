from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,base64
root=Path(__file__).resolve().parents[1]
assets=root/'assets'
old=json.loads((assets/'terrain/gale-ortho-luminance-v118.mjs').read_text().split('Object.freeze(',1)[1].split(');')[0])
out=root/'derived';manifest={};contextQ=None
def sample(a,x,z,b):
 l,t,r,d=b;u=np.clip((x-l)/(r-l)*a.shape[1]-.5,0,a.shape[1]-1);v=np.clip((z-t)/(d-t)*a.shape[0]-.5,0,a.shape[0]-1);i,j=np.floor(u).astype(int),np.floor(v).astype(int);I,J=np.minimum(i+1,a.shape[1]-1),np.minimum(j+1,a.shape[0]-1);f,g=u-i,v-j
 return (a[j,i]*(1-f)+a[j,I]*f)*(1-g)+(a[J,i]*(1-f)+a[J,I]*f)*g
for region,src,name in [('context','ortho.webp','gale-context-modulation.webp'),('local','ortho.webp','gale-local-modulation-low.webp'),('local','ortho-high.webp','gale-local-modulation-high.webp')]:
 p=assets/('mars-gale-'+region)/src;v=np.asarray(Image.open(p).convert('L'),dtype=float);meta=old[region];b=meta['bounds'];h,w=v.shape
 a=np.frombuffer(base64.b64decode(meta['luminance']),dtype=np.uint8).reshape(meta['height'],meta['width'])
 x,z=np.meshgrid(b[0]+(np.arange(w)+.5)*(b[2]-b[0])/w,b[1]+(np.arange(h)+.5)*(b[3]-b[1])/h)
 prior=sample(a,x,z,b)
 # Relative difference between current actual source pixel and older measured macro field,
 # bounded to the previous source material gain range. This is optical only.
 gain=np.clip((v+25)/(prior+25),.65,1.35)
 def smooth(f):
  f=np.clip(f,0,1);return f*f*(3-2*f)
 edge=smooth(np.minimum.reduce([x-b[0],b[2]-x,z-b[1],b[3]-z])/12)
 if region=='context':
  gain=1+(gain-1)*edge
 else:
  # Exact matching contextual residual: nearest source output at each local
  # pixel's registered center, no new reflectance or terrain measurement.
  cx=np.clip(np.floor((x+772)*.5).astype(int),0,767);cz=np.clip(np.floor((z+768)*.5).astype(int),0,767)
  base=1+(contextQ[cz,cx].astype(float)-128)/320
  gain=base+(gain-base)*edge
 q=np.rint(128+(gain-1)*320).astype(np.uint8)
 if region=='context': contextQ=q
 Image.fromarray(q).save(out/name,lossless=True,method=6)
 manifest[name]={'source':str(p.relative_to(assets)), 'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'oldMacroSha256':hashlib.sha256(a.tobytes()).hexdigest(),'grid':[w,h],'boundsRelativeM':b,'sourcePostingM':(b[2]-b[0])/w,'bytes':(out/name).stat().st_size,'sha256':hashlib.sha256((out/name).read_bytes()).hexdigest(),'decodedSHA256':hashlib.sha256(q.tobytes()).hexdigest(),'meanAbsGain':float(np.abs(gain-1).mean())}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
