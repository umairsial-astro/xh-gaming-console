// The original authored garage roof cap had stale object matrix_world on export.
// Source Blender placed it at game Z=8.60m but exported it at Z=0.
// The exact low/high source component is contiguous; all other vertices, indices,
// normals and material assignments remain unchanged.
const ranges={low:{vertices:8840,triangles:4428,start:8016,end:8455,count:440},high:{vertices:13488,triangles:7948,start:12058,end:13055,count:998}};
export const ASTRA_CAP_SHIFT_M=8.600387102460104;
export function relocateGarageCap(parts,part,positions,lod){
 if(part?.section!=='shell'||part?.material!=='panelDark')return false;
 const r=ranges[lod];if(!r||part.vertices!==r.vertices||part.triangles!==r.triangles||positions.length!==r.vertices*3||Math.abs(part.scale-.0011173687283954922)>1e-10)return false;
 // Validate exact source bounds, refusing to alter other future geometry.
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=r.start;i<=r.end;i++)for(let j=0;j<3;j++){const v=positions[i*3+j]+part.pivot[j];lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v);}
 if(lo.some((v,j)=>Math.abs(v-[-35.2,3.381,-2.6][j])>.025)||hi.some((v,j)=>Math.abs(v-[-25.4,4.299,2.6][j])>.025))return false;
 for(let i=r.start;i<=r.end;i++)positions[i*3+2]+=ASTRA_CAP_SHIFT_M;
 return true;
}
