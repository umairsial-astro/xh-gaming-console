import * as T from '../vendor/three/three.module.min.js';
import {lifts,cabins} from './decks-state-v160.mjs';
const gun=0x37404b,alloy=0xa0abb6,white=0xdbe1e6,black=0x19202a,yellow=0xffdd67,amber=0xe59d22,blue=0x64949f;
export function deckScene(area,index,room,empty){
 const scene=new T.Scene(),batch=new Map(),unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10);
 scene.background=new T.Color(black);
 scene.add(new T.HemisphereLight(0xf3f8ff,0xd3c8ae,2.0));
 const light=new T.DirectionalLight(0xffedcf,1.55);light.position.set(4,7,3);scene.add(light);
 // Pack opaque panels by finish, including the software rasterizer path.
 function part(c,x,y,z,w,h,d,g=unit){
  if(!batch.has(c))batch.set(c,{positions:[],normals:[],indices:[]});
  const {positions:p,normals:n,indices:a}=batch.get(c),base=p.length/3;
  const {position:v,normal:b}=g.attributes;
  for(let i=0;i<v.count;i++){
   p.push(x+w*v.getX(i),y+h*v.getY(i),z+d*v.getZ(i));
   n.push(b.getX(i),b.getY(i),b.getZ(i));
  }
  for(const j of g.index.array)a.push(base+j);
 }
 function sign(label,x,y,z,w,angle=0){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#131e28';ctx.fillRect(0,0,512,112);
  ctx.fillStyle='#ffdf76';ctx.font='bold 74px monospace';ctx.textAlign='center';
  ctx.fillText(label,256,82,480);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const o=new T.Mesh(new T.PlaneGeometry(w,w*112/512),new T.MeshBasicMaterial({map}));
  o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);
 }
 function door(x,z,text,side=false){
  const r=-Math.sign(side?x:z);
  function panel(c,along,y,depth,w,h,d){
   if(side)part(c,x+r*depth,y,z+along,d,h,w);
   else part(c,x+along,y,z+r*depth,w,h,d);
  }
  panel(gun,0,1.55,.06,3.12,3.1,.12);
  for(const j of [-1,1]){
   panel(alloy,j*.58,1.3,.15,1.12,2.6,.08);
   panel(black,j*.58,1.68,.21,.83,.34,.04);
   panel(yellow,j*1.32,1.42,.155,.065,2.68,.05);
   panel(amber,j*.58,.4,.21,1.12,.12,.03);
  }
  panel(yellow,0,2.97,.15,2.67,.05,.03);
  sign(text,side?x+r*.25:x,2.31,side?z:z+r*.25,2.08,side?r*Math.PI/2:r>0?0:Math.PI);
 }
 const [w,d,h]=area==='hall'?[26,20,8]:area==='corridor'?[5,80,3.8]:[8,8,3.4];
 part(gun,0,-.08,0,w,.14,d);part(gun,0,h+.09,0,w,.18,d);
 for(let z=1-d/2;z<d/2;z+=2)for(let x=0;x<w;x+=2){
  const dx=Math.min(2,w-x);
  part(0x65717d,x+dx/2-w/2,-.04,z,dx-.028,.08,1.975);
 }
 for(const j of [-1,1]){
  part(alloy,0,h/2,j*(d/2+.1),w,h,.2);part(alloy,j*(w/2+.1),h/2,0,.2,h,d);
  part(black,0,.21,j*(d/2-.03),w,.42,.06);part(black,j*(w/2-.03),.21,0,.06,.42,d);
  part(yellow,j*(w/2-.64),.006,0,.045,.01,d);
  for(let z=-d/2+1;z<d/2;z+=2){
   part(black,j*w*.27,h-.05,z,.38,.1,1.98);
   part(yellow,j*w*.27,h-.115,z,.22,.04,1.82);
  }
  for(let z=-d/2+1;z<d/2;z+=6){
   part(gun,j*(w/2-.075),h/2,z,.15,h,.19);
   part(white,0,h-.12,z,w,.21,.16);
  }
 }
 if(area==='hall'){
  for(const l of lifts)door(l.x,l.z,'LIFT '+l.name);
  door(0,-10,'CAR BAY');door(0,10,'BRIDGE');
  sign('ASTRA   /   01',0,5.55,-9.64,9);
  for(const j of [-1,1]){
   part(gun,j*12.91,4.5,0,.18,5,20);
   for(let z=-9;z<=9;z+=3){
    part(black,j*12.79,4.5,z,.08,4.29,2.71);
    part(white,j*12.77,4.5,z-1.5,.34,7,.29);
    part(yellow,j*12.57,4.4,z-1.5,.06,6.65,.11);
   }
   for(let x=-12;x<=12;x+=4){
    if(Math.abs(x)<5)continue;
    part(gun,x,5,j*9.91,.24,6,.18);
    part(yellow,x,5.42,j*9.78,.1,4.91,.065);
   }
   part(yellow,0,3.39,j*9.86,25,.08,.08);
   part(amber,j*1.73,.006,0,.095,.01,20);
   part(amber,0,.006,j*7.42,26,.01,.095);
   for(let x=-9;x<=9;x+=3)part(yellow,x,7.74,0,.15,.11,19);
  }
 }else if(area==='corridor'){
  door(0,40,'HALL');door(0,-40,'HALL');
  for(const c of cabins(index))door(c.x,c.z,'SUITE '+String(c.room).padStart(3,'0'),true);
 }else{
  door(0,4,'CORRIDOR');
  // Berth, pillows, recessed desk, life support and a stocked suit cradle.
  part(gun,-3,.34,-.64,1.76,.68,3.54);
  part(white,-3,.79,-.64,1.71,.22,3.47);
  part(blue,-3,.96,-.19,1.72,.14,2.45);
  part(alloy,-3,1,-1.94,1.36,.22,.62);
  part(gun,3,.47,-.53,1.16,.94,3.54);part(white,3,1,-.53,1.33,.12,3.64);
  part(black,3.49,1.57,-.51,.22,.92,1.72);
  for(let i=0;i<6;i++)part(i===0?yellow:blue,3.36,1.86-i*.11,-.72,.03,.043,1.14-i*.09);
  for(const j of [-1,1]){
   part(gun,j*2.8,1.27,-3.57,1.61,2.54,.79);
   for(let i=0;i<4;i++){
    part(alloy,j*2.8,.36+i*.6,-3.14,1.46,.54,.09);
    part(black,j*2.8,.47+i*.6,-3.07,.42,.055,.07);
   }
   part(yellow,j*1.15,1.25,-3.48,.063,2.5,.14);
  }
  part(black,0,1.26,-3.89,2.2,2.52,.2);
  sign(empty?'ISSUED':'EVA + O2',0,2.75,-3.72,2.1);
  if(!empty){
   part(white,0,1.26,-3.42,.62,.73,.44);
   part(gun,0,1.44,-3.16,.44,.25,.12);
   part(amber,0,1.04,-3.17,.58,.1,.09);
   part(white,0,1.94,-3.39,.31,.32,.32,sphere);
   part(0x89541a,0,1.96,-3.21,.268,.203,.206,sphere);
   for(const j of [-1,1]){
    part(alloy,j*.18,.56,-3.41,.3,.82,.39);
    part(black,j*.18,.18,-3.35,.33,.28,.58);
    part(white,j*.445,1.29,-3.4,.23,.73,.37);
    part(gun,j*.445,.91,-3.35,.235,.18,.37);
    part(blue,j*.85,.81,-3.42,.29,1.36,.35);
    part(white,j*.85,1.52,-3.42,.14,.16,.17,sphere);
    part(amber,j*.85,1.69,-3.42,.18,.08,.17);
   }
  }
 }
 for(const [color,b] of batch){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));g.setIndex(b.indices);
  const m=color===yellow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.32,roughness:.43});
  scene.add(new T.Mesh(g,m));
 }
 unit.dispose();sphere.dispose();return scene;
}
export function clearDeck(scene){
 for(const o of scene?.children||[])if(o.isMesh){
  o.material.map?.dispose();o.material.dispose();o.geometry.dispose();
 }
}
