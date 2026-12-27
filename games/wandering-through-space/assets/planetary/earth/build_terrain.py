"""Build an original, representative Earth coastal biome in Blender.

No geolocation or surveyed elevation is asserted. Geometry is in meters, Blender
Z-up and glTF Y-up. Run with --disable-autoexec. The only dependencies are Blender
and the NumPy bundled with it. All vegetation/rocks are original procedural meshes.
"""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parent)
parser.add_argument('--preview', type=Path)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
RNG = random.Random(271226)
SPAN = 320.0
HALF = SPAN / 2

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0

def clamp(x, a=0., b=1.):
    return max(a, min(b, x))

def smooth(a, b, x):
    t = clamp((x-a)/(b-a))
    return t*t*(3-2*t)

def linear(x):
    return x / 12.92 if x <= .04045 else ((x+.055)/1.055)**2.4

def color(hexcode):
    h = hexcode.lstrip('#')
    return tuple(linear(int(h[k:k+2], 16)/255) for k in (0,2,4))

def blend(a,b,t):
    return tuple(a[k]*(1-t)+b[k]*t for k in range(3))

def coast(north):
    # Two rocky promontories surround a protected sandy cove.
    return 26 + 35 * math.sin(north / 76.)**2 + 7*math.sin(north/23.)

def creek_y(east):
    return -31 + 9*math.sin((east+45)/27.)

def raw_height(east,north):
    d = coast(north) - east
    if d < 0:
        return -.15 - .055*(-d)
    beach = .11*d
    inland = smooth(13,65,d)
    bumps = (3.4*math.sin(east*.034 + .6*math.cos(north*.035)) * math.cos(north*.022)
             + 1.6*math.sin(east*.104+north*.054)
             + .48*math.sin(east*.23-north*.17))
    rise = 7 + .065*max(0,d-24) + bumps
    hills = 9*math.exp(-((east+112)/45)**2-((north-72)/56)**2) + 6*math.exp(-((east+107)/44)**2-((north+105)/46)**2)
    cliff = (16*math.exp(-((north-97)/35)**2) + 12*math.exp(-((north+111)/37)**2)) * smooth(2,19,d) * (1-smooth(45,85,d))
    result = beach*(1-inland) + (rise+hills)*inland + cliff
    # A shallow freshwater channel crosses the cove and descends to the sea.
    if -86 < east < 42:
        channel = math.exp(-((north-creek_y(east))/4.9)**2) * smooth(-86,-68,east)
        channel_target = max(.07, (coast(north)-east)*.032)
        result = result*(1-channel) + min(result,channel_target)*channel
    # A broad, natural clearing gives the survey entrance a gentle walking grade.
    clear = math.exp(-((east+5)/18)**2-(north/19)**2) * .72
    result = result*(1-clear) + 3.5*clear
    return max(.015,result)

def terrain_color(east,north,h):
    sand=color('#b7aa8b'); wet=color('#777665'); meadow=color('#586343'); soil=color('#6f6550'); rock=color('#7d8079')
    d=coast(north)-east
    soil_mix = clamp(.36 + .18*math.sin(east*.12+north*.08) + .13*math.cos(north*.19))
    land = blend(meadow,soil,soil_mix)
    c=blend(sand,land,smooth(10,35,d))
    c=blend(wet,c,smooth(0,5,d))
    slope=math.hypot(raw_height(east+1,north)-raw_height(east-1,north),raw_height(east,north+1)-raw_height(east,north-1))/2
    c=blend(c,rock,clamp((slope-.37)*1.7))
    noise=(math.sin(east*1.31+north*.79)*math.cos(north*1.71-east*.33)*.07 + math.sin(east*.38+north*.17)*.04)
    return tuple(clamp(v*(1+noise),0,1) for v in c)+(1,)

def grain_image(name, normal=False):
    n=256
    rr=np.random.default_rng(271227)
    xs=np.arange(n,dtype=np.float32)
    gridx,gridy=np.meshgrid(xs,xs)
    field=np.zeros((n,n),dtype=np.float32)
    for freq,amp in [(4,.25),(8,.18),(16,.18),(32,.17),(64,.13),(128,.09)]:
        noise=rr.random((freq,freq),dtype=np.float32)
        x=gridx/n*freq;y=gridy/n*freq
        ix=np.floor(x).astype(int);iy=np.floor(y).astype(int)
        fx=x-ix;fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
        a=noise[iy%freq,ix%freq];b=noise[iy%freq,(ix+1)%freq]
        c=noise[(iy+1)%freq,ix%freq];d=noise[(iy+1)%freq,(ix+1)%freq]
        field+=((a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy)*amp
    rgba=np.ones((n,n,4),dtype=np.float32)
    if normal:
        dx=(np.roll(field,-1,axis=1)-np.roll(field,1,axis=1))*3.1
        dy=(np.roll(field,-1,axis=0)-np.roll(field,1,axis=0))*3.1
        norm=np.sqrt(dx*dx+dy*dy+1)
        rgba[:,:,0]=(-dx/norm+1)/2;rgba[:,:,1]=(-dy/norm+1)/2;rgba[:,:,2]=(1/norm+1)/2
    else:
        detail=np.clip(.88+.20*field+.018*(rr.random((n,n))-.5),0,1)
        rgba[:,:,:3]=detail[:,:,None]
    img=bpy.data.images.new(name,width=n,height=n,alpha=True)
    img.colorspace_settings.name='Non-Color' if normal else 'sRGB'
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw=str(args.output/(name+'.png'));img.file_format='PNG';img.save();img.pack()
    return img

grain=grain_image('coastal-ground-grain')
normal=grain_image('coastal-ground-normal',True)

def material(name, rgb='#ffffff', roughness=.85, vertex=False, detail=False, alpha=1., metallic=0.):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*color(rgb),alpha)
    bsdf.inputs['Metallic'].default_value=metallic
    bsdf.inputs['Roughness'].default_value=roughness
    bsdf.inputs['Alpha'].default_value=alpha
    if vertex:
        v=nodes.new('ShaderNodeVertexColor');v.layer_name='COLOR_0'
        if detail:
            tex=nodes.new('ShaderNodeTexImage');tex.image=grain
            mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
            links.new(v.outputs['Color'],mix.inputs[1]);links.new(tex.outputs['Color'],mix.inputs[2]);links.new(mix.outputs[0],bsdf.inputs['Base Color'])
        else:links.new(v.outputs['Color'],bsdf.inputs['Base Color'])
    if detail:
        tex=nodes.new('ShaderNodeTexImage');tex.image=normal
        nm=nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.55
        links.new(tex.outputs['Color'],nm.inputs['Color']);links.new(nm.outputs['Normal'],bsdf.inputs['Normal'])
    if alpha<1:
        mat.surface_render_method='DITHERED'
    mat.use_backface_culling=not name.startswith('Vegetation')
    return mat

landmat=material('Earth_Coastal_Soil_Rock_Sand',roughness=.94,vertex=True,detail=True)
rockmat=material('Earth_Weathered_Silicate',roughness=.9,vertex=True,detail=True)
woodmat=material('Earth_Weathered_Wood',roughness=.91,vertex=True)
leafmat=material('Vegetation_Temperate_Needles',roughness=.91,vertex=True)
grassmat=material('Vegetation_Coastal_Grasses_Ferns',roughness=.96,vertex=True)
watermat=material('Earth_Sea_Water',rgb='#327578',roughness=.19,alpha=.83)
foammat=material('Earth_Shore_Foam',rgb='#d1ddd5',roughness=.76,alpha=.27)
bedmat=material('Earth_Shallow_Seabed',rgb='#686b51',roughness=.99)

# A repeatable, original normal map gives the water wind ripples without extra
# wave geometry or a fake emissive shine.
coords=np.arange(256,dtype=np.float32)/256
wx,wy=np.meshgrid(coords,coords)
wh=.021*np.sin(math.tau*(6*wx+.13*np.sin(math.tau*wy*2)))+.008*np.sin(math.tau*(16*wx+5*wy))
dx=(np.roll(wh,-1,axis=1)-np.roll(wh,1,axis=1))*(256/12)
dy=(np.roll(wh,-1,axis=0)-np.roll(wh,1,axis=0))*(256/12)
norm=np.sqrt(dx*dx+dy*dy+1);rgba=np.ones((256,256,4),dtype=np.float32)
rgba[:,:,0]=(-dx/norm+1)/2;rgba[:,:,1]=(-dy/norm+1)/2;rgba[:,:,2]=(1/norm+1)/2
waveimg=bpy.data.images.new('coastal-water-normal',width=256,height=256,alpha=True)
waveimg.colorspace_settings.name='Non-Color';waveimg.pixels.foreach_set(rgba.ravel())
waveimg.filepath_raw=str(args.output/'coastal-water-normal.png');waveimg.file_format='PNG';waveimg.save();waveimg.pack()
tex=watermat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=waveimg
nm=watermat.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.65
watermat.node_tree.links.new(tex.outputs['Color'],nm.inputs['Color'])
watermat.node_tree.links.new(nm.outputs['Normal'],watermat.node_tree.nodes.get('Principled BSDF').inputs['Normal'])

root=bpy.data.objects.new('Earth_Coastal_Biome',None);scene.collection.objects.link(root)
root['units']='meters';root['representation']='original regional reconstruction, not measured geography'
root['biome']='temperate rocky coastal forest edge and sheltered sand cove'
root['geolocation']='none';root['seed']=271226

def make_mesh(name,verts,faces,mat,colors=None,uvs=None,collision=True,smooth_shading=True):
    mesh=bpy.data.meshes.new(name+'_Mesh');mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);ob.parent=root
    mesh.materials.append(mat)
    for poly in mesh.polygons:poly.use_smooth=smooth_shading
    if colors is not None:
        attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
        for loop in mesh.loops:attr.data[loop.index].color=colors[loop.vertex_index]
    if uvs is not None:
        uv=mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
    ob['collision']=collision
    return ob

nx,ny=105,97
verts=[];cols=[];uvs=[];faces=[]
for j in range(ny):
    north=-HALF+j*SPAN/(ny-1)
    for i in range(nx):
        east=-HALF+i*(coast(north)+HALF)/(nx-1)
        h=raw_height(east,north)
        verts.append((east,north,h));cols.append(terrain_color(east,north,h));uvs.append((east/3.,north/3.))
for j in range(ny-1):
    for i in range(nx-1):
        a=j*nx+i;b=a+1;c=a+nx;d=c+1
        faces.extend([(a,b,d),(a,d,c)])
ground=make_mesh('Terrain_Ground',verts,faces,landmat,cols,uvs)
ground['ground']=True;ground['walkable']=True;ground['source']='original procedural reconstruction'
ground['waterExcluded']=True

# Ocean and seafloor are decorative only: there are no walking triangles offshore.
def ocean_mesh(name,bed=False):
    verts=[];faces=[];uvs=[];n_x=13;n_y=49
    for j in range(n_y):
        north=-HALF+j*SPAN/(n_y-1);shore=coast(north)
        for i in range(n_x):
            east=shore-.15+(HALF-shore+.15)*i/(n_x-1)
            if bed:h=-.3-.065*max(0,east-shore)
            else:h=.04+.10*math.sin(east*.33+north*.11)+.035*math.sin(east*1.2-north*.73)
            verts.append((east,north,h));uvs.append((east/6,north/6))
    for j in range(n_y-1):
        for i in range(n_x-1):
            a=j*n_x+i;faces.append((a,a+1,a+n_x+1,a+n_x))
    ob=make_mesh(name,verts,faces,bedmat if bed else watermat,uvs=uvs,collision=False)
    ob['water']=not bed
    return ob
water=ocean_mesh('Water_Surface');ocean_mesh('Seabed_Decorative',True)
water['meanLevelM']=0.;water['waveAmplitudeM']=.13;water['wavePeriodSeconds']=5.7
water['surfaceVelocityMps']=.25;water['animation']='optional runtime wind-driven displacement; static low amplitude shape included'

stream_verts=[];stream_faces=[]
for j in range(49):
    x=-78+j*(112/48);cy=creek_y(x)
    if x>coast(cy)+.2:break
    width=.43+.25*math.sin(j*.37)**2
    for dy in [-width,width]:
        y=cy+dy;stream_verts.append((x,y,raw_height(x,y)+.035))
    if j:stream_faces.append((2*j-2,2*j,2*j+1,2*j-1))
stream=make_mesh('Water_Stream',stream_verts,stream_faces,watermat,uvs=[(p[0]/6,p[1]/6) for p in stream_verts],collision=False)
stream['water']=True;stream['kind']='shallow freshwater creek';stream['maximumDepthM']=.16

# Short broken foam patches follow the cove instead of forming a glowing contour.
v=[];f=[]
for k in range(55):
    y=-155+k*5.7+RNG.uniform(-1,1);length=RNG.uniform(1.4,3.6);width=RNG.uniform(.25,.9)
    if RNG.random()<.25:continue
    a=len(v)
    for step in range(6):
        t=step/5;yn=y+(t-.5)*length*2;w=width*(math.sin(math.pi*t)**.7)*(.75+.25*math.sin(t*11+k))
        center=coast(yn)+.27+.13*math.sin(yn*2.3)
        v.extend([(center,yn,.16),(center+w,yn,.16)])
        if step:f.append((a+step*2-2,a+step*2,a+step*2+1,a+step*2-1))
make_mesh('Shore_Foam',v,f,foammat,collision=False)

class Builder:
    def __init__(self):self.v=[];self.f=[];self.c=[];self.uv=[]
    def vertex(self,p,c,uv=(0,0)):
        self.v.append(tuple(p));self.c.append(tuple(c)+(1,) if len(c)==3 else tuple(c));self.uv.append(uv);return len(self.v)-1
    def triangle(self,a,b,c):self.f.append((a,b,c))
    def quad(self,a,b,c,d):self.f.append((a,b,c,d))
    def cone_between(self,a,b,ra,rb,c,segments=5):
        a=Vector(a);b=Vector(b);axis=(b-a).normalized();side=axis.cross(Vector((0,0,1)))
        if side.length<.01:side=axis.cross(Vector((0,1,0)))
        side.normalize();up=axis.cross(side).normalized();rings=[]
        for t,p,r in [(0,a,ra),(1,b,rb)]:
            ring=[]
            for i in range(segments):
                theta=math.tau*i/segments;point=p+r*(math.cos(theta)*side+math.sin(theta)*up)
                shade=1+.09*math.sin(theta*3+t)
                ring.append(self.vertex(point,[x*shade for x in c],(i/segments,t*(b-a).length)))
            rings.append(ring)
        for i in range(segments):self.quad(rings[0][i],rings[0][(i+1)%segments],rings[1][(i+1)%segments],rings[1][i])
        self.f.append(tuple(reversed(rings[0])));self.f.append(tuple(rings[1]))
    def needle_pad(self,a,b,width,height,c):
        a=Vector(a);b=Vector(b);axis=(b-a).normalized();side=Vector((-axis.y,axis.x,0))
        if side.length<.01:side=Vector((1,0,0))
        side.normalize();up=axis.cross(side).normalized();mid=a*.4+b*.6
        points=[a,b,mid+side*width,mid-side*width,mid+up*height,mid-up*height*.55]
        ids=[self.vertex(p,[v*(1+.09*math.sin(j*2.8)) for v in c]) for j,p in enumerate(points)]
        for tri in [(0,2,4),(0,4,3),(0,3,5),(0,5,2),(1,4,2),(1,3,4),(1,5,3),(1,2,5)]:self.triangle(*(ids[i] for i in tri))
    def object(self,name,mat,collision=False,smooth_shading=True):
        return make_mesh(name,self.v,self.f,mat,self.c,self.uv,collision,smooth_shading)

# Shared original conifer archetypes: layered lateral branches and flattened needle
# sprays create a wind-shaped crown, with an actual bare trunk beneath the foliage.
def tree_variant(variant):
    rr=random.Random(8300+variant);young=variant==3;height=rr.uniform(6.5,8.0) if young else rr.uniform(12.5,18.0);trunk=Builder();leaf=Builder()
    bark=color(['#5a4a38','#615341','#534b3c'][variant%3]);needle=color(['#3a553a','#49613d','#3e5a44'][variant%3])
    last=Vector((0,0,0))
    lean=rr.uniform(.5,1.4)
    trunk_segments=3 if young else 5
    trunk_radius=.17 if young else .36
    for k in range(trunk_segments):
        z=height*(k+1)/trunk_segments;point=Vector((lean*(z/height)**2,.18*math.sin(k),z))
        trunk.cone_between(last,point,trunk_radius*(1-k/trunk_segments)+.025,trunk_radius*(1-(k+1)/trunk_segments)+.018,bark,6)
        last=point
    tiers=3 if young else 5;branches=4 if young else 5
    for tier in range(tiers):
        z=height*(.29+(.20 if young else .13)*tier);radius=height*(.21-.033*tier)
        center=Vector((lean*(z/height)**2,0,z))
        for k in range(branches):
            angle=k*math.tau/branches+tier*.78+rr.uniform(-.15,.15)
            outward=Vector((math.cos(angle),math.sin(angle),0))
            # Shorter windward branches, longer leeward branches.
            length=radius*(.80+.22*math.cos(angle))*rr.uniform(.8,1.1)
            tip=center+outward*length+Vector((.2,0,rr.uniform(-.8,-.15)))
            if tier<tiers-1:trunk.cone_between(center,tip,.06*(1-tier*.13),.018,bark,3)
            start=center+outward*(length*.18)
            leaf.needle_pad(start,tip+outward*.45,.56+length*.21,.52+length*.16,needle)
            extra=tip+outward*.7+Vector((.04,0,.2))
            if not young and (tier+k)%2==0:leaf.needle_pad(center+outward*(length*.55),extra,.42+length*.16,.40+length*.10,tuple(x*1.11 for x in needle))
    leaf.needle_pad((lean*.75,0,height*.83),(lean,0,height+.5),.43,.7,needle)
    for k in range(3):
        a=k*math.tau/3+.3;trunk.cone_between((.8*math.cos(a),.8*math.sin(a),0),(0,0,.7),.13,.17,bark,3)
    wood=trunk.object(f'Tree_Trunk_Prototype_{variant}',woodmat,collision=False)
    crown=leaf.object(f'Tree_Foliage_Prototype_{variant}',leafmat,collision=False)
    wood['obstacleRadiusM']=.45;crown['windResponsive']=True;crown['maximumSwayRadians']=.025
    wood['speciesRepresentation']='generic coastal conifer morphology; not botanically exact'
    crown['speciesRepresentation']='generic coastal conifer morphology; not botanically exact'
    return wood,crown

prototypes=[tree_variant(i) for i in range(4)]
placements=[]
for k in range(20):
    for attempt in range(80):
        x=RNG.uniform(-145,-42);y=RNG.uniform(-143,143)
        if abs(y-creek_y(x))<9:continue
        if any(math.hypot(x-px,y-py)<13 for px,py in placements):continue
        placements.append((x,y));break
for k,(x,y) in enumerate(placements):
    proto=prototypes[3 if k>=14 else k%3];scale=RNG.uniform(.72,1.13);angle=RNG.uniform(-.35,.35)
    for part,p in zip(['Trunk','Foliage'],proto):
        ob=bpy.data.objects.new(f'Coastal_Tree_{part}_{k:02d}',p.data);scene.collection.objects.link(ob);ob.parent=root
        ob.location=(x,y,raw_height(x,y)-.05);ob.scale=(scale,scale,scale);ob.rotation_euler.z=angle
        ob['collision']=False;ob['vegetation']=True
        if part=='Trunk':ob['obstacleRadiusM']=.45*scale
        else:ob['windResponsive']=True;ob['maximumSwayRadians']=.025
for pair in prototypes:
    for ob in pair:bpy.data.objects.remove(ob,do_unlink=True)

# Subtle rock families, with shared geometry; subdued strata and tide-darkened bases.
def rock_variant(index):
    rr=random.Random(9600+index)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1)
    ob=bpy.context.object;ob.name=f'Rock_Prototype_{index}';ob.parent=root
    for v in ob.data.vertices:
        v.co.x*=rr.uniform(.78,1.2);v.co.y*=rr.uniform(.8,1.18);v.co.z*=rr.uniform(.7,1.1)
    ob.data.materials.append(rockmat)
    colors=ob.data.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    base=color(['#7e8279','#6c746e','#929486','#767c77'][index%4])
    uv=ob.data.uv_layers.new(name='UVMap')
    for loop in ob.data.loops:
        v=ob.data.vertices[loop.vertex_index].co
        s=1+.14*math.sin(v.z*7+v.x*.9)+.08*math.cos(v.y*8)
        colors.data[loop.index].color=tuple(clamp(c*s) for c in base)+(1,)
        uv.data[loop.index].uv=(v.x,v.y+v.z*.6)
    for p in ob.data.polygons:p.use_smooth=False
    return ob

rocks=[rock_variant(i) for i in range(5)]
for k in range(48):
    if k<12:
        y=RNG.choice([-1,1])*RNG.uniform(75,145);x=coast(y)-RNG.uniform(5,19);s=RNG.uniform(1.5,3.6)
    else:
        y=RNG.uniform(-151,151);x=coast(y)-RNG.uniform(1.5,38);s=RNG.uniform(.35,1.75)
    ob=bpy.data.objects.new(f'Coastal_Rock_{k:02d}',rocks[k%5].data);scene.collection.objects.link(ob);ob.parent=root
    ob.location=(x,y,raw_height(x,y)+s*.28);ob.scale=(s*RNG.uniform(.9,1.4),s,s*.72);ob.rotation_euler=(RNG.uniform(-.2,.2),RNG.uniform(-.2,.2),RNG.random()*math.tau)
    ob['collision']=True;ob['materialKind']='silicate bedrock / cobble'
for ob in rocks:bpy.data.objects.remove(ob,do_unlink=True)

# Sparse low vegetation is combined into two meshes to avoid hundreds of draw calls.
grass=Builder();ferns=Builder()
for k in range(280):
    x=RNG.uniform(-147,24);y=RNG.uniform(-150,150)
    if coast(y)-x<17 or math.hypot(x+5,y)<10:continue
    z=raw_height(x,y)
    if abs(raw_height(x+1,y)-raw_height(x-1,y))>1.4:continue
    green=color(['#666c44','#73764d','#50603a','#8b8858'][k%4])
    for b in range(3):
        angle=RNG.random()*math.tau;height=RNG.uniform(.32,.85);w=.025
        base=Vector((x+RNG.uniform(-.25,.25),y+RNG.uniform(-.25,.25),z+.035));side=Vector((math.cos(angle),math.sin(angle),0))*w
        bent=Vector((.12,.05,height))
        a=grass.vertex(base-side,green);c=grass.vertex(base+side,green);d=grass.vertex(base+bent,tuple(i*1.15 for i in green))
        grass.triangle(a,c,d)
for k in range(14):
    x=RNG.uniform(-86,-25);y=RNG.uniform(-117,117);z=raw_height(x,y)
    for frond in range(6):
        angle=frond*math.tau/6+RNG.random()*.3;v=Vector((math.cos(angle),math.sin(angle),0));side=Vector((-v.y,v.x,0));base=Vector((x,y,z+.035));length=RNG.uniform(.6,1.2)
        for q in range(1,6):
            t=q/6;center=base+v*(length*t)+Vector((0,0,.42*math.sin(t*math.pi*.85)));pinnaw=.22*math.sin(t*math.pi)
            col=color('#3e633e')
            for sign in [-1,1]:
                a=ferns.vertex(center,col);b=ferns.vertex(center+side*pinnaw*sign-v*.08,col);c=ferns.vertex(center+v*.12+side*.03*sign,col);ferns.triangle(a,b,c)
grassob=grass.object('Coastal_Grass_Foliage',grassmat,False,False);grassob['windResponsive']=True
fernob=ferns.object('Coastal_Fern_Foliage',grassmat,False,False);fernob['windResponsive']=True

shrubs=Builder()
for k in range(16):
    x=RNG.uniform(-119,-42);y=RNG.uniform(-135,135);z=raw_height(x,y)
    col=color(['#50613e','#4c6344','#5a6847'][k%3])
    for branch in range(7):
        angle=branch*math.tau/7+RNG.random()*.3;radius=RNG.uniform(.5,1.15)
        a=Vector((x,y,z+.2));b=a+Vector((radius*math.cos(angle),radius*math.sin(angle),RNG.uniform(.35,.8)))
        shrubs.needle_pad(a,b,.40,.3,col)
shrubob=shrubs.object('Coastal_Shrub_Foliage',leafmat,False);shrubob['windResponsive']=True

# Weathered driftwood uses real cylindrical geometry and exposed broken branch stubs.
logs=Builder();woodcolor=color('#857b65')
for k in range(7):
    y=RNG.uniform(-67,58);x=coast(y)-RNG.uniform(8,16);z=raw_height(x,y)+.20
    direction=Vector((RNG.uniform(-.2,.2),RNG.choice([-1,1]),RNG.uniform(-.025,.025))).normalized()
    a=Vector((x,y,z));b=a+direction*RNG.uniform(3.3,7.1)
    b.z=raw_height(b.x,b.y)+.16
    logs.cone_between(a,b,.21,.14,woodcolor,8)
    for j in range(2):
        p=a.lerp(b,.25+j*.34);logs.cone_between(p,p+Vector((.55*(-1 if j else 1),.2,.35)),.10,.04,woodcolor,5)
logob=logs.object('Coastal_Driftwood',woodmat,collision=True)
logob['materialKind']='weathered wood'

anchor=bpy.data.objects.new('Survey_Start',None);scene.collection.objects.link(anchor);anchor.parent=root
anchor.location=(-5,0,raw_height(-5,0));anchor['role']='safe natural clearing'

# Model export contains no illumination or camera, so the game owns day/night/weather.
for obj in scene.objects:
    if obj.type=='MESH':obj.data.calc_loop_triangles()
triangle_count=sum(len(obj.data.loop_triangles) for obj in scene.objects if obj.type=='MESH')
vertex_count=sum(len(obj.data.vertices) for obj in scene.objects if obj.type=='MESH')
if triangle_count>40000:raise RuntimeError(f'Terrain triangle budget exceeded: {triangle_count}')
scene.world=bpy.data.worlds.new('Earth_Preview_World');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.48,.65,.78,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.45
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'terrain.blend'))
bpy.ops.export_scene.gltf(filepath=str(args.output/'terrain.glb'),export_format='GLB',export_yup=True,
    export_apply=True,export_animations=False,export_cameras=False,export_lights=False,
    export_extras=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_image_format='AUTO')
size=(args.output/'terrain.glb').stat().st_size
if size>3*1024*1024:raise RuntimeError(f'Terrain byte budget exceeded: {size}')
receipt={
 'asset':'terrain.glb','name':'Temperate coastal biome','representation':'original reconstruction',
 'measured':False,'geolocation':None,'footprintM':[SPAN,SPAN],'upAxis':'Y','units':'meters',
 'trianglesIncludingInstances':triangle_count,'verticesIncludingInstances':vertex_count,
 'fileBytes':size,'trees':len(placements),'shrubs':16,'rocks':48,'seed':271226,
 'surfaceNodes':['Terrain_Ground','Coastal_Rock_*','Coastal_Driftwood'],
 'nonWalkableNodes':['Water_Surface','Water_Stream','Seabed_Decorative','Shore_Foam','*Foliage*','Coastal_Tree_Trunk_*'],
 'safeStartBlenderXYZ':list(anchor.location),'safeStartGltfXYZ':[anchor.location.x,anchor.location.z,-anchor.location.y],
 'water':{'meanLevelM':0,'nominalWaveAmplitudeM':.13,'nominalWavePeriodSeconds':5.7,'collision':False,'shoreline':'Land mesh ends at the shore; offshore seafloor is non-colliding.'},
 'vegetation':{'form':'representative coastal conifers, grasses and ferns','species':'generic morphology; no exact species survey claimed','windResponsive':True},
 'lighting':{'runtimeOwned':True,'sunDirectionExample':[-.55,.7,.35],'cloudShadow':'optional runtime attenuation','night':'no emissive terrain materials'},
 'weather':{'source':'sampleTerrainWeather in src/planetary/earth.mjs','mode':'representative-simulation','rainResponse':'reduce roughness and slightly darken soil/wood; water remains liquid only above freezing in this mild coastal scenario','windResponse':'bounded foliage sway, sea ripples and rain drift; use meteorological FROM bearing only after converting to a motion vector'},
 'sources':[
  {'title':'NPS Rocky coast landforms','url':'https://www.nps.gov/articles/rocky-coast-landforms.htm','supports':'Headlands, cliffs and sheltered pocket beaches'},
  {'title':'NPS Olympic coastal forest','url':'https://www.nps.gov/olym/learn/nature/coastal-forest.htm','supports':'Conifer forest, ferns, wind-shaped trees and driftwood as a biome reference'},
  {'title':'USGS 3DEP service','url':'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer','use':'A source for future measured regional terrain. No DEM downloaded: the metadata request returned HTTP 502 in this build session.'}
 ],
 'license':'Original procedural geometry and textures created for the X HORIZON project; no third-party local-terrain assets embedded.',
 'limitations':['Not an exact real location or calibrated DEM','Representative regional ecosystem, not all Earth biomes','Wave shape is a static initial state; game owns dynamic weather','Trunks have obstacleRadiusM metadata; a terrain heightfield alone does not provide cylinder collisions']
}
(args.output/'terrain-manifest.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('EARTH_TERRAIN_RECEIPT',json.dumps(receipt))

if args.preview:
    args.preview.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.light_add(type='SUN',location=(-80,-80,150))
    sun=bpy.context.object;sun.name='Preview_Sun';sun.data.energy=2.5;sun.data.angle=.025
    sun.rotation_euler=(math.radians(28),math.radians(-25),math.radians(-35))
    bpy.ops.object.camera_add(location=(138,-215,153))
    camera=bpy.context.object;camera.name='Preview_Camera'
    target=Vector((-18,10,7));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.lens=39
    scene.camera=camera;scene.render.engine='CYCLES';scene.cycles.samples=32
    scene.cycles.use_denoising=False;scene.render.resolution_x=1100;scene.render.resolution_y=760;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.filepath=str(args.preview)
    scene.view_settings.view_transform='AgX'
    bpy.ops.render.render(write_still=True)
