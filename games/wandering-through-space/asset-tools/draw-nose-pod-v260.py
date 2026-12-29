"""Original fictional X HORIZON visual finishes, no operational design.
Nose: tapered normalized transverse U and actual x stations. Housing: mirrored
continuous angular U and actual x stations. Two padded separate 256x512 panels.
"""
from PIL import Image,ImageDraw
import math
from pathlib import Path
W,H,S=256,512,3
def background(kind):
 im=Image.new('RGB',(W*S,H*S));p=im.load()
 for y in range(H*S):
  v=y/(H*S-1)
  for x in range(W*S):
   u=x/(W*S-1)
   # longitudinal brushing, tiny controlled neutral directional frequencies.
   grain=1.4*math.sin(x*.72)+.9*math.cos(x*1.41)+.8*math.sin(x*.21+v*3)
   value=int(max(0,min(255,241+grain+5*math.sin(math.pi*u)-4*v)))
   p[x,y]=(value,value,value)
 return im
def art(im):
 d=ImageDraw.Draw(im)
 def pts(q):return [(round(x*S),round(y*S)) for x,y in q]
 def line(q,c,w=1):d.line(pts(q),fill=(c,c,c),width=max(1,round(w*S)),joint='curve')
 def poly(q,c):d.polygon(pts(q),fill=(c,c,c))
 def plate(x0,y0,x1,y1,cut,base):
  q=[(x0+cut,y0),(x1-cut,y0),(x1,y0+cut),(x1,y1-cut),(x1-cut,y1),(x0+cut,y1),(x0,y1-cut),(x0,y0+cut)]
  poly(q,base);line(q+[q[0]],145,1.2);line([(x0+cut,y0+1.7),(x1-cut,y0+1.7),(x1-1.5,y0+cut),(x1-1.5,y1-cut)],251,.8)
  for x,y in [(x0+7,y0+7),(x1-7,y0+7),(x0+7,y1-7),(x1-7,y1-7)]:
   d.ellipse(pts([(x-1.3,y-1.3),(x+1.3,y+1.3)]),fill=(148,148,148));line([(x-.6,y),(x+.6,y)],237,.5)
 return line,poly,plate
nose=background('nose');line,poly,plate=art(nose)
# Long central satin band, not a random stripe: tapered shoulders and two
# distinct removable cosmetic cladding sections terminate before the nose tip.
q=[(95,0),(161,0),(161,77),(154,116),(154,272),(145,351),(128,423),(111,351),(102,272),(102,116),(95,77)]
poly(q,221);line(q+[q[0]],160,1.35)
line([(96,4),(96,77),(103,116),(103,271),(112,351),(128,419)],248,.8)
line([(160,4),(160,77),(153,116),(153,271),(144,351)],248,.8)
# Transverse welded cosmetic panel seams follow existing x ring boundaries.
for y,cut in [(73,6),(131,9),(198,7),(264,6),(323,4),(390,4)]:
 q=[(3,y),(47,y),(62,y+cut),(96,y+cut),(103,y),(153,y),(160,y+cut),(194,y+cut),(209,y),(253,y)]
 line(q,154,1.05);line([(x,y+1.5) for x,y in q],252,.65)
# Two clearly shaped paired access plates, only before the narrow tip.
for x0,x1 in [(67,92),(164,189)]:
 plate(x0,145,x1,187,4,226)
 plate(x0-3,278,x1+3,318,4,228)
plate(111,39,145,65,4,238)
# Subtle edge bands corresponding to outer shoulders; no old plate overlap at tip.
poly([(0,0),(31,0),(32,140),(35,268),(28,410),(15,512),(0,512)],221)
poly([(256,0),(225,0),(224,140),(221,268),(228,410),(241,512),(256,512)],221)
line([(31,0),(32,140),(35,268),(28,410),(15,512)],169,1.1)
line([(225,0),(224,140),(221,268),(228,410),(241,512)],169,1.1)
pod=background('pod');line,poly,plate=art(pod)
# Actual x loft rings are the axial breakpoints; broad mid-shell bears a
# single flush long panel section, narrow front/rear cuffs remain distinct.
poly([(0,0),(256,0),(256,26),(0,26)],232)
poly([(0,360),(256,360),(256,382),(0,382)],225)
poly([(0,468),(256,468),(256,493),(0,493)],214)
for y in [26,84,269,363,428,489]:
 line([(0,y),(256,y)],149,1.1);line([(0,y+1.7),(256,y+1.7)],251,.7)
# Angular seam lanes follow the very same native 24-sided loft. Trim lines
# terminate at the existing axial ring, not floating over the cuff.
for a,b in [(18,43),(112,133),(211,236)]:
 poly([(a,87),(b,87),(b,265),(a,265)],228)
 line([(a,87),(a,265)],162,1);line([(b,87),(b,265)],251,.9)
# Distinct stencilless recessed-looking maintenance covers; symmetrical upper
# and lower artwork from continuous angular fold. No fake text/manufacturer.
plate(51,108,100,164,5,224)
plate(146,182,201,247,6,227)
plate(56,288,103,342,4,231)
plate(146,287,197,337,4,229)
# Fine narrow axial brushed strips, no invented hardware holes.
for x in [9,246]:
 line([(x,84),(x,265)],163,1.1);line([(x+1.4,84),(x+1.4,265)],251,.65)
out=Image.new('RGB',(512,512),(241,241,241))
for i,im in enumerate([nose,pod]):
 # Runtime UV subregion is padded by 2 pixels each side. Stretch the
 # authentic artwork into exactly that inset and replicate margins.
 tile=im.resize((252,508),Image.Resampling.LANCZOS);x=256*i+2;out.paste(tile,(x,2))
 out.paste(tile.crop((0,0,1,508)).resize((2,508)),(x-2,2));out.paste(tile.crop((251,0,252,508)).resize((2,508)),(x+252,2))
 out.paste(out.crop((x-2,2,x+254,3)).resize((256,2)),(x-2,0));out.paste(out.crop((x-2,509,x+254,510)).resize((256,2)),(x-2,510))
dest=Path(__file__).parent.parent/'assets/station-v168/nose-pod-finish-v260/nose-pod-satin.webp'
out.save(dest,'WEBP',lossless=True,method=6)
