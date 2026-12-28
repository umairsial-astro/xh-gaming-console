// Historical regional source only; no real landing, current forecast, or global Europa surface.
import * as T from '../vendor/three/three.module.min.js';
const R=1560800,RAD=Math.PI/180,ROWS=75,COLS=169,P=61.814749332840975,X0=-467133.4842768304,X1=-456748.6063889131,Y0=-456295.34972068167,Y1=-460869.6411713119,CX=(X0+X1)/2,CY=(Y0+Y1)/2,COS=Math.cos(CY/R),LAT=CY/R/RAD,LON=180+CX/R/RAD;
const W=417,H=185,OX=-471775+185*25,OY=-451200-203*25,RET_I=104,RET_J=32;
const base=name=>new URL('../assets/planetary/europa/yelland-ridges/'+name,import.meta.url).href;
const expected={'height.bin':'f0b6ed055d2512034dc28bb978cc7a201ba56e7f21cc3db5ba20dd23c87cf11b','optical.webp':'8032a247387c43f5eefc35a4e569ebe673a0e5e0c3ecad31f74dab4d1952abc0','fom.bin':'a8d649b18037610b66735991ea50cdd9658f87d488b01c53ac60434845ecdb70'};
const sourceNote='Galileo 1997 historical optical and USGS stereo-derived manually edited regional DTM. Nominal 60 m posts; ~180 m effective relief, expected 14–21 m point-elevation RMS not an error bound. Approximate geographic tie, source-relative elevation only. No actual landing, radiation, current weather, or metre-scale terrain claim.';
export const EUROPA=Object.freeze({name:'Europa',siteName:'Yelland Linea · ridged plains',lat:LAT,lon:LON,solarDayHours:3.55*24,gravityMps2:3202.71210e9/(R*R),sourceNote});
export const profile={id:'europa',name:EUROPA.name,gravityMps2:EUROPA.gravityMps2,radiusKm:R/1000,solarDayHours:EUROPA.solarDayHours,siderealHours:EUROPA.solarDayHours,terrainUrl:base('height.bin'),terrain:{registered:true,latitudeDeg:LAT,longitudeDeg:LON},surface:{terrainLatitudeDeg:LAT,terrainLongitudeDeg:LON}};
// Deliberately do not estimate the local temperature or radiation from global published extrema.
// The near-vacuum game scene has zero modeled wind and no fog/particles. Thin oxygen exosphere exists.
export function sampleWeather(){return {windMps:0,cloudCover:0,precipitation:0,temperatureKind:'No local thermal measurement',pressurePa:null,temperatureK:null};}
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-8;
function validate(m){const g=m?.sourceGeometry,o=m?.sourceOptical,f=m?.fom;
 if(m?.id!=='europa-yelland-ridged-plains'||g?.rows!==ROWS||g?.cols!==COLS||g?.referenceRadiusM!==R||!near(g?.postSpacingProjectedM,P)||!near(g?.sourceCentreLatDeg,LAT)||!near(g?.sourceCentreLonEastDeg,LON)||![X0,Y1,X1,Y0].every((x,i)=>near(g?.cropPostBoundsProjected?.[i],x))||o?.sourceId!=='s0426272821.equi'||o?.width!==W||o?.height!==H||o?.validNativePixelCount!==W*H||o?.nativeProjectedPostingM!==25||![OX,OY-H*25,OX+W*25,OY].every((x,i)=>near(o?.pixelEdgeBoundsProjected?.[i],x))||g?.effectiveHorizontalResolutionM!==180||f?.automaticCorrelationCodesGt40!==8888||f?.flagOrEditCodesLt40!==3751||f?.code40!==36||!Object.entries(expected).every(([n,s])=>m?.derivativeHashesSHA256?.[n]===s))throw Error('Europa source metadata mismatch');
}
export function createEuropaSurvey(meta,heights,fomBytes,texture,{software=false,quality='balanced'}={}){
 validate(meta);if(heights?.byteLength!==ROWS*COLS*4||fomBytes?.byteLength!==ROWS*COLS||texture?.image?.width!==W||texture.image.height!==H)throw Error('Europa source crop size mismatch');
 const dv=new DataView(heights),source=new Float32Array(ROWS*COLS),fom=new Uint8Array(fomBytes);let min=Infinity,max=-Infinity,auto=0,flag=0,unknown=0;
 for(let i=0;i<source.length;i++){const y=dv.getFloat32(i*4,true);if(!(y>1200&&y<1500))throw Error('Invalid regional Europa source height');source[i]=y;min=Math.min(min,y);max=Math.max(max,y);const v=fom[i];if(v>40)auto++;else if(v<40)flag++;else unknown++;}
 if(!near(min,meta.sourceGeometry.sourceRelativeMinM)||!near(max,meta.sourceGeometry.sourceRelativeMaxM)||auto!==8888||flag!==3751||unknown!==36)throw Error('Europa source range/provenance mismatch');
 const datum=source[37*COLS+84],stride=!software&&quality==='high'?1:2,cols=(COLS-1)/stride+1,rows=(ROWS-1)/stride+1,dx=P*COS*stride,dz=P*stride;
 const pos=new Float32Array(cols*rows*3),uv=new Float32Array(cols*rows*2),grid=new Float32Array(cols*rows),idx=new Uint32Array((cols-1)*(rows-1)*6);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i,a=j*stride*COLS+i*stride,x=(i*stride-84)*P*COS,z=(j*stride-37)*P,y=source[a]-datum;pos.set([x,y,z],3*k);grid[k]=pos[3*k+1];uv.set([(CX+x/COS-OX)/(25*W),(OY-(CY-z))/(25*H)],2*k);}
 for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.set([a,c,b,b,c,d],(j*(cols-1)+i)*6);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});material.userData.receiverTerrain=true;
 const root=new T.Group(),mesh=new T.Mesh(geo,material);root.name='Historical Galileo Europa Yelland regional survey';mesh.name='EUROPA_YELLAND_NATIVE_STEREO_SOURCE';root.add(mesh);root.updateMatrixWorld(true);
 const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 function heightAt(x,z){if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;
  // Use actual stored mesh vertex positions (float32) and same triangle split; the last side remains inclusive.
  let i=Math.min(cols-2,Math.max(0,Math.floor((x-bounds.min.x)/dx))),j=Math.min(rows-2,Math.max(0,Math.floor((z-bounds.min.z)/dz)));
  if(i>0&&x<pos[(j*cols+i)*3])i--;if(i<cols-2&&x>pos[(j*cols+i+1)*3])i++;if(j>0&&z<pos[(j*cols+i)*3+2])j--;if(j<rows-2&&z>pos[((j+1)*cols+i)*3+2])j++;
  const a=j*cols+i,b=a+1,c=a+cols,d=c+1,u=(x-pos[a*3])/(pos[b*3]-pos[a*3]),v=(z-pos[a*3+2])/(pos[c*3+2]-pos[a*3+2]);return u+v<=1?grid[a]+u*(grid[b]-grid[a])+v*(grid[c]-grid[a]):grid[d]+(1-u)*(grid[c]-grid[d])+(1-v)*(grid[b]-grid[d]);}
 function geoAt(x,z){const y=heightAt(x,z);if(!Number.isFinite(y))return null;return {latitudeDeg:(CY-z)/R/RAD,longitudeDeg:180+(CX+x/COS)/R/RAD,sourceRelativeElevationM:datum+y};}
 function coordinateText(x,z){const q=geoAt(x,z);return q?Math.abs(q.latitudeDeg).toFixed(3)+'°S / '+q.longitudeDeg.toFixed(3)+'°E · source-relative '+Math.round(q.sourceRelativeElevationM)+' m':null;}
 function fomAt(x,z){if(!Number.isFinite(heightAt(x,z)))return null;const i=Math.max(0,Math.min(COLS-1,Math.round(x/(P*COS)+84))),j=Math.max(0,Math.min(ROWS-1,Math.round(z/P+37)));return fom[j*COLS+i];}
 const k=RET_J/stride*cols+RET_I/stride,x=pos[k*3],z=pos[k*3+2],y=heightAt(x,z);
 for(let j=-12;j<=12;j++)for(let i=-5;i<=5;i++){const a=heightAt(x+i,z+j),b=heightAt(x+i+1,z+j),c=heightAt(x+i,z+j+1);if(!Number.isFinite(a+b+c)||Math.abs(a-b)>.22||Math.abs(a-c)>.22){geo.dispose();material.dispose();throw Error('Europa source game-beacon footprint invalid');}}
 const label='Europa Yelland · USGS Galileo 1997 stereo · ~60 m source / '+Math.round(P*stride)+' m mesh posting · ~180 m effective relief · 25 m historical optical';
 const field={bounds,size,resolution:cols,columns:cols,rows,grid,heightAt,geoAt,coordinateText,start:{x,y,z},siteName:EUROPA.siteName,sourceEpoch:'1997-12-16',sourceLabel:label,mapSourceLabel:'USGS ~60 m source · '+Math.round(P*stride)+' m mesh posting · 25 m optical',displaySpacingM:P*stride,sourceSpacingM:P,opticalPostingM:25,coordinatePrecision:3,geographicSourceValidated:true,measuredSourceValidated:true,coordinateTitle:sourceNote,registeredUncertainty:sourceNote,environmentLabel:'Thin oxygen exosphere; no weather wind modeled; local thermal/radiation values unavailable',sourceNote,sourceOptical:{image:texture.image,crop:[(X0-OX)/25,(OY-Y0)/25,(X1-X0)/25,(Y0-Y1)/25]},sourceFom:{values:fom,cols:COLS,rows:ROWS,auto,flag,unknown,at:fomAt}};
 return {root,field,measured:true,sourceLabel:label};
}
async function hash(bytes){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
async function decode(bytes){const u=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export async function loadSurveyTerrain({software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=decode}={}){
 const read=async n=>{const r=await fetchImpl(base(n));if(!r.ok)throw Error('Europa regional source unavailable: '+r.status);return r;};
 const [m,...b]=await Promise.all([read('manifest.json').then(r=>r.json()),...Object.keys(expected).map(n=>read(n).then(r=>r.arrayBuffer()))]);validate(m);
 for(let i=0;i<b.length;i++)if(await hash(b[i])!==Object.values(expected)[i])throw Error('Europa source integrity mismatch');let texture;
 try{texture=await textureLoader(b[1]);return createEuropaSurvey(m,b[0],b[2],texture,{software,quality});}catch(e){texture?.dispose();throw e;}
}
