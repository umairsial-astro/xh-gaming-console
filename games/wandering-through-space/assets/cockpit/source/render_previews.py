"""Render the saved editable cockpit, then retain a useful native review camera.

blender -b -t 8 --python source/render_previews.py
The hero is an explicitly isolated cutaway. Other stills show the full assembly.
"""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

SOURCE=Path(__file__).resolve().parent;PACK=SOURCE.parent
sys.path.insert(0,str(SOURCE))
from build_cockpit import render_preview, descendants

bpy.ops.wm.open_mainfile(filepath=str(SOURCE/'surveyor-cockpit.blend'))
root=bpy.data.objects['MOUNT_SurveyorHull']
for ob in list(bpy.data.objects):
    if ob.name.startswith('REVIEW_'):bpy.data.objects.remove(ob,do_unlink=True)

render_preview(root,PACK/'previews/cockpit-pilot.png',(-.65,-3.20,3.235),(-.65,-4.16,2.97),20,(1104,736),192)
render_preview(root,PACK/'previews/cockpit-seat.png',(-.65,-4.02,3.12),(-.65,-3.0,2.60),28,(1024,768),160)
render_preview(root,PACK/'previews/cockpit-assembly.png',(-3.7,-.35,5.2),(-.65,-3.24,2.85),38,(1120,840),160)
hidden=[o for o in descendants(root) if o.type=='MESH' and o.name.startswith(('CANOPY_','GLASS_','LINER_R_','SERVICE_R_','LIGHT_strip_'))]
for ob in hidden:ob.hide_render=True
render_preview(root,PACK/'previews/cockpit-hero.png',(-3.2,-.4,4.9),(-.65,-3.24,2.75),35,(1280,888),192,keep_studio=True)
for ob in hidden:ob.hide_render=False

scene=bpy.context.scene;cam=scene.camera
cam.location=(-3.7,-.35,5.2);cam.rotation_euler=(Vector((-.65,-3.24,2.85))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=38
scene.render.filepath='//../previews/cockpit-assembly.png'
bpy.ops.object.select_all(action='DESELECT');root.select_set(True);bpy.context.view_layer.objects.active=root
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active;space.region_3d.view_location=(-.65,-3.24,2.85)
            space.region_3d.view_distance=4.4;space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            space.clip_start=.01;space.clip_end=100
bpy.ops.file.pack_all();bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'surveyor-cockpit.blend'),compress=True)
print('REVIEW_RENDERS_AND_NATIVE_CAMERA_COMPLETE',flush=True)
