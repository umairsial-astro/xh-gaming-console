"""Original Surveyor cockpit texture authoring. No downloaded imagery or telemetry.

Run with Python + Pillow + NumPy. Deterministic seamless technical PBR textures;
instrument graphics are authored demonstration data, not flight instruments.
"""
from pathlib import Path
import json, math, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'textures'
OUT.mkdir(exist_ok=True)
FONT_DIR = Path(__file__).resolve().parent / 'fonts'
SANS = FONT_DIR / 'DejaVuSans.ttf'
MONO = FONT_DIR / 'DejaVuSansMono.ttf'

def font(n=24, mono=False):
    return ImageFont.truetype(str(MONO if mono else SANS), n)

def save(a, name):
    a = np.clip(a, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(OUT / name, optimize=True)

def periodic(seed, n=512, octaves=24):
    r = np.random.default_rng(seed)
    t = np.linspace(0, 1, n)
    x,y = np.meshgrid(t,t)
    z = np.zeros((n,n))
    for _ in range(octaves):
        kx,ky = r.integers(1,42,size=2)
        z += np.cos(2*np.pi*(kx*x+ky*y)+r.uniform(0,2*np.pi))/np.sqrt(kx*kx+ky*ky)
    z /= max(np.max(np.abs(z)), 1e-8)
    return x,y,z

sets = {}
for k, base, rough, metallic, strength, seed in [
    ('shell_white',(194,199,198),.52,.04,.12,181),
    ('panel_dark',(40,47,51),.58,.58,.18,182),
    ('metal',(128,140,146),.31,.94,.28,183),
    ('rubber',(28,33,36),.87,.0,.28,184),
    ('fabric',(55,63,69),.94,.0,.50,185),
]:
    x,y,z = periodic(seed)
    if k=='metal':
        grain = .5*np.sin(2*np.pi*y*116)+.2*np.sin(2*np.pi*y*73+1.7)+.3*z
        height = grain*.15
        variation = grain*3.5
    elif k=='fabric':
        warp = np.cos(2*np.pi*x*64); weft=np.cos(2*np.pi*y*64)
        weave = np.sin(2*np.pi*(x-y)*32)
        height = .24*warp+.24*weft+.14*weave
        variation = 4.0*(warp+weft)+3*weave+z*1.5
    elif k=='rubber':
        height = z*.45 + .12*np.sin(2*np.pi*x*93)*np.sin(2*np.pi*y*93)
        variation=z*2.5
    else:
        height = z*.20
        variation = z*(2.8 if k=='panel_dark' else 2.2)
    color=np.zeros((512,512,3))
    for c in range(3): color[:,:,c]=base[c]+variation
    orm=np.zeros((512,512,3)); orm[:,:,0]=255
    orm[:,:,1]=np.clip(rough+.045*z,0,1)*255
    orm[:,:,2]=metallic*255
    dy,dx=np.gradient(height)
    normal=np.stack([-dx*strength*9,-dy*strength*9,np.ones_like(dx)],axis=-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    normal=(normal*.5+.5)*255
    # Identical boundary texels guarantee exact decoded PNG seam equality.
    for a in [color,orm,normal]: a[-1,:,:]=a[0,:,:]; a[:,-1,:]=a[:,0,:]
    for a,suffix in [(color,'basecolor'),(orm,'orm'),(normal,'normal')]: save(a,f'{k}_{suffix}.png')
    sets[k]={'basecolor':f'{k}_basecolor.png','orm':f'{k}_orm.png','normal':f'{k}_normal.png','resolution':[512,512],
      'tile_metres':.25,'roughness_mean':rough,'metallic':metallic,'normal_convention':'OpenGL tangent +Y',
      'orm_channels':{'r':'ambient occlusion = 1 (no baked geometry AO)','g':'roughness','b':'metallic'},
      'origin':'original deterministic periodic mathematical surface; not a material scan','seed':seed}

BG=(8,14,18); INK=(222,233,235); DIM=(103,127,137); FAINT=(31,49,58)
CYAN=(126,207,225); AMBER=(232,179,101)

def txt(d,xy,s,size=24,color=INK,mono=False,anchor=None):
    d.text(xy,s,font=font(size,mono),fill=color,anchor=anchor)

def line(d,xy,color=FAINT,w=2): d.line(xy,fill=color,width=w)

def panel(title, number):
    im=Image.new('RGB',(1024,640),BG);d=ImageDraw.Draw(im)
    d.rounded_rectangle((12,12,1011,627),radius=14,outline=(57,75,84),width=2)
    txt(d,(38,32),'SURVEYOR',24,INK);txt(d,(38,62),title,15,DIM,True)
    txt(d,(760,35),f'{number:02d} / DEMO',21,AMBER,True)
    line(d,[(34,99),(990,99)],DIM,2)
    txt(d,(38,595),'SIMULATED DATA  /  NO LIVE INPUT',16,DIM,True)
    txt(d,(984,594),'X HORIZON',15,INK,False,'ra')
    return im,d

def stat(d,x,y,label,value,unit='',col=CYAN):
    txt(d,(x,y),label,17,DIM,True);txt(d,(x,y+23),value,36,col,True)
    if unit: txt(d,(x,y+68),unit,15,DIM,True)

tiles=[]
im,d=panel('ATTITUDE / INERTIAL REFERENCE',1)
cx,cy,r=500,335,207
d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(12,27,35),outline=DIM,width=3)
d.pieslice((cx-r+4,cy-r+4,cx+r-4,cy+r-4),0,180,fill=(27,30,31))
line(d,[(cx-r+6,cy),(cx+r-6,cy)],CYAN,3)
for a in [-60,-45,-30,-15,0,15,30,45,60]:
    ang=math.radians(a-90);p=(cx+(r+6)*math.cos(ang),cy+(r+6)*math.sin(ang));q=(cx+(r+19)*math.cos(ang),cy+(r+19)*math.sin(ang));line(d,[p,q],INK,3)
for i in [-3,-2,-1,1,2,3]:
    yy=cy+i*44;wid=88 if i%2==0 else 57
    line(d,[(cx-wid,yy),(cx-18,yy)],DIM,2);line(d,[(cx+18,yy),(cx+wid,yy)],DIM,2)
    txt(d,(cx+wid+10,yy),str(abs(i)*10),16,DIM,True,'lm')
line(d,[(cx-100,cy+4),(cx-28,cy+4),(cx-14,cy+17),(cx,cy+4),(cx+14,cy+17),(cx+28,cy+4),(cx+100,cy+4)],AMBER,5)
stat(d,52,135,'ROLL','+00.0','DEGREES');stat(d,52,285,'PITCH','+00.0','DEGREES');stat(d,52,435,'REF','LOCAL','FRAME')
stat(d,785,135,'HEADING','027.4','DEGREES');stat(d,785,285,'RATE','0.00','DEG / S');stat(d,785,435,'MODE','HOLD','DEMO STATE')
tiles.append(('attitude',im))

im,d=panel('NAVIGATION / RELATIVE TRAJECTORY',2)
cx,cy=330,340
for r in [66,132,198]:d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=FAINT,width=2)
for a in range(0,360,30):
    ang=math.radians(a);line(d,[(cx,cy),(cx+202*math.cos(ang),cy+202*math.sin(ang))],FAINT,1)
pts=[(124,469),(194,433),(251,399),(330,340),(398,280),(455,216),(481,165)]
line(d,pts,CYAN,3)
for p in pts:d.ellipse((p[0]-4,p[1]-4,p[0]+4,p[1]+4),fill=CYAN)
d.polygon([(cx,cy-19),(cx-12,cy+15),(cx,cy+8),(cx+12,cy+15)],fill=INK)
txt(d,(330,120),'REFERENCE VECTOR',16,DIM,True,'mm')
txt(d,(330,552),'LOCAL FRAME / NOT A REAL EPHEMERIS',13,DIM,True,'mm')
line(d,[(600,126),(600,563)],FAINT,2)
stat(d,648,138,'RELATIVE RANGE','12.40','KM');stat(d,648,282,'CLOSING RATE','0.00','M / S')
txt(d,(648,432),'ROUTE  /  SURVEY ARC',19,INK,True)
for i,s in enumerate(['A  INITIAL FIX','B  COAST SEGMENT','C  HOLD POINT']):txt(d,(652,472+i*30),s,18,DIM,True)
tiles.append(('navigation',im))

im,d=panel('POWER / THERMAL MANAGEMENT',3)
for i,(name,val) in enumerate([('BUS A',.82),('BUS B',.76),('STORAGE',.64),('AUXILIARY',.36)]):
    y=144+i*86;txt(d,(45,y),name,20,INK,True)
    d.rectangle((219,y,581,y+23),fill=FAINT);d.rectangle((219,y,219+362*val,y+23),fill=CYAN if i<3 else AMBER)
    txt(d,(600,y),f'{val*100:02.0f} %',20,INK,True)
line(d,[(712,130),(712,552)],FAINT,2)
stat(d,750,140,'BUS VOLTAGE','28.0','V');stat(d,750,285,'THERMAL LOOP','294.2','K')
txt(d,(46,504),'LOAD PROFILE / DEMONSTRATION',16,DIM,True)
points=[]
for x in range(50,677,4):points.append((x,554-18*math.sin(x/54)-9*math.sin(x/17)))
line(d,points,CYAN,2);txt(d,(750,455),'FLOW  NOMINAL',18,INK,True);txt(d,(750,486),'PUMP  STANDBY',18,DIM,True)
tiles.append(('power_thermal',im))

im,d=panel('ENVIRONMENT / CABIN CONDITION',4)
for x,y,lab,val,u in [(47,137,'PRESSURE','101.3','kPa'),(304,137,'TEMPERATURE','294.2','K'),(560,137,'O2 FRACTION','20.9','%'),(810,137,'HUMIDITY','42','% RH')]:stat(d,x,y,lab,val,u)
line(d,[(38,259),(987,259)],FAINT,2)
d.rounded_rectangle((69,311,394,517),radius=42,outline=DIM,width=3)
d.rounded_rectangle((198,350,266,451),radius=13,outline=CYAN,width=3)
for i in range(4):
    y=339+46*i;line(d,[(99,y),(159,y)],CYAN,3);d.polygon([(151,y-5),(159,y),(151,y+5)],fill=CYAN)
txt(d,(229,548),'AIR CIRCULATION',17,DIM,True,'mm')
for i,(lab,status) in enumerate([('PRIMARY LOOP','READY'),('CO2 SCRUBBER','READY'),('CABIN SEAL','CLOSED'),('SUIT SERVICE','ISOLATED')]):
    y=317+61*i;txt(d,(478,y),lab,20,INK,True);txt(d,(930,y),status,20,CYAN,True,'ra');line(d,[(476,y+36),(948,y+36)],FAINT,1)
tiles.append(('environment',im))

im,d=panel('COMMUNICATIONS / CHANNEL MONITOR',5)
txt(d,(46,133),'CHANNEL 01   /   INTERNAL',24,INK,True)
txt(d,(46,176),'LINK SIMULATION — NO TRANSMITTER',18,AMBER,True)
for i in range(7):line(d,[(47,250+i*18),(975,250+i*18)],FAINT,1)
wave=[]
for x in range(48,975,2):
    env=.3+.7*math.sin(x/179)**2;wave.append((x,306+35*env*math.sin(x/6.2)+9*math.sin(x/2.9)))
line(d,wave,CYAN,2)
for i,(t,s) in enumerate([('00:00.00','DEMO CHANNEL INITIALIZED'),('00:02.20','CABIN INTERCOM AVAILABLE'),('00:04.10','EXTERNAL LINK NOT CONNECTED')]):
    y=411+i*48;txt(d,(50,y),t,18,DIM,True);txt(d,(205,y),s,20,INK,True)
tiles.append(('communications',im))

im,d=panel('VEHICLE / SYSTEM OVERVIEW',6)
cx=294
outline=[(cx,135),(cx+72,221),(cx+77,414),(cx+137,477),(cx+127,511),(cx+52,486),(cx,533),(cx-52,486),(cx-127,511),(cx-137,477),(cx-77,414),(cx-72,221),(cx,135)]
line(d,outline,DIM,3)
for y in [255,339,425]:d.rounded_rectangle((cx-47,y-19,cx+47,y+19),radius=5,outline=CYAN,width=2)
line(d,[(cx,177),(cx,511)],FAINT,2)
for i,(label,value) in enumerate([('FLIGHT COMPUTE','READY'),('ACTUATORS','ISOLATED'),('NAVIGATION','DEMO'),('CABIN LIGHTS','ON'),('PROPULSION','SAFE')]):
    y=142+i*75;d.ellipse((541,y+5,553,y+17),fill=CYAN if i!=2 else AMBER)
    txt(d,(573,y),label,21,INK,True);txt(d,(960,y),value,20,CYAN if i!=2 else AMBER,True,'ra')
    line(d,[(572,y+41),(962,y+41)],FAINT,1)
txt(d,(75,550),'ORIGINAL SCHEMATIC / NOT TO SCALE',13,DIM,True)
tiles.append(('systems',im))

atlas=Image.new('RGB',(2048,2048),BG);display_meta={}
for i,(name,tile) in enumerate(tiles):
    x=(i%2)*1024;y=(i//2)*640;atlas.paste(tile,(x,y))
    display_meta[name]={'rect_px':[x,y,1024,640],'uv_min':[x/2048,1-(y+640)/2048],'uv_max':[(x+1024)/2048,1-y/2048],
      'aspect':1.6,'data_status':'original fictional static demonstration; not live telemetry'}
atlas.save(OUT/'display_atlas.png',optimize=True)

labels=[
 'SURVEYOR','FLIGHT DECK','ATTITUDE','NAVIGATION','POWER / THERMAL','ENVIRONMENT','COMMUNICATIONS','SYSTEMS',
 'MAIN BUS','AUX BUS','CABIN LIGHTS','PANEL DIM','INTERCOM','MASTER SAFE','AVIONICS','AIR CIRC',
 'PITCH / ROLL','TRANSLATION','THROTTLE','TRIM','SEAT RELEASE','HARNESS','BRAKE','PARK',
 'OFF','ON','AUTO','SAFE','ARM','OPEN','CLOSE','HOLD',
 'EMERGENCY','MANUAL','RESET','TEST','DISPLAY','BRIGHT','VENT','ISOLATE',
 'X HORIZON','01  PILOT','02  SERVICE','NO STEP','CAUTION','ACCESS','LOCK','UNLOCK',
 'CAMERA','FWD','AFT','PORT','STARBOARD','DEMO ONLY','NO LIVE INPUT','CONTROLS',
 'BUS A','BUS B','COOLANT','CABIN','STATUS','MODE','ENGAGE','DISENGAGE']
labim=Image.new('RGBA',(2048,1024),(0,0,0,0));d=ImageDraw.Draw(labim);label_meta={}
for i,s in enumerate(labels):
    x=(i%8)*256;y=(i//8)*128
    size=21 if len(s)<14 else 17
    txt(d,(x+128,y+64),s,size,INK,True,'mm')
    if s in ['MASTER SAFE','EMERGENCY','NO STEP','CAUTION']:
        d.rounded_rectangle((x+12,y+32,x+244,y+96),radius=4,outline=AMBER,width=2)
    label_meta[s]={'rect_px':[x,y,256,128],'uv_min':[x/2048,1-(y+128)/1024],'uv_max':[(x+256)/2048,1-y/1024],'aspect':2}
labim.save(OUT/'labels_atlas.png',optimize=True)

meta={'version':1,'author':'Original asset authoring for X HORIZON / Astra','textures':sets,
 'display_atlas':{'file':'display_atlas.png','size':[2048,2048],'color_space':'sRGB','regions':display_meta},
 'label_atlas':{'file':'labels_atlas.png','size':[2048,1024],'color_space':'sRGB, alpha coverage','regions':label_meta},
 'uv_convention':'glTF/Blender bottom-left. Pixel rectangles use top-left origin. Apply uv_min/uv_max to quad corners.',
 'credits':{'image_sources':'All PBR images and instrument/decal artwork are original; no stock, NASA/ESA or third-party imagery used.',
  'fonts':'DejaVu Sans and DejaVu Sans Mono. Typeface software bundled under its original license; raster atlas graphics are authored for this pack.',
  'telemetry':'All numerical display values, plots, navigation marks and instrument arrangements are illustrative and fictional.'}}
(ROOT/'atlas.json').write_text(json.dumps(meta,indent=2)+'\n')
report={}
for p in sorted(OUT.glob('*.png')):
    b=p.read_bytes();im=Image.open(p);a=np.asarray(im)
    report[p.name]={'size_bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'dimensions':list(im.size),'mode':im.mode}
    if p.name not in ['display_atlas.png','labels_atlas.png']:
        report[p.name]['seam_equal_horizontal']=bool(np.array_equal(a[:,0],a[:,-1]))
        report[p.name]['seam_equal_vertical']=bool(np.array_equal(a[0],a[-1]))
(ROOT/'reports').mkdir(exist_ok=True)
(ROOT/'reports/texture_validation.json').write_text(json.dumps({'files':report,'total_texture_bytes':sum(r['size_bytes'] for r in report.values()),'checks':'Decoded PNG dimensions, exact repeat seams and SHA256.'},indent=2)+'\n')
print('Authored',len(report),'textures;',sum(r['size_bytes'] for r in report.values()),'bytes')
