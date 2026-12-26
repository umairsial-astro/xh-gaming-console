"""Build the release manifest from validated, current cockpit files.

Run after exports, reports and review renders are final. The manifest does not
hash itself; every other distributed file is covered by its inventory.
"""
from collections import Counter
from pathlib import Path
import hashlib
import json
import struct

PACK = Path(__file__).resolve().parents[1]


def eligible(path):
    return (path.is_file() and not path.is_symlink()
            and "__pycache__" not in path.parts
            and path.suffix not in (".pyc", ".blend1", ".blend2")
            and path.name != "manifest.json")


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def glb_json(path):
    raw = path.read_bytes()
    assert raw[:4] == b"glTF"
    size, kind = struct.unpack_from("<II", raw, 12)
    assert kind == 0x4E4F534A
    return json.loads(raw[20:20 + size])


def main():
    controls = json.loads((PACK / "controls.json").read_text())
    reports = json.loads((PACK / "reports/export_validation.json").read_text())
    by_name = {record["file"]: record for record in reports}
    models, modules = [], []
    for group, target in (("models", models), ("modules", modules)):
        for path in sorted((PACK / group).glob("*.glb")):
            report = by_name[path.name]
            assert report["status"] == "PASS", path.name
            assert report["sha256"] == digest(path), f"Stale validation: {path.name}"
            assert report["bytes"] == path.stat().st_size
            gltf = glb_json(path)
            images = report["images"]
            record = {
                "file": path.relative_to(PACK).as_posix(),
                "bytes": report["bytes"], "sha256": report["sha256"],
                "triangles": report["triangles"], "nodes": report["nodes"],
                "meshes": report["meshes"], "materials": report["materials"],
                "mesh_primitives": sum(len(m["primitives"]) for m in gltf["meshes"]),
                "animation_count": len(gltf.get("animations", [])),
                "anchor_count": report["anchor_count"],
                "animations": [a["name"] for a in gltf.get("animations", [])],
                "extensions_used": gltf.get("extensionsUsed", []),
                "lights": len(gltf.get("extensions", {}).get("KHR_lights_punctual", {}).get("lights", [])),
                "embedded_images": images,
                "embedded_image_bytes": sum(i["bytes"] for i in images),
                "estimated_rgba8_texture_bytes_without_mipmaps": sum(i["size"][0] * i["size"][1] * 4 for i in images),
                "world_bounds_m": report["world_bounds_m"],
                "validation": "PASS",
            }
            if group == "models":
                record["lod"] = int(path.stem[-1])
            target.append(record)

    assert len(models) == 3 and len(modules) == 8
    assert all(m["animation_count"] == len(controls["animations"]) for m in models)
    assert all(m["anchor_count"] == len(controls["anchors"]) for m in models)
    assert models[0]["animations"] == models[1]["animations"] == models[2]["animations"]
    fit = json.loads((PACK / "reports/fit-light-equivalence.json").read_text())
    assert fit["status"] == "PASS"
    for record in fit["results"]:
        assert record["final_file_sha256"] == digest(PACK / record["file"])

    inventory = [{"path": p.relative_to(PACK).as_posix(), "bytes": p.stat().st_size,
                  "sha256": digest(p)} for p in sorted(PACK.rglob("*")) if eligible(p)]
    manifest = {
        "schema_version": 1, "asset_id": "xhorizon-surveyor-cockpit",
        "title": "Surveyor original cockpit asset pack", "version": "1.0.0",
        "authored_date": "2026-12-26", "branch": "astra-cockpit",
        "repository": "umairsial-astro/xh-gaming-console",
        "source_reference_commit": controls["source_base_commit"],
        "units": controls["units"], "complete_model_coordinate_frame": controls["coordinate_frame"],
        "complete_model_mount": "Identity transform under the Surveyor hull root; source mount is already included.",
        "deck_to_hull": controls["deck_to_hull"],
        "module_coordinate_frame": "Local mounting plane origin; glTF +Y up and -Z forward.",
        "counts": {"control_assemblies": len(controls["components"]),
                   "control_kinds": dict(Counter(c["kind"] for c in controls["components"])),
                   "clips_per_full_lod": len(controls["animations"]),
                   "anchors_per_full_lod": len(controls["anchors"]),
                   "static_demonstration_displays": len(controls["displays"]),
                   "standalone_modules": len(modules)},
        "native_source": "source/surveyor-cockpit.blend",
        "controls": "controls.json", "texture_atlas": "atlas.json",
        "lods": models, "modules": modules,
        "loading_guidance": {
            "one_complete_lod_at_a_time": True,
            "suggested_default": "LOD1; use LOD0 for close inspection and LOD2 for smaller screen coverage.",
            "decoder_dependency": "None; ordinary embedded glTF 2.0 geometry and images.",
            "texture_memory_note": "RGBA8 figures count each embedded image once, without mipmaps or renderer overhead; these are estimates, not measured GPU memory.",
            "draw_call_note": "Primitive counts are asset statistics. Actual renderer draw calls include transparency/transmission and lighting passes.",
        },
        "fit_validation": {"status": "PASS", "sampled_surface_points": fit["total_surface_samples_covered"],
                           "scope": "Dense source-art roof/floor/side envelope sampling at rest and through control clips; source hull is not watertight.",
                           "reports": ["reports/fit-lod0.json", "reports/fit-lod1.json", "reports/fit-lod2.json", "reports/fit-geometry-equivalence.json", "reports/fit-light-equivalence.json"]},
        "integration": {"gameplay_wiring_included": False, "live_telemetry_included": False,
                        "outer_hull_modified": False, "astronaut_mesh_included": False,
                        "displays": "Original fictional demonstration values; see DEMO/SIMULATED labels.",
                        "glazing": "Original inner glazing is provided; the existing opaque outer hull must be handled deliberately during host integration."},
        "credits": "CREDITS.md", "measurements": "MEASUREMENTS.md",
        "inventory": inventory,
        "inventory_summary": {"file_count_excluding_manifest": len(inventory),
                              "bytes_excluding_manifest": sum(f["bytes"] for f in inventory),
                              "hash_algorithm": "SHA-256", "self_hash_omitted": True},
    }
    (PACK / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps({"files": len(inventory) + 1, "lod_bytes": [m["bytes"] for m in models],
                      "triangles": [m["triangles"] for m in models], "status": "PASS"}))


if __name__ == "__main__":
    main()
