#!/usr/bin/env python3
"""Original X HORIZON exterior cladding artwork for two original v168 modules.
Author art in measured local metre coordinates; project into each module's
existing planar GLB UV0 islands. No supplied FBX/geometry is distributed.
Requires Python 3, Pillow, NumPy. Rebuild from published station-shell-low.glb.
"""
import argparse, json, struct, hashlib, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

parser=argparse.ArgumentParser()
parser.add_argument('glb',type=Path)
parser.add_argument('out',type=Path)
parser.add_argument('--size',type=int,default=1024)
args=parser.parse_args()
B=args.glb.read_bytes(); L=struct.unpack_from('<I',B,12)[0]; doc=json.loads(B[20:20+L]); raw=B[28+L:]
args.out.mkdir(parents=True,exist_ok=True)
SIZE=args.size
WHITE=(255,255,255); FIELD=(247,248,249); COAT=(241,244,246); COOL=(227,232,235); PANEL=(216,222,226)
EDGE=(145,154,162); SHADOW=(118,128,138); HIGHLIGHT=(255,255,255); INK=(62,73,82); YELLOW=(235,181,43)
# One clean sans font, no borrowed branding. Text is original technical art,
# decorative only, not an operational control or actual safety certification.
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
if not Path(FONT).exists(): FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
DENSITY=64

def accessor(i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.frombuffer(raw,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*k,offset=off).reshape(-1,k)

class Face:
 def __init__(self,lo,hi,y_up=False):
  self.lo=lo;self.hi=hi;self.y_up=y_up
  self.w=max(2,round((hi[0]-lo[0])*DENSITY));self.h=max(2,round((hi[1]-lo[1])*DENSITY))
  self.im=Image.new('RGB',(self.w,self.h),WHITE);self.d=ImageDraw.Draw(self.im)
 def p(self,x,y):
  xx=(x-self.lo[0])/(self.hi[0]-self.lo[0])*(self.w-1)
  yy=((self.hi[1]-y)if self.y_up else(y-self.lo[1]))/(self.hi[1]-self.lo[1])*(self.h-1)
  return (round(xx),round(yy))
 def box(self,x0,y0,x1,y1,fill,outline=None,width=.10,r=0):
  a,b=self.p(x0,y0),self.p(x1,y1);rect=(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
  if r:self.d.rounded_rectangle(rect,radius=max(1,round(r*DENSITY)),fill=fill,outline=outline,width=max(1,round(width*DENSITY)))
  else:self.d.rectangle(rect,fill=fill,outline=outline,width=max(1,round(width*DENSITY)))
 def line(self,a,b,col,width=.10):self.d.line([self.p(*a),self.p(*b)],fill=col,width=max(1,round(width*DENSITY)))
 def label(self,x,y,text,size=.35,col=INK,anchor='mm'):
  self.d.text(self.p(x,y),text,font=ImageFont.truetype(FONT,max(8,round(size*DENSITY))),fill=col,anchor=anchor)
 def plate(self,x,y,w,h,code):
  self.box(x-w/2,y-h/2,x+w/2,y+h/2,PANEL,EDGE,.08,.10)
  self.box(x-w/2+.13,y-h/2+.12,x-w/2+.30,y+h/2-.12,YELLOW)
  self.label(x+.12,y,code,min(.63,h*.67))
 def seam(self,a,b,width=.13):
  self.line(a,b,SHADOW,width)
  if abs(a[0]-b[0])<1e-6:self.line((a[0]+width*.65,a[1]),(b[0]+width*.65,b[1]),HIGHLIGHT,width*.32)
  else:self.line((a[0],a[1]+width*.65),(b[0],b[1]+width*.65),HIGHLIGHT,width*.32)
 def deck_panel(self,x0,y0,x1,y1,shade=COAT):
  self.box(x0,y0,x1,y1,shade,EDGE,.14,.14)
  self.line((x0+.22,y1-.24),(x1-.22,y1-.24),HIGHLIGHT,.09)
 def corners(self,x0,y0,x1,y1,length=.60,width=.15):
  # Four short isolated hazard brackets around existing authored hardware.
  for x,dx in ((x0,1),(x1,-1)):
   for y,dy in ((y0,1),(y1,-1)):
    self.line((x,y),(x+dx*length,y),YELLOW,width);self.line((x,y),(x,y+dy*length),YELLOW,width)

def pressure_roof(f):
 # Actual source top roof has a central opening/raised hall and six measured
 # seams x world -30,-24,-18,-2,4,10 => local -20,-14,-8,8,14,20.
 f.box(-20.95,-7.23,20.95,7.23,FIELD)
 for x0,x1,shade in [(-19.87,-14.15,COAT),(-13.85,-8.15,COOL),(8.15,13.85,COOL),(14.15,19.87,COAT)]:
  f.deck_panel(x0,-3.25,x1,3.25,shade)
 for x in [-20,-14,-8,8,14,20]:
  f.seam((x,-7.10),(x,7.10),.19)
 # Longitudinal cladding line differentiates the exposed radiator lanes.
 for z in [-3.55,3.55]:f.seam((-20.8,z),(-7.8,z),.17);f.seam((7.8,z),(20.8,z),.17)
 # Align brackets with the real authored native radiator frame centers
 # (x world -27,-22,2,7 and z ±5.8, half-extents 1.90,1.10 metres).
 for x in [-17,-12,12,17]:
  for z in [-5.8,5.8]:
   f.box(x-2.08,z-1.27,x+2.08,z+1.27,COOL,EDGE,.15,.10)
   f.corners(x-2.14,z-1.32,x+2.14,z+1.32,.55,.16)
 # Original service cladding only; the real central black logo remains a
 # separate nameplate and no fake doors/windows are identified.
 for x,code in [(-17,'P01'),(17,'P04')]:
  f.plate(x,0,4.1,1.45,code)
 for x in [-20.7,20.7]:
  f.line((x,-2.2),(x,2.2),EDGE,.18)

def hall_roof(f):
 f.box(-7.85,-7.80,7.85,7.80,FIELD)
 # The actual separate black X HORIZON nameplate occupies the roof center,
 # so leave its strip clean and avoid drawing any surrogate logo.
 for z0,z1 in [(-7.55,-2.55),(2.55,7.55)]:
  for x0,x1,c in [(-7.55,-2.65,COOL),(-2.45,2.45,COAT),(2.65,7.55,COOL)]:
   f.deck_panel(x0,z0,x1,z1,c)
  f.seam((-2.55,z0),(-2.55,z1),.18);f.seam((2.55,z0),(2.55,z1),.18)
 for x,z in [(-5.10,-5.10),(5.10,5.10)]:
  f.corners(x-1.85,z-1.80,x+1.85,z+1.80,.58,.18)
 for x,z,code in [(-5.15,-4.95,'H-01'),(5.15,4.95,'H-02')]:
  f.plate(x,z,3.5,1.35,code)

def pressure_side(f,sign):
 # Long walls: original rail and emissive strip are at y local +.35 and
 # +.65. Leave that band unpainted; native lights retain their real geometry.
 f.box(-20.98,-2.00,20.98,1.98,FIELD)
 f.box(-20.7,-1.83,20.7,-1.45,COOL)
 f.seam((-20.6,-1.37),(20.6,-1.37),.13)
 f.seam((-20.6,1.74),(20.6,1.74),.12)
 breaks=[-20,-14,-8,0,8,14,20]
 for i,(a,b) in enumerate(zip(breaks,breaks[1:])):
  if b-a<2:continue
  f.deck_panel(a+.16,-1.20,b-.16,.14,COAT if i%2 else COOL)
 for x in breaks:
  f.seam((x,-1.36),(x,.20),.15);f.seam((x,.92),(x,1.71),.13)
 for x,code in [(-17,'P-01'),(17,'P-04')]:
  f.plate(x,-.47,3.5,.90,code.replace('-',''))
 for x in [-19.2,19.2]:
  f.line((x,-1.12),(x,-.50),YELLOW,.14)

def module_end(f,hall=False,sign=1):
 ymin,ymax=f.lo[1],f.hi[1];zmin,zmax=f.lo[0],f.hi[0]
 f.box(zmin+.18,ymin+.15,zmax-.18,ymax-.15,FIELD)
 mid=(ymax+ymin)/2
 for i,(a,b) in enumerate([(zmin+.40,-3.0),(-2.80,2.80),(3.0,zmax-.40)]):
  f.deck_panel(a,ymin+.39,b,ymax-.36,COAT if i%2 else COOL)
 for z in [-2.9,2.9]:f.seam((z,ymin+.32),(z,ymax-.29),.13)
 f.plate(0,mid,3.25,min(1.05,(ymax-ymin)*.4),'HALL' if hall else 'P-MOD')
 f.line((-6.3,ymin+.48),(-5.2,ymin+.48),YELLOW,.13)
 f.line((5.2,ymin+.48),(6.3,ymin+.48),YELLOW,.13)

def hall_side(f,sign):
 f.box(-7.82,-1.12,7.82,1.12,FIELD)
 for a,b,c in [(-7.7,-2.65,COOL),(-2.45,2.45,COAT),(2.65,7.7,COOL)]:
  f.deck_panel(a,-.78,b,.82,c)
 for x in [-2.55,2.55]:f.seam((x,-.91),(x,.94),.12)
 f.line((-7.4,-.92),(7.4,-.92),EDGE,.11)
 f.plate(0,0,3.3,.92,'HALL '+('P' if sign<0 else 'S'))
 for x in [-6.95,6.95]:f.line((x,-.74),(x,.35),YELLOW,.13)

def bake_node(name,filename,hall=False):
 node=next(n for n in doc['nodes']if n['name']==name);prim=doc['meshes'][node['mesh']]['primitives'][0]
 p=accessor(prim['attributes']['POSITION']);norm=accessor(prim['attributes']['NORMAL']);uv=accessor(prim['attributes']['TEXCOORD_0']);idx=accessor(prim['indices'])
 digest=hashlib.sha256(p.tobytes()+norm.tobytes()+uv.tobytes()+idx.tobytes()).hexdigest()
 atlas=Image.new('RGB',(SIZE,SIZE),WHITE);faces=[]
 # UV v=0 is top row in glTF; the runtime uses flipY=false and CPU sourceTopUV.
 for axis,sign in [(1,1),(2,-1),(2,1),(0,-1),(0,1)]:
  m=norm[:,axis]*sign>.999
  if sum(m)<4:continue
  axes=[0,2]if axis==1 else [0,1]if axis==2 else [2,1]
  P=p[m][:,axes];U=uv[m];lo=P.min(0);hi=P.max(0);X=np.c_[P,np.ones(len(P))];fit=np.linalg.lstsq(X,U,rcond=None)[0];err=float(np.max(abs(X@fit-U)))
  assert err<1e-6,(name,axis,sign,err)
  img=Face(lo,hi,y_up=axis!=1)
  if axis==1:hall_roof(img) if hall else pressure_roof(img)
  elif axis==2:hall_side(img,sign) if hall else pressure_side(img,sign)
  else:module_end(img,hall,sign)
  # Inverse affine projection into actual original UV0 island; no UV changes.
  inv=np.linalg.inv(fit[:2]);offset=-fit[2]@inv
  scale=np.array([(img.w-1)/(hi[0]-lo[0]),(img.h-1)/(hi[1]-lo[1])])
  if img.y_up:
   sy=-scale[1]; oy=(hi[1]-offset[1])*scale[1]
  else:sy=scale[1];oy=(offset[1]-lo[1])*scale[1]
  affine=(inv[0,0]*scale[0]/SIZE,inv[1,0]*scale[0]/SIZE,(offset[0]-lo[0])*scale[0],inv[0,1]*sy/SIZE,inv[1,1]*sy/SIZE,oy)
  rendered=img.im.transform((SIZE,SIZE),Image.Transform.AFFINE,affine,Image.Resampling.BICUBIC,fillcolor=WHITE)
  a=np.ceil(U.min(0)*SIZE+1).astype(int);z=np.floor(U.max(0)*SIZE-1).astype(int);mask=Image.new('L',(SIZE,SIZE),0);ImageDraw.Draw(mask).rectangle([int(a[0]),int(a[1]),int(z[0]),int(z[1])],fill=255)
  atlas=Image.composite(rendered,atlas,mask)
  faces.append({'axis':'xyz'[axis],'sign':sign,'axes':axes,'localBounds':[lo.tolist(),hi.tolist()],'uvBounds':[U.min(0).tolist(),U.max(0).tolist()],'uvFit':fit.tolist(),'maxFitError':err})
 path=args.out/filename;atlas.save(path,optimize=True)
 return {'node':name,'file':filename,'geometryFingerprint':digest,'vertexCount':len(p),'triangles':len(idx)//3,'faces':faces,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'size':[SIZE,SIZE]}

records=[bake_node('XH_Crew_Pressure_Module','pressure-module-cladding.png'),bake_node('XH_Raised_Crew_Hall','crew-hall-cladding.png',True)]
(args.out/'manifest.json').write_text(json.dumps({'version':193,'source':'Original X HORIZON fictional cladding artwork on two independently authored station-v168 architecture nodes; source UV0 retained','units':'game metre source mesh local coordinates; no operational or structural validation','rights':'Original cladding artwork only. Supplied third-party FBX and other station geometry are not distributed here.','sourcePublishedGLBSHA256':hashlib.sha256(B).hexdigest(),'artwork':records},indent=2))
for r in records:print(r['node'],r['triangles'],r['bytes'],r['sha256'])
