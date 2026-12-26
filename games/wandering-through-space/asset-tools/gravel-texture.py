from PIL import Image,ImageFilter
import numpy as np, pathlib,base64,io
import sys
if len(sys.argv)!=3: raise SystemExit('Usage: python gravel-texture.py source-PIA16018.jpg output-dir')
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
src=Image.open(sys.argv[1]).convert('RGB')
# crop a region wholly in shaded surface on right, excluding wheel and bright sunlight sliver
crop=src.crop((790,178,1426,814))
a=np.array(crop,dtype=np.float32)
# Narrow sensor seam near original x≈1140: interpolate 6 columns from adjacent surface.
for xx in range(345,352): a[:,xx]=a[:,344]*(352-xx)/8+a[:,352]*(xx-344)/8
# De-light the photographed surface using spatially varying luminance; keep grain and stones.
lum=a@np.array([.2126,.7152,.0722],dtype=np.float32)
blur=np.array(Image.fromarray(np.uint8(np.clip(lum,0,255))).filter(ImageFilter.GaussianBlur(34)),dtype=np.float32)
norm=a / np.maximum(blur[:,:,None],10)
# tonal balance from authentic surface, without implying measured color/scientific radiometry.
rgb=np.clip(norm*np.array([132,122,109],dtype=np.float32),0,255)
gray=(rgb@np.array([.2126,.7152,.0722],dtype=np.float32))[:,:,None]
rgb=rgb*.27+gray*np.array([1.04,.99,.93],dtype=np.float32)*.73
# four rotated quadrants from contiguous sample, mirrored by reflecting at distant boundaries.
# Fold blend edges over 48px after circular shift; avoid hard horizontal/vertical seams.
def seamless_axis(x,axis,b=56):
 x=x.copy()
 x=np.moveaxis(x,axis,0)
 n=x.shape[0]
 for j in range(b):
  w=(1-j/b)**2*.5
  aa=x[j].copy();bb=x[n-1-j].copy()
  x[j]=aa*(1-w)+bb*w
  x[n-1-j]=bb*(1-w)+aa*w
 return np.moveaxis(x,0,axis)
rgb=seamless_axis(seamless_axis(rgb,0),1)
im=Image.fromarray(np.uint8(np.clip(rgb,0,255))).resize((512,512),Image.Resampling.LANCZOS)
im.save(out/'gravel-tile.webp',quality=89)
im.save(out/'gravel-tile-preview.png')
# Relative luminance proxy for visual-only bump; not measured height.
a=np.asarray(im,dtype=np.float32)/255
lum=a@np.array([.2126,.7152,.0722])
low=np.asarray(Image.fromarray(np.uint8(lum*255)).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)/255.
height=np.clip((lum-low)*1.4+lum*.25,0,1)
gx=(np.roll(height,-1,1)-np.roll(height,1,1))*3.2;gy=(np.roll(height,-1,0)-np.roll(height,1,0))*3.2
n=np.stack([-gx,gy,np.ones_like(gx)],-1);n=n/np.linalg.norm(n,axis=-1,keepdims=True)
nm=Image.fromarray(np.uint8(np.clip((n*.5+.5)*255,0,255)));nm.save(out/'gravel-normal.webp',quality=91)
for name in ['gravel-tile','gravel-normal']:
 b=(out/(name+'.webp')).read_bytes()
 (out/(name+'.mjs')).write_text('export default "data:image/webp;base64,'+base64.b64encode(b).decode()+'";\n')
 print(name,len(b))
