// Exact physical interpolation of the already loaded, validated Apollo LROC
// source mesh. No source downloads, terrain creation or model transform.
const N=129,C=N-1,STEP=4,TOL=1e-5;
export function apolloExactFloor(mesh,field){
 const g=mesh?.geometry,p=g?.attributes?.position,idx=g?.index,mat=mesh?.matrixWorld?.elements;
 if(!p||!idx||p.count!==N*N||idx.count!==C*C*6||!mat)throw Error('Apollo exact floor topology unavailable');
 const minX=field.bounds.min.x,minZ=field.bounds.min.z,maxX=field.bounds.max.x,maxZ=field.bounds.max.z;
 if(![minX,minZ,maxX,maxZ,mat[12],mat[13],mat[14]].every(Number.isFinite)||Math.abs(maxX-minX-512)>TOL||Math.abs(maxZ-minZ-512)>TOL)throw Error('Apollo exact floor extent mismatch');
 const h=new Float64Array(N*N).fill(NaN),vertex=new Uint16Array(N*N),cells=new Uint8Array(C*C);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+mat[12],y=p.getY(i)+mat[13],z=p.getZ(i)+mat[14],a=Math.round((x-minX)/STEP),b=Math.round((z-minZ)/STEP),k=b*N+a;
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||a<0||a>C||b<0||b>C||Math.abs(x-minX-a*STEP)>TOL||Math.abs(z-minZ-b*STEP)>TOL||Number.isFinite(h[k]))throw Error('Apollo exact floor vertex mismatch');
  h[k]=y;vertex[i]=k;
 }
 // Derive actual triangle orientation per cell, supporting both possible
 // diagonals. Reject duplicate, skipped, nonlocal, invalid triangle records.
 for(let n=0;n<idx.count;n+=3){
  const a=idx.getX(n),b=idx.getX(n+1),c=idx.getX(n+2);
  if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(c)||a<0||b<0||c<0||a>=p.count||b>=p.count||c>=p.count)throw Error('Apollo floor vertex index mismatch');
  const ka=vertex[a],kb=vertex[b],kc=vertex[c],ra=Math.floor(ka/N),rb=Math.floor(kb/N),rc=Math.floor(kc/N),ca=ka%N,cb=kb%N,cc=kc%N,x=Math.min(ca,cb,cc),z=Math.min(ra,rb,rc);
  if(x>=C||z>=C||Math.max(ca,cb,cc)!==x+1||Math.max(ra,rb,rc)!==z+1)throw Error('Apollo floor nonlocal triangle');
  const mask=(1<<((ra-z)*2+ca-x))|(1<<((rb-z)*2+cb-x))|(1<<((rc-z)*2+cc-x)),flag=mask===7?1:mask===14?2:mask===11?4:mask===13?8:0,key=z*C+x;
  if(!flag||cells[key]&flag)throw Error('Apollo floor duplicate/degenerate triangle');cells[key]|=flag;
 }
 if(cells.some(m=>m!==3&&m!==12)||h.some(y=>!Number.isFinite(y)))throw Error('Apollo floor incomplete source triangles');
 function heightAt(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<minX||x>maxX||z<minZ||z>maxZ)return NaN;
  const u=(x-minX)/STEP,v=(z-minZ)/STEP,i=Math.min(C-1,Math.floor(u)),j=Math.min(C-1,Math.floor(v)),a=u-i,b=v-j,k=j*N+i,A=h[k],B=h[k+1],C0=h[k+N],D=h[k+N+1];
  if(cells[j*C+i]===3)return a+b<=1?A+a*(B-A)+b*(C0-A):D+(1-a)*(C0-D)+(1-b)*(B-D);
  return b<=a?A+a*(B-A)+b*(D-B):A+b*(C0-A)+a*(D-C0);
 }
 const start={x:field.start.x,z:field.start.z,y:heightAt(field.start.x,field.start.z)};
 if(!Number.isFinite(start.y)||!Number.isFinite(heightAt(start.x,start.z+2.3)))throw Error('Apollo exact floor start unavailable');
 return {heightAt,start,collisionSource:'exact displayed 4 m LROC triangle lattice',sourceTriangleCollisionValidated:true};
}
