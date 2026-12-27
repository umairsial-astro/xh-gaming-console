// Exact collision of the existing source-rendered concentric rectangular
// ring. Independent of source sampling and no additional render geometry.
// Rectangular interpolation yields an analytic bounded candidate cell;
 // actual Float32 mesh triangle barycentrics supply the floor.
export function makeGaleContextCollision(mesh,innerBounds){
 const geo=mesh?.geometry,p=geo?.attributes?.position?.array,idx=geo?.index?.array,N=mesh?.userData?.innerVertices;
 if(!p||!idx||!(N>=4)||N%4!==0||p.length%(N*3)!==0)throw Error('Gale context ring topology invalid');
 const steps=p.length/(N*3)-1,q=N/4;
 if(!Number.isInteger(steps)||steps<1||idx.length!==steps*N*6)throw Error('Gale context collision index invalid');
 const outer=geo.boundingBox.clone(),inner=innerBounds.clone(),loX=inner.min.x,hiX=inner.max.x,loZ=inner.min.z,hiZ=inner.max.z,L=outer.min.x,R=outer.max.x,T=outer.min.z,B=outer.max.z;
 if(!(L<loX&&R>hiX&&T<loZ&&B>hiZ))throw Error('Gale context bounds do not surround local field');
 // Verify winding and exact triangle layout from the production mesh.
 for(let j=0;j<steps;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N,k=(j*N+i)*6;
 if(idx[k]!==a||idx[k+1]!==b||idx[k+2]!==c||idx[k+3]!==b||idx[k+4]!==d||idx[k+5]!==c)throw Error('Gale context render/collision topology mismatch');}
 function triangle(x,z,ia,ib,ic){
  ia*=3;ib*=3;ic*=3;const ax=p[ia],az=p[ia+2],bx=p[ib]-ax,bz=p[ib+2]-az,cx=p[ic]-ax,cz=p[ic+2]-az,det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-10)return NaN;
  const dx=x-ax,dz=z-az,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return p[ia+1]+u*(p[ib+1]-p[ia+1])+v*(p[ic+1]-p[ia+1]);
  return NaN;
 }
 function heightAt(x,z){
  if(!Number.isFinite(x+z)||x<L||x>R||z<T||z>B)return NaN;
  if(x>loX&&x<hiX&&z>loZ&&z<hiZ)return NaN;
  const top=(loZ-z)/(loZ-T),right=(x-hiX)/(R-hiX),bottom=(z-hiZ)/(B-hiZ),left=(loX-x)/(loX-L),t=Math.max(0,Math.min(1,Math.max(top,right,bottom,left)));
  const x0=loX+(L-loX)*t,x1=hiX+(R-hiX)*t,z0=loZ+(T-loZ)*t,z1=hiZ+(B-hiZ)*t;
  const side=top>=right&&top>=bottom&&top>=left?0:right>=bottom&&right>=left?1:bottom>=left?2:3;
  const f=side===0?(x-x0)/(x1-x0):side===1?(z-z0)/(z1-z0):side===2?(x1-x)/(x1-x0):(z1-z)/(z1-z0);
  const j=Math.min(steps-1,Math.floor(t*steps)),i=Math.floor((side+Math.max(0,Math.min(1,f)))*q)%N;
  // Neighbour candidates only absorb near-edge Float32 coordinates. Maximum
  // 9 cells × 2 triangles, independent of terrain triangle count or coverage.
  for(const dj of [0,-1,1]){const row=j+dj;if(row<0||row>=steps)continue;for(const di of [0,-1,1]){const col=(i+di+N)%N,k=(row*N+col)*6;
   let y=triangle(x,z,idx[k],idx[k+1],idx[k+2]);if(Number.isFinite(y))return y;y=triangle(x,z,idx[k+3],idx[k+4],idx[k+5]);if(Number.isFinite(y))return y;}}
  return NaN;
 }
 let maxRadial=0,maxTangent=0;
 for(let j=0;j<=steps;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3,b=(j*N+(i+1)%N)*3;maxTangent=Math.max(maxTangent,Math.hypot(p[b]-p[k],p[b+2]-p[k+2]));if(j<steps){const a=k+N*3;maxRadial=Math.max(maxRadial,Math.hypot(p[a]-p[k],p[a+2]-p[k+2]));}}
 return {heightAt,bounds:outer,steps,triangles:idx.length/3,maxRadialSpacingM:maxRadial,maxTangentialSpacingM:maxTangent,maxCandidateTriangles:18};
}
