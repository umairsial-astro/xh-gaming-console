import * as T from '../vendor/three/three.module.min.js';
const mat=(c,roughness=.58,metalness=.25)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
function box(g,m,x,y,z,w,h,d){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function beam(g,m,a,b,w=.04,d=.05){const A=new T.Vector3(...a),B=new T.Vector3(...b),o=box(g,m,...A.clone().add(B).multiplyScalar(.5).toArray(),w,A.distanceTo(B),d);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o;}
export function makeFlightDeck(){
 const root=new T.Group(),console=new T.Group(),frame=new T.Group();root.add(console,frame);root.name='Surveyor fictional flight view / visually represented cockpit';
 const metal=mat(0xa5a9a7,.48,.55),graphite=mat(0x2d2e2f,.75,.2),trim=mat(0x5a6060,.51,.48),dark=mat(0x181b1b,.8,.1),amber=new T.MeshBasicMaterial({color:0xe9b06a}),white=new T.MeshBasicMaterial({color:0xd6ded6});
 // Distinct three-part windshield; the visual is original, not a real avionics interface.
 for(const a of [-1,1]){
  beam(frame,graphite,[a*.76,-.42,-1.11],[a*.72,.48,-1.08],.075,.085);
  beam(frame,trim,[a*.45,-.32,-1.03],[a*.39,.58,-1.06],.052,.07);
  beam(frame,graphite,[a*.40,.58,-1.06],[a*.72,.48,-1.08],.065,.08);
  box(console,graphite,a*.64,-.39,-1.05,.48,.22,.42).rotation.y=a*.17;
  for(let j=0;j<3;j++){box(console,dark,a*.63+(j-1)*.105,-.30,-.845,.079,.072,.034);box(console,j===1?amber:white,a*.63+(j-1)*.105,-.29,-.82,.043,.035,.012);}
  for(let j=0;j<4;j++)box(console,trim,a*.77,-.38+j*.032,-.815,.17,.014,.033);
 }
 beam(frame,graphite,[-.40,.58,-1.06],[.40,.58,-1.06],.055,.072).material=graphite;
 box(console,graphite,0,-.40,-1.02,.82,.30,.28);box(console,trim,0,-.235,-.94,.86,.055,.20);
 const bezel=box(console,dark,0,-.355,-.856,.72,.215,.035);const sm=new T.MeshBasicMaterial({color:0x101814});
 const screen=new T.Mesh(new T.PlaneGeometry(.66,.18),sm);screen.position.set(0,-.353,-.831);console.add(screen);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=768;c.height=256;const ctx=c.getContext?.('2d');if(ctx){const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;sm.map=tex;sm.color.set(0xffffff);root.userData.display={ctx,tex,last:''};}}
 root.userData.console=console;root.userData.frame=frame;root.visible=false;return root;
}
export function fitFlightDeck(root,aspect){const a=Math.max(.42,Math.min(2.7,aspect));root.scale.x=Math.max(.47,Math.min(1.45,a*.78));const c=root.userData.console;if(a<.8){c.scale.set(.76,.74,1);c.position.y=.15;}else if(a>1.9){c.scale.set(.85,.8,1);c.position.y=.10;}else{c.scale.set(1,1,1);c.position.y=0;}}
export function updateFlightDeck(root,f){const d=root.userData.display;if(!d)return;const air=Math.round(f.altitudeM),speed=Math.round(f.speedMps*3.6),energy=Math.round(f.energyPercent),mode=f.landing?'LANDING':air>0?'LOCAL FLIGHT':'PARKED';const key=[air,speed,energy,mode].join('/');if(key===d.last)return;d.last=key;const c=d.ctx;c.fillStyle='#101714';c.fillRect(0,0,768,256);c.strokeStyle='#647167';c.lineWidth=3;c.strokeRect(7,7,754,242);c.fillStyle='#e4e1d7';c.font='bold 24px system-ui';c.fillText('SURVEYOR / '+mode,18,36);c.strokeStyle='#505c55';for(const x of [258,515]){c.beginPath();c.moveTo(x,53);c.lineTo(x,234);c.stroke();}for(const [i,label,value,unit] of [[0,'HEIGHT',air,'m'],[1,'GROUND SPEED',speed,'km/h'],[2,'ENERGY',energy,'%']]){const x=i*257+18;c.fillStyle='#b6c7b7';c.font='bold 23px system-ui';c.fillText(label,x,86);c.fillStyle=i===2&&energy<20?'#ffa36e':'#f2f4eb';c.font='bold 72px system-ui';c.fillText(String(value),x,173);c.font='bold 23px system-ui';c.fillStyle='#c7cec2';c.fillText(unit,x,206);}d.tex.needsUpdate=true;}
