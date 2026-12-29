import * as T from '../vendor/three/three.module.min.js';

// Visual-only trim on the four original authored interior lining panels
// that overlap the existing transparent garage viewport. The collision
// layout, glass, outside skin, original model file and source materials
// are untouched. Clip source triangles at the real optical opening,
// preserving original positions, UVs and normals outside the opening.
const near=(a,b,e=.002)=>Math.abs(a-b)<e;
const names=['Garage_White_Panel003','Garage_White_Panel004','Garage_White_Panel005','Garage_White_Panel006'];
function trimGeometry(g,lower,upper){
 const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ix=g.index;
 const out={position:[],normal:[],uv:[]};
 const vertex=i=>({p:new T.Vector3().fromBufferAttribute(p,i),n:new T.Vector3().fromBufferAttribute(n,i),uv:new T.Vector2().fromBufferAttribute(u,i)});
 const lerp=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)});
 const push=v=>{out.position.push(...v.p.toArray());out.normal.push(...v.n.toArray());out.uv.push(...v.uv.toArray());};
 const tri=(a,b,c)=>{if(b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).lengthSq()<1e-14)return;push(a);push(b);push(c);};
 for(const [y,sign] of [[lower,-1],[upper,1]]){
  const edge=[];
  for(let i=0;i<ix.count;i+=3){
   const vs=[vertex(ix.getX(i)),vertex(ix.getX(i+1)),vertex(ix.getX(i+2))],poly=[];
   for(let j=0;j<3;j++){
    const a=vs[j],b=vs[(j+1)%3],da=(a.p.y-y)*sign,db=(b.p.y-y)*sign;
    if(da>=0)poly.push(a);
    if((da<0)!==(db<0)){const v=lerp(a,b,da/(da-db));v.p.y=y;poly.push(v);if(!edge.some(q=>q.distanceToSquared(v.p)<1e-12))edge.push(v.p.clone());}
   }
   for(let j=1;j+1<poly.length;j++)tri(poly[0],poly[j],poly[j+1]);
  }
  // The thin beveled original panel is convex at the two cut planes.
  // Close only its newly exposed trim edge, never the viewport.
  if(edge.length<4)return null;
  const c=edge.reduce((s,v)=>s.add(v),new T.Vector3()).multiplyScalar(1/edge.length);c.y=y;
  edge.sort((a,b)=>Math.atan2(a.z-c.z,a.x-c.x)-Math.atan2(b.z-c.z,b.x-c.x));
  const v=p=>({p,n:new T.Vector3(0,-sign,0),uv:new T.Vector2((p.x+.92)/1.84,(p.z+.0225)/.045)});
  for(let i=0;i<edge.length;i++){
   const a=edge[i],b=edge[(i+1)%edge.length];
   if(sign===1)tri(v(c),v(a),v(b));else tri(v(c),v(b),v(a));
  }
 }
 const geo=new T.BufferGeometry();for(const [k,a] of Object.entries(out))geo.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));
 geo.setIndex(Array.from({length:out.position.length/3},(_,i)=>i));geo.computeBoundingBox();geo.computeBoundingSphere();return geo;
}
export function trimAstraGarageWindow(detail,garage){
 if(!detail||!garage||detail.userData.astraGarageWindowTrim)return false;
 const glass=garage.children.find(o=>o.isMesh&&o.material?.name==='glass'&&o.material.transparent&&o.material.userData?.astraGlass);
 if(!glass||![132,180].includes(glass.geometry?.index?.count))return false;
 garage.updateWorldMatrix(true,true);detail.updateWorldMatrix(true,true);
 const box=new T.Box3().setFromObject(glass);
 if(!near(box.min.x,-35)||!near(box.max.x,-25.5)||!near(box.min.y,1.1)||!near(box.max.y,2.2)||!near(box.min.z,11.115)||!near(box.max.z,11.285))return false;
 const panels=names.map(n=>detail.getObjectByName(n));
 if(!panels.every((o,i)=>{
  if(!o?.isMesh||o.material?.name!=='XH_Pearl_White_Metal'||o.geometry?.index?.count!==324||o.geometry.groups.length!==0)return false;
  const {position,normal,uv}=o.geometry.attributes;if(position?.count!==216||normal?.count!==216||uv?.count!==216||Object.keys(o.geometry.attributes).length!==3)return false;
  const b=new T.Box3().setFromObject(o);return near(b.min.x,-34.62+2*i)&&near(b.max.x,-32.78+2*i)&&near(b.min.y,.71)&&near(b.max.y,2.69)&&near(b.min.z,10.9675)&&near(b.max.z,11.0125)&&near(o.position.y,1.7)&&o.quaternion.equals(new T.Quaternion())&&o.scale.equals(new T.Vector3(1,1,1));
 }))return false;
 const next=panels.map(o=>trimGeometry(o.geometry,box.min.y-o.position.y,box.max.y-o.position.y));
 if(next.some(g=>!g)){next.forEach(g=>g?.dispose());return false;}
 const old=new Set(panels.map(o=>o.geometry));panels.forEach((o,i)=>{o.geometry=next[i];});
 detail.traverse(o=>{if(o.geometry)old.delete(o.geometry);});old.forEach(g=>g.dispose());detail.userData.astraGarageWindowTrim=true;return true;
}
