"""Editable glTF-friendly Surveyor cockpit materials for Blender 4.3+.

build_materials(texture_root) returns standard Principled BSDF materials.
Texture tiling/atlas-region assignment is made using each object's UV layer.
"""
from pathlib import Path
import bpy

def _material(name, color=(.3,.3,.3,1), roughness=.5, metallic=0):
    m=bpy.data.materials.new('SURVEYOR / '+name)
    m.use_nodes=True
    m.diffuse_color=color
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=color
    bs.inputs['Roughness'].default_value=roughness
    bs.inputs['Metallic'].default_value=metallic
    return m,bs

def _image(nodes,path,color=True):
    n=nodes.new('ShaderNodeTexImage')
    n.image=bpy.data.images.load(str(path),check_existing=True)
    n.image.colorspace_settings.name='sRGB' if color else 'Non-Color'
    n.interpolation='Linear'; n.extension='REPEAT'
    n.label=path.name
    return n

def build_materials(texture_root):
    root=Path(texture_root);out={}
    for name in ['shell_white','panel_dark','metal','rubber','fabric']:
        m,bs=_material(name);nodes=m.node_tree.nodes;links=m.node_tree.links
        base=_image(nodes,root/(name+'_basecolor.png'),True);base.location=(-620,220)
        orm=_image(nodes,root/(name+'_orm.png'),False);orm.location=(-620,-50)
        sep=nodes.new('ShaderNodeSeparateColor');sep.mode='RGB';sep.location=(-350,-35)
        norm=_image(nodes,root/(name+'_normal.png'),False);norm.location=(-620,-320)
        normal=nodes.new('ShaderNodeNormalMap');normal.location=(-290,-260);normal.inputs['Strength'].default_value=1
        links.new(base.outputs['Color'],bs.inputs['Base Color']);links.new(orm.outputs['Color'],sep.inputs['Color'])
        links.new(sep.outputs['Green'],bs.inputs['Roughness']);links.new(sep.outputs['Blue'],bs.inputs['Metallic'])
        links.new(norm.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
        m['origin']='Original deterministic periodic PBR; not scanned'
        out[name]=m
    glass,bs=_material('glass',(.78,.9,.94,1),.065,0)
    bs.inputs['Transmission Weight'].default_value=.94
    bs.inputs['IOR'].default_value=1.46
    glass['browser_note']='glTF KHR_materials_transmission, IOR. Needs a transmission-capable renderer; use alpha fallback if unavailable.'
    out['glass']=glass
    for k,color,strength in [('emissive_white',(.72,.83,.86,1),2.0),('emissive_amber',(1,.44,.09,1),1.7),('emissive_cyan',(.27,.71,.82,1),1.8)]:
        m,bs=_material(k,color,.36,.05)
        bs.inputs['Emission Color'].default_value=color
        bs.inputs['Emission Strength'].default_value=strength
        out[k]=m
    m,bs=_material('screen',(.005,.008,.01,1),.3,.0)
    im=_image(m.node_tree.nodes,root/'display_atlas.png',True);im.extension='EXTEND'
    m.node_tree.links.new(im.outputs['Color'],bs.inputs['Base Color'])
    m.node_tree.links.new(im.outputs['Color'],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.65
    m['telemetry']='Original static fictional demonstration; no live input'
    out['screen']=m
    m,bs=_material('label',(1,1,1,1),.8,0)
    im=_image(m.node_tree.nodes,root/'labels_atlas.png',True);im.extension='EXTEND'
    m.node_tree.links.new(im.outputs['Color'],bs.inputs['Base Color'])
    m.node_tree.links.new(im.outputs['Alpha'],bs.inputs['Alpha'])
    m.surface_render_method='DITHERED'
    out['label']=m
    return out
