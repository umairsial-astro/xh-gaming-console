from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import random,math
folder=Path(__file__).parent
W,H=1024,512
X0,X1=13.,28.;Z0,Z1=-27.,-19.
def px(x,z):return (round((x-X0)/(X1-X0)*(W-1)),round((z-Z0)/(Z1-Z0)*(H-1)))
img=Image.new('RGB',(W,H),(255,255,255));d=ImageDraw.Draw(img)
# Original small weathered access-bay identification finish over exactly one verified exposed panel.
# Faint cool silver inset, not a structural alteration: distinct subtle surface finish.
poly=[(15.6,-24.65),(23.2,-24.65),(24.2,-24.05),(23.5,-22.35),(22.5,-21.8),(15.6,-21.8)]
d.polygon([px(*q) for q in poly],fill=(232,236,239))
# Fine restrained longitudinal polish only inside the authored inset.
mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon([px(*q)for q in poly],fill=255)
br=Image.new('RGB',(W,H),(232,236,239));b=ImageDraw.Draw(br);rng=random.Random(202)
for z in range(px(16,-24.65)[1]+1,px(16,-21.8)[1]-1,3):
 delta=rng.choice([-3,-2,0,0,1,2,3]);b.line((px(15,-24)[0],z,px(24.5,-24)[0],z),fill=(232+delta,236+delta,239+delta))
img.paste(br,(0,0),mask);d=ImageDraw.Draw(img)
d.line([px(*q) for q in poly+[poly[0]]],fill=(100,110,119),width=2,joint='curve')
# Existing outer panel appears accessible from a broad upper platform; stenciling not an actual hatch.
for z in [-24.45,-21.99]:
 for x in [15.80,17.72,19.64,21.56,23.10]:
  a,b=px(x,z);d.ellipse((a-3,b-3,a+3,b+3),fill=(113,122,129));d.line((a-1,b,a+1,b),fill=(224,228,230),width=1)
# Safety registration and unique identification, not repeating geometry.
d.polygon([px(16.15,-24.22),px(16.55,-24.22),px(16.55,-22.28),px(16.15,-22.28)],fill=(204,172,53))
d.line([px(16.66,-24.22),px(16.66,-22.28)],fill=(84,91,96),width=2)
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
d.text(px(16.9,-24.03),'XH  /  02',font=ImageFont.truetype(bold,31),fill=(38,45,51))
d.text(px(16.9,-23.4),'OUTER HULL',font=ImageFont.truetype(bold,22),fill=(55,64,70))
d.text(px(16.9,-22.91),'SURFACE INSPECTION',font=ImageFont.truetype(sans,14),fill=(74,81,89))
d.line([px(20.95,-23.85),px(23.45,-23.85)],fill=(85,94,100),width=2)
d.line([px(21.05,-23.45),px(23.1,-23.45)],fill=(131,141,147),width=1)
for i in range(4):
 x=21.10+i*.46
 d.rectangle([px(x,-23.23),px(x+.25,-22.80)],outline=(85,94,100),width=1)
d.line([px(21.05,-22.55),px(23.1,-22.55)],fill=(191,156,47),width=3)
img.save(folder/'outer-hull-02.png',optimize=True)
print((folder/'outer-hull-02.png').stat().st_size)
