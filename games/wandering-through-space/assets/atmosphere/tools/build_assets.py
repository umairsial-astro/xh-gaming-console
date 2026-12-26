#!/usr/bin/env python3
"""Rebuild original numerical game textures. No downloaded imagery is used.

The sky evaluator is a small authored approximation, not an atmospheric transport
solver. The phase LUT contains mathematical phase functions, not measured radiance.
"""
from pathlib import Path
import json, math, hashlib, shutil
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[1]
SEED = 26122026
ASSETS = []
FAMILIES = {
 'earth': {'zenith':[.095,.27,.59], 'horizon':[.64,.78,.90], 'twilight':[.78,.30,.12], 'source':['earth_scattering','earth_clouds'], 'opacity':.14},
 'mars': {'zenith':[.37,.24,.18], 'horizon':[.74,.51,.35], 'twilight':[.32,.22,.18], 'source':['mars_sunset','mars_clouds'], 'opacity':.28},
 'venus': {'zenith':[.55,.43,.26], 'horizon':[.72,.61,.40], 'twilight':[.14,.10,.06], 'source':['venus_atmosphere'], 'opacity':1.0},
 'titan': {'zenith':[.46,.28,.10], 'horizon':[.70,.47,.18], 'twilight':[.16,.08,.025], 'source':['titan_atmosphere'], 'opacity':1.0},
 'jupiter': {'zenith':[.39,.38,.34], 'horizon':[.73,.66,.53], 'twilight':[.30,.17,.10], 'source':['jupiter_atmosphere'], 'opacity':.55},
 'saturn': {'zenith':[.49,.47,.37], 'horizon':[.78,.72,.52], 'twilight':[.34,.23,.12], 'source':['saturn_atmosphere'], 'opacity':.56},
 'uranus': {'zenith':[.28,.47,.49], 'horizon':[.61,.75,.73], 'twilight':[.10,.20,.21], 'source':['uranus_atmosphere'], 'opacity':.5},
 'neptune': {'zenith':[.26,.43,.50], 'horizon':[.58,.72,.75], 'twilight':[.09,.18,.23], 'source':['neptune_atmosphere'], 'opacity':.48}
}

def save(path, data, kind, sources, *, space='srgb', projection=None, tier=None, origin='original-analytic', note='', **extra):
    p=ROOT/path; p.parent.mkdir(parents=True,exist_ok=True)
    im=Image.fromarray(np.uint8(np.clip(data,0,1)*255+.5))
    if p.suffix=='.webp': im.save(p,format='WEBP',lossless=True,method=6)
    else: im.save(p,optimize=True)
    raw=p.read_bytes()
    rec={'id':path.rsplit('.',1)[0].replace('/','.'),'path':path,'kind':kind,
         'width':im.width,'height':im.height,'channels':len(im.getbands()),
         'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),
         'gpu_rgba8_bytes':im.width*im.height*4,'color_space':space,
         'origin':origin,'science_source_ids':sources,
         'measured_inputs':[], 'representation_limitations':note,
         'license':'No additional public redistribution license granted by this pack; original commissioned assets for X HORIZON.',
         'attribution':'Original ASTRA asset construction for X HORIZON, 2026-12-26.'}
    if projection:rec['projection']=projection
    if tier:rec['tier']=tier
    rec.update(extra);ASSETS.append(rec);return path

def periodic_edges(a, pole=False):
    a=np.copy(a)
    seam=(a[:,0]+a[:,-1])*.5;a[:,0]=seam;a[:,-1]=seam
    if pole:
        a[0]=a[0].mean(axis=0);a[-1]=a[-1].mean(axis=0)
    return a

def grid(w,h):
    longitude=np.linspace(-np.pi,np.pi,w,dtype=np.float32)[None,:]
    elevation=np.linspace(np.pi/2,-np.pi/2,h,dtype=np.float32)[:,None]
    return longitude,elevation

def sky(family, observer, phase,w,h):
    lon,el=grid(w,h);s=np.maximum(0,np.sin(el));horizon=np.exp(-s*4)
    f=FAMILIES[family];z=np.array(f['zenith'],dtype=np.float32);hor=np.array(f['horizon'],dtype=np.float32)
    rgb=np.broadcast_to(z+(hor-z)*horizon[...,None],(h,w,3)).copy()
    # These are display RGB palettes, deliberately not a radiometric solver.
    cosang=np.cos(el)*np.cos(lon)*np.cos(.52)+np.sin(el)*np.sin(.52)
    glow=np.exp((cosang-1)*11)[...,None]
    rgb+=glow*np.array([.035,.03,.015],dtype=np.float32)
    if phase=='twilight':
        rgb=z[None,None,:]*.025+np.array(f['twilight'])[None,None,:]*np.exp(-s[...,None]*4)
        rgb=np.broadcast_to(rgb,(h,w,3)).copy()
        near_sun=np.exp((np.cos(el)*np.cos(lon)-1)*35)[...,None]
        if family=='mars':
            # Localized blue near a setting Sun, not a uniform blue sunset.
            rgb+=near_sun*np.array([.075,.21,.32])
        elif family not in ('venus','titan'):
            rgb+=near_sun*np.array([.18,.065,.012])
    if observer=='high':
        # Conceptual thinning toward space; no altitude calibration implied.
        rgb*= (.045+.68*np.exp(-s*3.2))[...,None]
    rgb[el[:,0]<0,:,:]=0
    return periodic_edges(np.clip(rgb,0,1),pole=True)

def density(n,seed,style):
    rng=np.random.default_rng(seed);a=np.zeros((n,n),np.float32)
    for sigma,amp in ((n/12,1),(n/32,.45),(n/90,.19),(n/220,.065)):
        x=gaussian_filter(rng.normal(size=(n,n)).astype(np.float32),sigma,mode='wrap')
        x=x/max(float(x.std()),1e-8);a+=x*amp
    a=(a-a.min())/(a.max()-a.min())
    yy,xx=np.mgrid[0:n,0:n]/n
    if style=='cirrus':a=(a*.7+.3*np.sin(2*np.pi*(xx*3+yy*8)))**2
    if style=='bands':a=a*.36+.4+.23*np.sin(yy*2*np.pi*7+.6*np.sin(xx*2*np.pi*3))
    if style=='deck':a=.57+a*.43
    if style=='cumulus':a=np.clip((a-.38)*2.0,0,1)**1.25
    if style=='thin':a=np.clip((a-.48)*2,0,1)*.32
    a=np.clip(a,0,1);a=periodic_edges(a)
    edge=(a[0]+a[-1])*.5;a[0]=edge;a[-1]=edge
    return a

def make_layers():
    styles=[('earth-low-cumulus','cumulus',['earth_clouds']),('earth-high-cirrus','cirrus',['earth_clouds']),
      ('mars-thin-ice','thin',['mars_clouds']),('venus-opaque-deck','deck',['venus_atmosphere']),
      ('titan-methane-cloud','cumulus',['titan_atmosphere']),('giant-banded-cloud','bands',['jupiter_atmosphere','saturn_atmosphere','uranus_atmosphere','neptune_atmosphere'])]
    for i,(name,style,sources) in enumerate(styles):
        for n,tier in ((512,'mobile'),(1024,'desktop')):
            a=density(n,SEED+i,style)
            rgba=np.dstack([np.ones_like(a)]*3+[a])
            save(f'layers/{name}-{tier}.webp',rgba,'cloud-density',sources,space='linear-alpha',tier=tier,
                 note='Synthetic periodic noise opacity; fictional formation, no measured cloud map. RGB is white; tint at runtime.',
                 wrap_s='repeat',wrap_t='repeat',premultiplied_alpha=False)

def make_particles():
    n=128;y,x=np.mgrid[-1:1:complex(n),-1:1:complex(n)];r=np.sqrt(x*x+y*y)
    specs=[('dust-soft',np.exp(-r*r*6)*np.clip(1-r,0,1),['mars_sunset']),
       ('ballistic-grain',np.clip(1-r*3.4,0,1)**2,['moon_exosphere','mercury_exosphere']),
       ('storm-wisp',np.exp(-(x*x*2+y*y*27))*np.clip(1-r,0,1),['mars_sunset']),
       ('ice-grain',np.exp(-((abs(x)+abs(y))*5)**2),['mars_clouds','earth_clouds'])]
    for name,a,sources in specs:
        a[[0,-1]]=0;a[:,[0,-1]]=0
        save(f'particles/{name}-density.webp',np.dstack([np.ones_like(a)]*3+[a]),'particle-density',sources,space='linear-alpha',
            note='Original mathematical kernel; particle size and opacity are artistic; not a measured grain micrograph.',premultiplied_alpha=False)

def make_phase_lut():
    mu=np.linspace(-1,1,256);g=.76
    ray=3/(16*np.pi)*(1+mu*mu)
    hg=(1-g*g)/(4*np.pi*(1+g*g-2*g*mu)**1.5)
    a=np.zeros((2,256,3));a[0]=np.repeat((ray/ray.max())[:,None],3,axis=1);a[1]=np.repeat((hg/hg.max())[:,None],3,axis=1)
    save('luts/scattering-phase.png',a,'phase-function-lut',['rendering_scattering'],space='linear',
        note='Normalized analytic Rayleigh and Henyey-Greenstein phase functions only. Not measured sky radiance, multiple scattering, or a Bruneton implementation.',
        x_axis={'quantity':'cos_scattering_angle','min':-1,'max':1},rows=[{'y':0,'formula':'3/(16*pi)*(1+mu^2)','decode_multiplier':float(ray.max())},{'y':1,'formula':'(1-g^2)/(4*pi*(1+g^2-2*g*mu)^1.5)','g':g,'decode_multiplier':float(hg.max())}])

def make_stars():
    rng=np.random.default_rng(SEED);count=1800
    longitudes=rng.uniform(-np.pi,np.pi,count);elevations=np.arcsin(rng.uniform(-.985,.985,count));magnitudes=rng.uniform(.06,.58,count)**2
    for w,h,tier in ((1024,512,'mobile'),(2048,1024,'desktop')):
        a=np.zeros((h,w,3),np.float32)
        for lon,el,mag in zip(longitudes,elevations,magnitudes):
            xx=(lon+np.pi)/(2*np.pi)*(w-1);yy=(np.pi/2-el)/np.pi*(h-1)
            for dy in range(-2,3):
                iy=int(round(yy))+dy
                if not 1<=iy<h-1:continue
                for dx in range(-2,3):
                    ix=(int(round(xx))+dx)%(w-1)
                    v=math.exp(-((ix-xx)**2+(iy-yy)**2)/.7)*mag*2
                    a[iy,ix]+=v
        a=periodic_edges(np.clip(a,0,1),pole=True)
        save(f'panoramas/synthetic-stars-{tier}.webp',a,'star-panorama',['star_exposure'],projection='equirectangular-2-to-1',tier=tier,
             note='Synthetic random stars; no real constellations, catalog positions, celestial coordinates or navigation accuracy. Exposure-controlled.',wrap_s='repeat',wrap_t='clamp',seed=SEED)

def make_lighting(world,family):
    angle=np.linspace(-90,90,256);day=np.clip((angle+6)/18,0,1);day=day*day*(3-2*day)
    sun=np.clip(np.sin(np.radians(angle)),0,1)
    a=np.zeros((4,256,4))
    if family=='airless':
        a[0,:,:3]=0;a[0,:,3]=0
        a[1,:,:3]=1;a[1,:,3]=sun
        a[2,:,:]=0;a[3,:,0]=1;a[3,:,3]=1
    else:
        f=FAMILIES[family]
        a[0,:,:3]=np.array(f['zenith']);a[0,:,3]=day*.65
        a[1,:,:3]=1;a[1,:,3]=sun*(.2 if family in ('venus','titan') else 1)
        a[2,:,:3]=np.array(f['horizon']);a[2,:,3]=f['opacity']
        a[3,:,0]=(1-day)*(0 if family in ('venus','titan') else .65);a[3,:,3]=1
    save(f'luts/{world}-day-night.png',a,'lighting-ramp', [] if family=='airless' else FAMILIES[family]['source'],space='linear',
         note='Authored artistic ramp sampled at solar elevation; no measured illumination or calibrated photometry. Read linear bytes; RGB palette values are authored.',
         x_axis={'quantity':'solar_elevation_degrees','min':-90,'max':90},rows=[{'y':0,'rgb':'ambient_tint','a':'ambient_gain'},{'y':1,'rgb':'direct_light_tint','a':'direct_light_gain'},{'y':2,'rgb':'haze_tint','a':'haze_gain'},{'y':3,'r':'low_observer_star_gate','g':'unused','b':'unused','a':'1'}])

def profiles():
    basic=[('mercury','Mercury','airless','mercury_exosphere'),('venus','Venus','venus','venus_atmosphere'),('earth','Earth','earth','earth_scattering'),('moon','Moon','airless','moon_exosphere'),('mars','Mars','mars','mars_sunset'),('jupiter','Jupiter','jupiter','jupiter_atmosphere'),('saturn','Saturn','saturn','saturn_atmosphere'),('uranus','Uranus','uranus','uranus_atmosphere'),('neptune','Neptune','neptune','neptune_atmosphere'),('titan','Titan','titan','titan_atmosphere')]
    ps=[]
    for id,name,family,ref in basic:
        airless=family=='airless';giant=id in ('jupiter','saturn','uranus','neptune');opaque=id in ('venus','titan')
        clouds=[]
        if id=='earth':clouds=[{'map':'earth-low-cumulus','type':'water-droplet','relative_height':.25,'opacity':.62,'scroll':[.002,.0006]},{'map':'earth-high-cirrus','type':'ice','relative_height':.80,'opacity':.23,'scroll':[.0007,.0002]}]
        if id=='mars':clouds=[{'map':'mars-thin-ice','type':'water-or-CO2-ice-illustration','relative_height':.85,'opacity':.22,'scroll':[.0005,.0001]}]
        if id=='venus':clouds=[{'map':'venus-opaque-deck','type':'sulfuric-acid-clouds','relative_height':.50,'opacity':1,'scroll':[.001,.0002]}]
        if id=='titan':clouds=[{'map':'titan-methane-cloud','type':'methane-clouds','relative_height':.70,'opacity':.32,'scroll':[.0004,.0001]}]
        if giant:clouds=[{'map':'giant-banded-cloud','type':'conceptual-atmospheric-clouds','relative_height':.45,'opacity':.57,'scroll':[.0014,.0001]},{'map':'earth-high-cirrus','type':'generic-upper-ice-cloud-shape','relative_height':.82,'opacity':.18,'scroll':[-.0004,.0001]}]
        p={'id':id,'label':name,'family':family,'viewpoint':'cloud-top-atmosphere-only' if giant else 'surface-or-above-haze-concept',
           'walkable_ground':not giant,'ordinary_atmosphere':not airless,'horizon_scattering_enabled':not airless,
           'weather_wind_enabled':not airless,'surface_stars_occluded':opaque,'cloud_layers':clouds,
           'particles':{'atmospheric_dust':id in ('earth','mars','titan'),'ballistic_contact_dust':airless,'storm_wisps':not airless,'ice_grains':id in ('earth','mars','jupiter','saturn','uranus','neptune')},
           'panoramas':{},'lighting_ramp':f'luts/{id}-day-night.png','science_source_ids':[ref],
           'measured_inputs':[],'artistic_parameters':['RGB palette','cloud formation/coverage/relative height/speed','optical thickness','solar glow width','exposure','observer altitude transitions'],
           'limitations':'No measured radiance, real-time weather, true-color calibration or absolute altitude. Relative height is an artistic layer ordering only.',
           'star_rules':{'catalog':'synthetic','exposure_required':True,'low_observer_allowed':not opaque,'high_observer_allowed':True,'daylight_default_gain':0}}
        for observer in ('low','high'):
            p['panoramas'][observer]={}
            for phase in ('day','twilight'):
                p['panoramas'][observer][phase]={tier:f'panoramas/{family}-{observer}-{phase}-{tier}.webp' if not airless else f'panoramas/airless-{tier}.webp' for tier in ('mobile','desktop')}
        if giant:p['limitations']+=' No land, landing or regolith surface. The low view is within a conceptual cloud-top region; high is above it.'
        if opaque:p['limitations']+=' Low viewpoint has opaque haze/clouds; no visible stars or crisp solar disc. High viewpoint explicitly means above the obscuring haze/deck.'
        if airless:p['limitations']+=' Exosphere is too tenuous for ordinary sky scattering or weather; dust must follow ballistic contact motion with no wind.'
        if id=='saturn':p['limitations']+=' Rings are omitted because observer geometry was not specified.'
        if id=='neptune':p['limitations']+=' Storms are fictional and undated; no permanent/current Great Dark Spot is implied. Palette is muted and uncalibrated.'
        ps.append(p);make_lighting(id,family)
    return ps

def register_art():
    # Authored imagegen image retained separately; this step only catalogs its
    # already converted WebP copies. The analytical build does not recreate art.
    for tier in ('mobile','desktop'):
        p=ROOT/f'particles/dust-puff-art-{tier}.webp'
        if not p.exists():continue
        im=Image.open(p);raw=p.read_bytes()
        ASSETS.append({'id':f'particles.dust-puff-art-{tier}','path':str(p.relative_to(ROOT)),
          'kind':'particle-art','width':im.width,'height':im.height,'channels':len(im.getbands()),
          'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'gpu_rgba8_bytes':im.width*im.height*4,
          'color_space':'srgb','origin':'original-imagegen','tier':tier,'science_source_ids':['mars_sunset'],
          'measured_inputs':[],'premultiplied_alpha':False,
          'representation_limitations':'Original fictional diffuse dust puff illustration, not a measured density field. Runtime tint/alpha must be conservative; use only atmospheric dust contexts or carefully bounded ballistic contact plumes.',
          'license':'No additional public redistribution license granted by this pack; original commissioned assets for X HORIZON.',
          'attribution':'Original imagegen artwork commissioned for X HORIZON, 2026-12-26.',
          'modifications':'Resized from original transparent 1280 x 1280 PNG to browser WebP using ffmpeg. No external image sources.',
          'generation_brief':'Original diffuse white neutral dust puff, transparent background, soft irregular turbulent wisps with clear padding; no text, objects, horizon, shadows or directional lighting.'})

def main():
    ROOT.mkdir(exist_ok=True,parents=True)
    for w,h,tier in ((1024,512,'mobile'),(2048,1024,'desktop')):
        save(f'panoramas/airless-{tier}.webp',np.zeros((h,w,3),np.float32),'sky-panorama',['moon_exosphere','mercury_exosphere'],tier=tier,projection='equirectangular-2-to-1',note='Black visible sky. Sun, terrain and exposure-dependent stars are separate layers.',wrap_s='repeat',wrap_t='clamp')
        for family,f in FAMILIES.items():
            for observer in ('low','high'):
                for phase in ('day','twilight'):
                    save(f'panoramas/{family}-{observer}-{phase}-{tier}.webp',sky(family,observer,phase,w,h),'sky-panorama',f['source'],tier=tier,projection='equirectangular-2-to-1',note='Original analytical authored approximation. Upper sky hemisphere only; lower hemisphere black sentinel for scene occlusion. Not mission imagery or measured radiance.',wrap_s='repeat',wrap_t='clamp',observer_context=observer,solar_phase=phase)
    make_stars();make_layers();make_particles();make_phase_lut();ps=profiles();register_art()
    (ROOT/'presets.json').write_text(json.dumps({'schema_version':'1.0','worlds':ps},indent=2)+'\n')
    meta={'schema_version':'1.0','name':'ASTRA Planetary Atmosphere Pack','version':'1.0.0','created_on':'2026-12-26','owner':'X HORIZON',
      'description':'Original scientifically referenced, artistically parameterized browser assets. References constrain phenomena; texture pixels are not measured data.',
      'projection':{'type':'equirectangular-2-to-1','longitude':'u=0/1 is -180/+180 degrees; u=0.5 is forward solar meridian','latitude':'v=0 zenith +90; v=0.5 horizon; v=1 nadir -90','sky_lower_hemisphere':'black sentinel; mask below geometric horizon','stars':'full-sphere; synthetic and non-astrometric'},
      'tiers':{'mobile':{'panorama_dimensions':[1024,512],'cloud_dimensions':[512,512],'max_cloud_layers':1,'particle_limit':96,'suggested_active_rgba8_bytes':12582912},'desktop':{'panorama_dimensions':[2048,1024],'cloud_dimensions':[1024,1024],'max_cloud_layers':2,'particle_limit':384,'suggested_active_rgba8_bytes':50331648}},
      'runtime':{'source':'atmosphere.mjs','shader':'shaders/atmosphere.glsl','preview':'index.html','autoplay':False,'no_external_dependencies':True,'load_only_selected_world':True},
      'rights':'Original assets created for X HORIZON. No NASA/ESA imagery incorporated. Bibliographic references confer no agency endorsement. This pack does not grant a new public redistribution license.',
      'assets':ASSETS,'total_asset_bytes':sum(a['bytes'] for a in ASSETS),'asset_count':len(ASSETS)}
    (ROOT/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
    (ROOT/'PROVENANCE.json').write_text(json.dumps({'schema_version':'1.0','date':'2026-12-26','default_origin':'original-analytic','third_party_imagery':False,'measured_pixel_data':False,'authors':'Original mathematical texture and rendering implementation commissioned for X HORIZON. AI-assisted authoring.','source_registry':'SOURCES.json','assets':[{'asset_id':a['id'],'path':a['path'],'origin':a['origin'],'science_source_ids':a['science_source_ids'],'measured_inputs':a['measured_inputs'],'representation_limitations':a['representation_limitations'],'license':a['license'],'attribution':a['attribution'],**{k:a[k] for k in ('modifications','generation_brief') if k in a}} for a in ASSETS]},indent=2)+'\n')
    print(json.dumps({'assets':len(ASSETS),'bytes':meta['total_asset_bytes'],'worlds':len(ps)}))

if __name__=='__main__':main()
