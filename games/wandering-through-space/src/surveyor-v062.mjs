import * as T from '../vendor/three/three.module.min.js';
// Original fictional civilian lander exterior, inspired only by visual language
// of NASA crewed Mars-landed concepts, no real spacecraft operating specifications.
export const SURVEYOR=Object.freeze({radius:4.12,cabinRadius:2.1,height:6.16,footY:.12,hatchZ:2.15,hatchY:2.80});
const mat=(color,roughness=.65,metalness=.16)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
function box(g,m,x,y,z,w,h,d){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);}
function cyl(g,m,x,y,z,r1,r2,h,n=32){return mesh(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
function strut(g,m,a,b,r,n=10){const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),o=mesh(g,new T.CylinderGeometry(r,r,v.length(),n),m,...p.clone().add(q).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
function band(g,m,r,y,h,n=40){return cyl(g,m,0,y,0,r,r,h,n);}
function sectorShell(g,mats,profile,angles,assign){const p=[],uv=[],groups=mats.map(()=>[]),indices=[],n=angles.length;for(const [r,y] of profile)for(const a of angles){p.push(r*Math.sin(a),y,r*Math.cos(a));uv.push((a+Math.PI)/(Math.PI*2),y/5.85);}
 for(let i=0;i<profile.length-1;i++)for(let j=0;j<n-1;j++){const k=i*n+j,b=k+n,tri=[k,k+1,b,k+1,b+1,b];indices.push(...tri);groups[assign((profile[i][1]+profile[i+1][1])/2,(angles[j]+angles[j+1])/2)].push(...tri);}
 const main=new T.BufferGeometry();main.setAttribute('position',new T.Float32BufferAttribute(p,3));main.setIndex(indices);main.computeVertexNormals();
 for(let i=0;i<mats.length;i++){if(!groups[i].length)continue;const geo=new T.BufferGeometry();geo.setAttribute('position',main.attributes.position.clone());geo.setAttribute('normal',main.attributes.normal.clone());geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(groups[i]);const s=mesh(g,geo,mats[i]);s.name=['Pressure shell','Insulated rim','Cockpit glazing','Frame'][i]||'Exterior';}main.dispose();
}
const tex=(url,color)=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;resolve(t);},undefined,reject));
async function materials(root,m,software){
 if(typeof Image==='undefined')return;
 try{const files=await Promise.all([software?import('../assets/ship/gold-foil-lit-v062.mjs'):import('../assets/ship/gold-foil-albedo-v062.mjs'),import('../assets/ship/alloy-plate-albedo-v062.mjs'),import('../assets/ship/surveyor-hull-v062.mjs')]);
 const [gold,plate,hull]=await Promise.all(files.map(f=>tex(f.default,true)));
 if(root.userData.disposed){gold.dispose();plate.dispose();hull.dispose();return;}
 m.foil.map=gold;m.foil.color.set(0xffffff);m.foil.needsUpdate=true;m.plate.map=plate;m.plate.color.set(0xdce4df);m.plate.needsUpdate=true;m.shell.map=hull;m.shell.color.set(0xffffff);m.shell.needsUpdate=true;
 if(!software){const ff=await Promise.all([import('../assets/ship/gold-foil-normal-v062.mjs'),import('../assets/ship/gold-foil-roughness-v062.mjs'),import('../assets/ship/alloy-plate-normal-v062.mjs'),import('../assets/ship/alloy-plate-roughness-v062.mjs')]);const maps=await Promise.all(ff.map(f=>tex(f.default,false)));if(root.userData.disposed){maps.forEach(t=>t.dispose());return;}[m.foil.normalMap,m.foil.roughnessMap,m.plate.normalMap,m.plate.roughnessMap]=maps;m.foil.normalScale.set(.85,.85);m.plate.normalScale.set(.37,.37);m.foil.needsUpdate=m.plate.needsUpdate=m.shell.needsUpdate=true;}
 root.userData.materialState='Original hull atlas / CC0 Foil002 + MetalPlates001';
 }catch{root.userData.materialState='original material fallback';}
}
export function makeSurveyor062(software=false){
 const g=new T.Group();g.name='Surveyor MK II | fictional crewed science lander';g.userData.kind='fictional-landed-vehicle';g.userData.materialState='original material fallback';
 const shell=mat(0xded9c9,.62,.34),plate=mat(0xb1b7b3,.57,.46),foil=mat(0xc8a145,.48,.48),graphite=mat(0x26343a,.68,.25),warm=mat(0xb76b3d,.52,.34),glass=mat(0x1c3946,.22,.8),black=mat(0x101c23,.77,.03),steel=mat(0x909b9f,.38,.55),blue=mat(0x20476e,.41,.55),bright=mat(0xdeddd0,.48,.25);
 const amber=new T.MeshStandardMaterial({color:0xffb85d,emissive:0xb77213,emissiveIntensity:.38,roughness:.5});
 const n=software?32:64;
 // Low, broad equipment deck with distinct insulation skirt and load-bearing visual rim.
 cyl(g,graphite,0,.76,0,2.50,2.86,.65,n);cyl(g,foil,0,1.21,0,2.77,2.6,.47,n);band(g,graphite,2.91,1.50,.18,n);band(g,plate,2.84,1.65,.22,n);
 for(let i=0;i<16;i++){const a=(i+.5)/16*2*Math.PI,x=Math.sin(a)*2.78,z=Math.cos(a)*2.78;const segment=box(g,i%4===0?warm:graphite,x,1.22,z,.10,.52,.10);segment.rotation.y=a;}
 // Shared-shell material partitions: cabin body, orange belt, tinted multi-pane glazing.
 const profile=[[2.07,1.73],[2.12,1.85],[2.12,2.14],[2.12,2.28],[2.10,2.44],[2.08,3.20],[1.99,3.40],[1.94,3.70],[1.83,4.35],[1.80,4.50],[1.66,4.84],[1.36,5.14],[.85,5.29],[.01,5.29]];
 const arc=[...new Set([...Array.from({length:n+1},(_,i)=>-Math.PI+i*2*Math.PI/n),-1.05,-.97,-.36,-.29,.29,.36,.97,1.05])].sort((a,b)=>a-b);
 sectorShell(g,[shell,warm,glass,graphite],profile,arc,(y,a)=>y>2.14&&y<2.44?1:y>3.4&&y<4.50&&Math.abs(a)<1.05?(Math.abs(a)>.97||Math.abs(a)>.29&&Math.abs(a)<.36?3:2):0);
 band(g,graphite,1.96,3.41,.09,n);band(g,graphite,1.83,4.39,.07,n);
 // Four wide-set visual landing supports and broad textured pads.
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,ux=Math.sin(a),uz=Math.cos(a),x=ux*3.57,z=uz*3.57;
  const pad=cyl(g,graphite,x,.12,z,.48,.51,.15,software?12:24);pad.name='Landing foot pad';cyl(g,steel,x,.24,z,.28,.34,.12,12);
  strut(g,steel,[ux*2.40,1.36,uz*2.40],[x,.28,z],.11);strut(g,plate,[ux*2.55,1.44,uz*2.55],[ux*3.20,.62,uz*3.20],.18);
  strut(g,graphite,[ux*2.74,.95,uz*2.74],[x,.31,z],.075);const hinge=cyl(g,bright,ux*2.43,1.42,uz*2.43,.21,.21,.26,12);hinge.rotation.x=Math.PI/2;
 }
 // Exterior front personnel hatch, grab rails and access ladder.
 box(g,graphite,0,2.80,2.101,1.12,1.22,.12);box(g,plate,0,2.80,2.18,.97,1.04,.08);box(g,graphite,0,3.03,2.23,.36,.28,.025);box(g,glass,0,3.03,2.25,.29,.21,.025);box(g,warm,.37,2.62,2.25,.14,.065,.045);
 for(const x of [-.48,.48]){strut(g,steel,[x,2.29,2.28],[x,.22,3.12],.047);strut(g,bright,[x,2.12,2.29],[x,2.64,2.28],.049);}
 for(let j=0;j<8;j++){const y=.32+j*.255,z=3.12-(y-.22)*.40;box(g,steel,0,y,z,.91,.055,.16);}
 // Flanking side equipment lockers and folded blue radiator/solar panel blankets.
 for(const s of [-1,1]){box(g,graphite,s*1.80,2.52,1.36,.65,1.13,.58);box(g,plate,s*1.80,2.52,1.68,.57,.97,.07);for(let j=0;j<3;j++)box(g,black,s*1.80,2.21+j*.27,1.73,.43,.04,.03);
  const folded=new T.Group();g.add(folded);folded.position.set(s*2.40,2.16,-.54);folded.rotation.y=s*Math.PI/2;box(folded,graphite,0,0,0,1.85,1.09,.10);
  for(let a=0;a<6;a++)for(let b=0;b<3;b++)box(folded,blue,-.75+a*.3,-.34+b*.34,.058,.265,.30,.015);for(let j=0;j<4;j++)box(folded,steel,0,-.54+j*.36,.075,1.84,.015,.012);
  box(g,graphite,s*.83,1.72,2.43,.39,.36,.45);box(g,amber,s*.83,1.85,2.66,.20,.10,.05);
 }
 // Exterior panel relief and small service markings give the cabin scale.
 for(const s of [-1,1]){
  const side=new T.Group();g.add(side);side.position.set(s*2.07,3.02,0);side.rotation.y=s*Math.PI/2;
  box(side,graphite,0,0,0,.84,.75,.08);box(side,plate,0,0,.065,.74,.64,.045);
  for(let k=0;k<6;k++)box(side,black,0,.23-k*.092,.092,.54,.026,.026);
  for(const x of [-.46,.46])strut(side,steel,[x,-.36,.06],[x,.36,.06],.032,8);
  const packageGroup=new T.Group();g.add(packageGroup);packageGroup.position.set(s*1.67,1.97,-1.56);packageGroup.rotation.y=s*.52;
  box(packageGroup,graphite,0,0,0,.74,.79,.52);box(packageGroup,foil,0,0,.28,.64,.67,.06);
  for(const x of [-.24,.24])box(packageGroup,steel,x,0,.32,.045,.71,.03);
 }
 // Real visual substructure rhythm on the deck, with original inspection plates.
 for(let i=0;i<12;i++){const a=(i+.35)/12*2*Math.PI,rad=2.84,x=Math.sin(a)*rad,z=Math.cos(a)*rad;
  const latch=box(g,steel,x,1.56,z,.14,.13,.11);latch.rotation.y=a;
  const side=box(g,graphite,x,1.71,z,.21,.055,.13);side.rotation.y=a;
 }
 // Top docking ring, sensor dish and non-functional equipment detents.
 band(g,graphite,.85,5.30,.17,n);band(g,plate,.66,5.42,.12,n);cyl(g,black,0,5.49,0,.43,.43,.06,24);
 const mast=cyl(g,steel,-.64,5.30,.39,.045,.06,.78,10);mast.rotation.z=.26;const dish=mesh(g,new T.SphereGeometry(.34,software?12:24,8,0,Math.PI*2,0,Math.PI*.38),bright,-.75,5.70,.38);dish.rotation.z=.60;
 strut(g,graphite,[.62,5.1,-.32],[.8,5.81,-.42],.026,8);
 // Dented/scraped armor on one side as visual environmental storytelling, no simulated hardware.
 const damaged=box(g,graphite,2.58,1.77,-.65,.48,.40,.78);damaged.rotation.set(.15,.2,-.19);
 g.userData.materialsReady=materials(g,{foil,plate,shell},software);return g;
}

// Align the fictional visual model to the locally modeled sloping terrain. The
// collision footprint is independent of the terrain visual mesh.
export function placeSurveyor(root,terrainHeight,x,z,yaw=.14){
 const t=2.4,sx=(terrainHeight(x+t,z)-terrainHeight(x-t,z))/(2*t),sz=(terrainHeight(x,z+t)-terrainHeight(x,z-t))/(2*t);
 const tilt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-sx,1,-sz).normalize()),heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 root.quaternion.copy(tilt).multiply(heading);root.position.set(x,terrainHeight(x,z)-.03,z);return root;
}
export function retireSurveyor(root){if(root?.userData)root.userData.disposed=true;}
