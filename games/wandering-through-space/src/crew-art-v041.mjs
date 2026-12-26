import * as T from '../vendor/three/three.module.min.js';
import {makeSurveyor,makeScanner} from './models.mjs';
import {texturedMaterial,applyWeathering} from './surface-art-v041.mjs';
const mat=(c,r=.73,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function part(parent,geo,material,x=0,y=0,z=0){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
function ell(parent,x,y,z,sx,sy,sz,m,seg=20){const o=part(parent,new T.SphereGeometry(1,seg,Math.floor(seg*.65)),m,x,y,z);o.scale.set(sx,sy,sz);return o;}
function pivot(parent,x,y,z){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;}
function box(p,x,y,z,a,b,c,m){return part(p,new T.BoxGeometry(a,b,c),m,x,y,z);}
function tube(p,x,y,z,r1,r2,h,m,sub=20){return part(p,new T.CylinderGeometry(r1,r2,h,sub),m,x,y,z);}
function fold(p,r,y,z,t,m){let o=part(p,new T.TorusGeometry(r,t,6,20),m,0,y,z);o.rotation.x=Math.PI/2;return o;}
export function makeCrew(software=false){
 const root=new T.Group(),body=pivot(root,0,0,0),cloth=texturedMaterial('fabric',0xeeeae1),padded=texturedMaterial('fabric',0xb4b6b4),rubber=mat(0x323534,.94),soft=mat(0x727673,.88),al=mat(0xb0b5b6,.42,.50),dark=mat(0x3d433f,.74,.18),glass=mat(0x504b3a,.14,.80),warm=mat(0xa18c65,.62,.35),screen=new T.MeshStandardMaterial({color:0x60787b,emissive:0x233a42,emissiveIntensity:.7,roughness:.4});
 root.name='Original articulated surface EVA suit, 1.80 m';const n=software?14:26;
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
export function makeDetailedSurveyor(software=false){const g=applyWeathering(makeSurveyor()),panel=mat(0x828e91,.53,.38),edge=mat(0x454746,.77,.24),heat=mat(0x55534e,.84,.16),dark=mat(0x242a29,.85),white=mat(0xd5d8d0,.53,.25),tinted=mat(0x263639,.24,.60);
 // Surface details: this is the fictional damaged civilian survey vehicle, not a real spacecraft.
 for(const side of [-1,1]){
  for(const x of [-2.36,-.98,.40,1.80]){const z=side*1.47;box(g,x,.27,z,.95,.43,.035,panel);box(g,x,.27,z+side*.023,.86,.336,.02,white);
   for(let i=0;i<4;i++)box(g,x-.31+i*.20,.45,z+side*.034,.035,.035,.015,edge);}
  // darkened lower protection panels and a visible, unopened side access hatch
  for(let i=0;i<8;i++)box(g,-3.1+i*.77,-.74,side*1.27,.70,.36,.045,heat);
  box(g,.94,.03,side*1.55,.83,1.06,.09,edge);box(g,.94,.03,side*1.61,.70,.92,.04,panel);box(g,.94,.20,side*1.639,.38,.25,.027,tinted);box(g,1.20,-.20,side*1.65,.075,.12,.035,white);
  for(let i=0;i<6;i++){let x=-1.04+i*.17;box(g,x,-.12,side*1.54,.11,.057,.026,dark);}
 }
 return g;
}
export function makeHandMeter(){const o=makeScanner(),m=mat(0x6e7971,.68,.24),grey=mat(0x303938,.8,.1),gold=mat(0xbda46e,.48,.33);for(let i=0;i<7;i++)box(o,-.083+i*.027,.293,.086,.019,.008,.006,m);for(let i=0;i<4;i++)box(o,-.095+i*.06,.198,.069,.028,.014,.012,gold);for(let j=0;j<6;j++)box(o,.135,.08+j*.050,0,.010,.024,.077,grey);return o;}
