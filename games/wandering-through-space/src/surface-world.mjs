import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene,lightScene} from './render-stage.mjs';
import {makeAstronaut,makeSurveyor,makeRover,makeHab,makeScanner} from './models.mjs';
import {ENV,SITES,rawTerrain,terrainHeight,ensureSurface,stepSurface,rotateLook,currentTarget,interact} from './surface-physics.mjs';
const $=id=>document.getElementById(id),bound=(x,a,b)=>Math.max(a,Math.min(b,x));
const labels={recover:'Recover habitat kit',deploy:'Deploy habitat',refill:'Refill oxygen',inspect:'Inspect Surveyor',rover:'Inspect rover'};
const place=(o,x,z,y=0)=>{o.position.set(x,terrainHeight(x,z)+y,z);return o;};
function rng(seed=47419){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function terrain(scene,quality,software){
 let random=rng(),N=ENV.terrainSegments,L=ENV.extentM;
 let g=new T.PlaneGeometry(L*2,L*2,N,N);g.rotateX(-Math.PI/2);
 let pos=g.attributes.position,c=new T.Color(),colors=[],uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i),y=rawTerrain(x,z);
  pos.setY(i,y);let tone=.45+.25*Math.sin(x*.17+z*.08)+.15*Math.cos(x*.48-z*.56)+random()*.13;
  c.set(0x796f63).lerp(new T.Color(0xb59b7c),bound(tone,0,1));colors.push(c.r,c.g,c.b);uv.setXY(i,(x+L)/4,(z+L)/4);}
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 let material=new T.MeshStandardMaterial({color:0xd6c0a4,vertexColors:true,roughness:1});
 if(!software){
  const tex=document.createElement('canvas');tex.width=256;tex.height=256;const ctx=tex.getContext('2d'),img=ctx.createImageData(256,256),r=rng(58421);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){let i=(y*256+x)*4,q=Math.floor(183+28*Math.sin(x*.20)*Math.cos(y*.14)+r()*40);img.data.set([q,q-6,q-12,255],i);}
  ctx.putImageData(img,0,0);let t=new T.CanvasTexture(tex);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;material.map=t;
 }
 let ground=new T.Mesh(g,material);ground.receiveShadow=true;scene.add(ground);
 // Distant ridges beyond the current walkable patch. Keep inside render-only coordinates.
 const rockmat=new T.MeshStandardMaterial({color:0x80736a,roughness:1}),ridgeMat=new T.MeshStandardMaterial({color:0x8c8176,roughness:1});
 for(let i=0;i<24;i++){let a=i/24*Math.PI*2,r=87+random()*28,peak=11+random()*23;
  let rock=new T.Mesh(new T.DodecahedronGeometry(1,0),ridgeMat);rock.scale.set(16+random()*12,peak,12+random()*12);rock.position.set(r*Math.cos(a),peak*.02,r*Math.sin(a));rock.rotation.y=random()*6;scene.add(rock);}
 const count=software?48:quality==='low'?90:quality==='high'?240:150;
 for(let i=0;i<count;i++){const x=(random()-.5)*140,z=(random()-.5)*140;if(Math.hypot(x,z)<6||Object.values(SITES).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+4))continue;
  const r=.05+random()**3*.55,rock=new T.Mesh(new T.DodecahedronGeometry(1,0),rockmat);rock.scale.set(r*1.7,r*.64,r);rock.rotation.set(random()*.4,random()*6,random()*.3);place(rock,x,z,r*.12);scene.add(rock);}
}
function makeCrate(){const root=new T.Group(),alloy=new T.MeshStandardMaterial({color:0x9b9487,roughness:.52,metalness:.25}),straps=new T.MeshStandardMaterial({color:0x3c3732,roughness:.8}),tag=new T.MeshStandardMaterial({color:0xc58b4b,emissive:0x51371c,emissiveIntensity:.25});const cube=(w,h,d,m,x,y,z)=>{let a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);root.add(a);};
 cube(1.12,.64,.78,alloy,0,.36,0);for(const x of [-.38,.38]){cube(.08,.70,.85,straps,x,.36,0);}cube(.4,.19,.025,tag,0,.41,.401);cube(1.15,.04,.82,straps,0,.68,0);return root;}
function makeBeacon(){let g=new T.Group(),m=new T.MeshStandardMaterial({color:0x99866e,roughness:.8}),l=new T.MeshStandardMaterial({color:0xd9a262,emissive:0xa05b13,emissiveIntensity:1});let pole=new T.Mesh(new T.CylinderGeometry(.055,.055,1.7,10),m);pole.position.y=.85;g.add(pole);let top=new T.Mesh(new T.BoxGeometry(.23,.14,.23),l);top.position.y=1.72;g.add(top);return g;}
export class SurfaceWorld{
 constructor(root,mission,settings,{onPause,onNotice}){
  this.root=root;this.m=ensureSurface(mission);this.settings=settings;this.onPause=onPause;this.onNotice=onNotice;this.stage=new RenderStage($('world-host'),settings.quality);
  this.scene=new T.Scene();this.scene.fog=new T.FogExp2(0x998d7c,.008);this.camera=new T.PerspectiveCamera(72,1,.08,180);lightScene(this.scene);
  const scene=this.scene;this.software=this.stage.mode!=='webgl2';terrain(scene,settings.quality,this.software);
  const ship=place(makeSurveyor(),SITES.ship.x,SITES.ship.z,2.10);ship.rotation.z=.058;scene.add(ship);
  const rover=place(makeRover(),SITES.rover.x,SITES.rover.z);rover.rotation.y=.45;scene.add(rover);
  this.crate=place(makeCrate(),SITES.kit.x,SITES.kit.z);scene.add(this.crate);
  this.beacon=place(makeBeacon(),SITES.hab.x,SITES.hab.z);scene.add(this.beacon);
  this.hab=null;this.player=makeAstronaut();scene.add(this.player);
  // The FPP instrument is a distinct hand-held model, intentionally not a source/info panel.
  this.hand=makeScanner();this.hand.scale.setScalar(.54);scene.add(this.camera);this.camera.add(this.hand);this.hand.position.set(.42,-.48,-.72);this.hand.rotation.set(.30,-.17,.09);
  this.keys=new Set();this.touch={forward:0,right:0,sprint:false,jump:false};this.pointer=null;this.joystick=null;this.overlay=null;this.wasLocked=false;this.raf=0;this.last=0;this.acc=0;this.lastHUD=0;this.disposed=false;this.handlers=new AbortController();
  $('world-mode').hidden=!this.software;$('world-mode').textContent='Compatibility mode';
  $('touch-controls').dataset.layout=settings.mobileControls;$('world-controls').textContent='WASD · Mouse/drag · E interact · I backpack · M map · Esc pause';
  this.syncObjects();this.bind();$('world-host').focus({preventScroll:true});this.updateHUD();this.cameraFrame();this.stage.draw(this.scene,this.camera,performance.now()+35);
  this.raf=requestAnimationFrame(t=>this.frame(t));
 }
 listen(o,event,handler,options={}){o.addEventListener(event,handler,{...options,signal:this.handlers.signal});}
 bind(){
  const host=$('world-host'),root=this.root;
  this.listen(document,'keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
   if(['KeyI','KeyM','KeyE','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
   if(e.code==='KeyI'){this.toggle('inventory');return;}if(e.code==='KeyM'){this.toggle('map');return;}if(this.overlay)return;
   if(e.code==='KeyE'){this.use();return;}this.keys.add(e.code);
  });
  this.listen(document,'keyup',e=>this.keys.delete(e.code));
  this.listen(window,'blur',()=>this.release());this.listen(document,'visibilitychange',()=>{if(document.hidden){this.release();this.last=0;this.acc=0;}});
  this.listen(host,'pointerdown',e=>{if(this.overlay||e.button!==0)return;if(e.pointerType==='mouse'&&host.requestPointerLock){try{const p=host.requestPointerLock();p?.catch?.(()=>{});}catch{}}
   this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};try{host.setPointerCapture(e.pointerId);}catch{}});
  this.listen(host,'pointermove',e=>{if(document.pointerLockElement===host||this.overlay||!this.pointer||this.pointer.id!==e.pointerId)return;const dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;this.pointer.x=e.clientX;this.pointer.y=e.clientY;rotateLook(this.m,dx,dy,this.settings);});
  const end=e=>{if(this.pointer?.id===e.pointerId)this.pointer=null;};
  this.listen(host,'pointerup',end);this.listen(host,'pointercancel',end);
  this.listen(document,'mousemove',e=>{if(document.pointerLockElement===host&&!this.overlay)rotateLook(this.m,e.movementX,e.movementY,this.settings);});
  this.listen(document,'pointerlockchange',()=>{const locked=document.pointerLockElement===host,was=this.wasLocked;this.wasLocked=locked;if(!locked){this.release();if(was&&!this.overlay&&!this.disposed)this.onPause();}});
  this.listen($('world-pause'),'click',()=>this.onPause());this.listen($('world-interact'),'click',()=>this.use());
  this.listen($('world-pack'),'click',()=>this.toggle('inventory'));this.listen($('world-map'),'click',()=>this.toggle('map'));
  for(const b of root.querySelectorAll('[data-close-overlay]'))this.listen(b,'click',()=>this.toggle(null));
  const joystick=$('joystick');
  const joy=e=>{const rect=joystick.getBoundingClientRect(),radius=Math.min(rect.width,rect.height)*.32;let x=(e.clientX-rect.left-rect.width/2)/radius,y=(e.clientY-rect.top-rect.height/2)/radius,n=Math.max(1,Math.hypot(x,y));x/=n;y/=n;this.touch.forward=-y;this.touch.right=x;$('stick').style.transform='translate('+x*radius+'px,'+y*radius+'px)';};
  this.listen(joystick,'pointerdown',e=>{if(this.overlay)return;e.preventDefault();this.joystick=e.pointerId;joystick.setPointerCapture(e.pointerId);joy(e);});
  this.listen(joystick,'pointermove',e=>{if(e.pointerId===this.joystick)joy(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])this.listen(joystick,event,e=>{if(e.pointerId===this.joystick){this.joystick=null;this.touch.forward=this.touch.right=0;$('stick').style.transform='';}});
  for(const b of root.querySelectorAll('[data-hold]')){
   const key=b.dataset.hold;this.listen(b,'pointerdown',e=>{e.preventDefault();if(this.overlay)return;b.setPointerCapture(e.pointerId);this.keys.add(key);b.classList.add('held');});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])this.listen(b,event,()=>{this.keys.delete(key);b.classList.remove('held');});
  }
 }
 release(){this.keys.clear();this.pointer=null;this.joystick=null;this.touch.forward=this.touch.right=0;$('stick').style.transform='';this.root.querySelectorAll('.held').forEach(e=>e.classList.remove('held'));}
 toggle(wanted){
  const key=this.overlay===wanted?null:wanted;this.overlay=key;this.release();
  if(document.pointerLockElement===$('world-host'))document.exitPointerLock?.();
  $('surface-inventory').hidden=key!=='inventory';$('surface-map').hidden=key!=='map';
  if(key==='inventory')this.inventory();if(key==='map')this.map($('large-map'),true);
  if(key)$(key==='inventory'?'inventory-close':'map-close').focus();else $('world-host').focus({preventScroll:true});
 }
 use(){if(this.overlay||!this.m.player.healthPercent)return;let message=interact(this.m);if(message){this.syncObjects();this.updateHUD();this.onNotice(message);}}
 syncObjects(){const s=this.m.surface;this.crate.visible=!s.kitRecovered;this.beacon.visible=!s.habDeployed;if(s.habDeployed&&!this.hab){this.hab=place(makeHab(),SITES.hab.x,SITES.hab.z);this.scene.add(this.hab);} }
 input(){const k=this.keys,yes=(...keys)=>keys.some(x=>k.has(x))?1:0;return {forward:bound(yes('KeyW','ArrowUp')-yes('KeyS','ArrowDown')+this.touch.forward,-1,1),right:bound(yes('KeyD','ArrowRight')-yes('KeyA','ArrowLeft')+this.touch.right,-1,1),sprint:!!yes('ShiftLeft','ShiftRight'),jump:!!yes('Space')};}
 frame(t){if(this.disposed)return;let dt=this.last?Math.min(.15,(t-this.last)/1000):0;this.last=t;
  if(!this.overlay&&!document.hidden){this.acc=Math.min(.15,this.acc+dt);const input=this.input();while(this.acc>=1/60){stepSurface(this.m,input,1/60);this.acc-=1/60;}this.cameraFrame(t,input);}
  if(!document.hidden)this.stage.draw(this.scene,this.camera,t);
  if(t-this.lastHUD>120){this.lastHUD=t;this.updateHUD();}
  this.raf=requestAnimationFrame(n=>this.frame(n));
 }
 cameraFrame(t=0,input=this.input()){
  let [x,y,z]=this.m.player.positionM,p=this.m.player,dir=new T.Vector3(-Math.sin(p.yawRad)*Math.cos(p.pitchRad),Math.sin(p.pitchRad),-Math.cos(p.yawRad)*Math.cos(p.pitchRad));
  this.player.position.set(x,y,z);this.player.rotation.y=p.yawRad+Math.PI;let fpp=this.settings.camera==='first-person';this.player.visible=!fpp;this.hand.visible=fpp;
  if(fpp){const bob=this.settings.reducedMotion||!Math.hypot(input.forward,input.right)?0:.018*Math.sin(t*.012);this.camera.position.set(x,y+1.61+bob,z);this.camera.lookAt(this.camera.position.clone().add(dir));}
  else{const px=x+Math.sin(p.yawRad)*4.2,pz=z+Math.cos(p.yawRad)*4.2,py=Math.max(y+2.4-Math.sin(p.pitchRad)*1.8,terrainHeight(px,pz)+.6);this.camera.position.set(px,py,pz);this.camera.lookAt(x+dir.x*2,y+1.25+dir.y*2,z+dir.z*2);}
 }
 updateHUD(){const p=this.m.player,s=this.m.surface;
  for(const [id,v] of Object.entries({health:p.healthPercent,suit:p.suitPercent,helmet:p.helmetPercent,oxygen:p.oxygenPercent})){$('hud-'+id).value=v;$('hud-'+id+'-value').textContent=Math.round(v)+'%';}
  $('sol').textContent='SOL '+String(this.m.solIndex).padStart(2,'0');const elapsed=this.m.elapsedSimulationSeconds%ENV.solarDaySeconds,minutes=Math.floor(elapsed/ENV.solarDaySeconds*24*60);$('sol-clock').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  const x=p.positionM[0],z=p.positionM[2];$('coordinates').textContent=Math.round(x)+' E / '+Math.round(-z)+' N · −35°C';
  const target=currentTarget(this.m);$('world-interact').hidden=!target;$('world-interact').textContent=target?'E  ·  '+labels[target]:'';
  let dest=!s.kitRecovered?SITES.kit:!s.habDeployed?SITES.hab:SITES.ship;
  const d=Math.hypot(x-dest.x,z-dest.z);$('objective').textContent=p.healthPercent<=0?'Life support lost · Load an earlier save':!s.kitRecovered?'Recover emergency supplies':!s.habDeployed?'Establish shelter':'Shelter deployed · Inspect Surveyor';
  $('objective-distance').textContent=p.healthPercent<=0?'':Math.round(d)+' m';$('world-hud').dataset.danger=p.oxygenPercent<20?'true':'false';
  this.map($('mini-map'),false);if(this.overlay==='map')this.map($('large-map'),true);
 }
 inventory(){
  const p=this.m.player,s=this.m.surface;const data=[['Spacesuit',p.suitPercent+'%','Equipped'],['Helmet',p.helmetPercent+'%','Equipped'],['Oxygen',Math.round(p.oxygenPercent)+'%','Life support'],['Environmental meter','100%','In hand'],['Habitat kit',s.habDeployed?'Deployed':s.kitRecovered?'100%':'Not collected',s.habDeployed?'Active shelter':'Emergency supplies'],['Habitat oxygen reserve',Math.round(s.oxygenReserveSeconds/3600*100)/100+' h',s.habDeployed?'Available':'Stored']];$('inventory-items').replaceChildren(...data.map(([n,v,status])=>{let r=document.createElement('div');r.className='inventory-row';let a=document.createElement('span'),b=document.createElement('strong'),c=document.createElement('small');a.textContent=n;b.textContent=v;c.textContent=status;r.append(a,b,c);return r;}));
 }
 map(c,large){const ctx=c.getContext('2d'),W=c.width,H=c.height,P=this.m.player.positionM,half=large?76:23,scale=Math.min(W,H)/(half*2),cx=large?0:P[0],cz=large?0:P[2];const XY=(x,z)=>[W/2+(x-cx)*scale,H/2+(z-cz)*scale];ctx.clearRect(0,0,W,H);ctx.fillStyle='#111b1c';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#a8bdb526';ctx.lineWidth=1;for(let x=-80;x<=80;x+=10){let [a,b]=XY(x,-80),[d,e]=XY(x,80);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(d,e);ctx.stroke();}for(let z=-80;z<=80;z+=10){let [a,b]=XY(-80,z),[d,e]=XY(80,z);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(d,e);ctx.stroke();}
 for(const [id,o] of Object.entries(SITES)){if(id==='kit'&&this.m.surface.kitRecovered)continue;const [a,b]=XY(o.x,o.z);if(a<8||b<8||a>W-8||b>H-8)continue;ctx.fillStyle=id==='hab'?'#d8be7b':id==='kit'?'#d8995d':'#aabfbe';ctx.fillRect(a-3,b-3,6,6);if(large){ctx.font='12px sans-serif';ctx.fillText(o.name,a+8,b-5);}}
 const [a,b]=XY(P[0],P[2]);ctx.save();ctx.translate(a,b);ctx.rotate(-this.m.player.yawRad);ctx.fillStyle='#f7f4ea';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(-5,6);ctx.lineTo(0,3);ctx.lineTo(5,6);ctx.closePath();ctx.fill();ctx.restore();
 ctx.font='11px monospace';ctx.fillStyle='#a7b6b3';ctx.fillText('N ↑',10,16);ctx.fillText(large?'152 m local grid':'46 m span',10,H-10);
 }
 escape(){if(this.overlay){this.toggle(null);return true;}return false;}
 destroy(){if(this.disposed)return;this.disposed=true;cancelAnimationFrame(this.raf);this.handlers.abort();this.release();if(document.pointerLockElement===$('world-host'))document.exitPointerLock?.();$('surface-inventory').hidden=true;$('surface-map').hidden=true;clearScene(this.scene);this.stage.destroy();}
}
