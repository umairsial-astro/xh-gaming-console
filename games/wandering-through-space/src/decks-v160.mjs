import {advanceCourse} from './astra-terminal-v160.mjs';
import {bindWatch} from './course-watch-v161.mjs';
import {PerspectiveCamera} from '../vendor/three/three.module.min.js';
import {deckScene,clearDeck} from './decks-art-v160.mjs';
import {lifts,cabins,equip,transfer,canStep,rememberCrewLocation,readCrewLocation} from './decks-state-v160.mjs';
import {carrierRestStatus} from './carrier-rest-v155.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';

export function bindDecks(world){
 const root=document.getElementById('crash');
 if(!root||!document.head?.append||!world.handlers?.signal||root.querySelector('#crew-lift'))return;
 const m=world.m,open=document.createElement('button'),ui=document.createElement('div'),css=document.createElement('style');
 css.textContent=`
 #crew-lift,#crew-decks button,#crew-decks output{padding:10px 14px;background:#0c121bee;color:#ffdf76;border:1px solid #b39e60;border-radius:7px;font:600 12px system-ui;min-height:42px;touch-action:none;cursor:pointer}
 #crew-lift{position:absolute;top:36%;left:12px;z-index:15}
 #crash.crew-active>:not(#world-host):not(#crew-decks){visibility:hidden!important;pointer-events:none!important}
 #crew-decks{position:absolute;inset:0;z-index:90;touch-action:none;user-select:none;outline:none}
 #crew-decks output{position:absolute;top:12px;left:12px;box-sizing:border-box;max-width:calc(100% - 252px);color:#fff;pointer-events:none;line-height:1.55}
 #crew-decks .watch{position:absolute;top:66px;right:12px;display:grid;grid-template-columns:60px minmax(0,1fr);align-items:center;gap:2px 9px;padding:9px;width:218px;box-sizing:border-box;background:#080f18ee;border:1px solid #ffffff36;border-radius:8px;font:12px/1.35 system-ui;color:#e3ecf2;pointer-events:none}
 #crew-decks .watch[hidden]{display:none!important}
 #crew-decks .watch b{color:#ffdf76;line-height:1.15}
 #crew-decks .watch canvas{grid-row:1/4;width:60px;height:60px}
 #crew-decks .watch small{font:11px/1.25 system-ui;color:#c5d2e0}
 #crew-decks .watch progress{grid-column:1/-1;width:100%;height:5px;accent-color:#ffdf76}
 @media(max-height:460px),(max-width:720px){
  #crew-decks .watch{top:62px;width:172px;padding:6px;grid-template-columns:42px minmax(0,1fr);font-size:11px;gap:2px 5px}
  #crew-decks .watch canvas{width:42px;height:42px}
  #crew-decks output{box-sizing:border-box;max-width:calc(100% - 204px)}
  #crew-decks .hint{display:none}
 }
 #crew-decks .actions{position:absolute;top:12px;right:12px;display:flex;gap:6px}
 #crew-decks .actions button{padding-inline:10px;min-width:78px}
 @media(max-width:720px),(max-height:460px){
  #crew-decks .actions button{padding-inline:6px;min-width:74px;font-size:11px}
  #crew-decks .actions .shortcut{display:none}
 }
 #crew-decks .use{position:absolute;bottom:13%;left:50%;transform:translateX(-50%);max-width:50%;background:#ffdf76;color:#0c121b}
 #crew-decks .pad{position:absolute;left:24px;bottom:22px;width:102px;height:102px;border:2px solid #fff8;border-radius:50%;background:#0c121b77;touch-action:none}
 #crew-decks .pad i{position:absolute;left:31px;top:31px;width:36px;height:36px;border-radius:50%;background:#ffdf76;pointer-events:none}
 #crew-decks .hint{position:absolute;bottom:12px;right:12px;background:#0c121bd9;padding:7px 10px;border-radius:6px;color:#fff;font:12px system-ui;pointer-events:none}
 #crew-decks[hidden],#crew-decks button[hidden],#crew-lift[hidden]{display:none!important}
 @media(max-height:420px){#crew-lift{min-height:36px;padding:6px 10px;top:39%}#crew-decks output{font-size:11px;padding:5px 9px}}
 `;
 open.id='crew-lift';open.type='button';open.textContent='Crew hall · H';
 ui.id='crew-decks';ui.tabIndex=-1;ui.hidden=open.hidden=true;
 ui.innerHTML='<output></output><div class="watch" hidden><canvas width="180" height="180" aria-label="Simulated radar relative to Astra"></canvas><b></b><span></span><small></small><progress max="1" aria-label="Course progress"></progress></div><div class="actions"><button type="button" class="pause" aria-label="Pause and save mission">Pause<span class="shortcut"> · P</span></button><button type="button" class="back">Return<span class="shortcut"> · Esc</span></button></div><button type="button" class="use"></button><div class="pad"><i></i></div><span class="hint">WASD / stick to walk · Drag to look · E to use</span>';
 document.head.append(css);root.append(open,ui);
 const watch=bindWatch(ui.querySelector('.watch'));
 const info=ui.querySelector('output'),use=ui.querySelector('.use'),pad=ui.querySelector('.pad');
 const camera=new PerspectiveCamera(72,1,.045,125),keys=new Set();
 let scene,area,index=0,room=0,x,z,yaw,pitch,last,raf,action,joy,drag,jx=0,jy=0,mutedUntil=0;
 const ready=()=>!world.disposed&&!world.overlay&&!root.hidden&&m.player?.healthPercent>0&&isCarrierVisit(m)&&m.carrierVisit.mode==='carrier'&&!m.astraFlight?.active&&!carrierRestStatus(m);
 function release(){keys.clear();joy=drag=null;jx=jy=0;pad.firstChild.style.transform='';}
 function refresh(){open.hidden=!ready();}
 const timer=setInterval(refresh,250);
 function checkpoint(){
  rememberCrewLocation(m,{area,index,room,x,z,yaw,pitch});
 }
 function pauseDeck(){
  if(!scene||world.disposed||world.overlay!=='decks')return;
  checkpoint();release();
  // Avoid taking a screenshot of the native bridge behind the deck scene.
  world.onPause({capture:false,reason:'Crew deck paused. Resume here or save your position to a mission slot.'});
 }
 function close(destination,preserve=false){
  if(!scene)return;
  release();cancelAnimationFrame(raf);clearDeck(scene);scene=null;
  ui.hidden=true;root.classList.remove('crew-active');
  if(!preserve)rememberCrewLocation(m,null);
  if(world.disposed||preserve)return;
  if(destination)transfer(m,destination==='garage');
  if(world.overlay==='decks')world.toggle(null);
  world.last=0;world.acc=0;refresh();world.updateHUD();
 }
 function load(next,a,b,heading=0,elevation=0){
  if(next==='hall')index=0;
  if(next!=='suite')room=0;
  const empty=Array.isArray(m.crewKits)&&m.crewKits.includes(room);
  const fresh=deckScene(next,index,room,empty);clearDeck(scene);scene=fresh;
  area=next;x=a;z=b;yaw=heading;pitch=elevation;checkpoint();
  action=null;use.hidden=true;mutedUntil=performance.now()+330;
  ui.focus({preventScroll:true});
 }
 function start(saved=null){
  if(!ready())return;
  world.release();world.overlay='decks';
  if(document.pointerLockElement)document.exitPointerLock?.();
  root.classList.add('crew-active');open.hidden=true;ui.hidden=false;
  if(saved){
   index=saved.index;room=saved.room;
   load(saved.area,saved.x,saved.z,saved.yaw,saved.pitch);
  }else load('hall',0,5);
  last=performance.now();raf=requestAnimationFrame(frame);
 }
 function prompt(){
  let label='',detail='';
  action=null;
  const near=(u,v,r)=>Math.hypot(x-u,z-v)<r;
  if(area==='hall'){
   detail='CENTRAL HALL  /  Corner lifts A–D · Car bay ahead · Bridge aft';
   for(const [i,l] of lifts.entries())if(near(l.x,l.z,3.2)){
    label='Lift '+l.name+'  /  Rooms '+l.first+'–'+(l.first+24);
    action=()=>{index=i;load('corridor',0,38.4);};
   }
   if(near(0,-10,3)){label='Open door to hovercar bay';action=()=>close('garage');}
   if(near(0,10,3)){label='Bridge';action=()=>close('bridge');}
  }else if(area==='corridor'){
   const l=lifts[index];
   detail='WING '+l.name+'  /  Rooms '+l.first+'–'+(l.first+24)+' · Lifts at both ends';
   if(Math.abs(z)>37.5){
    label='Lift to central hall';
    action=()=>load('hall',l.x,l.z*.76,l.z<0?Math.PI:0);
   }else for(const c of cabins(index))if(near(c.x,c.z,2.42)){
    label='Enter suite '+c.room;action=()=>{room=c.room;load('suite',0,2.55);};
   }
  }else{
   const used=Array.isArray(m.crewKits)&&m.crewKits.includes(room);
   detail='SUITE '+room+'  /  '+(used?'Kit issued':'EVA suit, helmet and oxygen at locker')+' · Exit behind berth';
   if(near(0,-3.4,2.65)&&!used){
    label='Wear suit + fit oxygen tank';
    action=()=>{if(equip(m,room))load('suite',x,z,yaw,pitch);};
   }
   if(near(0,4,2.35)){
    label='Return to corridor';
    action=()=>load('corridor',0,cabins(index).find(c=>c.room===room).z,Math.PI);
   }
  }
  const message=detail+(m.player.crewSuit?'  ·  EVA #'+m.player.crewSuit+' equipped':'');
  if(info.textContent!==message)info.textContent=message;
  use.hidden=!action||performance.now()<mutedUntil;
  if(label&&label+' · E'!==use.textContent)use.textContent=label+' · E';
 }
 function frame(t){
  if(world.disposed||root.hidden||world.overlay!=='decks'){close(null,world.disposed||root.hidden);return;}
  if(document.hidden){last=t;raf=requestAnimationFrame(frame);return;}
  // The normal world update is suspended by the deck overlay. Walk input
  // must never reach the pilot controls or cancel the selected course.
  const elapsed=Math.max(0,Math.min(.25,(t-last)*.001));last=t;
  advanceCourse(world,{},elapsed);
  watch(m.astraNavigation,t);
  const dt=Math.min(.08,elapsed);
  const k=code=>Number(keys.has(code));
  yaw+=dt*2*(k('ArrowLeft')-k('ArrowRight'));
  const f=k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown')-jy,r=k('KeyD')-k('KeyA')+jx;
  const stride=dt*(keys.has('ShiftLeft')?8.5:5)/Math.max(1,Math.hypot(f,r));
  const nx=x+stride*(r*Math.cos(yaw)-f*Math.sin(yaw)),nz=z-stride*(f*Math.cos(yaw)+r*Math.sin(yaw));
  if(canStep(area,nx,z))x=nx;if(canStep(area,x,nz))z=nz;
  const prev=m.crewLocation;
  if(!prev||x!==prev.x||z!==prev.z||yaw!==prev.yaw||pitch!==prev.pitch)checkpoint();
  const aspect=root.clientWidth/Math.max(1,root.clientHeight);
  if(aspect!==camera.aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
  camera.position.set(x,1.68,z);camera.rotation.set(pitch,yaw,0,'YXZ');
  prompt();world.stage.draw(scene,camera,t);raf=requestAnimationFrame(frame);
 }
 ui.querySelector('.pause').onclick=pauseDeck;
 open.onclick=()=>start();ui.querySelector('.back').onclick=()=>close();use.onclick=()=>{if(!use.hidden)action?.();};
 world.listen(window,'keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(!scene&&(e.code!=='KeyH'||!ready()||e.target?.matches?.('input,select,textarea')))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(!scene)start();
  else if(e.code==='Escape'||e.code==='KeyH')close();
  else if(e.code==='KeyP')pauseDeck();
  else if(e.code==='KeyE')use.click();
  else keys.add(e.code);
 },{capture:true});
 world.listen(window,'keyup',e=>keys.delete(e.code),{capture:true});
 world.listen(window,'blur',release);
 world.listen(document,'visibilitychange',()=>{if(scene){release();last=performance.now();}});
 ui.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  ui.setPointerCapture(e.pointerId);
  if(e.target===pad)joy=e.pointerId;
  else drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  ui.onpointermove(e);
 };
 ui.onpointermove=e=>{
  if(e.pointerId===joy){
   const b=pad.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,d=Math.max(33,Math.hypot(dx,dy));
   jx=dx/d;jy=dy/d;pad.firstChild.style.transform='translate('+jx*33+'px,'+jy*33+'px)';
  }else if(e.pointerId===drag?.id){
   yaw-=(e.clientX-drag.x)*.005;pitch=Math.min(1.28,Math.max(-1.28,pitch-(e.clientY-drag.y)*.005));
   drag.x=e.clientX;drag.y=e.clientY;
  }
 };
 ui.onlostpointercapture=ui.onpointercancel=ui.onpointerup=e=>{
  if(e.pointerId===joy){joy=null;jx=jy=0;pad.firstChild.style.transform='';}
  if(e.pointerId===drag?.id)drag=null;
 };
 world.handlers.signal.addEventListener('abort',()=>{clearInterval(timer);close(null,true);open.remove();ui.remove();css.remove();},{once:true});
 // Restore after the world has finished binding and drawing its first frame.
 if(m.crewLocation)queueMicrotask(()=>{
  if(world.disposed||world.handlers.signal.aborted||scene)return;
  const saved=readCrewLocation(m);
  if(saved&&ready())start(saved);
  else if(!saved)rememberCrewLocation(m,null);
 });
}
