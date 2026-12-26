import * as T from '../vendor/three/three.module.min.js';
import {roundedBox} from './crew-art-v051.mjs';
import {makeInterior as makeHabInterior,drawCabinMap as drawHabMap,updateInteriorDisplay as updateHabDisplay} from './interior-art-v081.mjs';
import {SHIP_DECK,shipRoomAt} from './ship-deck-v101.mjs';

const mat=(color,roughness=.66,metalness=.15)=>new T.MeshStandardMaterial({color,roughness,metalness});
const lit=(color)=>new T.MeshBasicMaterial({color});
const box=(p,m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
const bevel=(p,m,x,y,z,w,h,d,r=.032,sw=false)=>{const o=new T.Mesh(roundedBox(w,h,d,Math.min(r,w/2-.001,h/2-.001,d/2-.001),sw?2:3),m);o.position.set(x,y,z);p.add(o);return o;};
const tube=(p,m,a,b,r=.025,segments=10)=>{const o1=new T.Vector3(...a),o2=new T.Vector3(...b),axis=o2.clone().sub(o1),o=new T.Mesh(new T.CylinderGeometry(r,r,axis.length(),segments),m);o.position.copy(o1).addScaledVector(axis,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());p.add(o);return o;};
const plainPanel=(p,m,x,y,z,w,h,angle=0)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=angle;p.add(o);return o;};
function canvasMap(width,height,draw){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext?.('2d');if(!ctx)return null;draw(ctx,c);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return {ctx,map,c};}
function sign(p,txt,x,y,z,w,h,angle=0,background='#252b2b',ink='#e7e9e6'){
 const m=lit(0xe6e6de);const c=canvasMap(512,128,(g)=>{g.fillStyle=background;g.fillRect(0,0,512,128);g.fillStyle=ink;g.font='bold 34px system-ui';g.textAlign='center';if(g.measureText&&g.measureText(txt).width>485)g.font='bold 25px system-ui';g.fillText(txt,256,77);});if(c){m.map=c.map;m.color.set(0xffffff);}return plainPanel(p,m,x,y,z,w,h,angle);
}
function monitor(p,x,y,z,w,h,rotation=0,label='SURVEYOR'){
 const frame=mat(0x282d30,.54,.26),screen=lit(0x182824);const shell=bevel(p,frame,x,y,z,w+.095,h+.080,.075,.024,true);shell.rotation.y=rotation;
 const info=canvasMap(512,256,(g)=>{g.fillStyle='#101918';g.fillRect(0,0,512,256);g.fillStyle='#72a094';g.fillRect(12,13,488,3);g.fillStyle='#e4f4ec';g.font='bold 38px system-ui';g.fillText(label,18,61);g.font='bold 60px monospace';g.fillText('STANDBY',18,146);g.font='26px system-ui';g.fillText('SURVEYOR / X HORIZON',18,225);});
 if(info){screen.map=info.map;screen.color.set(0xffffff);}const normal=new T.Vector3(Math.sin(rotation),0,Math.cos(rotation));const panel=plainPanel(p,screen,x+normal.x*.044,y,z+normal.z*.044,w,h,rotation);return {shell,panel,info,label};
}
function rail(p,m,x,y,z,axis='z',length=.52){const a=axis==='z'?[x,y,z-length/2]:[x-length/2,y,z],b=axis==='z'?[x,y,z+length/2]:[x+length/2,y,z];tube(p,m,a,b,.024,10);}
function makeDoor(root,d,materials,software){
 const {frame,panel,dark,metal,light,amber}=materials,H=SHIP_DECK.height;
 const left=new T.Group(),right=new T.Group();root.add(left,right);left.name=d.id+' / left sliding leaf';right.name=d.id+' / right sliding leaf';const each=d.width/2-.016;
 for(const [s,leaf] of [[-1,left],[1,right]]){
  const w=each,h=1.93,cy=.986;bevel(leaf,panel,0,cy,0,w,h,.105,.035,software);box(leaf,dark,0,cy-.05,.059,w-.12,h-.20,.018);
  box(leaf,frame,0,cy+.51,.071,w-.15,.36,.024);box(leaf,metal,0,cy-.63,.075,w-.15,.17,.024);
  for(let i=0;i<5;i++)box(leaf,frame,0,.27+i*.11,.076,w-.18,.018,.022);
  box(leaf,dark,-s*(w/2+.012),cy,0,.035,1.86,.10);box(leaf,amber,-s*(w/2-.045),1.06,.09,.034,.24,.034);box(leaf,amber,-s*(w/2-.045),1.06,-.09,.034,.24,.034);
  leaf.position.set(s*d.width/4,0,d.z);
 }
 const jamb=.085;
 for(const s of [-1,1]){bevel(root,frame,s*(d.width/2+jamb/2),1.03,d.z,jamb,2.05,.19,.017,software);box(root,metal,s*(d.width/2+jamb/2),1.06,d.z+.104,.035,.28,.035);box(root,light,s*(d.width/2-.026),1.87,d.z+.106,.028,.12,.024);}
 bevel(root,frame,0,2.06,d.z,d.width+.20,.22,.20,.03,software);box(root,metal,0,.026,d.z,d.width+.13,.05,.20);
 const status=new T.MeshBasicMaterial({color:0xeeae57});box(root,status,.53,2.07,d.z+.112,.065,.045,.020);box(root,status,.53,2.07,d.z-.112,.065,.045,.020);
 sign(root,d.name.toUpperCase(),0,2.055,d.z+.112,d.width-.22,.105,0,'#1a1c1d','#e7ecea');sign(root,d.name.toUpperCase(),0,2.055,d.z-.112,d.width-.22,.105,Math.PI,'#1a1c1d','#e7ecea');
 return {left,right,status,base:d.width/4,travel:each+.046,z:d.z};
}
function addFurniture(root,f,m,sw,displays){
 const {panel,frame,dark,metal,cloth,light,amber,green,black}=m,x=f.x,z=f.z,w=f.w,d=f.d;
 const side=x<-.1?-1:x>.1?1:0;
 if(f.id==='seat-l'){
  // Original single-pilot flight chair with articulated visual pad groups.
  bevel(root,frame,x,.16,z,.36,.28,.38,.05,sw);tube(root,metal,[x,.25,z],[x,.50,z],.09);
  const cushion=bevel(root,cloth,x,.58,z,.54,.15,.62,.055,sw);
  const back=bevel(root,cloth,x,1.05,z+.23,.52,.76,.15,.055,sw);back.rotation.x=-.17;
  bevel(root,frame,x,1.48,z+.27,.37,.21,.20,.045,sw);
  for(const q of [-1,1]){tube(root,metal,[x+q*.285,.55,z+.07],[x+q*.285,.81,z+.10],.029);bevel(root,dark,x+q*.285,.85,z+.01,.105,.10,.38,.024,sw);}
  sign(root,'PILOT',x,1.33,z+.32,.32,.10,0);return;
 }
 if(f.id==='flight-console'){
  bevel(root,dark,x,.49,z,w,.98,d,.04,sw);bevel(root,frame,x,1.03,z+.07,w,.13,d+.17,.035,sw);
  for(const dx of [-.43,0,.43]){const b=monitor(root,x+dx,1.20,z+.31,.35,.24,0,dx===0?'FLIGHT / NAV':dx<0?'LIFE SUPPORT':'POWER / HULL');displays.push(b);}
  for(let i=0;i<9;i++){box(root,i%3===0?amber:green,x+(i-4)*.13,1.115,z+.23,.051,.024,.070);}
  for(const q of [-1,1]){tube(root,metal,[x+q*.55,1.10,z+.32],[x+q*.55,1.23,z+.41],.021);bevel(root,black,x+q*.55,1.24,z+.43,.08,.09,.09,.014,sw);}
  sign(root,'PILOT STATION',x,.78,z+.29,1.12,.15,0,'#222728','#deece7');return;
 }
 if(f.id==='rest'){
  bevel(root,frame,x,.29,z,w,.55,d,.045,sw);bevel(root,cloth,x,.66,z,w-.06,.18,d-.10,.05,sw);bevel(root,panel,x,.80,z+.60,w-.13,.14,.38,.035,sw);
  const blanket=bevel(root,mat(0x68716b,.91,.02),x,.775,z-.26,w-.10,.06,d*.59,.022,sw);
  for(let i=0;i<3;i++)box(root,dark,x-side*(w/2+.01),.32,z+(i-1)*.49,.025,.32,.40);
  rail(root,metal,x-side*(w/2+.035),.94,z,'z',d-.24);sign(root,'BERTH 01',x-side*(w/2+.035),.42,z,.62,.14,side<0?Math.PI/2:-Math.PI/2);return;
 }
 const displaySide=side!==0,angle=side<0?Math.PI/2:side>0?-Math.PI/2:Math.PI,fx=side?x-side*(w/2+.018):x,fz=side?z:z-d/2-.018;
 if(['diagnostics','science'].includes(f.id)){
  bevel(root,frame,x,.54,z,w,1.08,d,.04,sw);bevel(root,dark,x,.99,z,w+.03,.12,d+.04,.025,sw);
  const station=monitor(root,fx-side*.025,1.51,z,d*.78,.47,angle,f.id==='diagnostics'?'MISSION CONTROL':'SURVEY LAB');displays.push(station);
  tube(root,metal,[x,1.0,z-.42],[x,1.70,z-.42],.028);tube(root,metal,[x,1.0,z+.42],[x,1.70,z+.42],.028);
  for(let i=0;i<6;i++){box(root,i%3===0?amber:green,fx-side*.045,1.07,z+(i-2.5)*.165,.05,.035,.065);}
  sign(root,f.name.toUpperCase(),fx,1.91,fz,d*.79,.135,angle);return;
 }
 const high=f.id==='ship-oxygen'?1.90:f.id==='water'?1.40:1.64;bevel(root,frame,x,high/2,z,w,high,d,.036,sw);
 for(let i=0;i<3;i++){const cy=.32+i*(high-.38)/3;box(root,panel,fx,cy,fz,side?.027:w-.08,.29,side?d-.10:.027);rail(root,metal,fx-side*.035,cy+.045,fz+(side?0:-.035),side?'z':'x',side?d*.47:w*.55);}
 if(f.id==='ship-oxygen'){for(const dz of [-.20,.20]){tube(root,metal,[x,.48,z+dz],[x,1.47,z+dz],.105,12);tube(root,amber,[x,1.48,z+dz],[x,1.65,z+dz],.045);box(root,dark,fx-side*.017,.85,z+dz,.045,.18,.21);}box(root,green,fx-side*.034,1.69,z,.035,.08,.09);}
 if(f.id==='water'){box(root,dark,fx-side*.027,.88,z,.045,.27,d*.46);tube(root,metal,[fx-side*.012,1.12,z],[fx-side*.15,.97,z],.025);box(root,green,fx-side*.055,1.17,z-.17,.035,.055,.045);}
 if(f.id==='food'){for(let i=0;i<3;i++)box(root,amber,fx-side*.018,.42+i*.24,z-.24,.035,.035,.13);}
 sign(root,f.name.toUpperCase(),fx-side*.033,high-.08,fz+(side?0:-.025),side?d*.86:w*.85,.125,angle);
}
export function makeInterior(kind,software=false){
 if(kind!=='ship')return makeHabInterior(kind,software);
 const d=SHIP_DECK,s=new T.Scene(),root=new T.Group();s.add(root);s.name=d.name;s.background=new T.Color(0x101415);root.name='Surveyor original three-room crew deck';
 const materials={panel:mat(0xc4c9c6,.63,.22),frame:mat(0x4e5759,.50,.42),dark:mat(0x252d30,.78,.12),metal:mat(0xa4adab,.39,.65),cloth:mat(0x404f4e,.94,.03),floor:mat(0x777d7c,.83,.09),black:mat(0x171d1d,.84,.12),light:lit(0xeceee0),amber:lit(0xe7b262),green:lit(0x9cd0b8)};
 materials.panel.userData.cabinPanel=true;materials.light.userData.cabinPracticalLight=true;
 const {panel,frame,dark,metal,floor,light,amber,black}=materials,H=d.height,doors={},displays=[];
 // Build each pressurized compartment as owned geometry, with a genuine
 // opening exactly at each door and tapered pilot envelope.
 for(let i=0;i<d.sections.length;i++){const room=d.sections[i],z=(room.z0+room.z1)/2,L=room.z1-room.z0,W=room.width;
  const floorObject=box(root,floor,0,-.045,z,W,.09,L);floorObject.name=room.id+' floor';box(root,dark,0,H+.045,z,W,.09,L);
  const ribN=Math.max(2,Math.ceil(L/.56));
  const colour=room.id==='pilot'?0x698b87:room.id==='control'?0x789b8b:room.id==='service'?0xc5a26a:0xa7b1ab,accent=mat(colour,.66,.18);
  for(const side of [-1,1]){if(room.id==='service'&&side<0)continue;box(root,accent,side*(W/2-.055),.39,z,.045,.034,L-.08);box(root,accent,side*(W/2-.055),1.94,z,.042,.050,L-.11);}
  // Fitted equipment panels and conduits, not flat generic walls.
  for(const side of [-1,1])for(let k=0;k<Math.max(1,ribN-1);k++){
   let q=room.z0+(k+1)*L/ribN;if(room.id==='pilot'||room.id==='service'&&side<0)continue;
   const px=side*(W/2-.037);bevel(root,panel,px,.86,q,.075,1.10,.40,.018,software);box(root,frame,px-side*.046,.40,q,.024,.12,.29);
   for(const v of [-.15,.15]){box(root,metal,px-side*.053,1.24,q+v,.018,.027,.027);box(root,metal,px-side*.053,.51,q+v,.018,.027,.027);}
  }
 for(let k=0;k<ribN;k++){const q=room.z0+(k+.5)*L/ribN;box(root,frame,0,.006,q,W-.09,.012,.026);box(root,metal,0,H-.028,q,W-.20,.03,.035);}
  for(const side of [-1,1]){
   // The service section's interior port hatch is physically visible on the wall.
   const wx=side*(W/2+.04);
   if(room.id==='pilot'){
    box(root,panel,wx,.60,z,.08,1.20,L);box(root,panel,wx,2.085,z,.08,.19,L);for(const q of [room.z0+.08,(room.z0+room.z1)/2,room.z1-.08])bevel(root,frame,wx,1.58,q,.12,.76,.11,.02,software);
    box(root,frame,wx,1.20,z,.12,.075,L);box(root,frame,wx,1.98,z,.12,.075,L);
    if(!software){const glass=new T.MeshPhysicalMaterial({color:0x92b4b5,transparent:true,opacity:.13,roughness:.16,metalness:.25,side:T.DoubleSide,depthWrite:false});box(root,glass,wx,1.59,z,.019,.70,L-.20);}
   }else if(room.id==='service'&&side<0){
    // Real opening in liner aligned to outer source hull aperture.
    const a=SHIP_DECK.hatch,lo=a[1]-.52,hi=a[1]+.52;
    if(lo>room.z0)box(root,panel,wx,H/2,(room.z0+lo)/2,.08,H,lo-room.z0);
    if(hi<room.z1)box(root,panel,wx,H/2,(room.z1+hi)/2,.08,H,room.z1-hi);
    box(root,panel,wx,(H+1.94)/2,a[1],.08,H-1.94,1.04);
   }else box(root,panel,wx,H/2,z,.08,H,L);
   for(let k=0;k<ribN;k++){const q=room.z0+(k+.5)*L/ribN;if(room.id==='service'&&side<0&&Math.abs(q-SHIP_DECK.hatch[1])<.57)continue;const wallX=side*(W/2-.018);box(root,frame,wallX,room.id==='pilot'?.56:1.08,q,.048,room.id==='pilot'?1.11:2.10,.045);box(root,dark,wallX,.14,q,.061,.21,L/ribN-.065);if(room.id!=='pilot')box(root,metal,wallX,1.92,q,.037,.045,L/ribN-.09);}
   const beam=box(root,frame,side*(W/2-.15),H-.12,z,.27,.18,L-.08);beam.rotation.z=side*.42;box(root,black,side*.36,H-.036,z,.062,.045,L-.20);box(root,light,side*.36,H-.064,z,.047,.015,L-.27);
   for(let k=0;k<ribN;k++){const q=room.z0+(k+.5)*L/ribN;if(room.id==='pilot'||room.id==='service'&&side<0)continue;box(root,dark,side*(W/2-.054),1.70,q,.035,.23,.33);for(let j=0;j<4;j++)box(root,metal,side*(W/2-.075),1.62+j*.052,q,.020,.014,.27);}
  }
  // Structural cable/service raceways, overhead indirect lighting.
  for(const side of [-1,1])tube(root,black,[side*(W/2-.11),H-.28,room.z0+.07],[side*(W/2-.11),H-.28,room.z1-.07],.025);
  if(!software){const p=new T.PointLight(0xfff5e6,13,4.1,2);p.position.set(0,H-.18,z);s.add(p);}
 }
 // Outer fore/aft endplates, including a solid flight-view display surface.
 const FW=d.sections[0].width,front=-4.645;
 box(root,panel,0,.53,front,FW,1.06,.09);box(root,frame,0,2.075,front,FW,.21,.12);
 for(const side of [-1,1]){bevel(root,frame,side*(FW/2-.07),1.55,front,.15,.94,.14,.03,software);tube(root,metal,[side*.38,1.10,front],[side*.32,1.98,front],.037,10);}
 box(root,frame,0,1.08,front,FW,.12,.16);box(root,frame,0,2.00,front,FW,.095,.14);
 if(!software){const glass=new T.MeshPhysicalMaterial({color:0xa2b9ba,transparent:true,opacity:.11,roughness:.13,metalness:.2,depthWrite:false,side:T.DoubleSide});box(root,glass,0,1.55,front,FW-.27,.84,.016);}
 box(root,frame,0,H/2,4.645,d.sections.at(-1).width,H,.09);
 for(const door of d.doors){const prev=shipRoomAt(door.z-.01),next=shipRoomAt(door.z+.01),W=Math.max(prev.width,next.width),gap=door.width/2;
  for(const side of [-1,1]){const w=W/2-gap;box(root,panel,side*(gap+w/2),H/2,door.z,w,H,.12);box(root,dark,side*(gap+w/2),.3,door.z,w-.045,.22,.15);}
  box(root,panel,0,H-.08,door.z,door.width,H-1.93,.14);doors[door.id]=makeDoor(root,door,materials,software);
 }
 // Interior airlock face at the exact walkable side exit point.
 const a=SHIP_DECK.hatch,x=a[0]+.018,z=a[1],hinge=new T.Group();hinge.name='Actual hinged inner airlock';hinge.position.set(x,0,z-.52);root.add(hinge);
 // Two narrow jambs plus lintel; no solid decorative frame across aperture.
 for(const side of [-1,1]){bevel(root,frame,x,1.01,z+side*.55,.10,2.03,.065,.018,software);tube(root,metal,[x+.10,.62,z+side*.59],[x+.10,1.47,z+side*.59],.024);}
 bevel(root,frame,x,2.015,z,.11,.12,1.16,.025,software);box(root,metal,x,.035,z,.12,.035,1.04);
 bevel(hinge,dark,.015,.99,.52,.08,1.91,1.00,.026,software);
 for(let k=0;k<7;k++)box(hinge,panel,.066,.24+k*.222,.52,.025,.19,.87);
 box(hinge,amber,.084,1.11,.78,.038,.22,.053);sign(root,'AIRLOCK / EXIT',x+.07,2.03,z,.88,.115,Math.PI/2,'#473623','#fff2d5');
 hinge.userData.openProgress=0;

 for(const f of d.racks)if(!['diagnostics','science','ship-oxygen','water','food','ship-locker'].includes(f.id))addFurniture(root,f,materials,software,displays);
 s.add(new T.HemisphereLight(0xf2f4ea,0x747c80,1.7),new T.AmbientLight(0xe8e9e6,.55));s.userData.sunDirection=new T.Vector3(.12,.94,.23).normalize();
 s.userData.interior={kind:'ship',root,doors,airlock:hinge,displays,terminal:displays.find(t=>t.label==='MISSION CONTROL')?.info,materialState:'Original connected deck geometry'};
 if(typeof Image!=='undefined'){import('../assets/ship/alloy-plate-albedo-v062.mjs').then(m=>new Promise((res,rej)=>new T.TextureLoader().load(m.default,res,undefined,rej))).then(t=>{if(s.userData.interior.disposed){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,3);floor.map=t;floor.color.set(0x9ea3a2);floor.needsUpdate=true;const wallMap=t.clone();wallMap.repeat.set(1,1);wallMap.needsUpdate=true;panel.map=wallMap;panel.color.set(0xe3e5e0);panel.needsUpdate=true;s.userData.interior.materialState='AmbientCG CC0 metal plate / original connected crew deck';}).catch(()=>{});}
 return s;
}
export function syncDoors(scene,m){
 const deck=scene?.userData.interior;if(deck?.kind!=='ship')return;for(const [id,door] of Object.entries(deck.doors)){const p=m.surface.shipDoorProgress?.[id]||0,k=p*p*(3-2*p);door.left.position.x=-door.base-door.travel*k;door.right.position.x=door.base+door.travel*k;door.status.color.set(m.surface.shipDoors?.[id]&&p>.9?0x9cd0b8:0xe7b262);}
 if(deck.airlock){const p=Math.max(0,Math.min(1,m.surface.actualHatchProgress||0));deck.airlock.rotation.y=Math.PI/2*p*p*(3-2*p);deck.airlock.userData.openProgress=p;}
}
export function updateInteriorDisplay(scene,m,wx){
 const c=scene?.userData.interior;if(c?.kind!=='ship'){updateHabDisplay(scene,m,wx);return;}syncDoors(scene,m);
 const res=m.surface.cabins.ship,f=m.surface.flight,alt=Math.round(f?.altitudeM||0),spd=Math.round((f?.speedMps||0)*3.6),pow=Math.round(res.powerPercent),energy=Math.round(f?.energyPercent??100),hull=Math.round(m.vehicle.conditionPercent),air=(res.airSeconds/3600).toFixed(1),thermal=Math.round(m.surface.environment?.thermalLoad||0),pressure=Math.round(wx.pressurePa);
 const key=[hull,air,pow,energy,alt,spd,wx.weather,thermal,pressure].join('|');if(key===c.last)return;
 const now=performance.now();if(c.last&&c.lastDisplayAt&&now-c.lastDisplayAt<420)return;c.last=key;c.lastDisplayAt=now;
 for(const disp of c.displays){const d=disp.info;if(!d)continue;const g=d.ctx;g.fillStyle='#101b1a';g.fillRect(0,0,512,256);g.fillStyle='#88aca1';g.fillRect(15,10,482,4);g.fillStyle='#d7eae3';g.font='bold 37px system-ui';g.fillText(disp.label,18,55);let main='',sub='',bottom='';
  if(disp.label==='FLIGHT / NAV'){main=f?.piloting?alt+' m':'PARKED';sub=f?.piloting?spd+' km/h':'LOCAL FLIGHT';bottom=f?.landing?'DESCENT':'SURVEYOR';}
  else if(disp.label==='LIFE SUPPORT'){main=air+' h';sub='O₂ '+Math.round(m.player.oxygenPercent)+'%';bottom='CABIN AIR';}
  else if(disp.label==='POWER / HULL'){main=hull+'%';sub='ENERGY '+energy+'%';bottom='HULL INTEGRITY';}
  else if(disp.label==='MISSION CONTROL'){main=pow+'%';sub='HULL '+hull+'%';bottom='CABIN POWER';}
  else{main=pressure+' Pa';sub=Math.round(wx.temperatureK-273.15)+'°C';bottom='LOCAL SURVEY';}
  g.fillStyle='#f0f8f4';g.font='bold 76px monospace';g.fillText(main,18,135);g.fillStyle='#a5d6c7';g.font='bold 38px monospace';g.fillText(sub,18,184);g.fillStyle='#8faea1';g.font='bold 25px system-ui';g.fillText(bottom,18,235);d.last='HULL INTEGRITY '+hull+'%';d.map.needsUpdate=true;
 }
}
export function drawCabinMap(canvas,m,large){
 const c=m.surface.interior;if(c?.kind!=='ship')return drawHabMap(canvas,m,large);const ctx=canvas.getContext('2d');if(!ctx?.arc||!ctx?.setLineDash)return;
 const W=canvas.width,H=canvas.height,d=SHIP_DECK,scale=Math.min(W/(d.width+1),H/(d.length+1.1)),X=x=>W/2+x*scale,Y=z=>H/2+z*scale;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#121617';ctx.fillRect(0,0,W,H);
 for(const room of d.sections){ctx.fillStyle=room.id===shipRoomAt(c.z).id?'#394b46':'#23292a';ctx.fillRect(X(-room.width/2),Y(room.z0),room.width*scale,(room.z1-room.z0)*scale);ctx.strokeStyle='#9ea7a3';ctx.lineWidth=1.5;ctx.strokeRect(X(-room.width/2),Y(room.z0),room.width*scale,(room.z1-room.z0)*scale);
  if(large){ctx.fillStyle='#c6d1cb';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(room.id.toUpperCase(),X(0),Y((room.z0+room.z1)/2)+3);}}
 for(const f of d.racks){ctx.fillStyle=f.id.includes('oxygen')?'#82bdb0':'#626c6c';ctx.fillRect(X(f.x-f.w/2),Y(f.z-f.d/2),scale*f.w,scale*f.d);}
 for(const b of d.doors){ctx.fillStyle=m.surface.shipDoors?.[b.id]?'#86c9a8':'#e6ad60';ctx.fillRect(X(-b.width/2),Y(b.z)-2,b.width*scale,4);}
 ctx.fillStyle='#e4aa5e';ctx.fillRect(X(d.hatch[0])-.03*scale,Y(d.hatch[1]-.43),.095*scale,.86*scale);
 ctx.save();ctx.translate(X(c.x),Y(c.z));ctx.rotate(-m.player.yawRad);ctx.fillStyle='#fff';const k=large?7:4;ctx.beginPath();ctx.moveTo(0,-k);ctx.lineTo(k*.60,k*.7);ctx.lineTo(-k*.60,k*.7);ctx.closePath();ctx.fill();ctx.restore();
 if(large){ctx.fillStyle='#e6e8e2';ctx.font='bold 12px system-ui';ctx.textAlign='left';ctx.fillText('SURVEYOR DECK',10,16);ctx.font='10px system-ui';ctx.fillText('GREEN OPEN / GOLD CLOSED',10,H-10);}
}
