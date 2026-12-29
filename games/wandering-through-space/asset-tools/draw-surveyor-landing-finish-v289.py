"""Original decorative game art for the existing fictional Surveyor landing-support geometry."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
N=1024;W=N//4;H=N//2;rng=np.random.default_rng(289);rgb=np.zeros((N,N,3),float);height=np.zeros((N,N),float);rough=np.ones((N,N),float);metal=np.ones((N,N),float)
yy,xx=np.mgrid[:H,:W];X=xx/(W-1);Y=yy/(H-1)
for k,col in enumerate([(99,105,110),(52,55,59),(82,88,92),(99,105,111),(158,164,168),(122,129,134),(175,182,186),(104,110,115)]):
    x0=(k%4)*W;y0=(k//4)*H
    # brushed metal is a restrained fine directional finish, non-repeating chart.
    grain=rng.normal(0,1.5,(1,W))+.65*rng.normal(size=(H,W));v=np.ones((H,W));h=np.zeros_like(v);r=np.full_like(v,.88);m=np.full_like(v,.94)
    def line(mask,shade=.70,depth=-.5,rv=.97,mv=.84):
        v[mask]*=shade;h[mask]=depth;r[mask]=rv;m[mask]=mv
    if k==0:
        # Pad upper face: inset perimeter and two original visual wear/grip regions.
        edge=np.minimum.reduce([X,1-X,Y,1-Y]);line((edge>.075)&(edge<.087),.57,-.85);line((edge>.088)&(edge<.102),1.15,.13)
        for u in [.20,.80]:
            band=np.abs(X-u)<.075;v[band]*=.85;r[band]=.98;m[band]=.75
            for t in np.arange(.18,.85,.11):line(band&(np.abs(Y-t)<.010),.67,-.4)
        for u in [.13,.87]:
            for t in [.14,.86]:
                radius=np.hypot((X-u)*2,Y-t);line((radius>.019)&(radius<.028),.55,-.6)
    elif k==1:
        # Underside: dark regolith contact material, broad restrained tread relief.
        r[:]=1;m[:]=.20
        for t in [.14,.31,.49,.68,.85]:line(np.abs(Y-t)<.025,.67,-.7,1,.12)
        for u in [.18,.82]:line(np.abs(X-u)<.028,.65,-.5,1,.15)
    elif k==2:
        # Existing side walls: dark lower contact edge, metallic raised face.
        v[Y>.76]*=.64;r[Y>.76]=.98;m[Y>.76]=.5
        line(np.abs(Y-.24)<.012,.62,-.65);line(np.abs(Y-.26)<.008,1.13,.17)
        for u in [.15,.85]:line((np.abs(X-u)<.024)&(np.abs(Y-.47)<.045),.64,-.4)
    elif k==3:
        edge=np.minimum.reduce([X,1-X,Y,1-Y]);line((edge>.13)&(edge<.15),.65,-.65)
        for u in [.22,.78]:
            for t in [.22,.78]:line(np.hypot((X-u)*2,Y-t)<.026,.65,-.3)
    elif k in [4,6]:
        # Source cylinder side: longitudinal satin brush with joined end bands.
        for t in [.10,.16,.84,.90]:line(np.abs(Y-t)<.012,.61,-.62)
        v[(Y<.10)|(Y>.90)]*=.84;r[(Y<.10)|(Y>.90)]=.96
        grain+=2.4*np.sin(X*78.0)
    elif k==5:
        rad=np.sqrt((X-.5)**2+(Y-.5)**2)
        for a in [.25,.39]:line(np.abs(rad-a)<.012,.66,-.45)
    else:
        v[:]*=.84
    c=np.clip(np.array(col)[None,None,:]*v[:,:,None]+grain[:,:,None],0,255)
    rgb[y0:y0+H,x0:x0+W]=c;height[y0:y0+H,x0:x0+W]=h;rough[y0:y0+H,x0:x0+W]=r;metal[y0:y0+H,x0:x0+W]=m
im=Image.fromarray(np.uint8(rgb));im.save(out/'albedo-1024.webp',quality=85,method=6);im.resize((512,512),Image.Resampling.LANCZOS).save(out/'albedo-512.webp',quality=86,method=6)
gy,gx=np.gradient(height);normal=np.stack([-gx,gy,np.ones_like(gx)*1.6],2);normal/=np.linalg.norm(normal,axis=2,keepdims=True);Image.fromarray(np.uint8((normal*.5+.5)*255)).save(out/'normal-1024.webp',lossless=True,method=6)
Image.fromarray(np.uint8(np.stack([np.ones_like(rough),rough,metal],2)*255)).save(out/'rough-metal-1024.webp',lossless=True,method=6)
