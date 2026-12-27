"""Build the Uranus runtime asset in Blender 4.3+; no third-party Python modules.

First conversion (the supplied atlas is NOT an equirectangular map):
  blender --background --threads 2 --python build_uranus.py -- --archive /path/to/uranus.zip
Rebuild from the checked-in, converted map:
  blender --background --threads 2 --python build_uranus.py

The .blend uses Blender Z-up. GLB export converts to Y-up. Neither contains the
97.77-degree axial tilt: the runtime applies that once to the whole asset.
"""
import argparse
import hashlib
import json
import math
import sys
import tempfile
import zipfile
from array import array
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent
EQ_KM, POLAR_KM = 25559.0, 24973.0
RATIO = POLAR_KM / EQ_KM
MAP = ROOT / "uranus-clouds-2k.jpg"

# NASA PDS Ring-Moon Systems Node, uranus_rings_table.html. Radial widths are
# tabulated representative widths, not an epoch-dependent ellipse ephemeris.
# name, centre radius km, width km, normal optical depth, component kind.
RINGS = [
    ("Zeta_CC", 30863, 8050, .0001, "extension"),
    ("Zeta_C", 36639, 2960, .0005, "extension"),
    ("Dust_Sheet", 38440, 23200, .005, "sheet"),
    ("Zeta", 39600, 3500, .0045, "named"),
    ("6", 41838, 1.53, .3, "named"),
    ("5", 42234, 2.28, .5, "named"),
    ("4", 42571, 2.33, .3, "named"),
    ("Alpha_4", 43027, 3353, .002, "extension"),
    ("Alpha", 44718, 8.46, .4, "named"),
    ("Beta_Alpha", 44879, 312, .002, "extension"),
    ("Beta", 45661, 9.49, .3, "named"),
    ("Eta_C", 47201, 40, .02, "extension"),
    ("Eta", 47176, 1.6, .4, "named"),
    ("Gamma", 47627, 2.15, .3, "named"),
    ("Delta_C", 48289, 15, .03, "extension"),
    ("Delta", 48300, 4.6, .5, "named"),
    ("Lambda_C", 49936, 3.1, .15, "extension"),
    ("Lambda", 50024, 2.3, .1, "named"),
    ("Epsilon", 51149, 58.1, 1.0, "named"),
    ("Nu", 67300, 3800, .0000056, "named"),
    ("Mu", 97700, 17000, .0000085, "named"),
]


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def geographic_uv(mesh, name="Equirectangular"):
    """Use geocentric latitude of the unflattened reference sphere, north at v=1."""
    uv = mesh.uv_layers.new(name=name)
    for face in mesh.polygons:
        coords = []
        for li in face.loop_indices:
            co = mesh.vertices[mesh.loops[li].vertex_index].co
            n = Vector((co.x, co.y, co.z / RATIO)).normalized()
            coords.append([(math.atan2(n.y, n.x) / (2 * math.pi) + .5) % 1,
                           .5 + math.asin(max(-1, min(1, n.z))) / math.pi])
        if max(p[0] for p in coords) - min(p[0] for p in coords) > .5:
            for p in coords:
                if p[0] < .5:
                    p[0] += 1
        # The pole has no unique longitude; use its face's neighbouring meridian.
        for j, p in enumerate(coords):
            if p[1] < .00001 or p[1] > .99999:
                other = [q[0] for k, q in enumerate(coords) if k != j]
                p[0] = sum(other) / len(other)
        for li, p in zip(face.loop_indices, coords):
            uv.data[li].uv = p
    mesh.uv_layers.active = uv
    uv.active_render = True
    return uv


def repair_unfilled_bake_pixels(image):
    """Fill only black UV-raster holes at the pole/seam from the same latitude.

    The deliberately pale source mix guarantees real pixels exceed this linear
    threshold. This is UV edge padding, not invented atmospheric observations.
    """
    width, height = image.size
    pixels = array("f", [0]) * (width * height * 4)
    image.pixels.foreach_get(pixels)
    patched = 0
    for y in range(height):
        row = y * width * 4
        mid = row + (width // 2) * 4
        reference = pixels[mid:mid+4]
        for x in range(width):
            i = row + x * 4
            if max(pixels[i], pixels[i+1], pixels[i+2]) < .46:
                pixels[i:i+4] = reference
                patched += 1
    if patched:
        image.pixels.foreach_set(pixels)
        image.update()
    return patched


def bake_uploaded_atlas(archive):
    """Retain uploaded atmospheric markings through their real FBX UV layout."""
    with tempfile.TemporaryDirectory(prefix="xh-uranus-") as temp:
        base = Path(temp)
        with zipfile.ZipFile(archive) as z:
            for member in ("source/uranus.fbx", "textures/Uv1_uranus1_diff.png"):
                with z.open(member) as src:
                    target = base / Path(member).name
                    target.write_bytes(src.read())
        bpy.ops.import_scene.fbx(filepath=str(base / "uranus.fbx"))
        source = bpy.data.objects.get("uranus1_A")
        if source is None:
            raise RuntimeError("Expected uploaded uranus1_A globe is missing")
        # Discard parent transforms, which include the source's axial tilt.
        source.parent = None
        source.matrix_world = Matrix.Identity(4)
        for obj in list(bpy.data.objects):
            if obj != source:
                bpy.data.objects.remove(obj, do_unlink=True)
        mins = [min(v.co[i] for v in source.data.vertices) for i in range(3)]
        maxs = [max(v.co[i] for v in source.data.vertices) for i in range(3)]
        center = Vector([(a + b) * .5 for a, b in zip(mins, maxs)])
        for v in source.data.vertices:
            p = v.co - center
            p.z /= RATIO
            p.normalize()
            v.co = (p.x, p.y, p.z * RATIO)

        original_uv = source.data.uv_layers[0].name
        geographic_uv(source.data)
        mat = bpy.data.materials.new("Atlas_reprojection_only")
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        emission = nodes.new("ShaderNodeEmission")
        image = nodes.new("ShaderNodeTexImage")
        image.image = bpy.data.images.load(str(base / "Uv1_uranus1_diff.png"))
        mapping = nodes.new("ShaderNodeUVMap")
        mapping.uv_map = original_uv
        links.new(mapping.outputs["UV"], image.inputs["Vector"])
        # Artistic visible-light treatment: preserve low-contrast uploaded detail
        # while removing its very saturated blue/cyan. This is not a calibrated
        # reflectance map or an assertion of a present-day cloud configuration.
        hue = nodes.new("ShaderNodeHueSaturation")
        hue.inputs["Saturation"].default_value = .18
        links.new(image.outputs["Color"], hue.inputs["Color"])
        mix = nodes.new("ShaderNodeMixRGB")
        mix.blend_type = "MIX"
        mix.inputs[0].default_value = .20
        mix.inputs[1].default_value = (.36, .61, .61, 1)
        links.new(hue.outputs["Color"], mix.inputs[2])
        links.new(mix.outputs[0], emission.inputs["Color"])
        links.new(emission.outputs[0], out.inputs["Surface"])
        target = bpy.data.images.new("Uranus_Equirectangular_2K", width=2048, height=1024, alpha=False)
        target.generated_color = (.56, .73, .73, 1)
        destination = nodes.new("ShaderNodeTexImage")
        destination.image = target
        nodes.active = destination
        source.data.materials.clear()
        source.data.materials.append(mat)
        activate(source)
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        scene.cycles.samples = 1
        scene.render.bake.margin = 24
        scene.render.bake.use_clear = True
        bpy.ops.object.bake(type="EMIT")
        repair_unfilled_bake_pixels(target)
        target.filepath_raw = str(MAP)
        target.file_format = "JPEG"
        target.save()
        provenance = {
            "archive": Path(archive).name,
            "archiveSha256": hashlib.sha256(Path(archive).read_bytes()).hexdigest(),
            "meshSource": "source/uranus.fbx: uranus1_A",
            "textureSource": "textures/Uv1_uranus1_diff.png",
            "textureInputSize": [2048, 2048],
            "textureOutputSize": [2048, 1024],
            "inputMapping": "UV atlas, sampled using UVChannel_1",
            "outputMapping": "equirectangular, north up, arbitrary prime meridian",
            "sourceAuthor": None, "sourceLicense": None, "sourceObservationEpoch": None,
            "notice": "Upload had no author/license file. Source attribution is unknown, not assumed public domain.",
            "changes": ["removed inherited source parent tilt", "normalized ellipsoid to equatorial radius 1 and polar/equatorial ratio 24973/25559", "rebaked the actual atlas UV into equirectangular map", "reduced saturated blue contrast to an illustrative pale cyan", "replaced dense ring geometry with separately cited radial annuli", "omitted unrelated Miranda object"],
        }
        (ROOT / "provenance.json").write_text(json.dumps(provenance, indent=2) + "\n")


def make_material(name, color, roughness=1, alpha=1):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Specular IOR Level"].default_value = .12
    bsdf.inputs["Alpha"].default_value = alpha
    m.diffuse_color = (*color, alpha)
    if alpha < 1:
        m.surface_render_method = "DITHERED"
        m.use_transparency_overlap = False
    m.use_backface_culling = False
    return m


def make_globe():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1)
    obj = bpy.context.object
    obj.name = "Uranus_Cloud_Deck"
    for v in obj.data.vertices:
        v.co.z *= RATIO
    # Reuse the same mapping convention as the atlas bake, not Blender's default
    # seam, so the separate equirectangular map and GLB agree.
    while obj.data.uv_layers:
        obj.data.uv_layers.remove(obj.data.uv_layers[0])
    geographic_uv(obj.data)
    for face in obj.data.polygons:
        face.use_smooth = True
    mat = make_material("Uranus_Pale_Cyan_Methane_Atmosphere", (1, 1, 1))
    image = bpy.data.images.load(str(MAP))
    image.colorspace_settings.name = "sRGB"
    if repair_unfilled_bake_pixels(image):
        image.filepath_raw = str(MAP)
        image.file_format = "JPEG"
        image.save()
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.extension = "REPEAT"
    mat.node_tree.links.new(tex.outputs["Color"], mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
    obj.data.materials.append(mat)
    obj["physical_reference"] = "Atmospheric reference ellipsoid at 1 bar, not solid ground"
    obj["equatorial_radius_km"] = EQ_KM
    obj["polar_radius_km"] = POLAR_KM
    obj["tilt_baked"] = False
    return obj


def make_ring(name, radius_km, width_km, tau, kind):
    # Width is physical, with no minimum screen-width enlargement. Thus several
    # rings are subpixel in wide shots. Alpha is 1-exp(-normal optical depth), a
    # reference approximation, not solved angle-dependent particle scattering.
    inner, outer = (radius_km - width_km / 2) / EQ_KM, (radius_km + width_km / 2) / EQ_KM
    segs = 384 if width_km < 100 else 192
    vertices = []
    for k in range(segs):
        theta = 2 * math.pi * k / segs
        for r in (inner, outer):
            vertices.append((r * math.cos(theta), r * math.sin(theta), 0))
    faces = [(2*k, 2*k+1, (2*((k+1) % segs))+1, 2*((k+1) % segs)) for k in range(segs)]
    mesh = bpy.data.meshes.new("Uranus_Ring_" + name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Uranus_Ring_" + name, mesh)
    bpy.context.collection.objects.link(obj)
    # Most classical rings are exceptionally dark. Dust ring tint is illustrative.
    color = (.018, .017, .016) if name == "Epsilon" else (.015, .015, .015)
    if name == "Nu":
        color = (.017, .012, .011)
    elif name == "Mu":
        color = (.011, .015, .020)
    mat = make_material("Uranus_" + name + "_Dark_Particles", color, alpha=1-math.exp(-tau))
    obj.data.materials.append(mat)
    obj["radius_km"], obj["width_km"], obj["normal_optical_depth"] = radius_km, width_km, tau
    obj["component"] = kind
    obj["reference"] = "https://pds-rings.seti.org/uranus/uranus_rings_table.html"
    return obj


def point_at(obj, target=(0, 0, 0)):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--skip-render", action="store_true")
    opts = parser.parse_args(args)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if opts.archive:
        bake_uploaded_atlas(opts.archive.resolve())
        bpy.ops.wm.read_factory_settings(use_empty=True)
    if not MAP.exists():
        raise RuntimeError("Converted cloud map is missing: supply --archive /path/to/uranus.zip")
    scene = bpy.context.scene
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 2
    root = bpy.data.objects.new("Uranus_Asset", None)
    bpy.context.collection.objects.link(root)
    root["equatorial_radius"] = 1.0
    root["polar_radius"] = RATIO
    root["tilt_baked"] = False
    root["opaque_cloud_base"] = True
    root["landable"] = False
    globe = make_globe()
    globe.parent = root
    for entry in RINGS:
        make_ring(*entry).parent = root
    asset_objects = [root] + list(root.children)
    bpy.ops.object.select_all(action="DESELECT")
    for o in asset_objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = globe
    bpy.ops.export_scene.gltf(filepath=str(ROOT / "uranus.glb"), export_format="GLB",
                              use_selection=True, export_yup=True, export_apply=True,
                              export_cameras=False, export_lights=False,
                              export_extras=True, export_image_format="JPEG", export_jpeg_quality=92)

    # Studio preview: globe/equator are NOT tilted in the saved model. Camera
    # orientation alone makes the narrow rings readable. Physical Sun distance
    # and exposure are intentionally not photometric simulation parameters.
    world = bpy.data.worlds.new("Deep_Space")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.004, .006, .012, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .12
    scene.world = world
    key = bpy.data.lights.new("Preview_Sun", "AREA")
    key.energy, key.size = 800, 5
    key_obj = bpy.data.objects.new("Preview_Sun", key)
    bpy.context.collection.objects.link(key_obj)
    key_obj.location = (-3, -4, 5)
    point_at(key_obj)
    fill = bpy.data.lights.new("Preview_Fill", "AREA")
    fill.energy, fill.size = 45, 4
    fill_obj = bpy.data.objects.new("Preview_Fill", fill)
    bpy.context.collection.objects.link(fill_obj)
    fill_obj.location = (4, 1, 3)
    point_at(fill_obj)
    camera = bpy.data.objects.new("Preview_Camera", bpy.data.cameras.new("Preview_Camera"))
    bpy.context.collection.objects.link(camera)
    camera.location = (3, -6, 3)
    point_at(camera)
    camera.data.type, camera.data.ortho_scale = "ORTHO", 5.1
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    # Some distribution builds have no OpenImageDenoise; 64 samples remains
    # portable and clean for this simple diffuse studio scene.
    scene.cycles.samples = 64
    scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = 1100, 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"
    scene.render.filepath = str(ROOT / "uranus-preview.png")
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "uranus.blend"), compress=True)
    if not opts.skip_render:
        bpy.ops.render.render(write_still=True)
    stats = {
        "blenderVersion": bpy.app.version_string,
        "glbBytes": (ROOT / "uranus.glb").stat().st_size,
        "globeVertices": len(globe.data.vertices),
        "globeTriangles": sum(len(p.vertices)-2 for p in globe.data.polygons),
        "assetMeshCount": len([o for o in asset_objects if o.type == "MESH"]),
        "totalTriangles": sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in asset_objects if o.type == "MESH"),
        "equatorialRadius": 1.0, "polarRadius": RATIO, "glbUpAxis": "Y",
        "tiltBaked": False, "textureSize": [2048, 1024],
        "namedRings": 13, "additionalDustComponents": 8,
        "rings": [{"name":n,"radiusKm":r,"widthKm":w,"normalOpticalDepth":t,"component":k} for n,r,w,t,k in RINGS],
    }
    (ROOT / "build-manifest.json").write_text(json.dumps(stats, indent=2) + "\n")
    print("URANUS_BUILD", json.dumps(stats))


if __name__ == "__main__":
    main()
