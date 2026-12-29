"""Original, fictional cladding artwork on existing authored sweep.
U: aft to leading chord. V: root to outboard. No operational design."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import math
W,H=256,512
S=3
im=Image.new('RGB',(W*S,H*S))
px=im.load()
# Bounded directional satin on long chord-oriented machining traces.
# No blue/black palette changes. All tones are neutral multiplicative values.
for y in range(H*S):
    v=y/(H*S-1)
    # original stylized linearly brushed streaks along the chord, not repeating mechanical tiles
    filament=1.2*math.sin(y*.77)+1.1*math.sin(y*1.83+.7)+.7*math.sin(y*.13+v*6)
    for x in range(W*S):
        u=x/(W*S-1)
        g=int(max(0,min(255,235+filament+7*math.sin(math.pi*u)-6*v+3*math.cos(v*math.pi*4+u*2))))
        px[x,y]=(g,g,g)
d=ImageDraw.Draw(im)
def p(q):return [(round(x*S),round(y*S)) for x,y in q]
def line(q,c=145,w=1): d.line(p(q),fill=(c,c,c),width=max(1,int(w*S)),joint='curve')
def poly(q,c):d.polygon(p(q),fill=(c,c,c))
def rect(q,c,w=1):d.rectangle([round(n*S) for n in q],outline=(c,c,c),width=max(1,int(w*S)))
# Unique long skin strip along aft chord; represented as flush seam with thin highlight.
poly([(0,0),(24,0),(24,125),(28,250),(20,512),(0,512)],210)
line([(24,0),(24,125),(28,250),(20,512)],154,1.2)
line([(25,0),(25,125),(29,250),(21,512)],250,.7)
# Leading edge restrained polished strip, following exact chord instead of arbitrary checker.
poly([(234,0),(256,0),(256,512),(244,512),(238,385)],246)
line([(234,0),(238,385),(244,512)],166,1)
# Loft section seam locations correspond to existing z stations; avoid all uniform spacing.
for y,dx in [(71,7),(127,0),(224,10),(321,0),(417,7),(493,0)]:
    line([(25,y),(64,y),(81,y+dx),(177,y+dx),(192,y),(237,y)],150,.85)
    line([(25,y+1.6),(64,y+1.6),(81,y+dx+1.6),(177,y+dx+1.6),(192,y+1.6),(237,y+1.6)],249,.60)
# Purposeful inspection plates sized relative to true chord and span: a few,
# non-repeating and no fake labels, registration or physical hardware claims.
def plate(x0,y0,x1,y1,cut=5):
    q=[(x0+cut,y0),(x1-cut,y0),(x1,y0+cut),(x1,y1-cut),(x1-cut,y1),(x0+cut,y1),(x0,y1-cut),(x0,y0+cut)]
    poly(q,223);line(q+[q[0]],139,.9)
    line([(x0+cut,y0+1.7),(x1-cut,y0+1.7),(x1-1.5,y0+cut),(x1-1.5,y1-cut)],248,.65)
    for x,y in [(x0+5,y0+6),(x1-5,y0+6),(x0+5,y1-6),(x1-5,y1-6)]:
        d.ellipse(p([(x-1.1,y-1.1),(x+1.1,y+1.1)]),fill=(155,155,155))
        line([(x-.6,y),(x+.6,y)],235,.45)
plate(52,24,111,56,5)
plate(146,144,210,201,6)
plate(55,251,116,299,6)
plate(158,349,213,391,6)
plate(59,439,104,472,4)
# Subtle double edge streak, no added geometric piece.
line([(44,4),(44,120),(48,238),(43,402),(42,507)],224,.8)
im=im.resize((W,H),Image.Resampling.LANCZOS)
out=Path(__file__).parent.parent/'assets/station-v168/wing-cladding-v259/wing-satin.webp'
im.save(out,'WEBP',lossless=True,method=6)
