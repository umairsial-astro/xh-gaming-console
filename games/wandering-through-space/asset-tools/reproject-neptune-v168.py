"""Build Neptune's orbital equirectangular map through Blender ray reprojection.

The original planar-UV raster approach was replaced because polar singularities
left uncovered areas. This wrapper preserves the existing build entry point and
uses the supplied mesh/UVs without changing the original GLB.
"""
from pathlib import Path
import shutil, subprocess, sys
base=Path(__file__).resolve().parent.parent/'assets/planetary/neptune'
blender=shutil.which('blender')
if not blender:raise SystemExit('Blender is required for Neptune mesh/UV reprojection')
subprocess.run([blender,'--background','--factory-startup','--threads','2','--python-exit-code','1','--python',str(base/'reproject_neptune.py'),'--','--out',str(base),*sys.argv[1:]],check=True)
