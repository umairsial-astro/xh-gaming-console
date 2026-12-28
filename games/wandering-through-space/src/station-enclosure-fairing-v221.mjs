import * as T from '../vendor/three/three.module.min.js';
// Original X HORIZON fictional exterior remodeling. Original source hull,
// room/collision/door/floor/mission geometry untouched. The two prior authored
// rectangular shells remain as hidden rollback sources, not visible boxes.
// This continuous shell is art only, not a spacecraft structural design.
export const ENCLOSURE_FAIRING='Astra continuous crew enclosure visual';
const LOW='XH_Crew_Pressure_Module',HIGH='XH_Raised_Crew_Hall';
const stations=[[-33.55,7.0,3.1],[-33.2,9.35,7.3],[-31.0,12.60,11.5],[-29,12.63,12.3],[-24,12.63,12.3],[-21,12.63,12.3],[-19.8,13.0,12.3],[-18.8,14.05,12.3],[-17.0,15.1,12.3],[-14.5,15.1,12.3],[-10.0,15.1,12.3],[-6.0,15.1,12.3],[-3.28,15.1,12.3],[-1.25,15.1,12.3],[.2,13.85,12.3],[1.6,12.63,12.3],[3,12.63,12.3],[7.0,12.63,12.0],[10.8,12.60,11.2],[13.2,10.1,8.1],[16.0,7.0,2.8]];
// Closed cross-section with broad, nearly flat top across all room edges;
// sculpted shoulder wraps down to the original source deck. Proportions are
// native art coordinates checked against exact existing room meshes.
const profile=[[0,0],[2.05,0],[6.8,.02],[7.95,.08],[8.6,.35],[9.25,.68],[10.0,1.35],[10.8,2.3],[11.55,3.5],[12.3,5.6],[10.8,5.85],[0,5.85],[-10.8,5.85],[-12.3,5.6],[-11.55,3.5],[-10.8,2.3],[-10.0,1.35],[-9.25,.68],[-8.6,.35],[-7.95,.08],[-6.8,.02],[-2.05,0]];
function sectionY(top,drop){return drop<=1.35?Math.max(6.55,top-drop):T.MathUtils.lerp(Math.max(6.55,top-1.35),6.55,(drop-1.35)/(5.85-1.35));}
function section([x,top,width]){return profile.map(([z,drop])=>[x,sectionY(top,drop),z*width/12.3]);}
function interpolate(x,a,b){const t=b[0]===a[0]?0:T.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1);return [x,T.MathUtils.lerp(a[1],b[1],t),T.MathUtils.lerp(a[2],b[2],t)];}
function at(x){for(let i=1;i<stations.length;i++)if(x<=stations[i][0])return interpolate(x,stations[i-1],stations[i]);return stations.at(-1);}
export function fairingRoof(x,z){const [_,top,w]=at(x),u=Math.abs(z)*12.3/w;for(let i=1;i<10;i++)if(u<=profile[i][0]){const a=profile[i-1],b=profile[i],t=(u-a[0])/(b[0]-a[0]);return T.MathUtils.lerp(sectionY(top,a[1]),sectionY(top,b[1]),t);}return null;}
function fairingSide(x,y){const points=section(at(x));for(let i=1;i<11;i++){const a=points[i-1],b=points[i];if(y<=a[1]&&y>=b[1]&&a[1]!==b[1]){return T.MathUtils.lerp(a[2],b[2],(a[1]-y)/(a[1]-b[1]));}}return y<points[0][1]?points[9][2]:0;}
const rx=T.MathUtils.clamp;
function roofUV(p,hall){const x=p[0],z=p[2];return hall?[rx(.75-.014880948*(x+9.1),.6295,.8705),rx(.375-.014970062*z,.2545,.4955)]:[rx(.75-.0056433413*(x+10),.6298,.8702),rx(.375-.014970062*z,.262,.488)];}
function createShell(root,pressure,hall,alloy,dark){
 const pos=stations.map(section),n=profile.length,colors=[pressure,hall,alloy,dark],acc=colors.map(()=>({p:[],uv:[],ix:[]}));
 // Build one shared smooth normal grid first, then material partitions. CPU
 // raster reads one mesh material at a time; no unsupported multi-material
 // geometry, no procedural surface bitmap or fabricated source texture.
 const full=new T.BufferGeometry(),flat=pos.flat(2),idx=[];
 for(let i=0;i<pos.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n,a=i*n+j,b=i*n+k,c=(i+1)*n+k,d=(i+1)*n+j;idx.push(a,b,c,a,c,d);}
 for(const e of [0,pos.length-1])for(let j=1;j<n-1;j++){const a=e*n;idx.push(...(e===0?[a,a+j,a+j+1]:[a,a+j+1,a+j]));}
 full.setAttribute('position',new T.Float32BufferAttribute(flat,3));full.setIndex(idx);full.computeVertexNormals();const normal=full.attributes.normal.array,normals=colors.map(()=>[]);
 const add=(mat,vs)=>{const b=acc[mat],base=b.p.length/3;for(const i of vs){const p=flat.slice(i*3,i*3+3);b.p.push(...p);normals[mat].push(...normal.slice(i*3,i*3+3));b.uv.push(...(mat<2?roofUV(p,mat===1):[0,0]));}b.ix.push(base,base+1,base+2);};
 for(let i=0;i<pos.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n,a=i*n+j,b=i*n+k,c=(i+1)*n+k,d=(i+1)*n+j;
  const x=(stations[i][0]+stations[i+1][0])/2,top=(j<=2||j>=19),hallAt=x>=-17.0&&x<=-3.28,lower=(x<=-21&&x>=-31||x>=1.6&&x<=10.8),mat=top&&(hallAt||lower)?(hallAt?1:0):j===5||j===15?3:2;
  add(mat,[a,b,c]);add(mat,[a,c,d]);
 }
 for(const e of [0,pos.length-1])for(let j=1;j<n-1;j++){const a=e*n;add(2,e===0?[a,a+j,a+j+1]:[a,a+j+1,a+j]);}
 for(let i=0;i<colors.length;i++){const a=acc[i];if(!a.ix.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals[i],3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));g.setIndex(a.ix);g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,colors[i]);o.name=['Continuous lower roof / authentic existing cladding','Continuous raised roof / authentic existing cladding','Swept satin exterior shoulder','Graphite visual seam strip'][i];o.castShadow=o.receiveShadow=true;root.add(o);}
 full.dispose();
}
export function reshapeStationEnclosure(hull){
 const r=hull?.userData?.stationCladding;if(!r||r.entries.length!==2||hull.userData.enclosureFairingV221)return false;
 const p=r.entries.find(q=>q.spec.node===LOW)?.o,h=r.entries.find(q=>q.spec.node===HIGH)?.o,plate=hull.getObjectByName('XH_Exterior_Nameplate'),logo=hull.getObjectByName('XH_Exterior_Original_Logo');
 if(!p?.isMesh||!h?.isMesh||p.geometry.attributes.position.count!==292||h.geometry.attributes.position.count!==288||!plate?.isMesh||!logo?.isMesh)return false;
 let silver=null,graphite=null;hull.traverse(o=>{if(o.isMesh&&o.material?.name==='XH_Brushed_Silver')silver??=o.material;if(o.isMesh&&o.material?.name==='XH_Charcoal_Deck')graphite??=o.material;});if(!silver||!graphite)return false;
 const rails=hull.children.filter(o=>/^XH_Crew_(?:Silver_Outer_Rail|White_Outer_Light)/.test(o.name)),vents=hull.children.filter(o=>/^XH_(?:Heat_Exchanger|Pressure_Roof_Seam)/.test(o.name));if(rails.length!==4||!vents.length)return false;
 const art=new T.Group();art.name=ENCLOSURE_FAIRING;const shoulder=silver.clone();shoulder.name='XH new swept satin enclosure artwork';shoulder.color.lerp(graphite.color,.18);shoulder.metalness=.74;shoulder.roughness=.34;shoulder.userData={...silver.userData,stationExteriorMetal:true};const trim=graphite.clone();trim.name='XH new graphite enclosure art';trim.metalness=.66;trim.roughness=.39;trim.userData={...graphite.userData,stationExteriorMetal:true};
 // Preserve the exact existing authored roof cladding atlas/material ownership,
 // logo, vent objects and external lights; legacy box side decals no longer
 // appear because the user explicitly asked to replace the rectangular box.
 createShell(art,p.material,h.material,shoulder,trim);hull.add(art);p.visible=h.visible=false;
 const roof=fairingRoof(-10,0);plate.position.y+=roof-15.5;logo.position.y+=roof-15.5;
 function ribbon(o,rows){
  const vertices=[],idx=[];for(let i=0;i<rows.length;i++){for(const q of rows[i])vertices.push(q[0]-o.position.x,q[1]-o.position.y,q[2]-o.position.z);if(i)idx.push((i-1)*2,(i-1)*2+1,i*2+1,(i-1)*2,i*2+1,i*2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();o.geometry.dispose();o.geometry=g;
 }
 for(const o of vents){
  if(/^XH_Pressure_Roof_Seam/.test(o.name)){const rows=[];for(let j=0;j<=32;j++){const z=-7.6+15.2*j/32;rows.push([-.015,.015].map(dx=>[o.position.x+dx,(fairingRoof(o.position.x+dx,z)??12.63)+.035,z]));}ribbon(o,rows);continue;}
  // Existing fins/frames individually retained; move the two decorative
  // rows away from new raised roof transitions to keep them visible.
  const x=o.position.x;if(x>=-24&&x<=-19.5)o.position.x-=1.0;else if(x>=0&&x<4.1)o.position.x+=1.7;else if(x>=5&&x<=9)o.position.x+=.7;
  const y=fairingRoof(o.position.x,o.position.z);if(y!==null)o.position.y+=y-12.45;
 }
 for(const o of rails){const sign=Math.sign(o.position.z),light=o.name.includes('White_Outer_Light'),rows=[],half=light?.025:.12;
  for(let i=0;i<=72;i++){const x=-30.1+40.2*i/72;rows.push([-half,half].map(dy=>{const y=o.position.y+dy;return [x,y,sign*(fairingSide(x,y)+.04)];}));}ribbon(o,rows);
 }
 hull.userData.enclosureFairingV221=true;return true;
}
