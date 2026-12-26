"""Denoise actual Blender stills and compose the cockpit review sheet.

Run with ordinary Python after render_review_stills.py has finished:
    python3 source/compose_previews.py

Dependencies: NumPy and Pillow. Intel Open Image Denoise (oidn) is optional;
pass --no-denoise to compose the unfiltered actual renders without OIDN.
The native scene, model files and raw PNG renders are never modified.
"""
from pathlib import Path
import argparse
import hashlib
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

PACK = Path(__file__).resolve().parent.parent
PREVIEWS = PACK / "previews"
VIEWS = [
    ("cockpit-hero", "01  CUTAWAY", "Canopy isolated to reveal the connected interior."),
    ("cockpit-pilot", "02  PILOT VIEW", "Forward displays, switch guards and individual controls."),
    ("cockpit-assembly", "03  COMPLETE ASSEMBLY", "Glazing, roof structure, floor and integrated lighting."),
    ("cockpit-seat", "04  PHYSICAL SEAT", "Seat shell, upholstery, harness, arm rests and handgrips."),
]


def denoise(path):
    """Run OIDN RT on the display-linear version of a real rendered still."""
    try:
        import oidn
    except (ImportError, OSError) as exc:
        raise SystemExit(
            "Optional Intel OIDN is unavailable. Install the oidn Python package, "
            "or rerun with --no-denoise to compose the unfiltered actual renders."
        ) from exc
    image = Image.open(path).convert("RGB")
    srgb = np.asarray(image, dtype=np.float32) / 255.0
    linear = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4)
    linear = np.ascontiguousarray(linear, dtype=np.float32)
    output = np.empty_like(linear)
    device = oidn.NewDevice()
    oidn.CommitDevice(device)
    filt = oidn.NewFilter(device, "RT")
    try:
        h, w = linear.shape[:2]
        oidn.SetSharedFilterImage(filt, "color", linear, oidn.FORMAT_FLOAT3, w, h)
        oidn.SetSharedFilterImage(filt, "output", output, oidn.FORMAT_FLOAT3, w, h)
        oidn.CommitFilter(filt)
        oidn.ExecuteFilter(filt)
        error = oidn.GetDeviceError(device)
        if error:
            raise RuntimeError(f"OIDN failed with error {error}")
    finally:
        oidn.ReleaseFilter(filt)
        oidn.ReleaseDevice(device)
    output = np.maximum(output, 0)
    srgb_out = np.where(output <= .0031308, output * 12.92, 1.055 * output ** (1 / 2.4) - .055)
    return Image.fromarray(np.clip(np.rint(srgb_out * 255), 0, 255).astype(np.uint8))


def font(size, mono=False):
    name = "DejaVuSansMono.ttf" if mono else "DejaVuSans.ttf"
    return ImageFont.truetype(str(PACK / "source" / "fonts" / name), size)


def compose(use_denoise=True):
    sources = {}
    for stem, *_ in VIEWS:
        compact = PREVIEWS / (stem + "-delivery.png")
        sources[stem] = compact if compact.is_file() else PREVIEWS / (stem + ".png")
        if not sources[stem].is_file():
            raise FileNotFoundError(f"Finish the Blender render: {stem}.png")

    metadata = json.loads((PACK / "controls.json").read_text())
    sheet = Image.new("RGB", (2304, 1920), (11, 14, 19))
    draw = ImageDraw.Draw(sheet)
    white, grey, faint = (241, 244, 248), (165, 174, 187), (58, 66, 80)
    draw.text((72, 44), "X HORIZON  /  ASTRA ASSETS", fill=grey, font=font(25, True))
    draw.text((66, 91), "SURVEYOR COCKPIT", fill=white, font=font(88))
    draw.text((72, 202), "Original connected interior  ·  Editable Blender  ·  Three GLB levels of detail", fill=grey, font=font(28))
    draw.line((72, 267, 2232, 267), fill=faint, width=2)

    positions = [(72, 304), (1180, 304), (72, 1050), (1180, 1050)]
    evidence = []
    for (stem, heading, caption), (x, y) in zip(VIEWS, positions):
        source = sources[stem]
        clean = denoise(source) if use_denoise else Image.open(source).convert("RGB")
        clean_path = PREVIEWS / (stem + "-review.jpg")
        clean.save(clean_path, quality=95, subsampling=0, optimize=True)
        tile = Image.new("RGB", (1052, 610), (24, 29, 37))
        fitted = ImageOps.contain(clean, tile.size, Image.Resampling.LANCZOS)
        tile.paste(fitted, ((tile.width - fitted.width) // 2, (tile.height - fitted.height) // 2))
        sheet.paste(tile, (x, y))
        draw.rectangle((x, y, x + 1051, y + 609), outline=faint, width=1)
        draw.text((x, y + 632), heading, fill=white, font=font(29, True))
        draw.text((x, y + 678), caption, fill=grey, font=font(22))
        evidence.append({
            "source": source.relative_to(PACK).as_posix(),
            "source_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "review": clean_path.relative_to(PACK).as_posix(),
            "review_sha256": hashlib.sha256(clean_path.read_bytes()).hexdigest(),
            "dimensions": list(clean.size),
        })

    draw.line((72, 1790, 2232, 1790), fill=faint, width=2)
    stats = f"{len(metadata['components'])} assemblies   /   {len(metadata['animations'])} motion clips   /   {len(metadata['anchors'])} named anchors   /   {len(metadata['displays'])} mounted displays"
    draw.text((72, 1817), stats, fill=white, font=font(25, True))
    process = "Actual Blender renders, denoised for review." if use_denoise else "Actual Blender renders, without denoising."
    draw.text((72, 1864), process + " Instrument graphics contain simulated demonstration data.", fill=grey, font=font(22))
    out = PREVIEWS / "Astra-Cockpit.jpg"
    sheet.save(out, quality=95, subsampling=0, optimize=True)
    report = {
        "method": "Actual Blender Cycles renders; " + ("Intel OIDN RT denoise in display-linear color; " if use_denoise else "no denoising; ") + "Pillow contact-sheet layout.",
        "geometry_or_source_scene_changed": False,
        "image_generation_used": False,
        "sheet": out.relative_to(PACK).as_posix(),
        "sheet_sha256": hashlib.sha256(out.read_bytes()).hexdigest(),
        "sheet_dimensions": list(sheet.size),
        "views": evidence,
    }
    (PACK / "reports" / "preview_generation.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-denoise", action="store_true", help="Compose the real render images without optional OIDN filtering.")
    args = parser.parse_args()
    compose(use_denoise=not args.no_denoise)
