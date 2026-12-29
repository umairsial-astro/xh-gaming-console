"""Original fictional reserve carrier cosmetic model, not hardware design."""
import bpy, sys,math
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,metal,rough):
    a=bpy.data.materials.new(name);a.diffuse_color=(*color,1);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return a
an=material('Reserve / anodized satin frame',(.27,.31,.33),.78,.34)
g=material('Reserve / graphite protective trim',(.025,.033,.038),.05,.5)
r=material('Reserve / soft contact pads',(.018,.022,.024),0,.83)
a=material('Reserve / ochre safety marks',(.65,.37,.055),.12,.49)
w=material('Reserve / ivory stencil',(.72,.78,.76),0,.54)
def pos(p):return (p[0],-p[2],p[1])
def box(name,p,d,mat,b=.004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos(p));o=bpy.context.object;o.name=name;o.dimensions=(d[0],d[2],d[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
    if b:
        m=o.modifiers.new('Rounded authored art edges','BEVEL');m.width=b;m.segments=2 if tier=='high' else 1;a=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def tube(name,A,B,rad,mat):
    p,q=map(Vector,[pos(A),pos(B)]);bpy.ops.mesh.primitive_cylinder_add(vertices=16 if tier=='high' else 8,radius=rad,depth=(q-p).length,location=(p+q)/2);o=bpy.context.object;o.name=name;o.rotation_euler=(q-p).to_track_quat('Z','Y').to_euler();o.data.materials.append(mat);return o
def arch(name,x,y,z,rad,mat): # game-art retaining loop around native horizontal source
    pts=[(x,y+rad*math.cos(t),z+rad*math.sin(t))for t in [math.pi*i/12 for i in range(-6,7)]]
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=.006;c.bevel_resolution=1 if tier=='high' else 0;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*pos(q),1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(mat);return o
for tier in ['low','high']:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    # feet, base and fitted rail only: original native equipment is attached at runtime.
    box('Frame base', (0,.020,0),(.77,.018,.25),an,.006)
    for x in [-.32,.32]:
        for z in [-.087,.087]:box('Soft contact foot',(x,.005,z),(.074,.010,.056),r,.003)
    for x in [-.378,.378]:box('Rounded end protector',(x,.058,0),(.024,.068,.25),g,.005)
    for z in [-.117,.117]:box('Low cargo rim',(0,.044,z),(.734,.034,.018),g,.003)
    # source equipment support pads; horizontal tank axis runs from x=-.36 to+.1275.
    for x in [-.25,.015]:
        box('Tank support pad',(x,.030,0),(.035,.012,.182),r,.003)
        arch('Decorative native tank retention band',x,.120,0,.096,an)
        for z in [-.095,.095]:
            box('Retention foot',(x,.052,z),(.035,.045,.020),g,.003)
            tube('Retaining loop end',(x,.068,z),(x,.120,z),.006,an)
    # Battery occupies x .164.. .340. Keep its real front face and top grip exposed.
    for x in [.148,.352]:box('Power-module edge trim',(x,.056,0),(.018,.060,.155),g,.003)
    for z in [-.072,.072]:box('Battery locating toe',(.25,.036,z),(.185,.015,.017),r,.002)
    # Central actual carry loop on front side, not floating or hiding source.
    for x in [-.075,.075]:
        box('Carry eye mount',(x,.080,.117),(.027,.065,.024),an,.004)
        tube('Carry loop arm',(x,.095,.124),(x,.129,.133),.012,an)
    tube('Carry loop grasp',(-.075,.129,.133),(.075,.129,.133),.012,g)
    # safety markings near visible ends, genuine art, no fake gauge or hardware claims.
    for x in [-.34,.34]:box('Ochre end identification',(x,.049,.127),(.039,.020,.003),a,.001)
    box('Front identification plate',(-.225,.053,.128),(.138,.038,.003),g,.001)
    # Stencil aligned with front +Z (native coordinates; Blender -Y).
    bpy.ops.object.text_add(location=pos((-.225,.049,.130)),rotation=(math.pi/2,0,0));o=bpy.context.object;o.name='Original reserve stencil';o.data.body='RESERVE';o.data.size=.023;o.data.align_x='CENTER';o.data.extrude=0;o.data.materials.append(w)
    # convert curves and apply modifiers so exported mesh counts match source.
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.convert(target='MESH')
    for o in bpy.context.selected_objects:
        if o.type=='MESH':
            for p in o.data.polygons:p.use_smooth=True
    # Group by exact material for bounded draw calls.
    mats=list(bpy.data.materials)
    for mat in mats:
        obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==mat]
        if obs:
            bpy.ops.object.select_all(action='DESELECT')
            for o in obs:o.select_set(True)
            bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();obs[0].name=mat.name
    bpy.ops.wm.save_as_mainfile(filepath=str(out/('reserve-cassette-'+tier+'.blend')))
    bpy.ops.export_scene.gltf(filepath=str(out/('reserve-cassette-'+tier+'.glb')),export_format='GLB',export_apply=True,export_texcoords=True,export_normals=True,export_materials='EXPORT')
