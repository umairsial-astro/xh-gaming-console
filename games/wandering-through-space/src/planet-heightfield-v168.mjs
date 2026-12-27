import * as T from '../vendor/three/three.module.min.js';
/** Collision is sampled from the visible source triangles. */
export function terrainHeightfield(root,resolution=160){
 root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());
 if(![size.x,size.y,size.z].every(Number.isFinite)||size.x<.01||size.z<.01)throw new Error('Terrain has no finite walking footprint');
 const n=Math.max(16,Math.min(256,Math.floor(resolution))),grid=new Float32Array(n*n).fill(NaN),sx=(n-1)/size.x,sz=(n-1)/size.z;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),coords=v=>[(v.x-bounds.min.x)*sx,(v.z-bounds.min.z)*sz,v.y];
 root.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position||o.visible===false||o.userData.collision===false||/water_surface|canopy|foliage|leaves/i.test(o.name))return;const geo=o.geometry,pos=geo.attributes.position,idx=geo.index,total=idx?idx.count:pos.count;
  for(let i=0;i+2<total;i+=3){a.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
   const [ax,az,ay]=coords(a),[bx,bz,by]=coords(b),[cx,cz,cy]=coords(c),den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-8)continue;
   const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(n-1,Math.ceil(Math.max(ax,bx,cx))),z0=Math.max(0,Math.floor(Math.min(az,bz,cz))),z1=Math.min(n-1,Math.ceil(Math.max(az,bz,cz)));
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;const y=u*ay+v*by+w*cy,k=z*n+x;if(!Number.isFinite(grid[k])||y>grid[k])grid[k]=y;}
  }
 });
 const nearest=(x,z)=>grid[Math.max(0,Math.min(n-1,Math.round(z)))*n+Math.max(0,Math.min(n-1,Math.round(x)))];
 function heightAt(x,z){if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;const gx=(x-bounds.min.x)*sx,gz=(z-bounds.min.z)*sz,x0=Math.floor(gx),z0=Math.floor(gz),fx=gx-x0,fz=gz-z0,ys=[nearest(x0,z0),nearest(x0+1,z0),nearest(x0,z0+1),nearest(x0+1,z0+1)];if(!ys.every(Number.isFinite))return nearest(gx,gz);return (ys[0]*(1-fx)+ys[1]*fx)*(1-fz)+(ys[2]*(1-fx)+ys[3]*fx)*fz;}
 let start=null;for(let r=0;r<n/3&&!start;r++)for(let j=0;j<16&&!start;j++){const x=(bounds.min.x+bounds.max.x)/2+Math.cos(j*Math.PI/8)*r/sx,z=(bounds.min.z+bounds.max.z)/2+Math.sin(j*Math.PI/8)*r/sz,y=heightAt(x,z);if(Number.isFinite(y))start={x,y,z};}
 if(!start)throw new Error('No walkable triangle coverage in this terrain');
 return {bounds,size,resolution:n,grid,heightAt,start};
}
