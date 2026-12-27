# Original game visual artwork; no external image data.
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from pathlib import Path
D=Path(__file__).parent; W,H=640,896
xx=np.linspace(-54,-30,W);zz=np.linspace(-30,24,H)
x,z=np.meshgrid(xx,zz)
r=np.hypot(x+24.8,z+3.4)
# Curvature of the source's leading outer shell. One smooth treatment with varying width,
# tied to the known rim, rather than periodically repeating boxes.
phi=np.arctan2(z+3.4,-(x+24.8))
def smooth(a,b,q): 
 t=np.clip((q-a)/(b-a),0,1);return t*t*(3-2*t)
def band(a,b,e=.25): return smooth(a-e,a,r)*(1-smooth(b,b+e,r))
val=np.full(x.shape,255.,dtype=np.float32)
# Polished sill and darker hairline bordering the distinct satin metal belly-side rim.
outer=band(22.9,27.9,.4)
val-=outer*(43+9*np.sin(phi*.87)+5*np.sin(phi*2.7))
val-=band(23.35,23.47,.045)*51
val-=band(26.42,26.53,.045)*52
val+=band(26.56,26.69,.06)*15
# Broad contrasting inset at an existing curve, not raised geometry.
val-=band(24.1,25.96,.18)*(14+8*np.cos(phi*3.8+.7))
# Minor asymmetrical maintenance seam joints placed on the actual arc.
for a in [-.89,-.49,-.14,.27,.62,.96]:
  d=np.abs(phi-a);seam=1-smooth(.0024,.0045,d)
  val-=seam*band(23.5,26.4,.08)*39
  val+=((1-smooth(.002,.004,np.abs(phi-a+.006))))*band(23.55,26.2,.08)*9
# Original anisotropic abrasion, restrained; amplitude ≤4 and not a fake generic noise map.
scratch=np.sin(118*r + .18*np.cos(z*.46))*1.6+np.sin(253*r+.5*np.sin(phi*9))*1.2
val+=scratch*outer
val=255-(255-val)*(1-smooth(-36,-32,x))
rgb=np.stack([val*.998,val,val+1.5*outer],axis=-1)
im=Image.fromarray(np.clip(rgb,0,255).astype('uint8'),'RGB')
im.save(D/'bow-satin.webp',quality=95,method=6)
