#!/usr/bin/env python3
"""Validate actual encoded pixels, metadata, seams, science policies and budgets."""
from pathlib import Path
import json,hashlib
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
m=json.loads((ROOT/'manifest.json').read_text());p=json.loads((ROOT/'presets.json').read_text())
source_ids={x['id'] for x in json.loads((ROOT/'SOURCES.json').read_text())['sources']}
prov=json.loads((ROOT/'PROVENANCE.json').read_text());provenance={x['path']:x for x in prov['assets']}
checks=0;errors=[];seams=[];budgets=[];paths={x['path']:x for x in m['assets']}
def check(truth,message):
    global checks
    checks+=1
    if not truth:errors.append(message)
for a in m['assets']:
    path=ROOT/a['path'];check(path.is_file(),f'Missing {a["path"]}')
    if not path.is_file():continue
    raw=path.read_bytes();im=Image.open(path);im.load();pixels=np.array(im)
    check(len(raw)==a['bytes'],f'Byte count mismatch {a["path"]}')
    check(hashlib.sha256(raw).hexdigest()==a['sha256'],f'Hash mismatch {a["path"]}')
    check(im.size==(a['width'],a['height']),f'Dimension mismatch {a["path"]}')
    check(a['path'] in provenance,f'No provenance {a["path"]}')
    check(set(a['science_source_ids'])<=source_ids,f'Unresolved source {a["path"]}')
    check(not a['measured_inputs'],f'Unexpected measured-pixel claim {a["path"]}')
    if a['kind'] in ('sky-panorama','star-panorama'):
        delta=int(np.abs(pixels[:,0].astype(int)-pixels[:,-1].astype(int)).max())
        check(delta==0,f'Horizontal seam {a["path"]}: {delta}')
        check(np.unique(pixels[0],axis=0).shape[0]==1,f'North pole varies {a["path"]}')
        check(np.unique(pixels[-1],axis=0).shape[0]==1,f'South pole varies {a["path"]}')
        seams.append({'path':a['path'],'horizontal_max_error_u8':delta,'pole_rows_uniform':True})
        if a['kind']=='sky-panorama':check(not pixels[im.height//2:].any(),f'Lower sky sentinel is nonblack {a["path"]}')
    if a['kind']=='cloud-density':
        check(im.mode=='RGBA',f'Cloud lacks alpha {a["path"]}')
        check(np.array_equal(pixels[:,0],pixels[:,-1]),f'Cloud S seam {a["path"]}')
        check(np.array_equal(pixels[0],pixels[-1]),f'Cloud T seam {a["path"]}')
    if a['kind'].startswith('particle-'):
        check(im.mode=='RGBA',f'Particle lacks alpha {a["path"]}')
        edge=np.concatenate([pixels[0,:,3],pixels[-1,:,3],pixels[:,0,3],pixels[:,-1,3]])
        tolerance=1 if a['kind']=='particle-art' else 0
        check(int(edge.max())<=tolerance,f'Particle edge alpha exceeds {tolerance}/255 {a["path"]}')
check(len(paths)==len(m['assets']),'Duplicate asset paths')
check(len(provenance)==len(paths),'Provenance count mismatch')
check(m['total_asset_bytes']==sum(a['bytes'] for a in m['assets']),'Manifest total differs')
for world in p['worlds']:
    id=world['id'];check(set(world['science_source_ids'])<=source_ids,f'World unresolved source {id}')
    if id in ('moon','mercury'):
        check(not world['cloud_layers'] and not world['horizon_scattering_enabled'] and not world['weather_wind_enabled'],f'Airless policy invalid: {id}')
        check(not world['particles']['atmospheric_dust'] and not world['particles']['storm_wisps'],f'Airless atmospheric particles: {id}')
    if id in ('venus','titan'):check(world['surface_stars_occluded'],f'Opaque low sky stars: {id}')
    if id in ('jupiter','saturn','uranus','neptune'):check(not world['walkable_ground'] and world['viewpoint']=='cloud-top-atmosphere-only',f'Giant ground: {id}')
    for tier in ('mobile','desktop'):
        for observer in ('low','high'):
            selected={world['panoramas'][observer][phase][tier] for phase in ('day','twilight')}
            selected|={world['lighting_ramp'],'luts/scattering-phase.png'}
            if not(observer=='low' and world['surface_stars_occluded']):selected.add(f'panoramas/synthetic-stars-{tier}.webp')
            if observer=='low':selected|={f'layers/{layer["map"]}-{tier}.webp' for layer in world['cloud_layers'][:m['tiers'][tier]['max_cloud_layers']]}
            check(selected<=set(paths),f'Unresolved path in {id}/{observer}/{tier}')
            gpu=sum(paths[x]['gpu_rgba8_bytes'] for x in selected if x in paths)
            download=sum(paths[x]['bytes'] for x in selected if x in paths)
            check(gpu<=m['tiers'][tier]['suggested_active_rgba8_bytes'],f'Budget exceeded {id}/{observer}/{tier}')
            budgets.append({'world':id,'observer':observer,'tier':tier,'download_bytes':download,'rgba8_bytes_no_mips':gpu,'rgba8_bytes_with_mips_approx':int(gpu*4/3)})
# The original Mars sunset has a localized blue region at the solar meridian.
a=np.array(Image.open(ROOT/'panoramas/mars-low-twilight-mobile.webp')).astype(float)
h,w=a.shape[:2];near=a[h//2-2,w//2];far=a[h//2-2,w//8]
check((near[2]-near[0])>(far[2]-far[0])+15,'Mars sunset blue region not localized near Sun')
result={'passed':not errors,'checks':checks,'errors':errors,'asset_count':len(paths),'world_count':len(p['worlds']),'total_texture_bytes':m['total_asset_bytes'],'panorama_seams':seams,'active_world_budgets':budgets,'scope':'Decoded file/provenance/data validation and budget arithmetic. Does not claim GPU/browser rendering or calibrated planetary radiometry.'}
(ROOT/'VALIDATION.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ('panorama_seams','active_world_budgets')}))
raise SystemExit(0 if not errors else 1)
