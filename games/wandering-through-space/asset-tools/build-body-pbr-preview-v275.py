"""Blender source scene of original authored Astra cosmetic parts only.
No raw third-party/user-uploaded source hull is duplicated. Native game preview
uses assembled original source; this scene is only editable original artwork.
"""
import bpy,json,math,sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).parent.parent
rows=json.loads((root/'authored-geometry.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
assets=root/'assets/station-v168'
images={}
def image(path,noncolor=False):
    p=str(path.resolve());k=(p,noncolor)
    if k not in images:
        i=bpy.data.images.load(p,check_existing=False);i.colorspace_settings.name='Non-Color' if noncolor else 'sRGB';i.pack();images[k]=i
    return images[k]
materials={};body_mats={}
def material(d):
    key=(d['name'],d['map'],tuple(d['color']),d['rough'],d['metal'])
    if key in materials:return materials[key]
    m=bpy.data.materials.new(d['name']+(' / '+d['map'] if d['map'] else ''));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;n.clear()
    out=n.new('ShaderNodeOutputMaterial');out.location=(560,80);bs=n.new('ShaderNodeBsdfPrincipled');bs.location=(250,80);l.new(bs.outputs['BSDF'],out.inputs['Surface'])
    base=tuple(d['color'])+(1,);bs.inputs['Base Color'].default_value=base;bs.inputs['Roughness'].default_value=d['rough'];bs.inputs['Metallic'].default_value=d['metal'];bs.inputs['Emission Color'].default_value=tuple(d['emissive'])+(1,);bs.inputs['Emission Strength'].default_value=d['emission']
    k=d['map']
    if k:
        paths={'body':assets/'body-pbr-v275/albedo-1024.webp','nose':assets/'nose-pod-finish-v260/nose-pod-satin.webp','wing':assets/'wing-cladding-v259/wing-satin.webp','pressure':assets/'cladding-v193/pressure-module-cladding.png','hall':assets/'cladding-v193/crew-hall-cladding.png'}
        tex=n.new('ShaderNodeTexImage');tex.image=image(paths[k]);tex.extension='EXTEND';tex.location=(-650,350);tex.label='Authored original color map'
        mul=n.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.inputs[1].default_value=base;mul.location=(-270,350);l.new(tex.outputs['Color'],mul.inputs[2]);l.new(mul.outputs['Color'],bs.inputs['Base Color'])
        if k=='body':
            rm=n.new('ShaderNodeTexImage');rm.image=image(assets/'body-pbr-v275/rough-metal-1024.webp',True);rm.extension='EXTEND';rm.location=(-650,20);rm.label='Packed authored roughness G / metallic B'
            sep=n.new('ShaderNodeSeparateColor');sep.mode='RGB';sep.location=(-330,20);l.new(rm.outputs['Color'],sep.inputs['Color']);l.new(sep.outputs['Green'],bs.inputs['Roughness']);l.new(sep.outputs['Blue'],bs.inputs['Metallic'])
            nm=n.new('ShaderNodeTexImage');nm.image=image(assets/'body-pbr-v275/normal-1024.webp',True);nm.extension='EXTEND';nm.location=(-650,-300);nm.label='Authored tangent-space normal (runtime top-row V)'
            ns=n.new('ShaderNodeSeparateColor');ns.mode='RGB';ns.location=(-370,-280);l.new(nm.outputs['Color'],ns.inputs['Color'])
            inv=n.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;inv.location=(-150,-380);l.new(ns.outputs['Green'],inv.inputs[1])
            co=n.new('ShaderNodeCombineColor');co.mode='RGB';co.location=(20,-270);l.new(ns.outputs['Red'],co.inputs['Red']);l.new(inv.outputs[0],co.inputs['Green']);l.new(ns.outputs['Blue'],co.inputs['Blue'])
            normal=n.new('ShaderNodeNormalMap');normal.space='TANGENT';normal.inputs['Strength'].default_value=.65;normal.location=(230,-260);l.new(co.outputs['Color'],normal.inputs['Color']);l.new(normal.outputs['Normal'],bs.inputs['Normal'])
            body_mats[m]=(bs,base,d['rough'],d['metal'],mul,sep,normal)
    materials[key]=m;return m
def v(a):return (a[0],-a[2],a[1])
for r in rows:
    vs=[v(r['pos'][i:i+3]) for i in range(0,len(r['pos']),3)];faces=[tuple(r['index'][i:i+3]) for i in range(0,len(r['index']),3)]
    mesh=bpy.data.meshes.new(r['name']);mesh.from_pydata(vs,[],faces);mesh.update();obj=bpy.data.objects.new(r['name'],mesh);scene.collection.objects.link(obj)
    if r['norm']:
        normals=[v(r['norm'][i:i+3]) for i in range(0,len(r['norm']),3)]
        try:mesh.normals_split_custom_set([normals[loop.vertex_index] for loop in mesh.loops])
        except:pass
        for poly in mesh.polygons:poly.use_smooth=True
    if r['uv']:
        layer=mesh.uv_layers.new(name='Authored source / top-row atlas');uv=r['uv']
        for loop in mesh.loops:
            i=loop.vertex_index;layer.data[loop.index].uv=(uv[2*i],1-uv[2*i+1])
    mesh.materials.append(material(r['material']))
# Product-review illumination, not game light or physical spacecraft simulation.
scene.world=bpy.data.worlds.new('Neutral studio review');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.045,.06,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,size,colour,target=(0,0,2)):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=colour;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;aim(o,target)
area('Large satin reflection key',(30,-50,65),125000,65,(1,.95,.86))
area('Cool long strip fill',(-34,55,32),78000,45,(.75,.86,1))
area('Rear rim',(-60,-20,28),65000,35,(1,.91,.76))
d=bpy.data.cameras.new('Original exterior material review');cam=bpy.data.objects.new('Original exterior material review',d);scene.collection.objects.link(cam);scene.camera=cam;d.lens=46
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=860;scene.render.resolution_y=560;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
def change(on):
    for m,(bs,base,r,metal,mul,sep,norm) in body_mats.items():
        l=m.node_tree.links
        for name in ['Base Color','Roughness','Metallic','Normal']:
            for link in list(bs.inputs[name].links):l.remove(link)
        bs.inputs['Base Color'].default_value=base;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=metal
        if on:l.new(mul.outputs['Color'],bs.inputs['Base Color']);l.new(sep.outputs['Green'],bs.inputs['Roughness']);l.new(sep.outputs['Blue'],bs.inputs['Metallic']);l.new(norm.outputs['Normal'],bs.inputs['Normal'])
views=[('shoulder',(42,-52,28),(9,0,7)),('aft',(-62,-46,30),(-18,0,7))]
for name,loc,target in views:
    cam.location=loc;aim(cam,target)
    for on in (False,True):
        change(on);scene.render.filepath=str(root/'previews'/('blender-'+name+('-after.png' if on else '-before.png')));bpy.ops.render.render(write_still=True)
change(True);cam.location=views[0][1];aim(cam,views[0][2])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/station-v168/body-pbr-v275/astra-original-body-material-v275.blend'),compress=True)
