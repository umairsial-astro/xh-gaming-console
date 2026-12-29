"""Original source-fitted fictional cabin surface art; no external textures.
The first four charts retain the existing Blender cross-net UV shape. The two
fabric charts are mapped in the verified bed's physical X/Z frame (with a
small oblique side component). Actual quilt weld locations come from source
geometry, not new seams or hardware. Artistic material finish, not measured
physical samples or source recovery.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
Q=512;W=4*Q;H=2*Q;yy,xx=np.mgrid[:Q,:Q];U=np.clip((xx-8)/(Q-17),0,1);V=np.clip((yy-8)/(Q-17),0,1);rng=np.random.default_rng(292)
base=np.ones((H,W),float);height=np.zeros_like(base);rough=np.ones_like(base);metal=np.ones_like(base)
def noise(s=1):
 # Controlled, fine uncorrelated grain used only as artistic material finish.
 return rng.normal(0,s,(Q,Q))
def smooth_wave(fx,fy,phase=0):
 return np.sin(2*np.pi*(fx*U+fy*V)+phase)
# Original cube cross UV layout: actual existing source front/back/top
# islands, source UVs retain their original exact orientation and proportions.
face_edge=np.ones((Q,Q));face_valid=np.zeros((Q,Q),bool)
for l,r,a,b in [(.375,.625,0,.25),(.125,.375,.25,.5),(.375,.625,.25,.5),(.625,.875,.25,.5),(.375,.625,.5,.75),(.375,.625,.75,1)]:
 mask=(U>=l)&(U<=r)&(V>=a)&(V<=b)
 face_valid|=mask
 face_edge[mask]=np.minimum.reduce([(U[mask]-l)/(r-l),(r-U[mask])/(r-l),(V[mask]-a)/(b-a),(b-V[mask])/(b-a)])
edge=np.exp(-((face_edge-.04)/.023)**2)*face_valid
broad=.5*smooth_wave(2.5,1.25,.4)+.25*smooth_wave(5.5,-3.2,1.2)+.25*smooth_wave(9,7,2.1)
for k in range(8):
 v=np.ones((Q,Q));h=np.zeros((Q,Q));rr=np.ones((Q,Q));mm=np.ones((Q,Q))
 if k==0: # graphite, textured powder-coated metal framework
  grit=(smooth_wave(93,87,.2)+smooth_wave(147,-112,1.8))*.007
  v=.94+.021*broad+grit+noise(.006);h=grit*.50;rr=.88+.08*(.5+.5*broad);mm=.97-.02*broad
 elif k==1: # matte/satin ceramic insulation, subtle actual face margins
  v=.97+.023*broad-.105*edge+noise(.003);h=.006*smooth_wave(78,73)+.003*smooth_wave(112,-98);rr=.91+.045*broad;mm[:]=1
 elif k==2: # molded matte polymer insulation, original source base color
  fine=(smooth_wave(99,0,.1)+smooth_wave(0,121,.9))*.005
  v=.95+.032*broad-.075*edge+fine;h=fine*.5;rr=.94+.035*broad;mm=.98-.015*broad
 elif k==3: # satin brushed titanium; long, directional microstructure
  brush=(rng.normal(0,.036,(1,Q))+smooth_wave(127,.08,.2)*.025+smooth_wave(71,.3,1.5)*.015)
  v=.94+brush+.018*broad;h=brush*.48;rr=np.clip(.84+.07*broad+.25*brush,.70,1);mm=.985-.015*broad
 elif k in (4,5): # actual berth textile/quilt in source bed X/Z chart
  # Finely interlaced yarn, intentionally not a large plaid pattern.
  warp=smooth_wave(118,0,.1);weft=smooth_wave(0,109,.4)
  weave=(warp*weft*.035+(warp+weft)*.015)
  v=.92+weave+.055*broad+noise(.004);h=weave*.62;rr=.95+.03*broad;mm[:]=1
  if k==5:
   # Source high geometry has real welded stitch rows x=-15.85 ... -14.32.
   # UV projection uses x=[-16.35,-14.15], y reference .57 and x shear .10.
   stitches=np.array([-15.85+i*.191 for i in range(9)])
   us=(stitches+16.35+.10*(.84-.57))/2.2
   # Slight weave compression and broad soft padding between actual welded
   # stitch rows; never invent a new row, line or texture-mounted object.
   dist=np.min(np.abs(U[:,:,None]-us[None,None,:]),axis=2)
   quilt=(U>(-15.97+16.35+.027)/2.2)&(U<(-14.29+16.35+.027)/2.2)
   compression=np.exp(-(dist/.009)**2)*quilt
   lift=np.sin(np.pi*np.minimum(dist/(.191/2.2*.5),1))*.028*quilt
   v-=.17*compression;v+=lift;h+=.055*lift-.055*compression
   # A modest broad textile finish crease near the actual separate pillow.
   pillow=(U<(-15.89+16.35+.03)/2.2)
   pillow_curve=.16+.028*np.sin(2*np.pi*V)
   crease=np.exp(-((U-pillow_curve)/.020)**2)*pillow
   v-=.11*crease;h-=.025*crease
  else:
   # Actual dark mattress and source stitch strips retain distinct source
   # slate color; only slight woven finish and edge handling variation.
   v-=.035*np.exp(-((V-.09)/.05)**2)
 x=k%4*Q;y=k//4*Q
 base[y:y+Q,x:x+Q]=np.clip(v,.61,1);height[y:y+Q,x:x+Q]=h;rough[y:y+Q,x:x+Q]=np.clip(rr,.65,1);metal[y:y+Q,x:x+Q]=np.clip(mm,.7,1)
rgb=np.repeat(np.uint8(base*255)[:,:,None],3,axis=2);im=Image.fromarray(rgb);im.save(out/'albedo-2048.webp',quality=83,method=6);im.resize((W//2,H//2),Image.Resampling.LANCZOS).save(out/'albedo-1024.webp',quality=86,method=6)
# Compute tangent normal per chart, not across unrelated atlas boundaries.
# Native UV uses V increasing downwards (flipY=false); tangent normal
# slopes oppose the height gradient in both native U and V. In Blender
# preview UV is 1-V, so invert green there for the equivalent basis.
normal=np.zeros((H,W,3),float)
for k in range(8):
 x=k%4*Q;y=k//4*Q;h=height[y:y+Q,x:x+Q];gy,gx=np.gradient(h);q=np.stack([-gx*3,-gy*3,np.ones_like(gx)*.57],2);q/=np.linalg.norm(q,axis=2,keepdims=True);normal[y:y+Q,x:x+Q]=q
Image.fromarray(np.uint8((normal*.5+.5)*255)).save(out/'normal-2048.webp',lossless=True,method=6)
rm=np.stack([np.ones_like(rough),rough,metal],2);Image.fromarray(np.uint8(rm*255)).save(out/'rough-metal-2048.webp',lossless=True,method=6)
