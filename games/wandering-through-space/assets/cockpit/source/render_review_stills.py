"""Render compact delivery stills without saving or changing the source scene.

blender -b -t 4 --python source/render_review_stills.py
Use compose_previews.py afterwards for OIDN noise reduction and the contact sheet.
"""
from pathlib import Path
import hashlib
import sys
try:
    import bpy
except ImportError as exc:
    raise SystemExit(
        "Blender is required. Install Blender and run: "
        "blender -b -t 4 --python source/render_review_stills.py"
    ) from exc

SOURCE = Path(__file__).resolve().parent
PACK = SOURCE.parent
sys.path.insert(0, str(SOURCE))
from build_cockpit import render_preview, descendants

native = SOURCE / "surveyor-cockpit.blend"
source_hash = hashlib.sha256(native.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(native))
root = bpy.data.objects["MOUNT_SurveyorHull"]
for obj in list(bpy.data.objects):
    if obj.name.startswith("REVIEW_"):
        bpy.data.objects.remove(obj, do_unlink=True)

render_preview(root, PACK / "previews/cockpit-seat-delivery.png",
               (-.65, -4.02, 3.12), (-.65, -3.0, 2.60), 28, (960, 720), 48)
render_preview(root, PACK / "previews/cockpit-assembly-delivery.png",
               (-3.7, -.35, 5.2), (-.65, -3.24, 2.85), 38, (1000, 750), 48)
hidden = [o for o in descendants(root) if o.type == "MESH" and
          o.name.startswith(("CANOPY_", "GLASS_", "LINER_R_", "SERVICE_R_", "LIGHT_strip_"))]
for obj in hidden:
    obj.hide_render = True
render_preview(root, PACK / "previews/cockpit-hero-delivery.png",
               (-3.2, -.4, 4.9), (-.65, -3.24, 2.75), 35, (1080, 750), 48)
print("DELIVERY_RENDERS_COMPLETE", flush=True)
print("SOURCE_SCENE_HASH", source_hash, flush=True)
print("SOURCE_SCENE_UNCHANGED", hashlib.sha256(native.read_bytes()).hexdigest() == source_hash, flush=True)
