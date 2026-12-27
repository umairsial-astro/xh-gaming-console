// NASA PDS Nathair Facula native georeferenced source, not the uploaded unregistered Mercury relief.
// Source: https://doi.org/10.17189/31ax-ft48 ; exact inputs in assets/planetary/mercury/nathair-facula/manifest.json.
import * as T from '../vendor/three/three.module.min.js';
const N=241, R=2439400, RAD=Math.PI/180, center={latitudeDeg:35.86000061035156,longitudeDeg:63.93000030517578,elevationM:-3480.755859375};
export const NATHAIR_SOURCE=Object.freeze({name:'Nathair Facula',latitudeDeg:center.latitudeDeg,longitudeDeg:center.longitudeDeg,datumRadiusM:R,sourceSpacingM:60,source:'https://pds-geosciences.wustl.edu/missions/messenger/domingue.htm',doi:'https://doi.org/10.17189/31ax-ft48',credit:'J.R. Weirich, D.L. Domingue, E.E. Palmer, R.W. Gaskell; NASA MESSENGER MDIS / NASA PDS Geosciences Node',sampleCount:N*N});
const asset=name=>new URL('../assets/planetary/mercury/nathair-facula/'+name,import.meta.url).href;
const phi0=center.latitudeDeg*RAD,lam0=center.longitudeDeg*RAD,s0=Math.sin(phi0),c0=Math.cos(phi0),l0s=Math.sin(lam0),l0c=Math.cos(lam0);
const e=[-l0s, l0c,0],up=[c0*l0c,c0*l0s,s0],south=[s0*l0c,s0*l0s,-c0],r0=R+center.elevationM;
const finite=Number.isFinite;
function fromSource(el,lat,lon){const phi=lat*RAD,d=(lon-center.longitudeDeg)*RAD,r=R+el,cp=Math.cos(phi),sp=Math.sin(phi);return [r*cp*Math.sin(d),r*(sp*s0+cp*c0*Math.cos(d))-r0,r*(cp*s0*Math.cos(d)-sp*c0)];}
export function decodeNathairGrid(buffer){if(buffer.byteLength!==N*N*3*4)throw Error('Nathair source grid size mismatch');const view=new DataView(buffer),grid=new Float32Array(N*N*3);for(let i=0;i<grid.length;i++){grid[i]=view.getFloat32(i*4,true);if(!finite(grid[i]))throw Error('Nathair source grid contains invalid samples');}const c=((N-1)/2*N+(N-1)/2)*3;if(Math.abs(grid[c]-center.elevationM)>.001||Math.abs(grid[c+1]-center.latitudeDeg)>.000001||Math.abs(grid[c+2]-center.longitudeDeg)>.000001)throw Error('Nathair source origin mismatch');return grid;}
// Source-derived projected triangles are used for collision, not a bilinear coarse grid.
// Uniform spatial buckets index exact rendered primitives, so LOD cannot float or bury the player.
export function createMercurySurveyField(root,sourceGrid,lod='low'){
 const stride=lod==='low'?2:1,n=(N-1)/stride+1,expected=n*n,meshes=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh)meshes.push(o);});
 if(meshes.length!==1)throw Error('Nathair native terrain mesh missing or duplicated');
 const mesh=meshes[0],geometry=mesh.geometry,pos=geometry?.attributes?.position,idx=geometry?.index;
 if(!pos||pos.count!==expected||!idx||idx.count!==(n-1)*(n-1)*6)throw Error('Nathair source mesh LOD topology mismatch');
 const positions=new Float64Array(expected*3),v=new T.Vector3();let maxCoordinateDeltaM=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,s=(j*stride*N+i*stride)*3,xyz=fromSource(sourceGrid[s],sourceGrid[s+1],sourceGrid[s+2]);v.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrixWorld);const delta=Math.max(...xyz.map((q,a)=>Math.abs(q-v.getComponent(a))));if(!finite(delta)||delta>.02)throw Error('Nathair model/source coordinate mismatch');maxCoordinateDeltaM=Math.max(maxCoordinateDeltaM,delta);positions.set(v.toArray(),k*3);}
 // Original GLB corner-normalized UVs touch pixel edges. Register every
 // displayed source-grid vertex to the corresponding optical pixel centre.
 // Both GPU texture filtering and the compatibility renderer use u*N-.5.
 const uv=geometry.attributes.uv;
 if(!uv||uv.count!==expected||uv.itemSize!==2||mesh.material?.map?.image?.width!==N||mesh.material.map.image.height!==N||mesh.material.map.flipY!==false)throw Error('Nathair registered optical topology mismatch');
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(!finite(uv.getX(k))||!finite(uv.getY(k))||Math.abs(uv.getX(k)-i/(n-1))>1e-6||Math.abs(uv.getY(k)-j/(n-1))>1e-6)throw Error('Nathair registered source UV mismatch');}
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());if(size.x<14300||size.x>14600||size.z<14300||size.z>14600)throw Error('Nathair region scale mismatch');
 // Validate native grid triangulation, then create fixed bounded bucket index.
 const spacing=60*stride,bucketSize=spacing*2,countX=Math.ceil(size.x/bucketSize)+1,countZ=Math.ceil(size.z/bucketSize)+1,buckets=Array.from({length:countX*countZ},()=>[]),triangles=new Uint32Array(idx.count);
 const bx=x=>Math.max(0,Math.min(countX-1,Math.floor((x-bounds.min.x)/bucketSize))),bz=z=>Math.max(0,Math.min(countZ-1,Math.floor((z-bounds.min.z)/bucketSize)));
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1,expectedIndices=[a,c,b,b,c,d],offset=(j*(n-1)+i)*6;for(let k=0;k<6;k++){if(idx.getX(offset+k)!==expectedIndices[k])throw Error('Nathair mesh source diagonal mismatch');triangles[offset+k]=expectedIndices[k];}}
 for(let k=0;k<triangles.length;k+=3){const a=triangles[k]*3,b=triangles[k+1]*3,c=triangles[k+2]*3,xx=[positions[a],positions[b],positions[c]],zz=[positions[a+2],positions[b+2],positions[c+2]];for(let y=bz(Math.min(...zz));y<=bz(Math.max(...zz));y++)for(let x=bx(Math.min(...xx));x<=bx(Math.max(...xx));x++)buckets[y*countX+x].push(k);}
 function heightAt(x,z){if(!finite(x)||!finite(z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;for(const k of buckets[bz(z)*countX+bx(x)]){const a=triangles[k]*3,b=triangles[k+1]*3,c=triangles[k+2]*3,ax=positions[a],az=positions[a+2],b1=positions[b]-ax,b2=positions[b+2]-az,c1=positions[c]-ax,c2=positions[c+2]-az,den=b1*c2-b2*c1;if(Math.abs(den)<1e-10)continue;const dx=x-ax,dz=z-az,u=(dx*c2-dz*c1)/den,v=(b1*dz-b2*dx)/den;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)return positions[a+1]+u*(positions[b+1]-positions[a+1])+v*(positions[c+1]-positions[a+1]);}return NaN;}
 function geoAt(x,z){const y=heightAt(x,z);if(!finite(y))return null;const r=[0,1,2].map(i=>r0*up[i]+x*e[i]+y*up[i]+z*south[i]),norm=Math.hypot(...r);return {latitudeDeg:Math.asin(r[2]/norm)/RAD,longitudeDeg:Math.atan2(r[1],r[0])/RAD,elevationM:norm-R,datumRadiusM:R};}
 const coordinateText=(x,z)=>{const g=geoAt(x,z);return g?abs(g.latitudeDeg,5)+(g.latitudeDeg<0?'°S':'°N')+' / '+abs(g.longitudeDeg,5)+(g.longitudeDeg<0?'°W':'°E')+' · '+Math.round(g.elevationM)+' m datum':'Outside measured terrain';},abs=(x,d)=>Math.abs(x).toFixed(d);
 // Beacon uses a locally gentle part of the actual measured triangles near origin;
 // sample the entire 3 m footprint incl initial +2.3 m survey spawn offset.
 const safe=(x,z)=>{const y=heightAt(x,z),samples=[[3,0],[-3,0],[0,3],[0,-3],[2.3,2.3],[-2.3,2.3],[0,2.3]].map(([dx,dz])=>heightAt(x+dx,z+dz));return finite(y)&&samples.every(q=>finite(q)&&Math.abs(q-y)<.5)?{x,y,z}:null;};
 const start=safe(-150,0); // Same validated local X/Z for both native/decimated LODs.
 if(!start)throw Error('No verified stable beacon footprint in Nathair source crop');
 // The radar uses this sampled grid only for relief visualization. Movement uses exact triangles above.
 const grid=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)grid[j*n+i]=heightAt(bounds.min.x+i/(n-1)*size.x,bounds.min.z+j/(n-1)*size.z);
 // Final mutation only after source/mesh/footprint validation succeeds.
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)uv.setXY(j*n+i,(i*stride+.5)/N,(j*stride+.5)/N);
 uv.needsUpdate=true;
 const sourceLabel='Nathair Facula · NASA MESSENGER/PDS · '+spacing+' m '+(stride===1?'native':'decimated')+' mesh';
 return {bounds,size,resolution:n,grid,heightAt,geoAt,coordinateText,start,sourceLabel,sourceSpacingM:60,displaySpacingM:spacing,siteName:'Nathair Facula',sourceEpoch:'PDS publication 2023 · '+spacing+' m mesh',environmentLabel:'Representative regolith thermal cycle · no atmospheric weather',measuredSourceValidated:true,maxCoordinateDeltaM};
}
export async function loadNathairSurveyTerrain({software=false,quality='balanced',loadModel,releaseModel,fetchImpl=globalThis.fetch}={}){
 const lod=software||quality==='low'?'low':'high';let root=null;
 try{const response=await fetchImpl(asset('source-grid.f32'));if(!response.ok)throw Error('Nathair source grid unavailable');const grid=decodeNathairGrid(await response.arrayBuffer());root=await loadModel(asset('terrain-'+lod+'.glb'));const field=createMercurySurveyField(root,grid,lod);root.name='Nathair Facula · NASA PDS registered relief';root.traverse(o=>{if(o.isMesh&&o.material?.map){o.material.map.userData.sourceTopUV=true;o.material.map.userData.orbitalBilinear=true;}});return {root,field,measured:true,sourceLabel:field.sourceLabel};}
 catch(error){if(root)releaseModel?.(root);throw error;}
}
