import {CREW_ROOMS,carrierCrewRoom} from './carrier-rest-v155.mjs';
import {ASTRA_LAYOUT,astraZone} from './astra-original-carrier-v116.mjs';
import {CARRIER_TRAVEL} from './carrier-state-v124-dock.mjs';
// Actual source-layout chart only; positions and door states are the existing
// collision frame. No destinations, teleport, navigation physics or save data.
const labels={dock:'DOCK BAY',crew:'CREW',transit:'TRANSIT',control:'BRIDGE',garage:'GARAGE'};
const roomNames={dock:'Dock bay',crew:'Crew quarters',transit:'Transit corridor',control:'Control bridge',garage:'Hovercar garage'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function astraPlanBounds(s){const moving=s.mode.startsWith('hover'),h=s.hover;return {minX:Math.min(-35,moving?h.x-4:-35),maxX:Math.max(16,moving?h.x+4:16),minZ:Math.min(-6,moving?h.z-4:-6),maxZ:Math.max(11.2,moving?h.z+4:11.2)};}
export function hovercarPlanLegend(s){
 const h=s.hover,fmt=n=>n.toFixed(1),b=[CARRIER_TRAVEL.garageX,0,CARRIER_TRAVEL.garageZ],range=Math.hypot(h.x-b[0],h.y-b[1],h.z-b[2]);
 return 'White arrow: actual hovercar position and heading. Gold ring: parked garage berth. Astra-local X/Z projection in metres; Y is out of plane. Hovercar XYZ '+[h.x,h.y,h.z].map(fmt).join(' / ')+' m; berth XYZ '+b.map(fmt).join(' / ')+' m; '+fmt(range)+' m 3D straight-line range. '+(s.mode==='hover-flight'?'E / R requests assisted garage return.':s.mode==='hover-launch'?'Assisted garage departure in progress.':'Assisted garage return in progress.');
}
export function drawAstraPlan(canvas,s,{large=false,hoverReady=true}={}){
 const ctx=canvas?.getContext('2d');if(!ctx||!s)return false;const W=canvas.width,H=canvas.height,box=astraPlanBounds(s),moving=s.mode.startsWith('hover'),zone=s.mode==='carrier'?astraZone(s.x,s.z):null;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#12191c';ctx.fillRect(0,0,W,H);
 const pad=large?Math.max(10,W*.038):W*.054,top=large?Math.max(28,H*.12):pad,bottom=large?Math.max(50,H*.22):pad,scale=Math.min((W-2*pad)/(box.maxX-box.minX),(H-top-bottom)/(box.maxZ-box.minZ));const ox=pad+(W-2*pad-(box.maxX-box.minX)*scale)/2-box.minX*scale,oz=top+(H-top-bottom-(box.maxZ-box.minZ)*scale)/2-box.minZ*scale,X=x=>ox+x*scale,Z=z=>oz+z*scale;
 const rect=(x,z,w,d,fill,line=null,lw=1)=>{const a=X(x-w/2),b=Z(z-d/2);ctx.fillStyle=fill;ctx.fillRect(a,b,w*scale,d*scale);if(line){ctx.strokeStyle=line;ctx.lineWidth=lw;ctx.strokeRect?.(a,b,w*scale,d*scale);}};
 const text=(v,x,z,color,size,maxWidth,align='center',weight='600')=>{ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(v,x,z,maxWidth);};
 const font=clamp(Math.round(W*.028),10,16),small=clamp(Math.round(W*.023),9,13);
 for(const q of ASTRA_LAYOUT.zones){const active=q.id===zone,w=q.maxX-q.minX;rect((q.minX+q.maxX)/2,q.centerZ||0,w,q.width,active?'#3a5055':'#27363b',active?'#b8d6d1':'#64757b',active?1.6:.8);if(large&&!moving){const z=q.id==='dock'?-4.45:q.id==='garage'?(moving?8.6:6.9):q.centerZ||0;const y=Z(z)+font*.30;text(labels[q.id],X((q.minX+q.maxX)/2),y,active?'#eefaff':'#d4dfe2',font,w*scale-4);}}
 const crewRoom=s.mode==='carrier'?carrierCrewRoom(s.x,s.z):null;for(const q of Object.values(CREW_ROOMS)){const selected=crewRoom?.id===q.id;rect((q.minX+q.maxX)/2,(q.minZ+q.maxZ)/2,q.maxX-q.minX,q.maxZ-q.minZ,selected?'#53686b':'#39484c','#83989b',large?1.3:.6);const dx=q.doorX,dz=q.doorZ;ctx.beginPath();ctx.strokeStyle=q.doorWidth&&!(s.crewServices?.progress?.[q.id]>.93)?'#e6ac69':'#8dbc9b';ctx.lineWidth=large?2.2:1;const half=(q.doorWidth||1.16)/2;ctx.moveTo(X(dx-half),Z(dz));ctx.lineTo(X(dx+half),Z(dz));ctx.stroke();if(large&&!moving){text(q.label,X((q.minX+q.maxX)/2),Z((q.minZ+q.maxZ)/2)+small*.28,'#eef3f3',Math.max(8,small*.92),(q.maxX-q.minX)*scale-2);}}
 const survey=ASTRA_LAYOUT.surveyor.proxy;rect(survey.center[0],survey.center[2],survey.size[0],survey.size[2],'#67777a','#a8b8bb');if(large&&!moving)text('SURVEYOR',X(survey.center[0]),Z(survey.center[2])+small*.35,'#edf6f5',small,survey.size[0]*scale-5);
 const h=ASTRA_LAYOUT.hovercar.proxy;if(!moving){rect(h.center[0],h.center[2],h.size[0],h.size[2],hoverReady?'#89704d':'#34393b',hoverReady?'#d4bc8f':'#a3abad');if(large)text(hoverReady?'HOVERCAR':'RESERVED',X(h.center[0]),Z(h.center[2])+small*.35,hoverReady?'#fff0cc':'#d2d4d4',small,h.size[0]*scale-3);}
 for(const d of ASTRA_LAYOUT.doors){const open=s.doors[d.id]&&s.doorProgress[d.id]>.93,progress=s.doorProgress[d.id]||0,color=open?'#8dbc9b':progress>.04?'#ffd68a':'#e6ac69';const cx=X(d.closed[0]),cz=Z(d.closed[2]),horizontal=d.size[0]>d.size[2],half=Math.max(3,(horizontal?d.size[0]:d.size[2])*scale/2);ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=large?4:2;ctx.moveTo(cx-(horizontal?half:0),cz-(horizontal?0:half));ctx.lineTo(cx+(horizontal?half:0),cz+(horizontal?0:half));ctx.stroke();}
 if(s.mode==='carrier'||moving){const h=moving?s.hover:s,dx=moving?Math.sin(h.yaw):-Math.sin(h.yaw),dz=moving?Math.cos(h.yaw):-Math.cos(h.yaw),px=X(h.x),pz=Z(h.z),r=large?Math.max(5,W*.012):Math.max(4,W*.022);ctx.beginPath();ctx.fillStyle='#102024';ctx.arc(px,pz,r+3,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.fillStyle='#f2fbfa';ctx.moveTo(px+dx*r*1.55,pz+dz*r*1.55);ctx.lineTo(px-dx*r-dz*r*.75,pz-dz*r+dx*r*.75);ctx.lineTo(px-dx*r+dz*r*.75,pz-dz*r-dx*r*.75);ctx.closePath();ctx.fill();}
 if(moving){
  const r=large?Math.max(10,W*.012+6):Math.max(8,W*.022+6);ctx.beginPath();ctx.strokeStyle='#f2c96c';ctx.lineWidth=large?1.8:1.4;ctx.arc(X(CARRIER_TRAVEL.garageX),Z(CARRIER_TRAVEL.garageZ),r,0,Math.PI*2);ctx.stroke();
  if(large){
   text('HOVERCAR · LOCAL EXTERIOR',pad,Math.max(16,top*.53),'#ecf4f3',font,W-2*pad,'left');
   const y=H-bottom+small*1.45;ctx.strokeStyle='#485b60';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad,y-small);ctx.lineTo(W-pad,y-small);ctx.stroke();
   text('○ Garage berth',pad,y+5,'#f2c96c',small,(W-2*pad)*.46,'left');text('▲ Hovercar heading',W-pad,y+5,'#f2fbfa',small,(W-2*pad)*.46,'right');
   text(s.mode==='hover-flight'?'E / R requests assisted garage return.':s.mode==='hover-launch'?'Assisted garage departure · wait.':'Assisted garage return · wait.',pad,y+small*2.4,'#c4d4d5',small,W-2*pad,'left','500');
  }
 }else if(large){const title=s.mode==='carrier'?'YOU ARE IN '+(crewRoom?.name||roomNames[zone]||'CARRIER PASSAGE').toUpperCase():moving?'HOVERCAR · LOCAL EXTERIOR':'ASTRA CARRIER · DECK PLAN';text(title,pad,Math.max(16,top*.53),'#ecf4f3',font,W-2*pad,'left');text('← DOCK / AFT     •     BRIDGE / BOW →',W-pad,Math.max(16,top*.53),'#9eafb3',small,W*.48,'right','500');
  const y=H-bottom+small*1.45;ctx.strokeStyle='#485b60';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad,y-small);ctx.lineTo(W-pad,y-small);ctx.stroke();text('Open doorway',pad+18,y+5,'#b9cfc2',small,W*.32,'left');ctx.fillStyle='#8dbc9b';ctx.fillRect(pad,y-3,13,3);text('Closed / moving',W*.38+18,y+5,'#e4bd8e',small,W*.28,'left');ctx.fillStyle='#e6ac69';ctx.fillRect(W*.38,y-3,13,3);text('▲ You / heading',W*.70,y+5,'#f2fbfa',small,W*.27,'left');
  text(moving?'Return via E / R to the marked garage berth.':'Crew: Sleep / Suit prep / Galley / Tool store · Garage aft via Dock.',pad,y+small*2.4,'#c4d4d5',small,W-2*pad,'left','500');
 }
 return true;
}
