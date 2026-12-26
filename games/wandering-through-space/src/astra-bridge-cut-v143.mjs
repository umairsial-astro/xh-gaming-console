// Source Blender inspection identified exactly 23 obsolete generic approach
// desk objects in Astra deck "control", excluding the separately licensed
// actual pilot seat and all pressure shell/deck/window geometry.
export const OLD_BRIDGE_DESK=Object.freeze({Basalt:72,Ceramic:12,Aluminium:48,Ice:108,Amber:36});
export function cutOldBridgeDesk(id,part,positions,indices){
 if(id!=='control'||!OLD_BRIDGE_DESK[part.material])return {indices,removed:0};const keep=[],p=part.pivot;let removed=0;
 for(let i=0;i<indices.length;i+=3){let inside=true;for(let j=0;j<3;j++){const k=indices[i+j]*3,x=positions[k]+p[0],y=positions[k+1]+p[1],z=positions[k+2]+p[2];if(x<10.665||x>13.335||y<-.005||y>1.735||z<1.785||z>2.815)inside=false;}if(inside)removed++;else keep.push(indices[i],indices[i+1],indices[i+2]);}
 if(removed!==OLD_BRIDGE_DESK[part.material])throw Error('Unexpected source bridge desk face count '+part.material+' '+removed);
 return {indices:Uint16Array.from(keep),removed};
}
