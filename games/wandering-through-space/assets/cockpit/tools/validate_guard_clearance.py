"""Check authored toggle/guard sweep clearance at every component LOD.

Run from the pack: blender -b -t 2 --python tools/validate_guard_clearance.py
An optional --output path follows Blender's -- argument separator.
"""
import bpy,sys,json,math,argparse
from pathlib import Path
from mathutils.bvhtree import BVHTree
PACK=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(PACK/'source'))
import controls

parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=PACK/'reports/guard_clearance.json')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])

def world_mesh(ob):
 graph=bpy.context.evaluated_depsgraph_get()
 ev=ob.evaluated_get(graph);mesh=ev.to_mesh();mesh.calc_loop_triangles()
 verts=[ev.matrix_world@v.co for v in mesh.vertices]
 faces=[tuple(t.vertices) for t in mesh.loop_triangles]
 ev.to_mesh_clear()
 return verts,faces

def bvh(ob):
 v,f=world_mesh(ob)
 return BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=1e-7)

results=[]
for lod in range(3):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 toggle=controls.create_toggle('SWITCH',{},lod)
 guard=controls.create_guard('GUARD',{},lod)
 moving=[o for o in toggle['pivots']['toggle'].children_recursive if o.type=='MESH']
 guard_meshes=[o for o in guard['root'].children_recursive if o.type=='MESH']
 roof=bpy.data.objects['GUARD_cover_roof']
 min_gap=999;sample_pairs=0;collisions=[]
 for a in [-.45+i*.1125 for i in range(9)]:
  toggle['pivots']['toggle'].rotation_euler.x=a
  guard['pivots']['hinge'].rotation_euler.x=0
  bpy.context.view_layer.update()
  top=max(v.z for o in moving for v in world_mesh(o)[0])
  bottom=min(v.z for v in world_mesh(roof)[0])
  min_gap=min(min_gap,bottom-top)
  for h in [i*1.88/16 for i in range(17)]:
   guard['pivots']['hinge'].rotation_euler.x=h
   bpy.context.view_layer.update()
   for gm in guard_meshes:
    gb=bvh(gm)
    for tm in moving:
     sample_pairs+=1
     if gb.overlap(bvh(tm)):
      collisions.append({'guard':gm.name,'toggle':tm.name,'toggle_angle':a,'guard_angle':h})
 assert min_gap>=.002,(lod,min_gap)
 assert not collisions,(lod,collisions[:5])
 results.append({'lod':lod,'toggle_angle_samples':9,'guard_angle_samples':17,'mesh_pair_tests':sample_pairs,'closed_minimum_roof_gap_m':min_gap,'surface_intersections':0,'status':'PASS'})
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps(results))
