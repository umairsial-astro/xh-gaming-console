import sourcePanel from '../assets/habitat/hab-source-panel-v121.mjs';
// Source envelope sampled from supplied MDRS photogrammetry (The Mars Society CC BY 4.0).
// Reconstruction only, not the actual station's engineering blueprint. Original scan stays intact,
// retained invisibly within gameplay model and individually available to the archive/guide.
const PROFILE=[[3.54,.02],[3.74,.13],[3.79,.35],[3.78,2.73],[3.85,2.91],[3.82,3.17],[3.76,3.26],[3.78,5.73],[3.95,5.86],[3.94,6.04],[3.64,6.20],[2.90,6.56],[2.06,6.89],[1.16,7.20],[.42,7.43],[.06,7.48]];
const SEG=96;
export function repairHabExterior(T,root,{software=false}={}){
 if(root.userData.habExteriorRepair)return root;
 const raw=root.getObjectByName('scan'),wing=root.getObjectByName('wing');if(!raw||!wing)return root;
 const shell=new T.Group; shell.name='MDRS source-derived coherent exterior reconstruction';root.add(shell);
 const materials={
  panel:new T.MeshStandardMaterial({name:'MDRS actual neutral panel color / rebuilt skin',color:0x9d9994,metalness:.23,roughness:.63,side:T.DoubleSide}),
  roof:new T.MeshStandardMaterial({name:'Roof brushed metal',color:0x757b7a,metalness:.48,roughness:.55,side:T.DoubleSide}),
  seam:new T.MeshStandardMaterial({name:'Oxide-resistant seams',color:0x505657,metalness:.46,roughness:.55,side:T.DoubleSide}),
  rim:new T.MeshStandardMaterial({name:'Structural brushed aluminium',color:0xc8c5b9,metalness:.6,roughness:.43,side:T.DoubleSide}),
  glass:new T.MeshStandardMaterial({name:'Smoked inspection glazing',color:0x506670,metalness:0,roughness:.18,side:T.DoubleSide}),
  rubber:new T.MeshStandardMaterial({name:'Elastomer seal',color:0x33383a,metalness:0,roughness:.84,side:T.DoubleSide}),
  rescue:new T.MeshStandardMaterial({name:'Original wing rescue accent',color:0xbd744a,metalness:.18,roughness:.48,side:T.DoubleSide})
 };
 // Actual source map crop, no external fetch; use same physically derived source color on GPU/CPU.
 if(typeof Image!=='undefined')new T.TextureLoader().load(sourcePanel,map=>{map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.repeat.set(4,2);materials.panel.map=map;materials.panel.color.set(0xffffff);materials.panel.needsUpdate=true;for(const [mat,color] of [[darker,0xd8d7d1],[lighter,0xf5f0e7]]){mat.map=map;mat.color.setHex(color);mat.needsUpdate=true;}},undefined,()=>{});
 let triangles=0;
 const mesh=(geo,mat,name)=>{const o=new T.Mesh(geo,mat);o.name=name;o.castShadow=o.receiveShadow=!software;shell.add(o);triangles+=(geo.index?.count||geo.attributes.position.count)/3;return o;};
 // Remove only reconstructed faces lying inside the original wing interior.
 const wingJoin=(a,y,r)=>r*Math.cos(a)<-2.54&&Math.abs(r*Math.sin(a))<3.15&&y<3.25;
 const surface=(rows,mat,name,start=0,end=Math.PI*2,N=SEG,cut=true)=>{
  const pp=[],uv=[],idx=[];for(let j=0;j<rows.length;j++){const [r,y]=rows[j];for(let i=0;i<=N;i++){const a=start+(end-start)*i/N;pp.push(r*Math.cos(a),y,r*Math.sin(a));uv.push(i/N,j/(rows.length-1));}}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<N;i++){const a=start+(end-start)*(i+.5)/N,r=(rows[j][0]+rows[j+1][0])/2,y=(rows[j][1]+rows[j+1][1])/2;if(cut&&wingJoin(a,y,r))continue;const p=j*(N+1)+i,q=p+N+1;idx.push(p,q,p+1,p+1,q,q+1);}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,mat,name);
 };
 surface(PROFILE.slice(0,10),materials.panel,'Continuous reconstructed lower + upper pressure shell');
 surface(PROFILE.slice(9),materials.roof,'Continuous conical roof derived from scan envelope');
 // Source scan has a projecting deck seam and tiled/conical roof. Use mapped cylindrical join lines
 // and physical seams, rather than floating trim or arbitrary separate rooms.
 for(const [y,r,w] of [[.16,3.76,.12],[2.99,3.86,.16],[3.25,3.83,.07],[5.82,3.92,.10],[6.04,3.96,.075]])surface([[r-.045,y-w/2],[r,y-w/2],[r,y+w/2],[r-.045,y+w/2]],materials.rim,'Circumferential shell panel joint '+y,0,Math.PI*2,SEG,true);
 for(let k=0;k<24;k++){const a=k*Math.PI*2/24;const da=.0055;for(const [ys,ye,r] of [[.32,2.72,3.80],[3.33,5.70,3.80]]){if(wingJoin(a,(ys+ye)/2,r))continue;surface([[r,ys],[r,ye]],materials.seam,'Flush vertical panel seam',a-da,a+da,1,false);}}
 // Thin overlapping roof bands follow the source profile instead of floating slabs.
 for(let i=10;i<PROFILE.length-1;i++){const [r,y]=PROFILE[i];surface([[r+.016,y-.025],[r+.035,y],[r+.014,y+.025]],materials.seam,'Conical roof sheet seam',0,Math.PI*2,SEG,false);}
 for(let k=0;k<16;k++){const a=k*Math.PI*2/16;surface(PROFILE.slice(9).map(([r,y])=>[r+.022,y+.01]),materials.rim,'Formed roof radial standing seam',a-.006,a+.006,1,false);}
 // Reconstructed sealed inspection panels correspond to scan's segmented front wall appearance.
 // They are noninteractive exterior reconstruction details, not claims of the real station layout.
 for(const [a,y,w,h] of [[-.85,4.45,.20,.75],[.35,4.45,.20,.75],[1.6,4.45,.20,.75],[2.72,4.45,.20,.75],[-1.7,1.55,.16,.70],[.60,1.55,.16,.70]]){
  for(const [r,dy,dw,mat,label] of [[3.83,.07,.025,materials.rim,'frame'],[3.854,.04,.012,materials.rubber,'seal'],[3.865,0,0,materials.glass,'glazing']])surface([[r,y-h/2-dy],[r,y+h/2+dy]],mat,'Reconstructed inspection '+label,a-w/2-dw,a+w/2+dw,8,true);
 }
 // Source reference exterior includes a prominent service hatch, round vents and vertical
 // service ladder. Integrate modeled versions inside the original footprint; they are
 // reconstruction detail, not an observed engineering layout.
 const radialBox=(a,r,y,w,h,d,mat,label)=>{
  const o=mesh(new T.BoxGeometry(w,h,d),mat,label);o.position.set(r*Math.cos(a),y,r*Math.sin(a));o.rotation.y=Math.PI/2-a;return o;
 };
 const disc=(a,r,y,radius,depth,mat,label)=>{
  const o=mesh(new T.CylinderGeometry(radius,radius,depth,16,1),mat,label);o.position.set(Math.cos(a)*r,y,Math.sin(a)*r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a),0,Math.sin(a)));return o;
 };
 const darker=materials.panel.clone(),lighter=materials.panel.clone();darker.color.setHex(0x92918b);lighter.color.setHex(0xaba79e);darker.name='Source tone / service panel';lighter.name='Source tone / lighter panel';
 for(let k=0;k<12;k++){const a=k*Math.PI/6+.13;if(wingJoin(a,1.5,3.81))continue;surface([[3.798,.35],[3.798,2.70]],k%3?darker:lighter,'Formed source-tone service skin panel',a-.09,a+.09,8,true);}
 // A sealed reconstructed exterior service hatch is seated against actual cylinder;
 // the independent gameplay wing entry hatch remains unchanged.
 const hatchA=-.05;
 surface([[3.824,.42],[3.824,2.30]],materials.rim,'Reconstructed tower service hatch frame',hatchA-.155,hatchA+.155,12,false);
 surface([[3.854,.50],[3.854,2.22]],materials.rubber,'Reconstructed tower hatch weather seal',hatchA-.135,hatchA+.135,12,false);
 surface([[3.876,.54],[3.876,2.18]],lighter,'Reconstructed tower hatch leaf',hatchA-.122,hatchA+.122,12,false);
 radialBox(hatchA+.095,3.913,1.25,.12,.22,.055,materials.seam,'Recessed exterior hatch latch');
 for(const y of [.74,1.98])radialBox(hatchA-.14,3.905,y,.11,.13,.075,materials.rim,'Integrated hatch hinge');
 // Rounded fan/vent fixtures and louvers, derived from visible circular features in supplied scan.
 for(const [a,y] of [[.85,3.87],[-.43,3.86],[1.85,1.44],[2.45,4.8]]){
  disc(a,3.826,y,.26,.08,materials.rim,'Flush circular vent flange');
  disc(a,3.875,y,.211,.05,materials.seam,'Recessed vent screen');
  for(let j=-3;j<=3;j++){const w=2*Math.sqrt(.18*.18-(j*.043)**2);radialBox(a,3.91,y+j*.043,w,.018,.025,materials.roof,'Vent horizontal louver');}
  for(let k=0;k<4;k++){const q=k*Math.PI/2;radialBox(a+Math.sin(q)*.057,3.895,y+Math.cos(q)*.216,.028,.028,.02,materials.rim,'Vent fastener');}
 }
 const ladderA=1.08;
 for(const side of [-1,1]){
  radialBox(ladderA+side*.050,3.91,3.22,.045,5.3,.038,materials.rim,'Fixed source-inspired service ladder side rail');
  for(const y of [.85,2.8,4.7,5.75])radialBox(ladderA+side*.050,3.865,y,.09,.085,.11,materials.seam,'Ladder bracket seated against tower shell');
 }
 for(let y=.75;y<5.86;y+=.275)radialBox(ladderA,3.935,y,.39,.027,.041,materials.rim,'Service ladder rung');
 // Low-profile rivets follow actual floor-seam rings, no disconnected floating shapes.
 for(let k=0;k<48;k++){const a=k*Math.PI/24;if(wingJoin(a,1.5,3.83))continue;for(const y of [.28,2.91,3.31,5.73])disc(a,3.86,y,.022,.024,materials.rim,'Pressure-shell seam fastener');}
 // Keep original wing geometry and windows. Add seam/roof flashing physically coincident with its
 // existing shell, harmonizing its materials to the source tower rather than detached cabinets.
 const wallMat=wing.children.find(o=>o.material?.name==='Ceramic')?.material;
 const frameMat=wing.children.find(o=>o.material?.name==='Aluminium')?.material;
 const roofMat=wing.children.find(o=>o.material?.name==='Basalt')?.material;
 if(wallMat){wallMat.color.setHex(0xa4a39e);wallMat.roughness=.56;wallMat.metalness=.12;wallMat.emissive.set(0x000000);wallMat.emissiveIntensity=0;}
 if(frameMat){frameMat.color.setHex(0x9b9e99);frameMat.roughness=.43;frameMat.metalness=.56;frameMat.emissive.set(0);frameMat.emissiveIntensity=0;}
 if(roofMat){roofMat.color.setHex(0x686e6b);roofMat.roughness=.58;roofMat.emissive.set(0);roofMat.emissiveIntensity=0;}
 // Existing source shell exterior roof's baked rectangular roof is capped flush with integrated rib.
 const strip=(p,s,mat,name)=>{const m=mesh(new T.BoxGeometry(...s),mat,name);m.position.set(...p);};
 for(const z of [-3.04,3.04]){strip([-18.25,3.22,z],[31.4,.10,.075],materials.rim,'Continuous wing roof edge flashing');strip([-18.25,.10,z],[31.4,.09,.08],materials.seam,'Continuous integrated lower sill');}
 for(const x of [-28,-22,-16,-10,-4])strip([x,3.247,0],[.075,.07,6.00],materials.rim,'Integrated module roof seam');
 // Finish the single structural bridge into tower outside wing footprint, no new obstacles.
 for(const z of [-3.03,3.03])strip([-3.35,1.50,z],[1.20,3.00,.12],materials.panel,'Tower / existing wing sealed transition');
 // All repair elements are static exterior geometry. Batch by material (one draw call per
 // physical material) while retaining individual part names as metadata.
 const batches=new Map;
 for(const o of [...shell.children]){o.updateMatrix();const group=batches.get(o.material)||[];group.push(o);batches.set(o.material,group);}
 const originalDrawCalls=shell.children.length;
 for(const [mat,objects] of batches){const pos=[],nor=[],uv=[],idx=[],names=[];let offset=0;const nmat=new T.Matrix3(),p=new T.Vector3(),n=new T.Vector3();for(const o of objects){const g=o.geometry,a=g.attributes.position,b=g.attributes.normal,c=g.attributes.uv;nmat.getNormalMatrix(o.matrix);for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrix);n.fromBufferAttribute(b,i).applyMatrix3(nmat).normalize();pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(c?c.getX(i):0,c?c.getY(i):0);}const ix=g.index;for(let i=0;i<(ix?.count||a.count);i++)idx.push(offset+(ix?ix.getX(i):i));offset+=a.count;names.push(o.name);o.removeFromParent();g.dispose();}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.name='Reconstructed exterior / '+mat.name;o.castShadow=o.receiveShadow=!software;o.userData.sourcePartNames=names;shell.add(o);}
 raw.visible=false;
 root.userData.habExteriorRepair={source:'The Mars Society CC BY 4.0 supplied scan; reconstructed exterior from source radius + actual sampled texture',originalScanRetained:true,sourceTriangles:raw.children.reduce((n,o)=>n+(o.geometry?.index?.count||0)/3,0),triangles,dimensions:{radius:3.96,roofHeight:7.48},wingCollisionUnchanged:true,drawCalls:shell.children.length,unbatchedDrawCalls:originalDrawCalls};
 return root;
}
