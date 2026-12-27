from PIL import Image,ImageDraw,ImageFont
import math,random,sys,os
out=sys.argv[1];im=Image.new('RGB',(1024,512),(55,62,66));d=ImageDraw.Draw(im)
F='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(n,regular=False):return ImageFont.truetype(R if regular else F,n)
def tile(i,base,edge=(37,45,49),brushed=False):
 x=(i%4)*256;y=(i//4)*256
 d.rectangle((x,y,x+255,y+255),fill=base)
 if brushed:
  # Restrained authored directional metal finish, not image noise: repeating fine tool marks and shallow tonal bands.
  for j in range(256):
   k=round(3.2*math.sin(j*.31)+1.5*math.sin(j*1.31));d.line((x,y+j,x+255,y+j),fill=tuple(max(0,min(255,c+k)) for c in base))
 return x,y
Y=(230,177,35);W=(223,228,222);B=(25,33,37);S=(146,159,166);D=(48,61,67);A=(92,115,120)
def rect(o,box,fill,outline=None,width=1,r=0):
 x,y=o;q=(x+box[0],y+box[1],x+box[2],y+box[3]);d.rounded_rectangle(q,radius=r,fill=fill,outline=outline,width=width) if r else d.rectangle(q,fill=fill,outline=outline,width=width)
def line(o,pts,color,width=1):x,y=o;d.line([(x+a,y+b) for a,b in pts],fill=color,width=width)
def lab(o,xy,txt,n=15,color=W,regular=False,anchor='la'):x,y=o;d.text((x+xy[0],y+xy[1]),txt,font=font(n,regular),fill=color,anchor=anchor)
def screws(o):
 for x,y in [(15,15),(241,15),(15,241),(241,241)]:
  rect(o,(x-4,y-4,x+4,y+4),S,B,1,r=4);line(o,[(x-2,y+1),(x+2,y-1)],B,1)
def border(o,base=(54,68,73)):
 rect(o,(7,7,249,249),None,base,3,r=4);screws(o)
def vents(o,box,n=7):
 x0,y0,x1,y1=box;rect(o,box,(27,35,39),S,2,r=4);h=(y1-y0-14)/n
 for k in range(n):
  yy=round(y0+8+k*h);rect(o,(x0+8,yy,x1-8,yy+max(2,round(h*.44))),(13,19,21));line(o,[(x0+9,yy+max(2,round(h*.44))),(x1-9,yy+max(2,round(h*.44)))],(83,98,103))
def caution(o,x,y,w=105):
 rect(o,(x,y,x+w,y+20),Y);lab(o,(x+w/2,y+10),'RESTRAINT',12,B,anchor='mm')
# 0 thermal meal bay front: exact static identity, not pretending to show actual operational values.
o=tile(0,(87,102,108),brushed=True);border(o);rect(o,(28,26,228,65),(30,39,43),S,2,r=3);lab(o,(40,34),'GALLEY 03',18);lab(o,(40,53),'MEAL MODULE',11,(181,195,197));rect(o,(33,83,223,185),(19,29,32),(125,141,145),3,r=7);rect(o,(46,96,210,172),(38,53,56),None,r=4);line(o,[(48,99),(208,99)],(83,104,108),2);lab(o,(128,136),'SECURED',21,(144,176,178),anchor='mm');caution(o,31,210,118);lab(o,(158,211),'G-02',15)
# 1 food storage cassette panel, physically printed label/vent identity.
o=tile(1,(172,183,183),brushed=True);border(o,(84,96,99));rect(o,(26,26,230,59),D);lab(o,(38,35),'SEALED MEALS',18);lab(o,(38,76),'STOWED POUCH CASSETTE',12,B);vents(o,(34,100,222,188),6);caution(o,33,210,114);lab(o,(160,211),'G-01',16,B)
# 2 hydration utility panel: clearly nonfunctional label and inspection recess, no real hardware data.
o=tile(2,(155,171,177),brushed=True);border(o,(70,86,92));rect(o,(26,26,230,61),D);lab(o,(38,35),'HYDRATION',20);rect(o,(32,79,224,178),(62,78,82),S,2,r=6);rect(o,(45,94,211,162),(35,48,51),None,r=4);lab(o,(128,127),'SEALED',20,(186,210,211),anchor='mm');lab(o,(128,187),'CAPTIVE CONTAINERS',11,B,anchor='mm');caution(o,33,210,114);lab(o,(160,211),'G-03',16,B)
# 3 two separate actual aspect-correct short drawer/cassette fascia designs.
o=tile(3,(113,126,132),brushed=True)
for y in [0,128]:
 rect(o,(5,y+5,250,y+123),None,(53,66,72),3,r=4)
 for x in [15,241]:
  for yy in [y+15,y+113]:rect(o,(x-3,yy-3,x+3,yy+3),S,B,1,r=3)
rect(o,(26,20,230,51),D,S,1,r=3);lab(o,(128,35),'SECURED DRAWER',20,W,anchor='mm');rect(o,(30,63,226,100),(69,84,90),S,1,r=3);rect(o,(30,108,226,116),Y)
rect(o,(26,146,230,179),D,S,1,r=3);lab(o,(128,162),'STOW CASSETTE',22,W,anchor='mm');rect(o,(30,185,226,230),(69,84,90),S,1,r=3);lab(o,(128,208),'LATCH TO SECURE',17,W,anchor='mm');rect(o,(30,236,226,246),Y)
# 4 tool rack back plate: source-position grid/recess marks and mounting points, deliberately restrained.
o=tile(4,(44,57,61),brushed=True);border(o,(86,101,105));forbidden=None
for x in [52,102,152,202]:
 rect(o,(x-16,33,x+16,215),(32,45,48),(75,91,94),2,r=5)
 for y in range(48,205,25):rect(o,(x-4,y-4,x+4,y+4),(23,29,31),S,1,r=3)
 lab(o,(x,230),str((x-2)//50).zfill(2),16,(169,184,181),anchor='mm')
# 5 reserve original service artwork, not applied to source cargo or any geometry.
o=tile(5,(90,113,121),brushed=True);border(o,(35,50,56));rect(o,(28,27,228,63),D);lab(o,(39,36),'FIELD EQUIPMENT',18);rect(o,(34,83,222,172),(111,137,142),(39,56,62),2,r=4);lab(o,(128,112),'SEALED',22,W,anchor='mm');lab(o,(128,145),'PROJECT STORES',12,W,anchor='mm');caution(o,34,210,118);lab(o,(164,211),'XH',18,W)
# 6 cabin side panel: broad cut-ins and honest fasteners, muted silver/grey.
o=tile(6,(178,189,192),brushed=True);border(o,(122,138,143));rect(o,(25,26,231,231),(169,181,186),(143,158,163),1,r=5);rect(o,(34,36,222,220),(176,187,190),(157,170,173),1,r=3);line(o,[(34,47),(222,47)],(203,211,211),2);line(o,[(43,213),(214,213)],(124,141,146),2)
# 7 prep board, captive work surface marking. Source tabletop coordinate mapping.
o=tile(7,(83,100,105),brushed=True);border(o,(37,54,59));rect(o,(24,25,232,231),(52,70,75),S,2,r=6);rect(o,(41,43,215,214),None,Y,2,r=4);forbidden=None
for x in [53,203]:
 for y in [56,201]:rect(o,(x-5,y-5,x+5,y+5),S,B,1,r=4)
lab(o,(128,115),'CAPTIVE',24,(193,211,210),anchor='mm');lab(o,(128,149),'WORK SURFACE',17,(193,211,210),anchor='mm')
im.save(out,optimize=True)
print(out,os.path.getsize(out))
