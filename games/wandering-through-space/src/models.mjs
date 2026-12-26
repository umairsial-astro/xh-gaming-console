import * as T from '../vendor/three/three.module.min.js';
const material=(color,roughness=.68,metalness=.08,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.7:0});
const M={fabric:()=>material(0xd9d7c9,.89,.02),seal:()=>material(0x292d30,.86,.02),aluminum:()=>material(0xb5bdc1,.38,.62),dark:()=>material(0x28343a,.72,.28),gold:()=>material(0x98632a,.22,.80),visor:()=>material(0x29251e,.12,.72),blue:()=>material(0x18394b,.32,.3),copper:()=>material(0xb67b42,.48,.54),white:()=>material(0xd1d9cf,.55,.18),red:()=>material(0x8d3c30,.55,.11),glow:()=>material(0xb7e1e2,.4,.15,0x8cc7d5)};
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
const box=(p,s,m,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(...s),m,p,x,y,z);
const ball=(p,s,m,x=0,y=0,z=0,seg=20)=>{const o=mesh(new T.SphereGeometry(1,seg,Math.max(8,Math.floor(seg*.65))),m,p,x,y,z);o.scale.set(...s);return o;};
const cyl=(p,rt,rb,h,m,x=0,y=0,z=0,seg=16)=>mesh(new T.CylinderGeometry(rt,rb,h,seg),m,p,x,y,z);
const link=(p,a,b,r,m,seg=12)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);const q=cyl(p,r,r,d.length(),m,...A.clone().add(B).multiplyScalar(.5).toArray(),seg);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return q;};
const band=(p,rad,tube,m,x,y,z,rx=0)=>{let o=mesh(new T.TorusGeometry(rad,tube,8,24),m,p,x,y,z);o.rotation.x=rx;return o;};
function solar(p,x,y,z,span=1.9,width=.9){let g=new T.Group();g.position.set(x,y,z);p.add(g);box(g,[span,.05,width],M.dark());for(let a=0;a<6;a++)for(let b=0;b<3;b++)box(g,[span/6-.022,.012,width/3-.022],M.blue(),(a-2.5)*span/6,.035,(b-1)*width/3);for(let a=0;a<2;a++)box(g,[span,.028,.027],M.aluminum(),0,.049,(a-.5)*width);return g;}
export function makeAstronaut(){const root=new T.Group(),fabric=M.fabric(),seal=M.seal(),metal=M.aluminum(),dark=M.dark();root.name='Astronaut 1.82 m concept';
 // Body envelope and pressure garment. Origin is feet.
 ball(root,[.23,.31,.145],fabric,0,1.16,0);ball(root,[.20,.18,.145],fabric,0,.90,0);
 box(root,[.33,.31,.065],metal,0,1.23,.147);box(root,[.18,.09,.03],M.dark(),0,1.29,.19);box(root,[.09,.025,.032],M.glow(),-.05,1.30,.215);
 for(const s of [-1,1]){ball(root,[.10,.13,.10],fabric,s*.27,1.35,0);link(root,[s*.29,1.34,0],[s*.39,1.10,.025],.075,fabric);ball(root,[.084,.075,.083],seal,s*.39,1.10,.025);link(root,[s*.39,1.10,.025],[s*.42,.91,.08],.062,fabric);ball(root,[.068,.083,.064],fabric,s*.44,.86,.09);cyl(root,.064,.074,.09,seal,s*.44,.94,.08);
 link(root,[s*.12,.90,0],[s*.16,.51,.02],.096,fabric);ball(root,[.102,.105,.10],seal,s*.16,.51,.02);link(root,[s*.16,.51,.02],[s*.17,.16,0],.082,fabric);box(root,[.19,.126,.30],seal,s*.17,.081,.075);ball(root,[.095,.066,.13],fabric,s*.17,.16,.07);
 for(let j=0;j<3;j++)cyl(root,.088,.088,.015,seal,s*.16,.60+j*.033,.02);
 }
 // Hard-shell helmet and front tinted visor.
 cyl(root,.104,.122,.08,metal,0,1.47,0);ball(root,[.19,.192,.18],fabric,0,1.63,0,24);ball(root,[.161,.13,.09],M.visor(),0,1.635,.125,24);band(root,.165,.012,metal,0,1.635,.12);
 // Backpack/PLSS concept, surface detail.
 box(root,[.34,.47,.19],metal,0,1.20,-.20);box(root,[.29,.36,.035],dark,0,1.20,-.303);for(let i=0;i<5;i++)box(root,[.245,.008,.014],metal,0,1.09+i*.044,-.328);
 for(const s of [-1,1]){cyl(root,.054,.054,.30,M.white(),s*.13,1.19,-.31);cyl(root,.057,.057,.025,dark,s*.13,1.05,-.31);}
 return root;}
export function makeSurveyor(){const p=new T.Group(),shell=M.aluminum(),dark=M.dark(),warm=M.copper(),white=M.white(),glow=M.glow();p.name='Surveyor research craft, fictional'; // long axis X, length ~11 m
 let hull=cyl(p,1.55,1.55,6.9,shell,0,0,0,28);hull.rotation.z=-Math.PI/2;let nose=cyl(p,.45,1.55,2.6,white,4.75,0,0,24);nose.rotation.z=-Math.PI/2;let aft=cyl(p,1.55,1.20,1.3,dark,-4.1,0,0,24);aft.rotation.z=-Math.PI/2;
 // scientific observation windows; dark glazing is deliberately nonfunctional concept geometry
 for(let i=0;i<4;i++)box(p,[.34,.3,.04],M.visor(),3.10+i*.43,.49,1.405-.035*i);
 for(const x of [-2.8,-1.4,.0,1.4,2.8]){let ring=band(p,1.51,.025,dark,x,0,0);ring.rotation.y=Math.PI/2;}
 for(const s of [-1,1]){link(p,[-.8,0,s*1.2],[-.8,0,s*2.65],.07,shell);let a=solar(p,-.8,0,s*4.1,3.2,2.8);a.rotation.y=Math.PI/2;box(p,[.14,.06,2.6],warm,-.8,.035,s*4.1);box(p,[1.8,.12,.08],dark,1.4,-.9,s*1.1);}
 for(const x of [-2.9,2.5])for(const z of [-1,1]){link(p,[x,-.85,z],[x+.13,-2.02,z*1.55],.085,warm);box(p,[.45,.12,.55],dark,x+.13,-2.02,z*1.55);}
 let dish=ball(p,[.58,.12,.58],white,-1.8,1.86,0);dish.rotation.z=.28;link(p,[-1.8,1.45,0],[-1.8,1.86,0],.045,dark);box(p,[.36,.08,.35],glow,-.2,1.52,.1);
 // rear housings, decorative status lights only; no propulsion engineering
 for(const z of [-.7,.7]){let h=cyl(p,.46,.56,.30,dark,-4.8,0,z,20);h.rotation.z=Math.PI/2;let q=cyl(p,.28,.28,.014,M.glow(),-4.97,0,z,18);q.rotation.z=Math.PI/2;}
 return p;}
export function makeHab(){const p=new T.Group(),white=M.white(),dark=M.dark(),metal=M.aluminum();p.name='Habitat concept';let hull=cyl(p,2,2,5.7,white,0,2.0,0,28);hull.rotation.z=Math.PI/2;for(const x of [-2.85,2.85]){let end=cyl(p,1.99,1.99,.14,metal,x,2,0,24);end.rotation.z=Math.PI/2;}let hatch=cyl(p,.73,.73,.10,dark,2.97,1.8,0,24);hatch.rotation.z=Math.PI/2;let rim=band(p,.75,.055,metal,3.04,1.8,0);rim.rotation.y=Math.PI/2;box(p,[.12,.25,.11],M.copper(),3.05,1.6,.48);
 for(const x of [-1.8,0,1.8]){let b=band(p,2.0,.035,dark,x,2,0);b.rotation.y=Math.PI/2;}for(let i=0;i<3;i++)box(p,[.54,.42,.06],M.visor(),-1.3+i*1.3,2.65,1.8);
 for(const s of [-1,1]){for(const x of [-1.9,1.9])link(p,[x,.55,s*.9],[x,.15,s*1.45],.09,metal);solar(p,0,3.75,s*2.9,3.6,1.6);}
 return p;}
export function makeRover(){let p=new T.Group(),body=M.white(),dark=M.dark(),metal=M.aluminum();p.name='Six-wheel research rover concept';box(p,[2.20,.28,1.35],dark,0,.65,0);box(p,[1.85,.48,1.24],body,0,.96,0);for(const x of [-.90,0,.90])for(const s of [-1,1]){const z=s*.87;let t=cyl(p,.34,.34,.28,dark,x,.35,z,24);t.rotation.x=Math.PI/2;let h=cyl(p,.22,.22,.30,metal,x,.35,z,16);h.rotation.x=Math.PI/2;for(let k=0;k<12;k++){const a=k*Math.PI/6;box(p,[.085,.07,.30],M.seal(),x+Math.sin(a)*.35,.35+Math.cos(a)*.35,z);}link(p,[x,.58,s*.55],[x,.35,z],.042,metal);}
 box(p,[.58,.25,.58],metal,-.28,1.36,0);link(p,[.65,1.16,0],[.65,1.84,0],.055,metal);box(p,[.34,.20,.30],dark,.65,1.85,0);box(p,[.06,.07,.13],M.visor(),.84,1.86,0);solar(p,-.35,1.25,0,1.5,1.1);return p;}
export function makeOxygen(){const p=new T.Group(),metal=M.aluminum(),seal=M.dark();p.name='Oxygen reservoir concept';cyl(p,.12,.12,.55,metal,0,.34,0,24);ball(p,[.12,.13,.12],metal,0,.61,0);ball(p,[.12,.10,.12],metal,0,.07,0);cyl(p,.048,.055,.065,seal,0,.76,0,16);cyl(p,.052,.052,.025,M.copper(),0,.81,0);for(const y of [.19,.46])cyl(p,.127,.127,.033,seal,0,y,0,24);box(p,[.11,.19,.012],M.white(),0,.37,.121);return p;}
export function makeScanner(){let p=new T.Group(),dark=M.dark(),body=M.white();p.name='Portable environmental meter concept';box(p,[.27,.42,.095],body,0,.23,0);box(p,[.225,.19,.018],dark,0,.29,.056);box(p,[.19,.135,.005],M.glow(),0,.30,.067);for(let x of [-.067,0,.067])box(p,[.04,.04,.019],dark,x,.13,.058);cyl(p,.013,.015,.12,M.aluminum(),.09,.49,0);box(p,[.07,.06,.071],dark,-.058,.464,0);return p;}
export function makePlanet(texture=null){const mat=new T.MeshStandardMaterial({color:texture?0xffffff:0x3f718a,map:texture,roughness:1,metalness:0});return mesh(new T.SphereGeometry(1,48,32),mat,new T.Group());}
export function makeBlackHole(){const g=new T.Group(),m=new T.MeshBasicMaterial({color:0});mesh(new T.SphereGeometry(.90,36,24),m,g);const ringmat=new T.MeshStandardMaterial({color:0xc77b32,emissive:0xb14f16,emissiveIntensity:1.3,roughness:.8,side:T.DoubleSide});for(let i=0;i<8;i++){const o=mesh(new T.RingGeometry(1.21+i*.13,1.29+i*.13,72),ringmat.clone(),g);o.rotation.x=-Math.PI/2;o.material.opacity=1-i*.08;o.material.transparent=true;}const rim=mesh(new T.TorusGeometry(.99,.025,8,72),new T.MeshBasicMaterial({color:0xeebf8f}),g);rim.rotation.x=.3;return g;}
export const modelFactories={astronaut:makeAstronaut,ship:makeSurveyor,hab:makeHab,rover:makeRover,oxygen:makeOxygen,scanner:makeScanner,planet:makePlanet,blackhole:makeBlackHole};
export function disposeTree(node){const geometry=new Set(),materials=new Set(),textures=new Set();node.traverse?.(o=>{if(o.geometry)geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const x of geometry)x.dispose();for(const x of materials)x.dispose();for(const x of textures)x.dispose();}
