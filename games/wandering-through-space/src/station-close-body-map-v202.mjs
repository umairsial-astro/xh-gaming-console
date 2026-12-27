import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
const drawn=new WeakMap;
const primary=BODIES.filter(b=>b.planet||b.id==='pluto'),valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite),sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>Math.hypot(...a),fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
export function closeBodyMapModel(w,model,now=Date.now()){
 if(model?.kind!=='solar'||!valid(model.position))return null;
 const f=w.m.astraNavigation,near=primary.map(body=>{const centre=model.points.find(p=>p.id===body.id)?.position;if(!valid(centre))return null;const xyz=sub(model.position,centre),range=norm(xyz);return {body,centre,xyz,range};}).filter(p=>p&&p.range<=12*p.body.radiusKm).sort((a,b)=>a.range-b.range)[0];
 if(!near)return null;
 const {body,centre,xyz,range}=near,source=gameCelestialSource(f,body.id),radius=body.radiusKm;
 const moons=source.bodySource==='dated-horizons'&&source.epochUTC?BODIES.filter(b=>b.parent===body.id).map(b=>{const s=gameCelestialSource(f,b.id);if(s.bodySource!=='dated-horizons'||s.epochUTC!==source.epochUTC)return null;const c=gameBodyCenter(f,b.id,now);if(!valid(c))return null;const xyz=sub(c,centre);return norm(xyz)<=12*radius?{id:b.id,name:b.name,xyz}:null;}).filter(Boolean):[];
 const extent=Math.max(radius,range,...moons.map(b=>norm(b.xyz)))*1.2;
 return {id:body.id,name:body.name,radius,xyz,range,extent,moons,source};
}
export function closeBodyMapText(m){return m.name+' centre range '+fmt(m.range)+' km · relative game X '+fmt(m.xyz[0])+' / Y '+fmt(m.xyz[1])+' / Z '+fmt(m.xyz[2])+' km. Mean reference radius '+fmt(m.radius)+' km. X right, Z down, Y out of plane; projected overlap is not contact. '+m.source.label+(m.moons.length?'. Same-epoch JPL moon centre symbols (not sizes): '+m.moons.map(p=>p.name+' (X '+fmt(p.xyz[0])+', Y '+fmt(p.xyz[1])+', Z '+fmt(p.xyz[2])+' km)').join('; ')+'.':'. No dated moon centre symbols in this local extent.')+' Display only; no flight/terrain coordinates changed.';}
export function closeBodyMapLayout(m,w,h){const cx=w/2,cy=h/2,scale=Math.max(1,Math.min(w,h)/2-25)/m.extent,point=xyz=>({x:cx+xyz[0]*scale,y:cy+xyz[2]*scale});return {cx,cy,scale,radius:m.radius*scale,own:point(m.xyz),moons:m.moons.map(p=>({...p,...point(p.xyz)}))};}
export function closeBodyLabelLayout(m,l,w,h,widthOf){
 const {cx,cy,radius,own,moons}=l;
 const marks=[{text:'ASTRA',x:own.x,y:own.y,r:5,color:'#fff'},{text:m.name+' mean radius',x:cx,y:cy,r:radius,color:'#c7d4db'},...moons.map(p=>({text:p.name,x:p.x,y:p.y,r:3.5,color:'#72c7d8'}))];
 const markerBoxes=marks.map(p=>[p.x-p.r-2,p.y-p.r-2,p.x+p.r+2,p.y+p.r+2]),used=[],labels=[];
 const hits=(a,b)=>a[0]<b[2]+2&&a[2]>b[0]-2&&a[1]<b[3]+2&&a[3]>b[1]-2;
 for(const p of marks){const tw=widthOf(p.text),r=p.r+8;
  if(!Number.isFinite(tw)||tw<=0||tw>w-8)continue;
  const candidates=[[r,-8],[-tw-r,-8],[r,15],[-tw-r,15],[-tw/2,-r],[-tw/2,r+12],[r,-r],[-tw-r,-r],[r,r+12],[-tw-r,r+12]];
  for(const [dx,dy]of candidates){const x=Math.max(4,Math.min(w-tw-4,p.x+dx)),y=Math.max(28,Math.min(h-23,p.y+dy)),box=[x,y-11,x+tw,y+3];
   if([...markerBoxes,...used].some(b=>hits(box,b)))continue;
   used.push(box);labels.push({text:p.text,x,y,color:p.color,box});break;
  }
 }
 return labels;
}
export function drawCloseBodyMap(canvas,m){const ctx=canvas?.getContext?.('2d');if(!ctx||canvas.width<120||canvas.height<100)return false;const w=canvas.width,h=canvas.height,l=closeBodyMapLayout(m,w,h),{cx,cy,scale}=l,r=m.extent*scale;ctx.clearRect(0,0,w,h);ctx.fillStyle='#0a1118';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#40515c';ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,l.radius,0,Math.PI*2);ctx.fillStyle='#24383e';ctx.fill();ctx.strokeStyle='#9cb4bf';ctx.stroke();
 ctx.font='11px system-ui';ctx.fillStyle='#c7d4db';ctx.fillText('+X right / +Z down · linear km',8,14);ctx.fillText('Centre ±'+fmt(m.extent)+' km',8,h-8);
 for(const p of l.moons){ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.strokeStyle='#72c7d8';ctx.stroke();}
 const p=l.own;ctx.beginPath();ctx.moveTo(p.x,p.y-5);ctx.lineTo(p.x+5,p.y);ctx.lineTo(p.x,p.y+5);ctx.lineTo(p.x-5,p.y);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();for(const label of closeBodyLabelLayout(m,l,w,h,text=>ctx.measureText(text).width)){ctx.fillStyle=label.color;ctx.fillText(label.text,label.x,label.y);}return true;}
export function hideCloseBodyMapUI(doc=document){const d=doc.getElementById('station-close-body');if(d){d.hidden=true;d.open=false;d.ontoggle=null;}}
export function syncCloseBodyMapUI(w,model,doc=document,now=Date.now()){
 const d=doc.getElementById('station-close-body');if(!d)return false;const m=w.overlay==='map'&&!w.atlasBridge?.active?closeBodyMapModel(w,model,now):null;if(!m){hideCloseBodyMapUI(doc);return false;}
 const title=doc.getElementById('station-close-body-title'),canvas=doc.getElementById('station-close-body-canvas'),text=doc.getElementById('station-close-body-status');if(!title||!canvas||!text)return false;
 d.hidden=false;const name='Close-body projection · '+m.name;if(title.textContent!==name)title.textContent=name;
 const render=()=>{if(!d.open||d.hidden)return;const detail=closeBodyMapText(m);if(text.textContent!==detail)text.textContent=detail;const key=JSON.stringify([canvas.width,canvas.height,m.id,m.radius,m.extent,m.xyz,m.moons,m.source.label]);if(drawn.get(canvas)===key)return;canvas.setAttribute('aria-label',detail);if(drawCloseBodyMap(canvas,m))drawn.set(canvas,key);};d.ontoggle=render;render();return true;
}
