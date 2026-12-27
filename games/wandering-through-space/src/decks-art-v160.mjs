import * as T from '../vendor/three/three.module.min.js';
import {lifts,portals,deckMetric,liftLayout,liftEnd,liftHeight,PASSAGE_WALLS} from './decks-state-v160.mjs';
const gun=0x37404b,alloy=0xa0abb6,white=0xdbe1e6,black=0x19202a,yellow=0xffdd67,amber=0xe59d22,blue=0x64949f;
export function deckScene(area,index,room,empty,lift=null){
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
  o.position.set(x,y,z);o.rotation.y=angle;o.scale.y=(Math.abs(Math.sin(angle))>.5?metric.sz:metric.sx)/metric.sy;o.userData.sign={ctx,map};scene.add(o);return o;
 }
 const layout=area==='lift'?liftLayout(index):null;
 const [w,d,h]=area==='hall'?[26,20,8]:area==='corridor'?[5,80,3.8]:area==='lift'?[layout.w,layout.d,2.28]:area==='passage'?[0,0,2.4]:[8,8,3.4];
 const metric=deckMetric(area,index,room,lift);
 const doors=portals(area,index);
 const height=2.02/metric.sy;
 const panels=[];
 const leafMaterial=new T.MeshStandardMaterial({color:alloy,roughness:.36,metalness:.48});
 const leafShape=new T.BoxGeometry();
 function door(descriptor){
  if(descriptor.kind==='native')return;
  const {x,z,side,label}=descriptor;
  const n=descriptor.normal||(side?[Math.sign(x),0]:[0,Math.sign(z)]),r=-(side?n[0]:n[1]);
  const alongScale=side?metric.sz:metric.sx,depthScale=side?metric.sx:metric.sz,half=descriptor.halfWidth??.6;
  function panel(c,along,y,depth,width,high,thick){
   if(side)part(c,x+r*depth/depthScale,y/metric.sy,z+along/alongScale,thick/depthScale,high/metric.sy,width/alongScale);
   else part(c,x+along/alongScale,y/metric.sy,z+r*depth/depthScale,width/alongScale,high/metric.sy,thick/depthScale);
  }
  const pair=[];
  for(const j of [-1,1]){
   const leaf=new T.Mesh(leafShape,leafMaterial);leaf.scale.set(side?.07/depthScale:half/alongScale,height,side?half/alongScale:.07/depthScale);
   leaf.position.set(x,height/2,z);leaf.name=label+' / '+j;scene.add(leaf);pair.push(leaf);
   panel(gun,j*(half+.07),1.01,.03,.13,2.02,.13);panel(yellow,j*(half+.05),1.01,.105,.025,1.96,.025);
  }
  panel(black,0,2.13,.035,2*half+.25,.22,.15);panel(yellow,0,2.02,.12,2*half,.025,.025);
  sign(label,side?x+r*.13/depthScale:x,2.13/metric.sy,side?z:z+r*.13/depthScale,1.1/alongScale,side?r*Math.PI/2:r>0?0:Math.PI);
  panels.push({descriptor,pair,t:0,alongScale,half});
 }
 function wall(side,j){
  const extent=(side?d:w)/2,offset=(side?w:d)/2;
  const cuts=doors.filter(p=>!!p.side===side&&Math.sign(side?p.x:p.z)===j)
   .map(p=>({v:side?p.z:p.x,half:(p.halfWidth??.6)/(side?metric.sz:metric.sx)})).sort((a,b)=>a.v-b.v);
  function section(a,b,low){
   const length=b-a,mid=(a+b)/2;
   if(side)part(alloy,j*(offset+.1),(low+h)/2,mid,.2,h-low,length);
   else part(alloy,mid,(low+h)/2,j*(offset+.1),length,h-low,.2);
   if(low)return;
   if(side)part(black,j*(offset-.03),.21,mid,.06,.42,length);
   else part(black,mid,.21,j*(offset-.03),length,.42,.06);
  }
  let cursor=-extent;
  for(const {v,half} of cuts){
   section(cursor,v-half,0);section(v-half,v+half,height);cursor=v+half;
  }
  section(cursor,extent,0);
 }
 for(const p of doors)door(p);
 scene.userData.doors=doors;
 function posePanel(p,t){
  p.t=t;const q=p.descriptor,offset=(p.half/2+(p.half+.035)*t*t*(3-2*t))/p.alongScale;
  for(const [i,leaf] of p.pair.entries()){const s=i?1:-1;leaf.position.x=q.side?q.x:q.x+s*offset;leaf.position.z=q.side?q.z+s*offset:q.z;}
 }
 scene.userData.clearance=target=>{const p=panels.find(p=>p.descriptor===target);return p?Math.min(p.half,(p.half+.035)*p.t*p.t*(3-2*p.t)):target.halfWidth??.6;};
 scene.userData.open=(target,t=1)=>{const p=panels.find(p=>p.descriptor===target);if(p)posePanel(p,t);};
 scene.userData.slide=(target,dt)=>{let opened=target?.kind==='native';for(const p of panels){posePanel(p,Math.max(0,Math.min(1,p.t+(target===p.descriptor?1:-1)*dt/.48)));if(target===p.descriptor&&p.t===1)opened=true;}return opened;};
 scene.userData.slide(null,0);
 if(area==='passage'){
  for(const y of [-.05,2.45]){part(gun,1.28,y,-2.92,5.56,.10,1.72);part(gun,3.2,y,-1.455,1.72,.10,1.21);}
  for(const [ax,az,bx,bz] of PASSAGE_WALLS){const dx=bx-ax,dz=bz-az;part(alloy,(ax+bx)/2,1.2,(az+bz)/2,Math.abs(dx)||.10,2.4,Math.abs(dz)||.10);}
  for(let x=-1.2;x<3.9;x+=.6){part(yellow,x,.012,-2.92,.30,.016,.035);part(yellow,x,2.385,-2.92,.30,.025,.055);}
  for(const z of [-1.15,-1.65,-2.15])part(yellow,3.2,.012,z,.035,.016,.3);
  sign('CREW HALL  /  LIFT  ←',3.2,1.72,-3.71,1.34);sign('BRIDGE + GARAGE  →',.45,1.72,-3.71,1.6);
 }else{
 part(gun,0,-.08,0,w,.14,d);part(gun,0,h+.09,0,w,.18,d);
 for(let z=1-d/2;z<d/2;z+=2)for(let x=0;x<w;x+=2){
  const dx=Math.min(2,w-x);
  part(0x65717d,x+dx/2-w/2,-.04,z,dx-.028,.08,1.975);
 }
 for(const j of [-1,1]){
  wall(false,j);wall(true,j);
  part(yellow,j*(w/2-.64),.006,0,.045,.01,d);
  for(let z=-d/2+1;z<d/2;z+=2){
   part(black,j*w*.27,h-.05,z,.38,.1,1.98);
   part(yellow,j*w*.27,h-.115,z,.22,.04,1.82);
  }
  for(let z=-d/2+1;z<d/2;z+=6){
   if(area!=='corridor')part(gun,j*(w/2-.075),h/2,z,.15,h,.19);
   part(white,0,h-.12,z,w,.21,.16);
  }
 }
 }
 if(area==='hall'){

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
   part(yellow,0,7.55,j*9.86,25,.08,.08);
   part(amber,j*1.73,.006,0,.095,.01,20);
   part(amber,0,.006,j*7.42,26,.01,.095);
   if(j>0)for(let x=-9;x<=9;x+=3)part(yellow,x,7.74,0,.15,.11,19);
  }
 }else if(area==='corridor'){
  const l=lifts[index];
  for(const side of [-1,1]){
   sign('LIFT '+l.name+' / '+String(l.first)+'–'+(l.first+24),0,2.7,side*39.74,4,side<0?0:Math.PI);
   for(let z=-37;z<40;z+=4){
    const direction=z<l.station?1:-1;
    for(let n=0;n<4;n++)for(const j of [-1,1])
     part(yellow,j*(.09+.11*n),.012,z-direction*.09*n,.11,.02,.09);
   }
  }
 }else if(area==='suite'){
  // Furniture dimensions are authored in physical metres.
  function fit(c,x,y,z,w,h,d,g=unit){part(c,x/metric.sx,y/metric.sy,z/metric.sz,w/metric.sx,h/metric.sy,d/metric.sz,g);}
  fit(gun,-.88,.22,-.1,.76,.44,2.0);fit(white,-.88,.49,-.1,.74,.12,2.0);
  fit(blue,-.88,.57,.1,.75,.06,1.55);fit(alloy,-.88,.60,-.89,.58,.12,.35);
  fit(gun,1.16,.42,-.28,.28,.84,1.48);fit(white,1.16,.86,-.28,.30,.055,1.48);
  fit(black,1.29,1.21,-.28,.035,.51,.76);
  for(let i=0;i<5;i++)fit(i?blue:yellow,1.266,1.38-i*.065,-.28,.008,.025,.58-i*.06);
  fit(black,0,1.03,-1.23,.84,2.06,.1);
  for(const j of [-1,1]){fit(gun,j*.47,1.03,-1.16,.09,2.06,.24);fit(yellow,j*.47,1.03,-1.025,.018,1.94,.025);}
  sign(empty?'KIT ISSUED':'EVA + O2',0,2.12/metric.sy,-1.18/metric.sz,.74/metric.sx);
  if(!empty){
   fit(white,0,1.20,-1.09,.47,.61,.23);fit(gun,0,1.32,-.955,.34,.18,.035);fit(amber,0,.94,-.96,.45,.065,.035);
   fit(white,0,1.72,-1.09,.145,.16,.145,sphere);fit(0x89541a,0,1.73,-.96,.13,.11,.06,sphere);
   for(const j of [-1,1]){fit(alloy,j*.14,.48,-1.09,.22,.88,.22);fit(black,j*.14,.095,-1.05,.23,.18,.32);fit(white,j*.32,1.17,-1.09,.16,.67,.20);fit(gun,j*.32,.81,-1.05,.17,.13,.23);}
  }
 }
 let indicator;
 if(area==='lift'){const back=index===4?-1:-Math.sign(layout.ends.lower.z);indicator=sign('LIFT '+layout.name,0,1.55,back*(layout.d/2-.05),Math.min(1,layout.w-.3),back>0?Math.PI:0);}
 for(const [color,b] of batch){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));g.setIndex(b.indices);
  const m=color===yellow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.32,roughness:.43});
  scene.add(new T.Mesh(g,m));
 }
 // Give each streamed compartment its true physical transform, leaving
 // version-one pose coordinates local for save compatibility.
 const mount=new T.Group();
 mount.name='Astra / '+area+' / '+(room||index);
 for(const child of [...scene.children])if(child.isMesh){
  mount.add(child);
 }
 mount.position.set(metric.x,metric.y,metric.z);
 mount.rotation.y=Math.PI/2+metric.turn;
 mount.scale.set(metric.sx,metric.sy,metric.sz);
 scene.add(mount);scene.userData.metric=metric;
 if(area==='lift'){
  scene.userData.setLift=s=>{
   metric.y=liftHeight(index,s);mount.position.y=metric.y;for(const p of panels)posePanel(p,p.descriptor.end===liftEnd(s)?s.door:0);
   const label='LIFT '+layout.name+'   '+metric.y.toFixed(1)+' m';
   if(indicator&&indicator.userData.label!==label){indicator.userData.label=label;const {ctx,map}=indicator.userData.sign;ctx.fillStyle='#131e28';ctx.fillRect(0,0,512,112);ctx.fillStyle='#ffdf76';ctx.font='bold 52px monospace';ctx.textAlign='center';ctx.fillText(label,256,76,480);map.needsUpdate=true;}
  };
  scene.userData.setLift(lift);
 }

 unit.dispose();sphere.dispose();return scene;
}
export function clearDeck(scene){
 const borrowed=[];scene?.traverse(o=>{if(o.userData.borrowed)borrowed.push(...o.userData.borrowed);});
 for(const b of borrowed){b.object.removeFromParent();if(!b.alive||b.alive())b.parent?.add(b.object);if(b.hidden)b.hidden.visible=b.visible??true;}
 const materials=new Set(),geometry=new Set();
 scene?.traverse(o=>{if(o.isMesh){materials.add(o.material);geometry.add(o.geometry);}});
 for(const m of materials){m.map?.dispose();m.dispose();}
 for(const g of geometry)g.dispose();
}

// Stream a closed cabin during the ride, with a fixed shaft ruler passing
// behind two slit windows. The cabin and camera share a metre-scale transform.
export function liftCabin(l,from,to){
 const scene=new T.Scene(),cab=new T.Group();
 const metal=new T.MeshStandardMaterial({color:alloy,metalness:.35,roughness:.48});
 const dark=new T.MeshStandardMaterial({color:gun});
 const lit=new T.MeshBasicMaterial({color:yellow});
 const geometry=new T.BoxGeometry();
 function box(parent,material,x,y,z,w,h,d){
  const o=new T.Mesh(geometry,material);
  o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);
  return o;
 }
 scene.add(cab,new T.HemisphereLight(0xffffff,0xabb7c5,2.25));
 cab.position.set(-10+l.station*.5,from,-l.side*5.84);
 box(cab,dark,0,-.04,0,2.2,.08,2.1);
 box(cab,dark,0,2.23,0,2.2,.08,2.1);
 box(cab,dark,0,1.1,1.05,2.2,2.2,.05);
 for(const j of [-1,1]){
  box(cab,metal,j*1.08,1.1,0,.05,2.2,2.1);
  box(cab,dark,j*.86,1.1,-1.02,.46,2.2,.08);
  box(cab,lit,j*.62,1.1,-.966,.03,2.06,.04);
  box(cab,lit,j*.77,2.18,0,.1,.03,1.9);
  box(cab,dark,j*1.01,.94,0,.09,.075,1.8);
  for(let i=0;i<8;i++)box(cab,i===2?lit:metal,j*.9,.73+.13*i,-.96,.23,.053,.04);
 }
 const leaves=[-1,1].map(j=>box(cab,metal,j*.31,1.1,-1,.608,2.2,.07));
 box(scene,dark,cab.position.x,11,cab.position.z-1.17,2,8,.05);
 for(let i=0;i<21;i++)box(scene,i%4===0?lit:metal,cab.position.x,7.25+i*.36,cab.position.z-1.12,2,.048,.04);
 scene.userData.move=(camera,t)=>{
  const a=Math.min(1,Math.max(0,(t-.19)/.62)),slide=.23*Math.max(0,1-Math.min(t,1-t)/.19);
  cab.position.y=from+(to-from)*a*a*(3-2*a);
  leaves[0].position.x=-.31-slide;leaves[1].position.x=.31+slide;
  camera.position.copy(cab.position);camera.position.y+=1.62;camera.position.z+=.48;
  camera.rotation.set(-.12,0,0,'YXZ');
 };
 return scene;
}
