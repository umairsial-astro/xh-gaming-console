#!/usr/bin/env python3
"""Recompute the cockpit fit reference from the repository's existing Surveyor mesh.

Requires Python 3 + numpy. Does not fetch anything or alter existing assets.
Decoded original geometry is kept in memory and is not copied into this pack.
"""
from __future__ import annotations
import argparse,base64,hashlib,json,subprocess
from pathlib import Path
import numpy as np

GAME=Path('games/wandering-through-space')
SOURCE=GAME/'assets/models/jazoone-ship-cut-high-v103.mjs'
REFERENCE_PATHS=[SOURCE,GAME/'src/jazoone-access-v103.mjs',GAME/'src/carrier-art-v117-dock.mjs',GAME/'src/ship-deck-v101.mjs',GAME/'src/pilot-controls-v117.mjs']
BASE_COMMIT='10239d00422069c36f698a294a89f14f349429f5'

def locate_repo(explicit=None):
    if explicit:return Path(explicit).resolve()
    for start in [Path.cwd(),Path(__file__).resolve().parent]:
        for p in [start,*start.parents]:
            if (p/SOURCE).is_file():return p
    raise FileNotFoundError('Pass --repo pointing to xh-gaming-console')

def load_source(repo):
    raw=(repo/SOURCE).read_bytes()
    data=json.loads(raw.decode().removeprefix('export default ').strip().rstrip(';'))
    vertices=[];faces=[];offset=0
    for p in data['parts']:
        xyz=np.frombuffer(base64.b64decode(p['p']),'<i2').reshape(-1,3).astype(np.float64)*p['scale']+np.array(p['pivot'])
        idx=np.frombuffer(base64.b64decode(p['i']),'<u2').reshape(-1,3).astype(np.int32)
        vertices.append(xyz);faces.append(idx+offset);offset+=len(xyz)
    return np.vstack(vertices),np.vstack(faces),data

class SourceRays:
    def __init__(self,vertices,faces):
        self.triangles=vertices[faces];self.v0=self.triangles[:,0]
        self.e1=self.triangles[:,1]-self.v0;self.e2=self.triangles[:,2]-self.v0
    def intersections(self,origin,direction):
        dr=np.asarray(direction,dtype=float);h=np.cross(dr,self.e2);a=np.einsum('ij,ij->i',self.e1,h);valid=np.abs(a)>1e-10
        inv=np.zeros_like(a);inv[valid]=1/a[valid];s=np.asarray(origin)-self.v0
        u=np.einsum('ij,ij->i',s,h)*inv;q=np.cross(s,self.e1);vv=np.einsum('j,ij->i',dr,q)*inv;t=np.einsum('ij,ij->i',self.e2,q)*inv
        good=valid&(u>=-1e-9)&(u<=1+1e-9)&(vv>=-1e-9)&(u+vv<=1+1e-9)&(t>=0)
        return np.unique(np.round(t[good],6))
    def deck_vertical(self,x,z):
        return self.intersections((-x,-10,-z),(0,1,0))-11.94

def n(v):return round(float(v),6)
def hull_position(deck):
    x,y,z=deck;return [-x,n(y+1.94),-z]

def measure(repo):
    vertices,faces,data=load_source(repo);rays=SourceRays(vertices,faces)
    # Source topology is only diagnostic; no watertight volume claim is made.
    welded,inverse=np.unique(np.round(vertices/.0003).astype(np.int64),axis=0,return_inverse=True)
    wf=inverse[faces];edges=np.sort(np.concatenate([wf[:,[0,1]],wf[:,[1,2]],wf[:,[2,0]]]),axis=1);edges=edges[edges[:,0]!=edges[:,1]]
    _,edge_counts=np.unique(edges,axis=0,return_counts=True)
    topology={'weld_grid_m':.0003,'welded_vertices':len(welded),'boundary_edges':int((edge_counts==1).sum()),'nonmanifold_edges_over_two_faces':int((edge_counts>2).sum()),'interpretation':'Source is not watertight at this weld grid; ray fit is a sampled envelope check, not closed-volume containment.'}
    profiles=[]
    for z in [-2.08,-2.6,-3.2,-3.8,-4.25,-4.45]:
        cross=[]
        for x in [-.12,.10,.35,.65,.95,1.2,1.38]:
            ys=rays.deck_vertical(x,z);above=ys[ys>.05];below=ys[ys<.05]
            cross.append({'deck_x_m':x,'floor_y_m':n(below[-1])if len(below)else None,'ceiling_y_m':n(above[0])if len(above)else None,'all_intersections_y_m':list(map(n,ys))})
        profiles.append({'deck_z_m':z,'cross_section':cross})
    centerline=[]
    for z in [-2.05,-2.60,-3.20,-3.55,-3.80,-4.25,-4.60]:
        ys=rays.deck_vertical(0,z);centerline.append({'deck_z_m':z,'all_intersections_y_m':list(map(n,ys))})
    helmet_roofs=[]
    for x in np.linspace(.4,.9,9):
        for z in np.linspace(-3.6,-3,13):
            hits=rays.deck_vertical(x,z);roof=hits[hits>1.28]
            if len(roof):helmet_roofs.append(n(roof[0]))
            else:raise ValueError('Source has no ceiling above helmet proxy')
    anchors={
        'seat_actor_reference':[.65,0,-3.55],
        'seat_cushion_top':[.65,.412,-3.10],
        'pilot_eye_reference':[.65,1.28,-3.24],
        'left_grip_pivot':[.30,.64,-3.58],
        'right_grip_pivot':[1.00,.64,-3.58],
        'rear_access_reference':[.65,.06,-2.08]
    }
    src=[]
    for p in REFERENCE_PATHS:
        b=(repo/p).read_bytes();src.append({'path':str(p),'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)})
    return {
        'schema_version':1,'reference_commit':BASE_COMMIT,'repository':'umairsial-astro/xh-gaming-console',
        'units':'metres assigned by existing game asset coordinates; not real-vehicle metrology',
        'method':'Decode source Int16 positions at stored scale, apply closed skin pivots, double-sided Moller-Trumbore ray/triangle intersections. Deduplicate intersections rounded to 1 micrometre for report stability, not accuracy.',
        'position_quantization_step_m':sorted(set(p['scale']for p in data['parts'])),
        'source_vertices_with_original_seams':len(vertices),'source_triangles_closed_reference':len(faces),'source_topology_diagnostic':topology,
        'source_bounds_hull_m':{'minimum':list(map(n,vertices.min(axis=0))),'maximum':list(map(n,vertices.max(axis=0))),'extent':list(map(n,np.ptp(vertices,axis=0)))},
        'source_files':src,
        'coordinates':{
            'deck':'X right, Y up, negative Z forward.',
            'hull':'Source root coordinates; Y up, positive Z nose.',
            'deck_to_hull':'[-deckX, deckY + 1.94, -deckZ]',
            'deck_to_hull_column_major':[ -1,0,0,0, 0,1,0,0, 0,0,-1,0, 0,1.94,0,1 ],
            'deck_to_blender':'[deckX,-deckZ,deckY]',
            'blend_mount':'MOUNT_SurveyorHull at Blender[0,0,1.94], Z rotation pi; GLB export is hull-root aligned.',
            'scale_note':'Cut source is already in root-space metres. Do not reapply legacy SHIP_SCALE1.15.'
        },
        'legacy_independent_interior':{
            'pilot_width_m':1.90,'pilot_height_m':2.18,'pilot_z_range_m':[-4.6,-2.05],
            'centerline_measured_source_intersections':centerline,
            'interpretation':'These legacy room dimensions are authored independently and cannot be treated as measured shell clearance. Existing carrier interior view deliberately hides the opaque exterior hull.'
        },
        'measured_cross_sections':profiles,
        'derived_authoring_recommendation':{
            'center_deck_x_m':.65,'initial_x_range_m':[-.12,1.38],'z_range_m':[-4.45,-2.08],
            'floor_top_deck_y_m':.06,'desired_surface_inset_m':.025,
            'description':'Low seated cockpit, tapered to actual mesh. Width and height must vary with source section; final geometry needs independent fit checks.',
            'reference_anchors':{k:{'deck_m':v,'hull_m':hull_position(v)}for k,v in anchors.items()}
        },
        'helmet_proxy_scan':{
            'deck_x_range_m':[.4,.9],'deck_z_range_m':[-3.6,-3.0],'top_y_m':1.52,
            'samples':len(helmet_roofs),'minimum_ceiling_y_m':min(helmet_roofs),
            'minimum_vertical_gap_m':n(min(helmet_roofs)-1.52),
            'scope':'Authored proxy only; not actual astronaut mesh or human-factors certification.'
        },
        'limitations':[
            'Reference mesh is exterior art, with no certified wall thickness or pressure-vessel interior.',
            'Finite source samples are not a continuous all-surface clearance guarantee. The final model fit checker is separate.',
            'Opaque source hull has no individually named transparent canopy panes. New inner glazing does not automatically create visible apertures through it.',
            'The shifted lower cockpit supplies new anchors; legacy centered door/player coordinates need deliberate host integration.',
            'Source hull geometry and textures are not included in new original cockpit deliverables.'
        ],
        'reference_credit':{'creator':'JazOone','title':'SpaceShip','url':'https://sketchfab.com/3d-models/spaceship-8dc6c42edd9e4ddeb9283bd5f47701fc','license':'CC BY 4.0 (as credited in existing repository)','use':'Existing owner-provided source measured for fit; not new cockpit geometry.'}
    }

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--repo');ap.add_argument('--output',default='measurement-report.json');args=ap.parse_args()
    repo=locate_repo(args.repo);result=measure(repo);out=Path(args.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({'output':str(out),'source_triangles':result['source_triangles_closed_reference'],'hull_extent_m':result['source_bounds_hull_m']['extent'],'helmet_proxy_min_gap_m':result['helmet_proxy_scan']['minimum_vertical_gap_m']}))
if __name__=='__main__':main()
