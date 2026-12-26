"""Original Surveyor cockpit subassemblies. Blender 4.3+, no add-ons.

Metres; X right, +Y pilot-forward, Z up. A default glTF export maps this to
X right, Y up, -Z pilot-forward. Every object is an authored mesh or empty.
No game inputs, handlers, drivers, outside meshes, fonts or textures are used.
Builders never reset the scene. Static parts are direct children of a module
root except where their mechanical hierarchy requires a moving assembly.
"""
import bpy
import math
from mathutils import Vector

TAU = math.tau


def _mat(materials, key):
    if key in materials:
        return materials[key]
    # Standalone review fallback, used only when a caller omitted a material.
    name = 'SV_' + key
    old = bpy.data.materials.get(name)
    if old:
        return old
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    values = {
        'shell_white': ((.63, .66, .66, 1), .43, .15),
        'panel_dark': ((.024, .031, .035, 1), .52, .25),
        'metal': ((.23, .28, .29, 1), .31, .8),
        'rubber': ((.012, .017, .018, 1), .84, .0),
        'fabric': ((.055, .071, .077, 1), .92, .0),
        'glass': ((.22, .33, .36, 1), .08, .0),
        'emissive_white': ((.7, .76, .76, 1), .4, .0),
        'emissive_amber': ((.9, .33, .055, 1), .4, .0),
        'emissive_cyan': ((.16, .58, .67, 1), .4, .0),
    }
    c, r, metal = values.get(key, values['panel_dark'])
    m.diffuse_color = c
    p.inputs['Base Color'].default_value = c
    p.inputs['Roughness'].default_value = r
    p.inputs['Metallic'].default_value = metal
    if key.startswith('emissive_'):
        p.inputs['Emission Color'].default_value = c
        p.inputs['Emission Strength'].default_value = .7
    if key == 'glass':
        p.inputs['Transmission Weight'].default_value = .8
        p.inputs['IOR'].default_value = 1.46
    return m


def _empty(name, parent=None, p=(0, 0, 0), r=(0, 0, 0), role='module'):
    ob = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.location = p
    ob.rotation_euler = r
    ob.empty_display_type = 'PLAIN_AXES'
    ob.empty_display_size = .035 if role == 'anchor' else .02
    ob['asset_role'] = role
    return ob


def _mesh(name, verts, faces, material, parent, smooth=False):
    mesh = bpy.data.meshes.new(name + '_mesh')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    if material:
        mesh.materials.append(material)
    for f in mesh.polygons:
        f.use_smooth = smooth
    # Stable original planar UVs; callers may replace with a final atlas unwrap.
    uv = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        normal = poly.normal
        axes = (0, 1) if abs(normal.z) >= max(abs(normal.x), abs(normal.y)) else ((0, 2) if abs(normal.y) > abs(normal.x) else (1, 2))
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv = (v[axes[0]] * 4, v[axes[1]] * 4)
    return ob


def _finish(ob, name, material, parent, p, r=(0, 0, 0)):
    ob.name = name
    ob.parent = parent
    ob.location = p
    ob.rotation_euler = r
    if material:
        ob.data.materials.append(material)
    return ob


def _box(name, parent, material, p, size, bevel=.003, lod=0, r=(0, 0, 0)):
    # Direct datablocks avoid context/depsgraph refreshes for every switch part.
    x,y,z=(v*.5 for v in size)
    verts=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
           (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    faces=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
    ob=_mesh(name,verts,faces,material,parent)
    ob.location=p
    ob.rotation_euler=r
    if bevel > 0 and lod < 2:
        mod = ob.modifiers.new('Manufactured edge radius', 'BEVEL')
        mod.width = min(bevel, min(size) * .36)
        mod.segments = 2 if lod == 0 else 1
        mod.affect = 'EDGES'
        mod.profile = .5
        normal = ob.modifiers.new('Weighted surface normals', 'WEIGHTED_NORMAL')
        normal.keep_sharp = True
        normal.weight = 30
    return ob


def _cyl(name, parent, material, p, radius, depth, lod=0, vertices=None, r=(0, 0, 0), radius2=None):
    n = vertices or (20 if lod == 0 else 12 if lod == 1 else 8)
    upper=radius if radius2 is None else radius2
    verts=[(rad*math.cos(TAU*i/n),rad*math.sin(TAU*i/n),z)
           for rad,z in ((radius,-depth*.5),(upper,depth*.5)) for i in range(n)]
    faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    faces.extend([tuple(reversed(range(n))),tuple(n+i for i in range(n))])
    ob=_mesh(name,verts,faces,material,parent)
    ob.location=p
    ob.rotation_euler=r
    uv=ob.data.uv_layers.active
    for i,poly in enumerate(ob.data.polygons):
        poly.use_smooth=i<n
        if i<n:
            for li,co in zip(poly.loop_indices,((i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1))):
                uv.data[li].uv=co
        else:
            rad=radius if i==n else upper
            for li in poly.loop_indices:
                v=ob.data.vertices[ob.data.loops[li].vertex_index].co
                uv.data[li].uv=(.5+v.x/(2*rad),.5+v.y/(2*rad))
    return ob


def _tube(name, parent, material, a, b, radius, lod=0, vertices=None):
    a, b = Vector(a), Vector(b)
    ob = _cyl(name, parent, material, (a+b)*.5, radius, (b-a).length, lod, vertices)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = (b-a).to_track_quat('Z', 'Y')
    return ob


def _bolt(name, parent, material, p, lod=0, radius=.0045, axis='Z'):
    r = (math.pi*.5, 0, 0) if axis == 'Y' else ((0, math.pi*.5, 0) if axis == 'X' else (0, 0, 0))
    bolt = _cyl(name, parent, material, p, radius, radius*.55, lod, vertices=6, r=r)
    if lod == 0 and axis == 'Z':
        _box(name+'_socket', parent, _mat({}, 'panel_dark'), (p[0], p[1], p[2]+radius*.29), (radius*.85, radius*.32, .0005), 0, lod)
    return bolt


def _anchor(name, parent, p, r=(0, 0, 0), **metadata):
    ob = _empty(name, parent, p, r, role='anchor')
    for k, v in metadata.items():
        ob[k] = v
    return ob


def _clip(name, target, path, index, values, neutral=None, description=''):
    return dict(name=name, target=target.name, path=path, index=index,
                keyframes=[[float(t), float(v)] for t, v in values],
                neutral=float(neutral if neutral is not None else values[0][1]),
                interpolation='LINEAR', description=description)


def _result(root, pivots, anchors, clips, lod, description):
    root['asset_role'] = 'original_component'
    root['component_lod'] = lod
    root['description'] = description
    root['units'] = 'metres'
    return {'root': root, 'pivots': pivots, 'anchors': anchors, 'clips': clips}


def create_toggle(name, materials, lod=0):
    root = _empty(name)
    metal, dark, rubber = (_mat(materials, k) for k in ('metal', 'panel_dark', 'rubber'))
    _box(name+'_mount_plate', root, dark, (0, 0, .002), (.042, .034, .004), .003, lod)
    _cyl(name+'_locking_nut', root, metal, (0, 0, .006), .009, .007, lod, 6)
    _cyl(name+'_rubber_boot', root, rubber, (0, 0, .011), .006, .005, lod, radius2=.004)
    pivot = _empty(name+'_PIVOT', root, (0, 0, .013), (-.45, 0, 0), role='control_pivot')
    _cyl(name+'_lever', pivot, metal, (0, 0, .0125), .0026, .025, lod)
    _box(name+'_insulated_tip', pivot, _mat(materials, 'shell_white'), (0, 0, .027), (.009, .007, .011), .002, lod)
    if lod < 2:
        for sign in (-1, 1):
            _bolt(name+'_mount_screw_'+str(sign), root, metal, (sign*.016, 0, .0043), lod, .0025)
    anchor = _anchor(name+'_CONTACT', pivot, (0, 0, .03), interaction='toggle', control_id=name)
    clip = _clip(name+'_off_to_on', pivot, 'rotation_euler', 0, [(0, -.45), (.22, .45)], -.45, 'Lever rotates about its mechanical hinge; reverse to switch off.')
    return _result(root, {'toggle': pivot}, {'contact': anchor}, [clip], lod, 'Individual locknut-mounted toggle switch')


def create_knob(name, materials, lod=0):
    root = _empty(name)
    dark, metal = _mat(materials, 'panel_dark'), _mat(materials, 'metal')
    _cyl(name+'_dial_mount', root, metal, (0, 0, .002), .024, .004, lod)
    _cyl(name+'_isolator', root, dark, (0, 0, .0045), .0205, .002, lod)
    pivot = _empty(name+'_PIVOT', root, (0, 0, .0055), role='control_pivot')
    _cyl(name+'_knob_body', pivot, _mat(materials, 'rubber'), (0, 0, .010), .018, .020, lod, radius2=.016)
    _cyl(name+'_knob_cap', pivot, dark, (0, 0, .0202), .0155, .0015, lod)
    _box(name+'_pointer', pivot, _mat(materials, 'shell_white'), (0, .0085, .0213), (.0025, .010, .001), .0003, lod)
    if lod == 0:
        # One machined ring replaces twelve separate beveled ridge meshes.
        verts=[];faces=[];n=48
        for z,chamfer in ((.002,.0008),(.004,0),(.016,0),(.018,.0008)):
            for i in range(n):
                a=TAU*i/n
                r=.0179+(.0007 if i%4 in (1,2) else 0)-chamfer
                verts.append((r*math.cos(a),r*math.sin(a),z))
        for k in range(3):
            for i in range(n):
                j=(i+1)%n;faces.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
        faces.extend([tuple(reversed(range(n))),tuple(3*n+i for i in range(n))])
        _mesh(name+'_machined_knurl',verts,faces,dark,pivot)
    if lod < 2:
        for i in range(7):
            a = math.radians(-135+i*45)
            _box(name+'_index_tick_%02d'%i, root, _mat(materials, 'shell_white'), (.022*math.sin(a), .022*math.cos(a), .0042), (.001, .0025, .0005), 0, lod, (0, 0, -a))
    anchor = _anchor(name+'_CONTACT', pivot, (0, 0, .024), interaction='rotary', control_id=name)
    clip = _clip(name+'_sweep', pivot, 'rotation_euler', 2, [(0, -math.pi*.75), (1, math.pi*.75)], 0, 'Rotary travel between authored end stops; no value mapping.')
    return _result(root, {'rotation': pivot}, {'contact': anchor}, [clip], lod, 'Knurled rotary selector with datum pointer')


def create_button(name, materials, lod=0):
    root = _empty(name)
    _box(name+'_bezel', root, _mat(materials, 'metal'), (0, 0, .003), (.036, .036, .006), .004, lod)
    _box(name+'_gasket', root, _mat(materials, 'rubber'), (0, 0, .0063), (.030, .030, .002), .004, lod)
    pivot = _empty(name+'_PIVOT', root, (0, 0, .0065), role='control_pivot')
    _box(name+'_lens_ring', pivot, _mat(materials, 'emissive_cyan'), (0, 0, .004), (.026, .026, .006), .003, lod)
    _box(name+'_key_cap', pivot, _mat(materials, 'panel_dark'), (0, 0, .0076), (.021, .021, .0025), .002, lod)
    _box(name+'_datum', pivot, _mat(materials, 'shell_white'), (0, 0, .009), (.008, .0014, .0004), 0, lod)
    anchor = _anchor(name+'_CONTACT', pivot, (0, 0, .011), interaction='push', control_id=name)
    clip = _clip(name+'_press', pivot, 'location', 2, [(0, .0065), (.09, .0033), (.18, .0065)], .0065, 'Momentary pushbutton visual cycle.')
    return _result(root, {'press': pivot}, {'contact': anchor}, [clip], lod, 'Recessed illuminated momentary pushbutton')


def create_guard(name, materials, lod=0):
    root = _empty(name)
    metal, dark = _mat(materials, 'metal'), _mat(materials, 'panel_dark')
    for sign in (-1, 1):
        _box(name+'_foot_'+str(sign), root, metal, (sign*.025, .008, .002), (.009, .065, .004), .002, lod)
    pivot = _empty(name+'_PIVOT', root, (0, -.022, .009), role='control_pivot')
    _cyl(name+'_hinge_barrel', root, metal, (0, -.022, .009), .006, .057, lod, r=(0, math.pi*.5, 0))
    # Solid arched roof and side flanges: open below, never a solid block over the switch.
    # The closed roof clears the matching toggle's entire +/-0.45 rad travel.
    # Its underside is .048 m above the common panel mounting plane.
    _box(name+'_cover_roof', pivot, dark, (0, .033, .041), (.058, .066, .004), .003, lod)
    for sign in (-1, 1):
        _box(name+'_cover_flange_'+str(sign), pivot, dark, (sign*.027, .034, .0225), (.004, .064, .035), .002, lod)
    _box(name+'_warning_stripe', pivot, _mat(materials, 'emissive_amber'), (0, .035, .0432), (.046, .010, .0005), .0005, lod)
    _box(name+'_lift_tab', pivot, metal, (0, .069, .041), (.025, .012, .005), .002, lod)
    anchor = _anchor(name+'_CONTACT', pivot, (0, .070, .046), interaction='guard', control_id=name)
    clip = _clip(name+'_open', pivot, 'rotation_euler', 0, [(0, 0), (.35, 1.88)], 0, 'Independent safety-guard hinge; reverse to close.')
    return _result(root, {'hinge': pivot}, {'contact': anchor}, [clip], lod, 'Original hinged switch safety guard')


def _loft(name, parent, material, rings, segments=16):
    """Elliptic ring profile: (z, center_y, radius_x, radius_y)."""
    verts = []
    for z, y, rx, ry in rings:
        for i in range(segments):
            a = TAU*i/segments
            verts.append((math.cos(a)*rx, y+math.sin(a)*ry, z))
    faces = []
    for k in range(len(rings)-1):
        for i in range(segments):
            j=(i+1)%segments
            faces.append((k*segments+i, k*segments+j, (k+1)*segments+j, (k+1)*segments+i))
    faces += [tuple(reversed(range(segments))), tuple((len(rings)-1)*segments+i for i in range(segments))]
    return _mesh(name, verts, faces, material, parent, True)


def create_joystick(name, materials, lod=0):
    root = _empty(name)
    dark, metal, rubber = (_mat(materials, k) for k in ('panel_dark', 'metal', 'rubber'))
    _box(name+'_cast_base', root, dark, (0, 0, .018), (.125, .145, .036), .008, lod)
    _box(name+'_trim_foot', root, metal, (0, 0, .004), (.133, .153, .008), .004, lod)
    if lod < 2:
        for sx in (-1, 1):
            for sy in (-1, 1):
                _bolt(name+'_base_bolt_%s_%s'%(sx, sy), root, metal, (sx*.049, sy*.058, .037), lod, .004)
    _cyl(name+'_gimbal_cup', root, metal, (0, 0, .037), .047, .014, lod, radius2=.038)
    pitch = _empty(name+'_PITCH', root, (0, 0, .049), role='control_pivot')
    roll = _empty(name+'_ROLL', pitch, role='control_pivot')
    for i in range(4 if lod == 0 else 3 if lod == 1 else 2):
        z = .009+i*.010
        r = .037-i*.0045
        _cyl(name+'_bellows_%02d'%i, roll, rubber, (0, 0, z), r, .009, lod, radius2=r*.88)
    _cyl(name+'_shaft', roll, metal, (0, 0, .063), .010, .080, lod)
    _loft(name+'_ergonomic_grip', roll, rubber,
          [(.083, -.001, .018, .020), (.101, .000, .024, .027),
           (.139, -.006, .027, .031), (.181, -.012, .024, .030),
           (.207, -.019, .023, .027), (.222, -.018, .019, .021)],
          16 if lod == 0 else 12 if lod == 1 else 8)
    _loft(name+'_head_shell', roll, dark,
          [(.204, -.019, .0234, .0274), (.217, -.020, .024, .028), (.227, -.020, .020, .022)],
          16 if lod == 0 else 12 if lod == 1 else 8)
    if lod < 2:
        for i in range(3):
            _box(name+'_finger_rib_%02d'%i, roll, dark, (0, .022-i*.003, .116+i*.023), (.038, .006, .006), .002, lod)
    trigger = _empty(name+'_TRIGGER', roll, (0, .019, .192), role='control_pivot')
    _cyl(name+'_trigger_pin', roll, metal, (0, .019, .192), .0045, .038, lod, r=(0, math.pi*.5, 0))
    _box(name+'_trigger_blade', trigger, metal, (0, .010, -.021), (.019, .009, .044), .003, lod, (.15, 0, 0))
    _cyl(name+'_thumb_switch', roll, _mat(materials, 'emissive_amber'), (.013, -.020, .229), .006, .005, lod)
    _cyl(name+'_hat_switch', roll, metal, (-.009, -.024, .229), .007, .008, lod, radius2=.0055)
    palm = _anchor(name+'_HAND', roll, (0, -.005, .151), interaction='grip', control_id=name)
    touch = _anchor(name+'_TRIGGER_CONTACT', trigger, (0, .014, -.023), interaction='trigger', control_id=name+'_trigger')
    clips = [
        _clip(name+'_pitch', pitch, 'rotation_euler', 0, [(0, -.22), (1, .22)], 0, 'Mechanical pitch pivot, no input binding.'),
        _clip(name+'_roll', roll, 'rotation_euler', 1, [(0, -.23), (1, .23)], 0, 'Nested roll pivot, no input binding.'),
        _clip(name+'_trigger_press', trigger, 'rotation_euler', 0, [(0, 0), (.12, -.19), (.24, 0)], 0, 'Independent trigger cycle.'),
    ]
    return _result(root, {'pitch': pitch, 'roll': roll, 'trigger': trigger}, {'hand': palm, 'trigger_contact': touch}, clips, lod, 'Two-axis pilot handgrip with bellows, hat and separate trigger')


def create_throttle(name, materials, lod=0):
    root = _empty(name)
    dark, metal, rubber = (_mat(materials, k) for k in ('panel_dark', 'metal', 'rubber'))
    _box(name+'_cast_base', root, dark, (0, 0, .019), (.130, .192, .038), .007, lod)
    _box(name+'_track', root, rubber, (0, 0, .039), (.024, .153, .003), .006, lod)
    for s in (-1, 1):
        _box(name+'_track_rail_'+str(s), root, metal, (s*.021, 0, .042), (.008, .151, .006), .003, lod)
    pivot = _empty(name+'_PIVOT', root, (0, -.025, .045), role='control_pivot')
    _tube(name+'_lever_shaft', pivot, metal, (0, 0, 0), (0, 0, .115), .009, lod)
    _cyl(name+'_grip', pivot, rubber, (0, 0, .124), .023, .101, lod, r=(0, math.pi*.5, 0))
    _cyl(name+'_grip_end_l', pivot, metal, (-.052, 0, .124), .020, .005, lod, r=(0, math.pi*.5, 0))
    _cyl(name+'_grip_end_r', pivot, metal, (.052, 0, .124), .020, .005, lod, r=(0, math.pi*.5, 0))
    _box(name+'_thumb_key', pivot, _mat(materials, 'emissive_amber'), (.018, .003, .148), (.021, .017, .004), .003, lod)
    if lod == 0:
        for i in range(5):
            _box(name+'_index_'+str(i), root, _mat(materials, 'shell_white'), (.043, -.060+i*.030, .0395), (.018, .0012, .0005), 0, lod)
    anchor = _anchor(name+'_HAND', pivot, (0, 0, .127), interaction='lever', control_id=name)
    clip = _clip(name+'_travel', pivot, 'rotation_euler', 0, [(0, .40), (1, -.47)], 0, 'Authored travel arc, no throttle value or game binding.')
    return _result(root, {'travel': pivot}, {'hand': anchor}, [clip], lod, 'Arcuate manual throttle with structural pivot and contact anchor')


def create_pedal(name, materials, lod=0):
    root = _empty(name)
    metal, dark, rubber = (_mat(materials, k) for k in ('metal', 'panel_dark', 'rubber'))
    _box(name+'_floor_mount', root, dark, (0, -.025, .010), (.162, .272, .020), .006, lod)
    _box(name+'_heel_tray', root, rubber, (0, -.108, .024), (.146, .097, .012), .004, lod)
    _box(name+'_heel_stop', root, metal, (0, -.154, .042), (.148, .010, .044), .004, lod)
    for s in (-1, 1):
        _box(name+'_bearing_'+str(s), root, metal, (s*.069, -.042, .040), (.018, .033, .044), .004, lod)
    _cyl(name+'_hinge_axle', root, metal, (0, -.042, .046), .010, .159, lod, r=(0, math.pi*.5, 0))
    pivot = _empty(name+'_PIVOT', root, (0, -.042, .046), (.24, 0, 0), role='control_pivot')
    _box(name+'_pedal_plate', pivot, metal, (0, .073, .009), (.136, .160, .018), .007, lod)
    for i in range(5 if lod < 2 else 3):
        y = .015+i*(.027 if lod < 2 else .054)
        _box(name+'_traction_'+str(i), pivot, rubber, (0, y, .020), (.118, .010, .008), .002, lod)
    if lod < 2:
        _cyl(name+'_return_spring_housing', root, dark, (.041, -.042, .046), .015, .040, lod, r=(0, math.pi*.5, 0))
    anchor = _anchor(name+'_FOOT', pivot, (0, .076, .034), interaction='pedal', control_id=name)
    clip = _clip(name+'_press', pivot, 'rotation_euler', 0, [(0, .24), (.18, .055), (.36, .24)], .24, 'Independent pedal plate travel.')
    return _result(root, {'press': pivot}, {'foot': anchor}, [clip], lod, 'Pivoting rudder pedal with heel tray and traction ribs')


def _ribbon(name, parent, material, points, width, thickness=.003, width_axis='X'):
    """Original solid webbing: vertical shoulder straps or horizontal lap webbing."""
    verts=[]
    for x,y,z in points:
        for across,depth in ((-width*.5,0),(width*.5,0),(width*.5,thickness),(-width*.5,thickness)):
            verts.append((x+across,y+depth,z) if width_axis=='X' else (x,y+across,z+depth))
    faces=[]
    for i in range(len(points)-1):
        a=i*4;b=(i+1)*4
        for j in range(4):
            faces.append((a+j,a+(j+1)%4,b+(j+1)%4,b+j))
    faces += [(3,2,1,0),tuple((len(points)-1)*4+i for i in range(4))]
    return _mesh(name,verts,faces,material,parent)


def create_seat(name, materials, lod=0, cushion_top=.412, eye_height=1.28):
    root = _empty(name)
    metal, dark, rubber, fabric, white = (_mat(materials,k) for k in ('metal','panel_dark','rubber','fabric','shell_white'))
    # Ground rails are fixed; the carriage and occupant anchors slide together.
    for side in (-1,1):
        x=side*.202
        _box(name+'_deck_rail_'+str(side),root,metal,(x,0,.023),(.063,.625,.046),.009,lod)
        _box(name+'_rail_channel_'+str(side),root,dark,(x,0,.047),(.027,.560,.006),.002,lod)
        for y in (-.246,.246):
            _bolt(name+'_deck_bolt_%s_%s'%(side,y),root,metal,(x,y,.049),lod,.008)
    slide = _empty(name+'_SLIDE',root,role='control_pivot')
    for y in (-.16,.16):
        _box(name+'_carriage_crossmember_'+str(y),slide,dark,(0,y,.080),(.480,.070,.060),.009,lod)
    _cyl(name+'_pedestal_outer',slide,metal,(0,0,.174),.087,.180,lod)
    _cyl(name+'_pedestal_boot',slide,rubber,(0,0,.208),.094,.072,lod,radius2=.080)
    _box(name+'_seat_pan',slide,dark,(0,.010,cushion_top-.099),(.578,.610,.075),.030,lod)
    _box(name+'_pan_front_trim',slide,white,(0,.303,cushion_top-.082),(.506,.027,.047),.009,lod)
    # Deliberate separate upholstery panels and piping, not an intersection of boxes.
    for i in range(3):
        _box(name+'_cushion_section_'+str(i),slide,fabric,(0,-.178+i*.168,cushion_top-.042),(.448,.159,.084),.025,lod)
    for side in (-1,1):
        _box(name+'_cushion_bolster_'+str(side),slide,fabric,(side*.250,.002,cushion_top-.033),(.066,.553,.105),.022,lod,r=(0,side*.06,0))
        _box(name+'_pan_side_trim_'+str(side),slide,white,(side*.287,-.005,cushion_top-.100),(.023,.486,.070),.007,lod)
    back = _empty(name+'_RECLINE',slide,(0,-.249,cushion_top-.009),(.09,0,0),role='control_pivot')
    # Sculpted widening shoulder shell, originally authored polygon profile.
    profile=[(-.218,0),(.218,0),(.265,.43),(.235,.64),(.175,.75),(-.175,.75),(-.235,.64),(-.265,.43)]
    verts=[(x,y,z) for y in (-.087,-.040) for x,z in profile]
    faces=[tuple(reversed(range(8))),tuple(8+i for i in range(8))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    shell=_mesh(name+'_back_shell',verts,faces,white,back)
    if lod < 2:
        bevel=shell.modifiers.new('Back shell radii','BEVEL');bevel.width=.014;bevel.segments=2 if lod==0 else 1
        shell.modifiers.new('Weighted shell normals','WEIGHTED_NORMAL')
    # Narrow lumbar and twin back pads leave an authored pack relief channel.
    _box(name+'_lumbar_pad',back,fabric,(0,.004,.137),(.390,.105,.220),.027,lod)
    for side in (-1,1):
        _box(name+'_back_pad_'+str(side),back,fabric,(side*.133,.000,.404),(.180,.093,.312),.026,lod)
        _box(name+'_shoulder_wing_'+str(side),back,rubber,(side*.225,-.004,.472),(.065,.118,.300),.019,lod,r=(0,side*.07,0))
    _box(name+'_relief_channel',back,dark,(0,-.029,.411),(.065,.018,.292),.007,lod)
    for side in (-1,1):
        _tube(name+'_headrest_stay_'+str(side),back,metal,(side*.085,-.056,.628),(side*.085,-.056,.774),.012,lod)
    _box(name+'_headrest_shell',back,white,(0,-.057,.768),(.350,.087,.170),.027,lod)
    _box(name+'_headrest_pad',back,fabric,(0,-.004,.768),(.303,.065,.132),.028,lod)
    # Shoulder webbing lies on the upholstery, with separate adjusting buckles.
    for side in (-1,1):
        points=[(side*.153,.027,.658),(side*.134,.057,.443),(side*.103,.068,.259),(side*.066,.116,.064)]
        _ribbon(name+'_shoulder_harness_'+str(side),back,dark,points,.043,.004)
        _box(name+'_harness_adjuster_'+str(side),back,metal,(side*.125,.065,.368),(.061,.015,.034),.004,lod)
        _box(name+'_harness_tab_'+str(side),back,_mat(materials,'emissive_amber'),(side*.125,.074,.366),(.033,.002,.009),0,lod)
    _ribbon(name+'_lap_harness',slide,dark,[(-.263,.064,cushion_top+.012),(-.145,.092,cushion_top+.025),(0,.105,cushion_top+.034),(.145,.092,cushion_top+.025),(.263,.064,cushion_top+.012)],.044,.005,width_axis='Y')
    _cyl(name+'_harness_buckle',slide,metal,(0,.108,cushion_top+.045),.037,.016,lod)
    _cyl(name+'_buckle_release',slide,dark,(0,.108,cushion_top+.055),.024,.006,lod)
    _box(name+'_buckle_tab',slide,_mat(materials,'emissive_amber'),(0,.108,cushion_top+.059),(.025,.007,.002),.002,lod)
    # Arms pivot independently up and backwards; hinge positions remain stable.
    arms={}
    for side in (-1,1):
        x=side*.285
        _box(name+'_arm_upright_'+str(side),slide,metal,(x,-.170,cushion_top+.056),(.035,.063,.234),.009,lod)
        arm=_empty(name+('_ARM_L' if side<0 else '_ARM_R'),slide,(x,-.170,cushion_top+.171),role='control_pivot')
        _cyl(name+'_arm_hinge_'+str(side),slide,dark,(x,-.170,cushion_top+.171),.027,.050,lod,r=(0,math.pi*.5,0))
        _box(name+'_arm_frame_'+str(side),arm,dark,(0,.157,0),(.071,.355,.042),.013,lod)
        _box(name+'_arm_pad_'+str(side),arm,rubber,(0,.158,.033),(.082,.335,.033),.013,lod)
        arms['arm_left' if side<0 else 'arm_right']=arm
    # Floor mounting, cushion reference, avatar seat and camera/hand contact points.
    anchors={
        'mount':_anchor(name+'_MOUNT',root,(0,0,0),anchor_kind='seat_mount'),
        'sit':_anchor(name+'_SIT',slide,(0,.010,cushion_top),anchor_kind='seat_cushion_reference'),
        'eye':_anchor(name+'_EYE',slide,(0,.140,eye_height),anchor_kind='authored_eye_reference'),
        'egress':_anchor(name+'_EGRESS',root,(.54,.12,0),anchor_kind='authored_egress_target'),
        'hand_left':_anchor(name+'_HAND_L',arms['arm_left'],(0,.250,.063),anchor_kind='arm_rest'),
        'hand_right':_anchor(name+'_HAND_R',arms['arm_right'],(0,.250,.063),anchor_kind='arm_rest'),
    }
    clips=[
        _clip(name+'_slide',slide,'location',1,[(0,-.070),(1,.070)],0,'Seat carriage travel along fixed deck rails.'),
        _clip(name+'_recline',back,'rotation_euler',0,[(0,.09),(1,.25)],.09,'Seat back recline from mechanical pivot.'),
    ]
    for key,arm in arms.items():
        clips.append(_clip(name+'_'+key+'_fold',arm,'rotation_euler',0,[(0,0),(.4,1.35)],0,'Independent arm-rest hinge.'))
    pivots={'slide':slide,'recline':back,**arms}
    return _result(root,pivots,anchors,clips,lod,'Original adjustable pilot seat with physical shell, segmented upholstery, harness and mounting rails')


BUILDERS = dict(seat=create_seat,toggle=create_toggle,knob=create_knob,button=create_button,
                guard=create_guard,joystick=create_joystick,throttle=create_throttle,pedal=create_pedal)


def build_component(kind, name, materials, lod=0, **kwargs):
    """Convenience API; returns root, pivots, anchors and separate clip specs."""
    if kind not in BUILDERS:
        raise ValueError('Unknown Surveyor component: '+str(kind))
    if lod not in (0,1,2):
        raise ValueError('LOD must be 0, 1 or 2')
    return BUILDERS[kind](name,materials,lod,**kwargs)
