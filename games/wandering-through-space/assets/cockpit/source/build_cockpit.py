"""Build original, editable Surveyor cockpit and browser LOD exports.

Run from any directory: blender -b --python build_cockpit.py -- --lod 0
Units are game-assigned metres. Authors work X right, +Y forward, Z up.
The mount transforms the exported asset into the existing Surveyor hull frame.
No existing game file is edited; there is no gameplay/input code in this file.
"""
from pathlib import Path
import argparse, json, math, sys, time
import bpy
from mathutils import Vector, Matrix

SOURCE = Path(__file__).resolve().parent
PACK = SOURCE.parent
sys.path.insert(0, str(SOURCE))
from materials import build_materials
from controls import build_component

ROOT = None
M = None
LOD = 0
ATLAS = json.loads((PACK/'atlas.json').read_text())
SPEC = json.loads((PACK/'reports/cockpit-fit-spec.json').read_text())
SAFE_ROOF = json.loads((PACK/'reports/safe-roof-profile.json').read_text())['fixed_knots_deck_xy_m']
PARTS, CLIPS, SCREENS = [], [], []


def empty(name, parent=None, loc=(0,0,0), role='assembly'):
    ob=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(ob)
    ob.parent=parent; ob.location=loc
    ob.empty_display_size=.04; ob['asset_role']=role
    return ob


def anchor(name, loc, kind, parent=None):
    ob=empty(name, parent or ROOT, loc, 'anchor')
    ob['anchor_kind']=kind; ob['units']='metres'
    return ob


def uv_project(ob):
    me=ob.data
    uv=me.uv_layers.active or me.uv_layers.new(name='UVMap')
    for face in me.polygons:
        n=face.normal; ax=(0,1) if abs(n.z)>=max(abs(n.x),abs(n.y)) else ((0,2) if abs(n.y)>=abs(n.x) else (1,2))
        for li in face.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv=(v[ax[0]]*4,v[ax[1]]*4)


def finish(ob,name,mat,parent,loc=(0,0,0),rot=(0,0,0)):
    ob.name=name; ob.parent=parent or ROOT; ob.location=loc; ob.rotation_euler=rot
    ob.data.materials.append(M[mat] if isinstance(mat,str) else mat)
    ob['origin']='Original X HORIZON Surveyor cockpit geometry'
    return ob


def box(name,loc,size,mat='panel_dark',bevel=.008,parent=None,rot=(0,0,0)):
    x,y,z=[v/2 for v in size]
    vertices=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    ob=mesh(name,vertices,faces,mat,parent);ob.location=loc;ob.rotation_euler=rot
    if bevel and LOD<2:
        b=ob.modifiers.new('Editable edge radius','BEVEL'); b.width=min(bevel,min(size)*.33); b.segments=3 if LOD==0 else 1
        n=ob.modifiers.new('Surface normals','WEIGHTED_NORMAL'); n.keep_sharp=True
    return ob


def mesh(name,vertices,faces,mat='panel_dark',parent=None,bevel=0):
    me=bpy.data.meshes.new(name+'_mesh'); me.from_pydata(vertices,[],faces); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    finish(ob,name,mat,parent); uv_project(ob)
    if bevel and LOD<2:
        b=ob.modifiers.new('Editable edge radius','BEVEL');b.width=bevel;b.segments=2 if LOD==0 else 1
        ob.modifiers.new('Surface normals','WEIGHTED_NORMAL')
    return ob


def slab(name,xy,z0,z1,mat='panel_dark',bevel=.005,parent=None):
    n=len(xy); verts=[(x,y,z) for z in [z0,z1] for x,y in xy]
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(name,verts,faces,mat,parent,bevel)


def tube(name,a,b,r,mat='metal',parent=None):
    a,b=Vector(a),Vector(b)
    n=14 if LOD==0 else 10 if LOD==1 else 6;h=(b-a).length/2
    verts=[(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z) for z in [-h,h] for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
    ob=mesh(name,verts,faces,mat,parent);ob.location=(a+b)*.5
    ob.rotation_mode='QUATERNION';ob.rotation_quaternion=(b-a).to_track_quat('Z','Y')
    for f in ob.data.polygons: f.use_smooth=len(f.vertices)==4
    return ob


def atlas_quad(name,loc,w,h,region,mat='screen',rot=(0,0,0),parent=None):
    ob=mesh(name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],mat,parent)
    ob.location=loc;ob.rotation_euler=rot
    lo,hi=region['uv_min'],region['uv_max']
    coords=[lo,(hi[0],lo[1]),hi,(lo[0],hi[1])]
    uv=ob.data.uv_layers.active
    for f in ob.data.polygons:
        for li in f.loop_indices:uv.data[li].uv=coords[ob.data.loops[li].vertex_index]
    return ob


def label(text,loc,w=.075,rot=(0,0,0),parent=None):
    region=ATLAS['label_atlas']['regions'].get(text)
    if region:
        return atlas_quad('DECAL_'+text.replace(' ','_'),loc,w,w/2,region,'label',rot,parent)


def roof(x,y):
    # Seven linear segments constrained beneath the dense measured roof envelope.
    for a,b in zip(SAFE_ROOF,SAFE_ROOF[1:]):
        if a[0]<=x<=b[0]:
            t=(x-a[0])/(b[0]-a[0]);return a[1]*(1-t)+b[1]*t
    return SAFE_ROOF[0 if x<SAFE_ROOF[0][0] else -1][1]


def glass(name,verts):
    ob=mesh(name,verts,[(0,1,2,3)],'glass')
    ob['asset_role']='glazing';ob['nominal_sheet_m']=.006
    ob['integration_note']='Original inner glazing. Source opaque hull is not modified.'
    for i in range(4):
        tube(name+'_gasket_'+str(i),verts[i],verts[(i+1)%4],.012,'rubber')
    return ob


def roof_panel(name,a,b,xs,clear=False):
    # Preserve every measured profile knot; a broad flat quad can cross a groove.
    verts=[(x,y,roof(x,y)-.012) for y in [a,b] for x in xs];n=len(xs)
    faces=[(i,i+1,n+i+1,n+i)for i in range(n-1)]
    ob=mesh(name,verts,faces,'glass' if clear else 'shell_white')
    ob['asset_role']='glazing' if clear else 'canopy_liner'
    if not clear:
        s=ob.modifiers.new('Editable liner thickness','SOLIDIFY');s.thickness=.006;s.offset=-1
    for y in [a,b]:
        for x0,x1 in zip(xs,xs[1:]):tube(name+'_edge',(x0,y,roof(x0,y)-.012),(x1,y,roof(x1,y)-.012),.010,'rubber')
    for x in [xs[0],xs[-1]]:tube(name+'_edge',(x,a,roof(x,a)-.012),(x,b,roof(x,b)-.012),.010,'rubber')
    return ob


def component(kind,name,loc,rot=(0,0,0),**kwargs):
    result=build_component(kind,name,M,LOD,**kwargs)
    result['root'].parent=ROOT;result['root'].location=loc;result['root'].rotation_euler=rot
    result['root']['control_id']=name;result['root']['component_type']=kind
    PARTS.append({'id':name,'kind':kind,'location_blender_deck':list(loc),'clips':[c['name'] for c in result['clips']],'anchors':{k:o.name for k,o in result['anchors'].items()}})
    CLIPS.extend(result['clips'])
    return result


def monitor(name,loc,w,region_id,rx=math.radians(79),rz=0):
    g=empty(name+'_MOUNT',ROOT,loc,'display_mount');g.rotation_euler=(rx,0,rz)
    h=w/1.6
    box(name+'_housing',(0,0,0),(w+.055,h+.055,.048),'panel_dark',.012,g)
    box(name+'_metal_bezel',(0,0,.024),(w+.025,h+.025,.008),'metal',.006,g)
    box(name+'_inner_seal',(0,0,.029),(w+.011,h+.011,.004),'rubber',.003,g)
    region=ATLAS['display_atlas']['regions'][region_id]
    display=atlas_quad(name+'_DISPLAY',(0,0,.032),w,h,region,'screen',parent=g)
    display['display_id']=region_id;display['data_status']='static fictional demonstration'
    for x in [-w/2-.015,w/2+.015]:
        for y in [-h/2-.015,h/2+.015]:
            tube(name+'_bezel_fastener',(x,y,.028),(x,y,.031),.0035,'metal',g)
    a=anchor('ANCHOR_'+name+'_Screen',(0,0,.032),'display_surface',g)
    SCREENS.append({'id':region_id,'node':display.name,'mount':g.name,'anchor':a.name,'size_m':[w,h],'material':'SURVEYOR / screen'})
    return g


def build_scene(lod):
    global ROOT,M,LOD,PARTS,CLIPS,SCREENS
    LOD=lod;PARTS=[];CLIPS=[];SCREENS=[]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.use_global_undo=False
    scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
    scene.render.fps=30;scene.frame_start=0;scene.frame_end=30
    M=build_materials(PACK/'textures')
    print('BUILD_STAGE materials',lod,flush=True)
    if LOD>0:
        for image in bpy.data.images:
            if image.source!='FILE':continue
            size=1024 if 'atlas' in image.name and LOD==1 else 512 if 'atlas' in image.name else 256 if LOD==1 else 128
            width,height=image.size[:];ratio=min(1,size/max(width,height));image.scale(round(width*ratio),round(height*ratio));image.pack()
    ROOT=empty('MOUNT_SurveyorHull',None,(0,0,1.94),'asset_root');ROOT.rotation_euler.z=math.pi
    ROOT['units']='metres';ROOT['source_base_commit']='10239d00422069c36f698a294a89f14f349429f5'
    ROOT['frame']='Already aligned to Surveyor hull root; do not add the deck offset twice.'
    ROOT['authorship']='Original cockpit; existing hull used only as dimensional reference.'
    ROOT['lod']=LOD
    # Connected floor pan with individually editable access tiles and rails.
    slab('FLOOR_structural_pan',[(-.08,2.12),(1.32,2.12),(1.32,4.37),(-.08,4.37)],.026,.060,'panel_dark',.01)
    for i in range(6):
        y=2.31+i*.36
        box('FLOOR_access_tile_%02d'%i,(.62,y,.064),(1.30,.331,.008),'rubber',.008)
        if LOD<2:
            for x in [-.005,1.245]:
                tube('FLOOR_captive_fastener',(x,y-.14,.068),(x,y-.14,.073),.006,'metal')
    for x in [-.045,1.285]:
        tube('FLOOR_edge_raceway',(x,2.17,.10),(x,4.31,.10),.026,'metal')
        box('LIGHT_floor_guide',(x,3.20,.105),(.014,1.96,.012),'emissive_white',.002)
    # Low shell panels leave distinct glazing above and a rear access opening.
    for side,x in [('L',-.055),('R',1.295)]:
        for j,(a,b) in enumerate([(2.15,2.72),(2.75,3.28),(3.31,3.84),(3.87,4.34)]):
            box('LINER_'+side+'_%d'%j,(x,(a+b)/2,.465),(.044,b-a,.75),'shell_white',.012)
            box('LINER_'+side+'_kick_%d'%j,(x+(.027 if side=='L' else -.027),(a+b)/2,.18),(.018,b-a-.04,.17),'panel_dark',.005)
        xinner=x+(.038 if side=='L' else -.038)
        tube('SERVICE_'+side+'_conduit',(xinner,2.22,.79),(xinner,4.27,.79),.017,'rubber')
        for y in [2.42,2.97,3.52,4.07]:
            box('SERVICE_'+side+'_clamp',(xinner,y,.79),(.047,.031,.051),'metal',.004)
    for x in [.02,1.22]:
        box('ACCESS_rear_jamb',(x,2.16,.75),(.14,.07,1.35),'shell_white',.015)
        tube('ACCESS_grab_handle',(x+(.10 if x<.2 else -.10),2.20,.64),(x+(.10 if x<.2 else -.10),2.20,1.12),.018,'metal')
    box('ACCESS_rear_lintel',(.62,2.16,1.49),(1.14,.08,.10),'panel_dark',.012)
    label('SURVEYOR',(.62,2.205,1.491),.32,(math.pi/2,0,0))
    anchor('ANCHOR_AccessRear',(.65,2.12,.07),'rear_access_center')
    print('BUILD_STAGE liner',lod,flush=True)
    # Continuous U-shaped console: connected machined bridge and side pedestals.
    for x in [.13,1.11]:
        box('DASH_structural_leg',(x,4.15,.43),(.15,.28,.72),'shell_white',.022)
        box('DASH_foot_flange',(x,4.15,.095),(.25,.36,.05),'metal',.008)
        if LOD<2:
            for y in [4.03,4.27]:tube('DASH_flange_bolt',(x,y,.12),(x,y,.13),.009,'metal')
    xy=[(-.035,3.89),(.12,3.77),(1.12,3.77),(1.285,3.89),(1.285,4.32),(1.20,4.38),(.04,4.38),(-.035,4.28)]
    slab('DASH_connected_bridge',xy,.755,.835,'panel_dark',.016)
    slab('DASH_lower_trim',xy,.73,.756,'shell_white',.008)
    for side,x in [('L',.035),('R',1.205)]:
        box('CONSOLE_'+side+'_spine',(x,3.53,.34),(.20,1.17,.52),'shell_white',.022)
        box('CONSOLE_'+side+'_top',(x,3.53,.625),(.265,1.20,.07),'panel_dark',.018)
        box('CONSOLE_'+side+'_end',(x,2.96,.43),(.25,.07,.35),'panel_dark',.01)
        for i in range(5 if LOD<2 else 3):
            box('CONSOLE_'+side+'_vent_%02d'%i,(x,3.02+i*.075,.665),(.13,.012,.005),'rubber',.001)
    # Forward instrument beam and real mounting stalks.
    box('DASH_upper_support',(.65,4.245,.965),(1.27,.08,.10),'metal',.012)
    profile=[(4.15,.85),(4.23,1.245),(4.35,1.245),(4.35,.85)]
    verts=[(x,y,z)for x in [-.005,1.305]for y,z in profile]
    mesh('DASH_connected_instrument_fascia',verts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'panel_dark',bevel=.008)
    box('DASH_glare_hood',(.65,4.255,1.25),(1.30,.17,.025),'rubber',.007)
    for i,x in enumerate([.21,.65,1.09]):
        tube('DISPLAY_stalk_%d'%i,(x,4.22,.835),(x,4.22,1.015),.025,'metal')
    keys=list(ATLAS['display_atlas']['regions'])
    monitor('SCREEN_Attitude',(.21,4.18,1.095),.37,keys[0],rz=-.08)
    monitor('SCREEN_Navigation',(.65,4.20,1.095),.40,keys[1])
    monitor('SCREEN_Power',(1.09,4.18,1.095),.37,keys[2],rz=.08)
    monitor('SCREEN_Environment',(.07,3.70,.91),.205,keys[3],rx=math.radians(59),rz=-.55)
    monitor('SCREEN_Communications',(1.18,3.70,.91),.205,keys[4],rx=math.radians(59),rz=.55)
    monitor('SCREEN_Systems',(.11,2.75,1.10),.24,keys[5],rx=math.radians(83),rz=-.78)
    for x in [.11,1.18]:
        tube('DISPLAY_side_stalk',(x,3.70,.66),(x,3.70,.83),.017,'metal')
    tube('DISPLAY_system_stalk',(.11,2.75,.85),(.11,2.75,1.06),.016,'metal')
    print('BUILD_STAGE dashboard',lod,flush=True)
    # Actual independent switches, rotaries, pushbuttons and guarded controls.
    labels=['MAIN BUS','AUX BUS','AVIONICS','CABIN LIGHTS','COOLANT','VENT','AIR CIRC','MASTER SAFE']
    for i,text in enumerate(labels):
        x=.16+i*.14
        component('toggle','CTRL_Toggle_%02d'%(i+1),(x,4.035,.839))
        label(text,(x,3.997,.841),.070)
    for i,text in enumerate(['PANEL DIM','TRIM','BRIGHT','INTERCOM','VENT','DISPLAY']):
        x=.19+i*.176
        component('knob','CTRL_Knob_%02d'%(i+1),(x,3.86,.839))
        label(text,(x,3.807,.841),.070)
    for i in range(6):
        x=.20+i*.17
        component('button','CTRL_Button_%02d'%(i+1),(x,3.947,.839))
    for side,x in [('L',.035),('R',1.205)]:
        for i in range(2):
            y=3.22+i*.13
            component('button','CTRL_Button_'+side+str(i+1),(x,y,.664))
            label('RESET' if i==0 else 'MODE',(x,y-.041,.665),.06)
    component('guard','CTRL_Guard_Power',(.16,4.035,.839))
    component('guard','CTRL_Guard_Aux',(1.14,4.035,.839))
    # Physical pilot seat. Existing eye/cushion reference height preserved.
    seat=component('seat','SEAT_Pilot',(.65,3.10,.072),cushion_top=.340,eye_height=1.208)
    for side,x in [('Left',.30),('Right',1.00)]:
        box('CONTROL_'+side+'_pylon',(x,3.58,.38),(.16,.22,.61),'shell_white',.018)
        component('joystick','CTRL_Grip_'+side,(x,3.58,.588))
    component('throttle','CTRL_Throttle',(.035,3.96,.665))
    for side,x in [('Left',.49),('Right',.81)]:component('pedal','CTRL_Pedal_'+side,(x,3.89,.073))
    anchor('ANCHOR_PilotEye',(.65,3.24,1.28),'camera_eye_reference')
    anchor('ANCHOR_PilotActor',(.65,3.55,0),'legacy_actor_root_lateral_offset_only')
    anchor('ANCHOR_CockpitCenter',(.65,3.265,.07),'layout_reference')
    anchor('ANCHOR_Dashboard',(.65,4.08,.89),'dashboard_mount')
    print('BUILD_STAGE controls',lod,flush=True)
    # Tapered original glazing and continuous structural cage, below source roof.
    xs=[-.055,.15,.39,.65,.92,1.15,1.295]
    ys=[2.19,2.75,3.34,3.88,4.35]
    for j,y in enumerate(ys):
        for i,(a,b) in enumerate(zip(xs,xs[1:])):
            tube('CANOPY_Rib_%d_%d'%(j,i),(a,y,roof(a,y)),(b,y,roof(b,y)),.016,'metal')
        for x in [xs[0],xs[-1]]:
            tube('CANOPY_post_%d'%j,(x,y,.83),(x,y,roof(x,y)),.020,'shell_white')
    for x in [xs[0],.39,.92,xs[-1]]:
        for a,b in zip(ys,ys[1:]):
            tube('CANOPY_longeron',(x,a,roof(x,a)),(x,b,roof(x,b)),.015,'panel_dark')
    for j,(a,b) in enumerate(zip(ys,ys[1:])):
        for i,xprofile in enumerate([xs[0:3],xs[2:5],xs[4:7]]):
            clear=j==3
            roof_panel(('GLASS_Roof_' if clear else 'CANOPY_RoofPanel_')+'%d_%d'%(j,i),a,b,xprofile,clear)
        for side,x in [('L',xs[0]),('R',xs[-1])]:
            glass('GLASS_Side_'+side+str(j),[(x,a,.86),(x,b,.86),(x,b,roof(x,b)-.022),(x,a,roof(x,a)-.022)])
    front=4.35
    sill=lambda x:min(1.248,roof(x,front)-.12)
    for i,(a,b) in enumerate(zip([xs[0],.65],[.65,xs[-1]])):
        glass('GLASS_Forward_%d'%i,[(a,front,sill(a)),(b,front,sill(b)),(b,front,roof(b,front)-.021),(a,front,roof(a,front)-.021)])
        tube('CANOPY_forward_sill_'+str(i),(a,front,sill(a)),(b,front,sill(b)),.023,'panel_dark')
    tube('CANOPY_forward_mullion',(.65,front,sill(.65)),(.65,front,roof(.65,front)),.018,'metal')
    # Luminaires are separate original meshes and punctual glTF light nodes.
    for i,x in enumerate([.18,1.13]):
        y0,y1=2.42,4.11
        for a,b in zip([y0,3.0,3.6],[3.0,3.6,y1]):
            za,zb=roof(x,a)-.04,roof(x,b)-.04
            tube('LIGHT_strip_housing',(x,a,za),(x,b,zb),.022,'panel_dark')
            tube('LIGHT_strip_diffuser',(x,a,za-.012),(x,b,zb-.012),.009,'emissive_white')
        light_z=roof(x,3.28)-.08
        data=bpy.data.lights.new('LIGHT_Cabin_'+str(i),'POINT');data.energy=18;data.color=(.83,.91,1);data.shadow_soft_size=.035
        ob=bpy.data.objects.new('LIGHT_Cabin_'+str(i),data);bpy.context.collection.objects.link(ob);ob.parent=ROOT;ob.location=(x,3.28,light_z)
        ob['asset_role']='interior_light';ob['host_note']='Disable or reduce punctual lights on lower-end devices; emissive fixture remains visible.'
        anchor('ANCHOR_Light_'+str(i),(x,3.28,light_z),'light_mount')
    for x in [-.018,1.258]:
        box('LIGHT_caution_fixture',(x,2.29,1.18),(.05,.07,.09),'panel_dark',.008)
        box('LIGHT_caution_lens',(x,2.25,1.18),(.026,.009,.052),'emissive_amber',.004)
    anchor('ANCHOR_SourceDatum',(0,0,0),'original_deck_origin')
    bpy.context.view_layer.update()
    print('BUILD_STAGE geometry_complete',lod,len(bpy.data.objects),flush=True)
    return ROOT


def install_animations():
    for c in CLIPS:
        c['keyframes']=[[round(t*30)/30,v] for t,v in c['keyframes']]
        c['sample_rate_hz']=30
        ob=bpy.data.objects[c['target']];ob.animation_data_create()
        action=bpy.data.actions.new(c['name']);action.use_fake_user=True
        curve=action.fcurves.new(data_path=c['path'],index=c['index'])
        for t,v in c['keyframes']:
            key=curve.keyframe_points.insert(t*30,v);key.interpolation='LINEAR'
        track=ob.animation_data.nla_tracks.new();track.name=c['name']
        strip=track.strips.new(c['name'],0,action);strip.extrapolation='NOTHING';strip.blend_type='REPLACE';track.mute=True
        getattr(ob,c['path'])[c['index']]=c['neutral']
        ob['animation_ids']=(ob.get('animation_ids','')+' '+c['name']).strip()
    bpy.context.scene.frame_set(0);bpy.context.view_layer.update()


def descendants(root):
    return [root]+list(root.children_recursive)


def optimize_meshes(root):
    """Apply modifiers, then batch static surfaces by material and moving pivot.

    The saved .blend precedes this step and retains editable individual parts.
    Object hierarchy, animation targets and all named anchors remain intact.
    """
    animated={c['target'] for c in CLIPS}
    groups={}
    meshes=[o for o in descendants(root) if o.type=='MESH']
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    evaluated=[(ob,bpy.data.meshes.new_from_object(ob.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)) for ob in meshes]
    for ob,me in evaluated:
        ob.modifiers.clear();ob.data=me
    for ob in meshes:
        par=ob.parent
        while par and par!=root and par.name not in animated:par=par.parent
        par=par or root
        mat=ob.data.materials[0].name if ob.data.materials else 'none'
        # Screen planes retain named display targets for future input/telemetry work.
        name=ob.name.upper()
        category='canopy' if name.startswith(('CANOPY_','GLASS_')) else 'seating' if name.startswith('SEAT_') else 'controls' if name.startswith('CTRL_') else 'structure' if name.startswith(('FLOOR_','LINER_','ACCESS_','SERVICE_')) else 'dashboard'
        key=(par.name,mat,ob.name if ob.get('display_id') else '',category)
        groups.setdefault(key,[]).append(ob)
    for (pname,mat,keep,category),obs in groups.items():
        if not obs:continue
        par=bpy.data.objects[pname]
        for ob in obs:
            world=ob.matrix_world.copy();ob.parent=par;ob.matrix_world=world
        bpy.ops.object.select_all(action='DESELECT')
        for ob in obs:ob.select_set(True)
        bpy.context.view_layer.objects.active=obs[0]
        if len(obs)>1:bpy.ops.object.join()
        ob=bpy.context.object
        if not keep:ob.name=('STATIC_'+category+'_' if par==root else par.name+'_')+mat.split('/')[-1].strip()
        ob['preview_category']=category
    bpy.context.view_layer.update()

    # Tangents need triangles. Preserve every source UV and evaluated corner normal.
    for ob in [o for o in descendants(root) if o.type=='MESH']:
        src=ob.data;src.calc_loop_triangles()
        triangles=list(src.loop_triangles)
        normals=[tuple(n.vector) for n in src.corner_normals]
        loops=[li for tr in triangles for li in tr.loops]
        me=bpy.data.meshes.new(ob.name+'_triangles')
        me.from_pydata([tuple(v.co) for v in src.vertices],[],[tuple(tr.vertices) for tr in triangles]);me.update()
        for material in src.materials:me.materials.append(material)
        for dst,tr in zip(me.polygons,triangles):
            old=src.polygons[tr.polygon_index];dst.material_index=old.material_index;dst.use_smooth=old.use_smooth
        for uv in src.uv_layers:
            layer=me.uv_layers.new(name=uv.name)
            for i,oldli in enumerate(loops):layer.data[i].uv=uv.data[oldli].uv
        me.normals_split_custom_set([normals[i] for i in loops])
        ob.data=me


def export_glb(root,path,animations=True):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in descendants(root):ob.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
        export_yup=True,export_extras=True,export_texcoords=True,export_normals=True,
        export_tangents=True,export_materials='EXPORT',export_image_format='AUTO',
        export_animations=animations,export_animation_mode='NLA_TRACKS',
        export_nla_strips=True,export_force_sampling=True,export_optimize_animation_size=True,
        export_lights=True,export_cameras=False,export_draco_mesh_compression_enable=False)
    # Collapsed-UV bevel/cap faces need an orthonormal shading frame as well.
    sys.path.insert(0,str(PACK/'tools'))
    from fix_tangent_frames import repair_glb
    repair_glb(path)


def layout_metadata():
    anchors=[]
    for ob in descendants(ROOT):
        if ob.get('asset_role')!='anchor':continue
        p=ob.matrix_world.translation
        anchors.append({'name':ob.name,'kind':ob.get('anchor_kind',ob.get('interaction','contact')),
            'hull_position_m':[round(p.x,7),round(p.z,7),round(-p.y,7)],
            'control_id':ob.get('control_id'),'parent':ob.parent.name if ob.parent else None})
    return {'units':'metres','coordinate_frame':'Surveyor hull root, glTF +Y up',
        'deck_to_hull':{'x':'-deckX','y':'deckY+1.94','z':'-deckZ'},
        'components':PARTS,'anchors':anchors,'animations':CLIPS,'displays':SCREENS,
        'no_gameplay_wiring':True,'source_base_commit':'10239d00422069c36f698a294a89f14f349429f5'}


def render_preview(root,path,eye,target,lens=42,resolution=(1440,1000),samples=56,keep_studio=False):
    scene=bpy.context.scene
    world=bpy.data.worlds.new('Review world') if not scene.world else scene.world
    scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.08,.09,.11,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32
    studio=empty('REVIEW_ONLY_Studio')
    def area(name,power,size,loc,aim,color=(1,1,1)):
        data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
        ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob);ob.parent=studio;ob.location=loc;ob.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    center=(-.65,-3.3,2.7)
    area('REVIEW_Key',450,4,(1,-1,6),center)
    area('REVIEW_Fill',260,3,(-3,-5,4.5),center,(.8,.9,1))
    area('REVIEW_Rim',350,2,(.5,-6.2,5),center)
    # Inspection-only softbox, excluded from every runtime export.
    area('REVIEW_CabinSoftbox',32,.62,(-.65,-3.22,3.37),(-.65,-3.8,2.30))
    camera=bpy.data.cameras.new('REVIEW_Camera');cam=bpy.data.objects.new('REVIEW_Camera',camera);bpy.context.collection.objects.link(cam);cam.parent=studio
    cam.location=eye;cam.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler();camera.lens=lens;camera.clip_start=.015;scene.camera=cam
    scene.render.engine='CYCLES';scene.cycles.samples=samples;scene.cycles.use_denoising=False
    scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.025;scene.cycles.adaptive_min_samples=32
    scene.cycles.max_bounces=8;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=4
    scene.cycles.transmission_bounces=8;scene.cycles.transparent_max_bounces=8
    scene.cycles.caustics_reflective=False;scene.cycles.caustics_refractive=False
    scene.cycles.sample_clamp_indirect=4
    scene.render.resolution_x=resolution[0];scene.render.resolution_y=resolution[1];scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.filepath=str(path)
    scene.view_settings.view_transform='AgX';scene.render.film_transparent=False
    bpy.ops.render.render(write_still=True)
    if not keep_studio:
        for ob in list(studio.children_recursive)+[studio]:bpy.data.objects.remove(ob,do_unlink=True)


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--lod',type=int,choices=[0,1,2],default=0);parser.add_argument('--render',action='store_true');parser.add_argument('--modules',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    root=build_scene(args.lod);install_animations()
    meta=layout_metadata()
    if args.lod==0:
        (PACK/'controls.json').write_text(json.dumps(meta,indent=2))
        bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(PACK/'source/surveyor-cockpit.blend'),compress=True)
        if args.render:
            render_preview(root,PACK/'previews/cockpit-pilot.png',(-.65,-3.20,3.235),(-.65,-4.16,2.97),20,(1440,960),64)
            render_preview(root,PACK/'previews/cockpit-seat.png',(-.65,-4.02,3.12),(-.65,-3.0,2.60),28,(1280,960),64)
            render_preview(root,PACK/'previews/cockpit-assembly.png',(-3.7,-.35,5.2),(-.65,-3.24,2.85),38,(1280,960),64)
            hidden=[o for o in descendants(root) if o.type=='MESH' and o.name.startswith(('CANOPY_','GLASS_','LINER_R_','SERVICE_R_','LIGHT_strip_'))]
            for ob in hidden:ob.hide_render=True
            render_preview(root,PACK/'previews/cockpit-hero.png',(-3.2,-.4,4.9),(-.65,-3.24,2.75),35,(1440,1000),80,keep_studio=True)
            for ob in hidden:ob.hide_render=False
            cam=bpy.context.scene.camera;cam.location=(-3.7,-.35,5.2);cam.rotation_euler=(Vector((-.65,-3.24,2.85))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=38
            bpy.ops.file.make_paths_relative()
            bpy.ops.wm.save_as_mainfile(filepath=str(PACK/'source/surveyor-cockpit.blend'),compress=True)
    optimize_meshes(root)
    export_glb(root,PACK/'models'/('surveyor-cockpit-lod%d.glb'%args.lod))
    print('SURVEYOR_BUILD_COMPLETE',json.dumps({'lod':args.lod,'components':len(PARTS),'clips':len(CLIPS),'anchors':len(meta['anchors']),'objects':len(descendants(root))}))
    if args.modules:
        export_modules()


def export_modules():
    global ROOT,M,LOD,CLIPS
    for kind in ['seat','toggle','knob','button','guard','joystick','throttle','pedal']:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.render.fps=30;scene.frame_start=0;scene.frame_end=30
        LOD=0;M=build_materials(PACK/'textures')
        kwargs={'cushion_top':.340,'eye_height':1.208} if kind=='seat' else {}
        result=build_component(kind,'MODULE_'+kind,M,0,**kwargs)
        ROOT=result['root'];CLIPS=result['clips'];ROOT['component_frame']='Local, metres; glTF +Y up, -Z pilot-forward.'
        install_animations();optimize_meshes(ROOT)
        export_glb(ROOT,PACK/'modules'/(kind+'.glb'))
        print('MODULE_COMPLETE',kind,flush=True)


if __name__=='__main__':main()
