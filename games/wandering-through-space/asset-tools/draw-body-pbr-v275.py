"""Original fictional Astra material charts, matched to actual authored body.
No spacecraft engineering, physical measurements, source texture or procedural
replacement geometry. Height/normal values are illustrative artistic finishes.
"""
import numpy as np
import math
from PIL import Image,ImageDraw
from pathlib import Path
W,H=1024,256
band_heights=[224,128,192,160,320]
out=Path(__file__).parent.parent/'assets/station-v168/body-pbr-v275'
out.mkdir(exist_ok=True)
# Four non-repeating chart regions, each physically aligned to actual source
# authored visual loft or aperture coordinates. 4-pixel replicated padding.
stations=[-35.1,-33.6,-26,-25.35,-17.15,-14,-8,0,7.4,12,16.1]
arc=[0,2.05,6.800042105,7.951606259,8.655452833,9.384424712,10.390108559,11.669605803,13.137073614,15.46834375,16.991187195,27.791187195]
fair_stations=[-33.55,-33.2,-31,-29,-24,-21,-19.8,-18.8,-17,-14.5,-10,-6,-3.28,-1.25,.2,1.6,3,7,10.8,13.2,16]
ranges=[(-35.5,19.3,-.7,7.4),(-35.5,19.3,-7.2,7.2),(-12,12,-.7,11.6),(10.3,19.3,-.4,7.4),(-33.55,16,0,arc[-1])]
rng=np.random.default_rng(275)
# Longitudinal satin line structure, not random panel tiling. Very low-amplitude
# blue-noise grain only represents fictional microscopic machining finish.
def render_chart(k):
    H=band_heights[k]
    xmin,xmax,ymin,ymax=ranges[k]; xs=np.linspace(xmin,xmax,W,dtype=np.float32); ys=np.linspace(ymin,ymax,H,dtype=np.float32); X,Y=np.meshgrid(xs,ys)
    dx=(xmax-xmin)/(W-1);dy=(ymax-ymin)/(H-1)
    al=np.full((H,W),247.,np.float32); rough=np.full((H,W),.31,np.float32); metal=np.full((H,W),.80,np.float32); height=np.zeros((H,W),np.float32)
    # Distinct authored panel alloy zones, subtly varied, not checkerboard.
    # Directional brush follows x on longitudinal skin, transverse z on rear.
    brush=(1.1*np.sin(Y/dy*.61+.2)+.7*np.sin(Y/dy*1.71+.6)+.5*np.sin(Y/dy*.24+X*.04)+rng.normal(0,.30,(H,W))).astype(np.float32)
    al+=brush; rough+=.006*brush; height+=brush*.00004
    def region(x0,x1,y0,y1,luminance=0,r=.0,m=.0):
        mask=(X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1);al[mask]+=luminance;rough[mask]+=r;metal[mask]+=m
    def seam_x(x,y0=ymin,y1=ymax,width=.075):
        line(np.abs(X-x), (Y>=y0)&(Y<=y1), width, X-x, .006)
    def seam_y(y,x0=xmin,x1=xmax,width=.07):
        line(np.abs(Y-y), (X>=x0)&(X<=x1), width, Y-y, .006)
    def line(dist,mask,width,signed,depth):
        # Rounded finished edges and recessed joints, independently varying
        # albedo/roughness/metal/height instead of baked ambient shadow.
        core=np.exp(-((dist/max(width,.018))**2)*2.2)*mask
        rim=np.exp(-(((signed-width*1.35)/max(width*.40,.010))**2)*1.7)*mask
        al[:]-=66*core;al[:]+=9*rim;rough[:]+=.22*core;rough[:]-=.080*rim;metal[:]-=.19*core;height[:]-=depth*core
    def fitted_skin(x0,x1,y0,y1,cut=.20,l=-9,r=.045):
        # A broad seam-bounded cladding field following the exact source
        # panel span, clipped corner transitions, and distinct satin finish.
        # Signed diagonal cut corners avoid identical tiled rectangles.
        if x1-x0<cut*4 or y1-y0<cut*4:return
        inner=(X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1)&(X+Y>=x0+y0+cut)&(X+Y<=x1+y1-cut)&(X-Y<=x1-y0-cut)&(Y-X<=y1-x0-cut)
        al[inner]+=l;rough[inner]+=r;metal[inner]-=.02
        d=np.minimum.reduce([X-x0,x1-X,Y-y0,y1-Y,(X+Y-x0-y0-cut)/math.sqrt(2),(x1+y1-cut-X-Y)/math.sqrt(2),(x1-y0-cut-X+Y)/math.sqrt(2),(y1-x0-cut-Y+X)/math.sqrt(2)])
        band=np.exp(-((d/.062)**2)*2.1)*(d>=-.1);edge=np.exp(-(((d-.10)/.046)**2)*1.8)*(d>=0)
        al[:]-=44*band;al[:]+=8*edge;rough[:]+=.15*band;rough[:]-=.05*edge;height[:]-=.007*band
    if k==0:
        # Real authored source breaks plus side/keel height changes.
        for i,(a,b) in enumerate(zip(stations,stations[1:])):
            region(a,b,.15,3.42,[-5,-17,-4,-12,0,-9,-4,-14,-7,0][i], [.0,.09,-.035,.065,0,.055,-.025,.085,0,-.035][i])
            region(a,b,3.42,7.3,[-2,-10,0,-4,-14,0,-10,-4,-11,0][i],.02)
            if b-a>2.9:
                fitted_skin(a+.22,b-.22,.48,3.03,.18,-5 if i%2 else -12,.06 if i%2 else -.018)
                if i in [1,3,5,7,8]:fitted_skin(a+.25,b-.25,3.82,6.40,.18,-7,.04)
        for x in stations[1:-1]:
            seam_x(x,.15,3.42,.07);seam_x(x,3.58,7.28,.047)
        for y in [.15,3.42,6.75]:seam_y(y,width=.15 if y==3.42 else .09)
        region(xmin,xmax,-.7,.15,-18,.13,-.03);region(xmin,xmax,3.26,3.57,-17,.12,-.05)
        # Existing garage glazing bounds map only onto the real surrounding skin.
        for y in [1.06,2.24]:seam_y(y,-35.2,-25.35,.055)
        for x in [-33.6,-28.2,-25.35]:seam_x(x,-.38,1.06,.045);seam_x(x,2.24,3.52,.045)
        # Fine separate horizontal skin strip, visually continuous with exact keel.
        seam_y(.62,-25.35,12,.033)
    elif k==1:
        # Roof/underside cladding charts follow exact body-ring X breaks.
        for i,(a,b) in enumerate(zip(stations,stations[1:])):
            region(a,b,-3.6,3.6,-[1,5,0,3,6,1,4,0,3,2][i],.015)
        for x in stations[1:-1]:seam_x(x,width=.10)
        for y in [-5.9,-3.6,3.6,5.9]:seam_y(y,width=.058)
        region(xmin,xmax,-7.2,-5.9,-14,.085);region(xmin,xmax,5.9,7.2,-14,.085)
    elif k==2:
        # Rear apertures are the exact existing authored visual bay edges.
        # This is artwork only on existing jambs/brows, never filling a hole.
        for a,b in [(-12,-8),(-8,-6.08),(-6.08,5.955),(5.955,6.14),(6.14,11.22),(11.22,12)]:region(a,b,-.7,11.6,-4 if b-a<2 else -1,.025)
        for x in [-8,-6.08,5.955,6.14,11.22]:seam_x(x,width=.085)
        for y in [-.055,4.17,7.24,8.77,9.90,11.12]:seam_y(y,width=.095)
        region(-12,12,8.77,9.18,-10,-.055);region(6.14,11.22,4.17,4.45,-13,.04)
        fitted_skin(-7.6,-.26,9.18,10.9,.22,-8,.035);fitted_skin(.26,7.5,9.18,10.9,.22,-12,.055)
        # Upper shoulder panel junction on actual extents.
        seam_x(-4,8.82,11.6,.045);seam_x(0,8.82,11.6,.045);seam_x(4,8.82,11.6,.045)
    elif k==3:
        for i,(a,b) in enumerate(zip([10.4,12.2,14.2,15.8,17.2],[12.2,14.2,15.8,17.2,19.2])):
            region(a,b,.0,7.4,-[4,16,0,11,5][i],[.025,.09,-.02,.06,.02][i])
            if i<3:fitted_skin(a+.12,b-.12,.42,[5.7,5.0,3.15][i],.16,-7,.05)
        for x,y in [(12.2,7.0),(14.2,6.25),(15.8,4.1),(17.2,1.65)]:seam_x(x,-.2,y,.032)
        # Tapering curved shoulder junction follows source loft top datum.
        top=np.interp(X,[10.4,12.2,14.2,15.8,17.2,19.2],[7.3,7,6.25,4.1,1.65,.68])
        d=Y-(top-.35);line(np.abs(d),X>=10.4,.075,d,.006)
        seam_y(.15,width=.028)
    else:
        # Actual 21-station upper decorative fairing. The arc positions are
        # the same folded reference cross-section used by runtime UVs.
        # Panel widths vary with the authored shell, not an arbitrary repeat.
        for j,(a,b) in enumerate(zip(fair_stations,fair_stations[1:])):
            # Broad continuous curved satin material fields, long seams only
            # across actual source support/loft transitions.
            satin=[-10,-20,-4,-15,-5,-12,-2,-14,-6,-17,-5,-13,-4,-15,-5,-9,-2,-12,-6,-15][j]
            region(a,b,arc[3],arc[9],satin,.02+(j%4)*.018)
            region(a,b,arc[9],arc[10],-16,.10,-.04)
            region(a,b,arc[10],arc[11],-8,.07)
            if b-a>=2.2:
                fitted_skin(a+.17,b-.17,arc[4]+.12,arc[7]-.10,.15,-6 if j%2 else -11,.06 if j%2 else -.025)
                fitted_skin(a+.22,b-.22,arc[7]+.15,arc[9]-.18,.17,-10 if j%2 else -5,.055)
            if j and b-a>1.0:seam_x(a,arc[2],arc[10],.09)
        for y in [arc[3],arc[5],arc[7],arc[9],arc[10]]:seam_y(y,width=.10 if y==arc[7] else .075)
        # Source broad shoulder bevel alloy strip; no added painted labels.
        region(-33.55,16,arc[5]-.10,arc[5]+.12,-16,.10,-.03)
        region(-33.55,16,arc[9]-.18,arc[9]+.10,-12,.075,-.02)
        for a,b in [(-29,-21),(-17,-10),(-10,-3.28),(3,10.8)]:
            seam_y((arc[7]+arc[8])*.5,a,b,.045)
    al=np.clip(al,0,255);rough=np.clip(rough,.20,.60);metal=np.clip(metal,.58,.88)
    # Tangent-space map on the actual atlas axes. V increases toward the
    # original top-row UV coordinate in the runtime, with flipY=false.
    gy,gx=np.gradient(height,dy,dx);nx=-gx;ny=-gy;nz=np.ones_like(nx);l=np.sqrt(nx*nx+ny*ny+nz*nz)
    normal=np.stack([nx/l,ny/l,nz/l],-1)*.5+.5
    # Neutral satin albedo; existing material's exact color multiplies it.
    albedo=np.repeat(np.rint(al).astype(np.uint8)[...,None],3,axis=2)
    rm=np.stack([np.full_like(rough,1),rough,metal],-1)
    return albedo,np.rint(normal*255).astype(np.uint8),np.rint(rm*255).astype(np.uint8)
def pad(chart,height):
    # Map each authored chart into its padded 1024x256 atlas region.
    im=Image.fromarray(chart).resize((1016,height-8),Image.Resampling.LANCZOS)
    a=np.array(im);return np.pad(a,((4,4),(4,4),(0,0)),mode='edge')
parts=[render_chart(k) for k in range(5)]
for i,name in enumerate(['albedo','normal','rough-metal']):
    im=Image.fromarray(np.concatenate([pad(p[i],band_heights[k]) for k,p in enumerate(parts)],axis=0))
    im.save(out/(name+'-1024.webp'),'WEBP',lossless=True,method=6)
    if i==0:im.resize((512,512),Image.Resampling.LANCZOS).save(out/'albedo-512.webp','WEBP',lossless=True,method=6)
