import * as T from '../vendor/three/three.module.min.js';
import {makeSurveyor,makeScanner} from './models.mjs';
import {texturedMaterial,applyWeathering,hash,noise} from './surface-art-v051.mjs';
const mat=(c,r=.73,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function part(parent,geo,material,x=0,y=0,z=0){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
function ell(parent,x,y,z,sx,sy,sz,m,seg=20){const o=part(parent,new T.SphereGeometry(1,seg,Math.floor(seg*.65)),m,x,y,z);o.scale.set(sx,sy,sz);return o;}
function pivot(parent,x,y,z){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;}
function box(p,x,y,z,a,b,c,m){return part(p,new T.BoxGeometry(a,b,c),m,x,y,z);}
function tube(p,x,y,z,r1,r2,h,m,sub=20){return part(p,new T.CylinderGeometry(r1,r2,h,sub),m,x,y,z);}
function fold(p,r,y,z,t,m){let o=part(p,new T.TorusGeometry(r,t,6,20),m,0,y,z);o.rotation.x=Math.PI/2;return o;}
export function makeCrew(software=false){
 const root=new T.Group(),body=pivot(root,0,0,0),cloth=texturedMaterial('fabric',0xeeeae1),padded=texturedMaterial('fabric',0xb4b6b4),rubber=mat(0x323534,.94),soft=mat(0x727673,.88),al=mat(0xb0b5b6,.42,.50),dark=mat(0x3d433f,.74,.18),glass=mat(0x504b3a,.14,.80),warm=mat(0xa18c65,.62,.35),screen=new T.MeshStandardMaterial({color:0x60787b,emissive:0x233a42,emissiveIntensity:.7,roughness:.4});
 root.name='Original articulated surface EVA suit, 1.80 m';const n=software?11:26;
 ell(body,0,1.135,0,.266,.327,.174,cloth,n);ell(body,0,.875,.005,.211,.16,.15,cloth,n);
 // Contoured hard upper torso plate, padded joint seals and functional-looking equipment trim.
 ell(body,0,1.239,.135,.195,.204,.070,padded,n);
 box(body,0,1.26,.205,.305,.226,.056,al);box(body,0,1.294,.24,.20,.102,.014,dark);
 box(body,-.029,1.302,.252,.119,.041,.007,screen);
 for(let i=0;i<4;i++)box(body,-.075+i*.05,1.216,.249,.029,.024,.012,i%2?soft:warm);
 for(const side of [-1,1]){box(body,side*.216,1.16,-.017,.036,.248,.30,soft);ell(body,side*.207,1.35,.01,.077,.082,.105,cloth,n);}
 tube(body,0,1.459,0,.116,.129,.07,al,n);
 // Helmet shell, continuous curved visor and sealing collar; no NASA identifiers.
 ell(body,0,1.625,0,.184,.181,.178,cloth,n+8);ell(body,0,1.626,.115,.165,.144,.117,glass,n+8);
 let rim=part(body,new T.TorusGeometry(.166,.012,8,n*2),al,0,1.626,.128);rim.scale.set(1,.88,1);
 ell(body,-.065,1.682,.218,.044,.008,.006,mat(0xb7b5a3,.22,.44),12);
 for(const side of [-1,1]){ell(body,side*.18,1.615,0,.022,.065,.075,al,12);box(body,side*.194,1.632,.016,.015,.032,.033,dark);}
 // Life-support backpack with layered enclosure and fittings.
 box(body,0,1.192,-.215,.38,.46,.22,padded);box(body,0,1.190,-.333,.32,.385,.047,al);box(body,0,1.187,-.362,.29,.303,.021,dark);
 for(let i=0;i<8;i++)box(body,0,1.07+i*.034,-.377,.255,.012,.015,al);
 for(const side of [-1,1]){tube(body,side*.184,1.18,-.26,.047,.047,.34,al,14);tube(body,side*.184,1.025,-.26,.051,.051,.036,rubber,14);}
 const limbs=[];
 for(const side of [-1,1]){
  const arm=pivot(body,side*.267,1.342,0);arm.rotation.z=side*.10;
  ell(arm,0,0,0,.102,.115,.103,cloth,n);ell(arm,side*.032,-.147,0,.089,.178,.084,cloth,n);
  for(let j=0;j<4;j++)fold(arm,.083,-.075-j*.028,0,.008,padded);
  const elbow=pivot(arm,side*.045,-.279,.011);ell(elbow,0,0,0,.084,.089,.089,rubber,n);ell(elbow,side*.012,-.108,.018,.077,.131,.076,cloth,n);for(let j=0;j<3;j++)fold(elbow,.068,-.021-j*.021,0,.006,soft);
  tube(elbow,side*.012,-.207,.023,.065,.071,.057,al,n);ell(elbow,side*.015,-.267,.032,.070,.075,.052,padded,n);
  for(let j=0;j<4;j++)ell(elbow,side*.015+(-1.5+j)*.023,-.302,.058,.014,.037,.019,rubber,10);
  const hip=pivot(body,side*.128,.875,0);ell(hip,0,-.17,0,.110,.218,.108,cloth,n);for(let j=0;j<4;j++)fold(hip,.102,-.025-j*.034,0,.008,padded);
  const knee=pivot(hip,0,-.390,.007);ell(knee,0,0,.018,.098,.090,.102,soft,n);ell(knee,0,-.161,-.008,.095,.195,.094,cloth,n);for(let j=0;j<4;j++)fold(knee,.087,-.05-j*.027,-.006,.006,padded);
  const foot=pivot(knee,0,-.366,.018);ell(foot,0,-.034,.072,.103,.083,.176,padded,n);box(foot,0,-.087,.071,.203,.058,.306,rubber);for(let j=0;j<5;j++)box(foot,0,-.058,-.05+j*.059,.209,.017,.025,dark);
  limbs.push({side,arm,elbow,hip,knee,foot});
 }
 // Rig origin is ground. Foot soles at ~0.0; head top ~1.806 m.
 root.userData.rig={body,limbs,distance:0};
 return root;
}
export function poseCrew(root,{strideDistance=0,speed=0,grounded=true,sprint=false,reduced=false}={}){
 const rig=root.userData.rig;if(!rig)return;rig.distance+=Math.max(0,strideDistance);const k=reduced?0:Math.min(1,speed/.8),period=sprint?1.95:1.45,phase=rig.distance/period*Math.PI*2;
 rig.body.position.y=grounded?k*.024*Math.sin(phase*2):.018;
 for(const l of rig.limbs){let a=phase+(l.side===1?Math.PI:0),wave=Math.sin(a);
  l.hip.rotation.x=grounded?k*(sprint?.40:.27)*wave:-.17;l.knee.rotation.x=grounded?k*Math.max(0,Math.cos(a))*(sprint?.55:.34):.28;l.foot.rotation.x=grounded?-l.knee.rotation.x*.35:-.08;
  l.arm.rotation.x=grounded?-k*.24*wave:-.12;l.elbow.rotation.x=.13+k*.13*Math.max(0,-wave);l.arm.rotation.z=l.side*.10;
 }
}

// Rounded cuboid with true curved contours. Unlike a cosmetic CSS bevel it remains 3D.
export function roundedBox(w,h,d,r=.04,segments=4){
 const g=new T.BoxGeometry(w,h,d,segments,segments,segments),p=g.attributes.position,inner=new T.Vector3(w/2-r,h/2-r,d/2-r),a=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);q.set(Math.min(inner.x,Math.max(-inner.x,a.x)),Math.min(inner.y,Math.max(-inner.y,a.y)),Math.min(inner.z,Math.max(-inner.z,a.z)));a.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,a.x,a.y,a.z);}g.computeVertexNormals();return g;
}
function bevel(p,x,y,z,w,h,d,r,m,software=false){return part(p,roundedBox(w,h,d,Math.min(r,w/2-.001,h/2-.001,d/2-.001),software?2:5),m,x,y,z);}
function strut(p,a,b,r,m,segments=14){const va=new T.Vector3(...a),vb=new T.Vector3(...b),delta=vb.clone().sub(va),mid=va.clone().add(vb).multiplyScalar(.5);const o=part(p,new T.CylinderGeometry(r,r,delta.length(),segments),m,...mid.toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;}
const HULL_PROFILE=[[-5.25,.48,.55],[-5.10,.94,.99],[-4.75,1.21,1.28],[-4.1,1.43,1.45],[-2.8,1.49,1.55],[-.8,1.5,1.59],[1.2,1.48,1.58],[2.6,1.43,1.52],[3.55,1.34,1.42],[4.35,1.13,1.25],[4.9,.88,1.0],[5.25,.56,.70],[5.48,.25,.34],[5.52,0.04,.04]];
function getCross(x){for(let i=1;i<HULL_PROFILE.length;i++){let a=HULL_PROFILE[i-1],b=HULL_PROFILE[i];if(x<=b[0]){const t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return [a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];}}return HULL_PROFILE.at(-1).slice(1);}
function hullPoint(x,a,offset=0){let [ry,rz]=getCross(x);return [x,(ry+offset)*Math.cos(a),(rz+offset)*Math.sin(a)];}
function hullPatch(x0,x1,a0,a1,offset=.012,section=4,sides=10){const pts=[],uv=[],ix=[];
 for(let i=0;i<=section;i++){let x=x0+i/section*(x1-x0);for(let j=0;j<=sides;j++){let a=a0+j/sides*(a1-a0);pts.push(...hullPoint(x,a,offset));uv.push(i/section,j/sides);}}
 for(let i=0;i<section;i++)for(let j=0;j<sides;j++){let k=i*(sides+1)+j,l=k+sides+1;ix.push(k,k+1,l,k+1,l+1,l);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function alloyMap(software=false){
 const W=software?512:768,H=software?256:384,data=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=x/W,v=y/H,panelX=Math.floor(u*7),panelY=Math.floor(v*12),sx=(u*7)%1,sy=(v*12)%1;
  let seam=Math.min(sx,1-sx)<.006||Math.min(sy,1-sy)<.009,brush=hash(x,y)*8-4,scuff=(noise(x*.071,y*.018)-.5)*12,wear=(noise(x*.017,y*.042)-.5)*19;
  let base=188+21*(hash(panelX,panelY)-.5)+brush+scuff+wear;
  if(seam)base-=44;
  if((sx<.038||sx>.962)&&(sy<.035||sy>.965))base-=22;
  // Thermal discoloration and irregular visual surface abrasions, not operational specifications.
  const scrape=Math.max(0,noise(x*.04+67,y*.12+9)-.78)*65;
  const darkening=v>.71&&v<.90?(noise(x*.008,y*.026)*18):0;
  const i=(y*W+x)*4;data[i]=Math.max(0,Math.min(255,base+scrape-darkening));data[i+1]=Math.max(0,Math.min(255,base+scrape*.82-darkening));data[i+2]=Math.max(0,Math.min(255,base+3+scrape*.55-darkening));data[i+3]=255;
 }
 const t=new T.DataTexture(data,W,H,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function makeDetailedSurveyor(software=false){
 const g=new T.Group();g.name='Surveyor civilian research lander · original fictional design';
 const shell=new T.MeshStandardMaterial({color:0xe4e5e3,metalness:.49,roughness:.48,map:alloyMap(software),side:T.DoubleSide});shell.userData.cpuPattern=!software;shell.userData.cpuMultiply=true;
 const charcoal=new T.MeshStandardMaterial({color:0x323939,metalness:.30,roughness:.69,side:T.DoubleSide}),thermal=new T.MeshStandardMaterial({color:0x504a45,metalness:.12,roughness:.89,side:T.DoubleSide}),
 trim=mat(0x6b7378,.42,.52),light=mat(0xc9cfcc,.41,.42),dark=mat(0x303a3e,.71,.24),tinted=new T.MeshStandardMaterial({color:0x17323b,roughness:.19,metalness:.82,side:T.DoubleSide}),
 gasket=mat(0x272f32,.72,.18),amber=mat(0xa88e58,.58,.30),blue=new T.MeshStandardMaterial({color:0x1b405e,roughness:.36,metalness:.52});
 // Partition a single shared loft into material regions: no intersecting overlays.
 const xs=[...new Set([...HULL_PROFILE.map(p=>p[0]),...Array.from({length:software?23:57},(_,i)=>-5.25+i*(10.77)/(software?22:56)),3.0,3.06,3.58,3.63,4.15,4.20,4.72,4.83,-4.40])].sort((a,b)=>a-b);
 const baseAngles=[.55,1.38,Math.PI*2-1.38,Math.PI*2-.55,Math.PI*.63,Math.PI*1.37];
 const angles=[...new Set([...Array.from({length:software?29:65},(_,j)=>j*Math.PI*2/(software?28:64)),...baseAngles])].sort((a,b)=>a-b);
 const positions=[],uvs=[],indexes=[[],[],[],[]],stride=angles.length;
 for(const x of xs)for(const a of angles){positions.push(...hullPoint(x,a));uvs.push((x+5.25)/10.77,a/(Math.PI*2));}
 let whole=[];for(let i=0;i<xs.length-1;i++)for(let j=0;j<angles.length-1;j++){
  let x=(xs[i]+xs[i+1])*.5,a=(angles[j]+angles[j+1])*.5,k=i*stride+j,l=k+stride,tri=[k,k+1,l,k+1,l+1,l];whole.push(...tri);
  let windowZone=x>=3.0&&x<=4.83&&((a>=.55&&a<=1.38)||(a>=Math.PI*2-1.38&&a<=Math.PI*2-.55));
  let glass=x>=3.06&&x<=3.58||x>=3.63&&x<=4.15||x>=4.20&&x<=4.72;
  let m=windowZone?(glass?3:1):x< -4.40?1:a>Math.PI*.63&&a<Math.PI*1.37?2:0;indexes[m].push(...tri);
 }
 const full=new T.BufferGeometry();full.setAttribute('position',new T.Float32BufferAttribute(positions,3));full.setIndex(whole);full.computeVertexNormals();
 for(const [i,material] of [shell,charcoal,thermal,tinted].entries()){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setAttribute('normal',full.attributes.normal.clone());geo.setIndex(indexes[i]);const obj=part(g,geo,material);obj.name=i===0?'Weathered pressure-cabin exterior':['','Aft and window frames','Continuous lower insulation','Curved cockpit glazing'][i];}
 full.dispose();const back=part(g,new T.CircleGeometry(1,software?20:40),charcoal,-5.25,0,0);back.rotation.y=-Math.PI/2;back.scale.set(.55,.48,1);const tip=part(g,new T.CircleGeometry(.04,16),light,5.52,0,0);tip.rotation.y=Math.PI/2;
 for(const side of [-1,1]){
  const Z=side*(getCross(.87)[1]+.065);bevel(g,.87,.07,Z,.91,1.11,.12,.11,gasket,software);bevel(g,.87,.07,Z+side*.063,.77,.99,.10,.09,light,software);
  bevel(g,.87,.26,Z+side*.123,.37,.29,.026,.018,gasket,software);bevel(g,.87,.26,Z+side*.141,.31,.23,.019,.015,tinted,software);bevel(g,1.14,-.12,Z+side*.144,.08,.13,.04,.017,trim,software);
  // Access panel banks, embossed edges and fittings. No decals from real agencies.
  for(let i=0;i<5;i++){const x=-3.8+i*.77,[ry,rz]=getCross(x),z=side*(rz*Math.sqrt(1-(.23/ry)**2)+.045);bevel(g,x,.23,z,.63,.38,.055,.035,trim,software);bevel(g,x,.23,z+side*.034,.55,.30,.026,.025,light,software);if(!software)for(let j=0;j<4;j++)bevel(g,x-.22+j*.137,.345,z+side*.05,.021,.021,.014,.004,dark,true);}
  for(let i=0;i<5;i++)bevel(g,-3.55+i*.21,-.48,side*1.42,.14,.085,.046,.012,charcoal,true);
  // Folded access ladder anchored to the shell, below closed hatch. 
  for(const dx of [-.23,.23])strut(g,[.87+dx,-.52,Z],[.87+dx,-1.91,Z+side*.24],.031,trim);for(let j=0;j<6;j++){let y=-.63-j*.23,z=Z+side*(.02+j*.04);strut(g,[.64,y,z],[1.10,y,z],.024,light);}
  // External landing supports with broad pads, hydraulic housings and crossbar. 
  for(const x of [-2.9,2.4]){const foot=[x+.12,-2.09,side*2];const joint=[x,-.84,side*1.05];strut(g,joint,foot,.085,trim,18);strut(g,[x+.19,-1.02,side*.90],[x+.07,-1.80,side*1.76],.056,light);ell(g,x,-.84,side*1.05,.13,.13,.13,trim,14);
   bevel(g,foot[0],foot[1]-.025,foot[2],.71,.11,.62,.05,dark,software);bevel(g,foot[0],foot[1]+.046,foot[2],.46,.11,.40,.045,trim,software);}
  // Solar power blankets, thin hinged support, low-profile separate cells.
  const wing=pivot(g,-1.81,.37,side*2.07);wing.rotation.x=side*.09;
  strut(g,[-1.81,.36,side*1.28],[-1.81,.37,side*2.10],.11,trim);bevel(wing,0,0,side*1.31,2.65,.095,2.65,.035,dark,software);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)box(wing,-1.045+i*.523,.058,side*(.33+j*.655),.49,.014,.61,blue);for(let i=0;i<5;i++)box(wing,-1.305+i*.653,.069,side*1.31,.021,.012,2.64,light);
 }
 // Surface antenna, science modules and roof fittings. Visual-only concept exterior.
 const dish=ell(g,-1.9,1.78,-.07,.55,.115,.54,light,software?20:32);dish.rotation.z=-.26;strut(g,[-1.9,1.41,-.07],[-1.9,1.79,-.07],.05,trim);strut(g,[-1.9,1.84,-.07],[-1.9,2.09,-.07],.028,trim);ell(g,-1.9,2.10,-.07,.055,.045,.055,amber,12);
 bevel(g,-3.15,1.45,0,.68,.27,.52,.06,trim,software);bevel(g,1.75,1.44,.1,.38,.19,.27,.04,light,software);strut(g,[1.75,1.54,.1],[1.75,1.90,.1],.017,trim);
 return g;
}
const displayText=(state)=>[String(Math.round(state?.temperatureK??238))+' K',String(Math.round(state?.pressurePa??780))+' Pa',String(Math.round(state?.oxygen??100))+'%'];
export function displayState(root,state={}){
 const d=root?.userData?.display;if(!d)return;let [temp,pressure,oxygen]=displayText(state),key=[temp,pressure,oxygen].join('|');if(d.key===key)return;d.key=key;
 const c=d.context;if(!c)return;c.fillStyle='#101e21';c.fillRect(0,0,512,320);c.fillStyle='#86c9bd';c.font='bold 25px monospace';c.fillText('ENV / LOCAL',29,32);c.fillStyle='#547c78';c.fillRect(28,43,456,3);c.font='23px monospace';for(const [i,[label,value]] of [['TEMP',temp],['PRES',pressure],['SUIT O2',oxygen]].entries()){let y=94+i*78;c.fillStyle='#80a9a1';c.fillText(label,28,y);c.fillStyle='#d4eddd';c.font='bold 37px monospace';c.fillText(value,250,y+4);c.font='23px monospace';c.fillStyle='#31514e';c.fillRect(28,y+22,456,2);}d.texture.needsUpdate=true;
}
export function makeHandMeter(software=false){
 const g=new T.Group(),outer=mat(0x53655c,.78,.16),rubber=mat(0x252e2b,.92,.04),metal=mat(0x849393,.47,.40),key=mat(0x9f956b,.63,.25);
 bevel(g,0,.225,0,.276,.435,.12,.022,outer,software);bevel(g,0,.225,.067,.247,.404,.025,.013,rubber,software);
 for(const X of [-.114,.114])bevel(g,X,.268,.105,.016,.249,.022,.006,metal,software);for(const Y of [.143,.393])bevel(g,0,Y,.105,.23,.015,.022,.005,metal,software);
 const screenMaterial=new T.MeshBasicMaterial({color:0x7fb8ae});screenMaterial.fog=false;screenMaterial.userData.cpuPattern=true;screenMaterial.userData.cpuDisplay=true;screenMaterial.userData.cpuScreen=true;
 const screen=part(g,new T.PlaneGeometry(.209,.225),screenMaterial,0,.267,.129);
 if(typeof document!=='undefined'){try{let c=document.createElement('canvas');c.width=512;c.height=320;let ctx=c.getContext('2d');if(ctx){const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;screenMaterial.map=texture;screenMaterial.color.set(0xffffff);screenMaterial.needsUpdate=true;g.userData.display={context:ctx,texture,key:''};displayState(g);}}catch{}}
 for(let i=0;i<3;i++){bevel(g,-.073+i*.073,.105,.09,.054,.044,.021,.009,i===1?key:outer,true);}
 strut(g,[.086,.433,-.008],[.086,.552,-.008],.013,metal,12);
 for(let i=0;i<5;i++)bevel(g,.14,.08+i*.062,-.007,.022,.027,.094,.006,rubber,true);
 // Visible glove encloses the right-side grip; model remains a handheld object, not a floating UI.
 const cloth=texturedMaterial('fabric',0xc8ccbf),glove=mat(0x434b43,.92,.03);
 ell(g,.129,.145,-.041,.066,.093,.051,cloth,software?14:22);ell(g,.186,.088,-.06,.069,.115,.06,cloth,software?14:22);
 for(let i=0;i<4;i++)ell(g,.147,.117+i*.031,.035,.030,.015,.035,glove,12);
 ell(g,.084,.074,.048,.038,.026,.026,glove,12);
 let cuff=bevel(g,.193,-.005,-.043,.16,.095,.14,.025,rubber,software);cuff.rotation.z=-.20;
 return g;
}
