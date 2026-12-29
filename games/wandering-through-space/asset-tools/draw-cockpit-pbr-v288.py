"""Original fictional cabin-specific surface atlas, not recovered source art."""
from PIL import Image, ImageDraw
import numpy as np
from pathlib import Path
import sys
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
N=1024; Q=N//2; rng=np.random.default_rng(288)
# Four restrained coordinate charts: floor plan, side elevation, bow elevation,
# small return/trim chart. Joint spacing follows cabin dimensions, not controls.
t=np.zeros((N,N),float); h=np.zeros_like(t); rough=np.zeros_like(t); metal=np.zeros_like(t)
for k in range(4):
    y0=(k//2)*Q;x0=(k%2)*Q
    base=np.empty((Q,Q),float); yy,xx=np.mgrid[:Q,:Q]; base[:]=.89+.008*np.sin(yy*1.76)+.012*rng.normal(size=(Q,1))+.007*rng.normal(size=(Q,Q))
    hh=np.zeros((Q,Q)); rr=np.full((Q,Q),.84); mm=np.full((Q,Q),.96)
    if k==0:
        # floor: elongated deck panels and narrow access bay seams
        xs=[0,91,193,306,414,512]; ys=[0,101,253,411,512]
        for i in range(len(xs)-1):
            for j in range(len(ys)-1):
                a,b=xs[i],xs[i+1];c,d=ys[j],ys[j+1];base[c:d,a:b]+=rng.uniform(-.055,.035)
        rr[:]=.92;mm[:]=.86
    elif k==1:
        xs=[0,82,177,281,360,437,512];ys=[0,72,210,448,512]
    elif k==2:
        xs=[0,104,254,408,512];ys=[0,92,242,438,512]
    else:
        xs=[0,125,254,385,512];ys=[0,145,370,512]
    for x in xs[1:-1]:
        base[:,x-2:x+2]*=.65;base[:,x+2:x+4]*=1.08;hh[:,x-2:x+2]=-.9;rr[:,x-2:x+2]=1;mm[:,x-2:x+2]=.72
    for y in ys[1:-1]:
        base[y-2:y+2,:]*=.65;base[y+2:y+4,:]*=1.08;hh[y-2:y+2,:]=-.9;rr[y-2:y+2,:]=1;mm[y-2:y+2,:]=.72
    # sparse fastener caps confined to panel intersections and deliberate edge strips
    for x in xs[1:-1]:
      for y in ys[1:-1]:
        for dx,dy in [(-7,-7),(7,7)]:
          mask=(xx-(x+dx))**2+(yy-(y+dy))**2<3.2**2
          base[mask]*=.77;hh[mask]=-.28;rr[mask]=.7;mm[mask]=1
    t[y0:y0+Q,x0:x0+Q]=np.clip(base,.45,1.0);h[y0:y0+Q,x0:x0+Q]=hh;rough[y0:y0+Q,x0:x0+Q]=rr;metal[y0:y0+Q,x0:x0+Q]=mm
rgb=np.stack([t,t,t],2);rgb=np.uint8(np.clip(rgb*255,0,255));im=Image.fromarray(rgb);im.save(out/'albedo-1024.webp',quality=84,method=6);im.resize((512,512),Image.Resampling.LANCZOS).save(out/'albedo-512.webp',quality=86,method=6)
gy,gx=np.gradient(h); normal=np.stack([-gx,gy,np.ones_like(gx)*1.9],2);normal/=np.linalg.norm(normal,axis=2,keepdims=True);Image.fromarray(np.uint8((normal*.5+.5)*255)).save(out/'normal-1024.webp',lossless=True,method=6)
rm=np.stack([np.ones_like(rough),rough,metal],2);Image.fromarray(np.uint8(rm*255)).save(out/'rough-metal-1024.webp',lossless=True,method=6)
