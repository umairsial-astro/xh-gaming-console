import {galeMapReferenceLayer,galeMapReferenceAvailable,galeMapReferenceEnabled,setGaleMapReference,galeMapReferenceText} from './gale-map-reference-v206.mjs';
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
const drawn=new WeakMap;
const primary=BODIES.filter(b=>b.planet||b.id==='pluto'),datedMoons=BODIES.filter(b=>b.parent&&b.system==='Solar System'),valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite),sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>Math.hypot(...a),fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
export function closeBodyMapModel(w,model,now=Date.now()){
 if(model?.kind!=='solar'||!valid(model.position))return null;
 const f=w.m.astraNavigation,near=[...primary,...datedMoons].map(body=>{
  const parent=body.parent?model.points.find(p=>p.id===body.parent):null;
  if(body.parent){if(!valid(parent?.position))return null;const s=gameCelestialSource(f,body.id),ps=gameCelestialSource(f,body.parent);if(s.bodySource!=='dated-horizons'||!s.epochUTC||ps.bodySource!=='dated-horizons'||ps.epochUTC!==s.epochUTC)return null;}
  const centre=body.parent?gameBodyCenter(f,body.id,now):model.points.find(p=>p.id===body.id)?.position;if(!valid(centre)||!Number.isFinite(body.radiusKm)||body.radiusKm<=0)return null;
  const xyz=sub(model.position,centre),range=norm(xyz);return {body,centre,xyz,range,parent};
 }).filter(p=>p&&p.range<=12*p.body.radiusKm).sort((a,b)=>a.range-b.range)[0];
 if(!near)return null;
 const {body,centre,xyz,range}=near,source=gameCelestialSource(f,body.id),radius=body.radiusKm;
 const moons=source.bodySource==='dated-horizons'&&source.epochUTC?BODIES.filter(b=>b.parent===body.id).map(b=>{const s=gameCelestialSource(f,b.id);if(s.bodySource!=='dated-horizons'||s.epochUTC!==source.epochUTC)return null;const c=gameBodyCenter(f,b.id,now);if(!valid(c))return null;const xyz=sub(c,centre);return norm(xyz)<=12*radius?{id:b.id,name:b.name,xyz}:null;}).filter(Boolean):[];
 const extent=Math.max(radius,range,...moons.map(b=>norm(b.xyz)))*1.2;
 const ref=galeMapReferenceLayer(w,{id:body.id},model.position,centre,now);return {id:body.id,name:body.name,radius,xyz,range,extent,moons,source,...(near.parent?{parent:{id:near.parent.id,name:near.parent.label,range:norm(sub(model.position,near.parent.position))}}:{}),...(ref?{galeReference:ref}:{})};
}
export function closeBodyMapText(m){return m.name+' centre range '+fmt(m.range)+' km · relative game X '+fmt(m.xyz[0])+' / Y '+fmt(m.xyz[1])+' / Z '+fmt(m.xyz[2])+' km. Mean reference radius '+fmt(m.radius)+' km. X right, Z down, Y out of plane; projected overlap is not contact. '+m.source.label+(m.moons.length?'. Same-epoch JPL moon centre symbols (not sizes): '+m.moons.map(p=>p.name+' (X '+fmt(p.xyz[0])+', Y '+fmt(p.xyz[1])+', Z '+fmt(p.xyz[2])+' km)').join('; ')+'.':'. No dated moon centre symbols in this local extent.')+(m.parent?' Parent: '+m.parent.name+'; actual game 3D centre range '+fmt(m.parent.range)+' km; parent not plotted in this moon-centred view.':'')+' Display only; no flight/terrain coordinates changed.'+(m.galeReference?' '+galeMapReferenceText(m.galeReference):'');}
export function closeBodyMapLayout(m,w,h){const cx=w/2,cy=h/2,scale=Math.max(1,Math.min(w,h)/2-25)/m.extent,point=xyz=>({x:cx+xyz[0]*scale,y:cy+xyz[2]*scale});return {cx,cy,scale,radius:m.radius*scale,own:point(m.xyz),moons:m.moons.map(p=>({...p,...point(p.xyz)})),...(m.galeReference?{galeReference:{...m.galeReference,...point(m.galeReference.xyz)}}:{})};}
export function closeBodyLabelLayout(m,l,w,h,widthOf){
 const {cx,cy,radius,own,moons}=l;
 const marks=[{text:'ASTRA',x:own.x,y:own.y,r:5,color:'#fff'},{text:m.name+' mean radius',x:cx,y:cy,r:radius,color:'#c7d4db'},...moons.map(p=>({text:p.name,x:p.x,y:p.y,r:3.5,color:'#72c7d8'}))];
 const markerBoxes=marks.map(p=>[p.x-p.r-2,p.y-p.r-2,p.x+p.r+2,p.y+p.r+2]),used=[],labels=[];if(l.galeReference)markerBoxes.push([l.galeReference.x-9,l.galeReference.y-9,l.galeReference.x+9,l.galeReference.y+9]);
 const hits=(a,b)=>a[0]<b[2]+2&&a[2]>b[0]-2&&a[1]<b[3]+2&&a[3]>b[1]-2;
 const crosses=(a,b,box)=>{let lo=0,hi=1;for(let i=0;i<2;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(a[i]<box[i]||a[i]>box[i+2])return false;continue;}const p=(box[i]-a[i])/d,q=(box[i+2]-a[i])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;}return true;};
 for(const p of marks){const tw=widthOf(p.text),r=p.r+8;
  if(!Number.isFinite(tw)||tw<=0||tw>w-8)continue;
  const candidates=[[r,-8],[-tw-r,-8],[r,15],[-tw-r,15],[-tw/2,-r],[-tw/2,r+12],[r,-r],[-tw-r,-r],[r,r+12],[-tw-r,r+12]];
  const nearCount=candidates.length;for(const gap of [18,34,52,72]){const d=r+gap;candidates.push([d,-8],[-tw-d,-8],[d,15],[-tw-d,15],[-tw/2,-d],[-tw/2,d+12],[d,-d],[-tw-d,-d],[d,d+12],[-tw-d,d+12]);}
  for(const [index,[dx,dy]]of candidates.entries()){const x=Math.max(4,Math.min(w-tw-4,p.x+dx)),y=Math.max(28,Math.min(h-23,p.y+dy)),box=[x,y-11,x+tw,y+3];
   if([...markerBoxes,...used].some(b=>hits(box,b))||labels.some(q=>q.leader&&crosses(q.leader[0],q.leader[1],box)))continue;
   let leader=null;if(index>=nearCount){const end=[Math.max(box[0],Math.min(box[2],p.x)),Math.max(box[1],Math.min(box[3],p.y))],vx=end[0]-p.x,vy=end[1]-p.y,length=Math.hypot(vx,vy);if(length<=p.r+2)continue;const start=[p.x+vx/length*(p.r+1),p.y+vy/length*(p.r+1)];if(markerBoxes.some((b,i)=>marks[i]!==p&&crosses(start,end,b))||used.some(b=>crosses(start,end,b)))continue;leader=[start,end];}
   used.push(box);labels.push({text:p.text,x,y,color:p.color,box,leader});break;
  }
 }
 return labels;
}
export function drawCloseBodyMap(canvas,m){const ctx=canvas?.getContext?.('2d');if(!ctx||canvas.width<120||canvas.height<100)return false;const w=canvas.width,h=canvas.height,l=closeBodyMapLayout(m,w,h),{cx,cy,scale}=l,r=m.extent*scale;ctx.clearRect(0,0,w,h);ctx.fillStyle='#0a1118';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#40515c';ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,l.radius,0,Math.PI*2);ctx.fillStyle='#24383e';ctx.fill();ctx.strokeStyle='#9cb4bf';ctx.stroke();
 ctx.font='11px system-ui';ctx.fillStyle='#c7d4db';ctx.fillText('+X right / +Z down · linear km',8,14);ctx.fillText('Centre ±'+fmt(m.extent)+' km',8,h-8);
 for(const p of l.moons){ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.strokeStyle='#72c7d8';ctx.stroke();}
 if(l.galeReference){const g=l.galeReference;ctx.strokeStyle='#0a1118';ctx.lineWidth=3;ctx.strokeRect(g.x-7,g.y-7,14,14);ctx.strokeStyle='#f2c96c';ctx.lineWidth=1.5;ctx.strokeRect(g.x-7,g.y-7,14,14);ctx.lineWidth=1;}
 const p=l.own;ctx.beginPath();ctx.moveTo(p.x,p.y-5);ctx.lineTo(p.x+5,p.y);ctx.lineTo(p.x,p.y+5);ctx.lineTo(p.x-5,p.y);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();const labels=closeBodyLabelLayout(m,l,w,h,text=>ctx.measureText(text).width);for(const label of labels){if(!label.leader)continue;ctx.strokeStyle=label.color+'88';ctx.beginPath();ctx.moveTo(...label.leader[0]);ctx.lineTo(...label.leader[1]);ctx.stroke();}for(const label of labels){ctx.fillStyle=label.color;ctx.fillText(label.text,label.x,label.y);}return true;}
export function hideCloseBodyMapUI(doc=document){const d=doc.getElementById('station-close-body');if(d){d.hidden=true;d.open=false;d.ontoggle=null;}const r=doc.getElementById('station-gale-reference-row'),b=doc.getElementById('station-gale-reference-toggle');if(r)r.hidden=true;if(b)b.onchange=null;}
export function syncCloseBodyMapUI(w,model,doc=document,now=Date.now()){
 const d=doc.getElementById('station-close-body');if(!d)return false;const m=w.overlay==='map'&&!w.atlasBridge?.active?closeBodyMapModel(w,model,now):null;if(!m){hideCloseBodyMapUI(doc);return false;}
 const title=doc.getElementById('station-close-body-title'),canvas=doc.getElementById('station-close-body-canvas'),text=doc.getElementById('station-close-body-status');if(!title||!canvas||!text)return false;
 const row=doc.getElementById('station-gale-reference-row'),toggle=doc.getElementById('station-gale-reference-toggle');if(row&&toggle){const available=galeMapReferenceAvailable(w,m);row.hidden=!available;toggle.checked=available&&galeMapReferenceEnabled(w);toggle.disabled=!available;toggle.onchange=()=>{if(!w.disposed&&w.overlay==='map'&&!w.atlasBridge?.active&&w.activeAstra?.()){setGaleMapReference(w,toggle.checked,now);syncCloseBodyMapUI(w,model,doc,now);}};}
 d.hidden=false;const name='Close-body projection · '+m.name+(m.parent?' ('+m.parent.name+' system)':'');if(title.textContent!==name)title.textContent=name;
 const render=()=>{if(!d.open||d.hidden)return;const detail=closeBodyMapText(m);if(text.textContent!==detail)text.textContent=detail;const key=JSON.stringify([canvas.width,canvas.height,m.id,m.radius,m.extent,m.xyz,m.moons,m.source.label,m.parent||null,m.galeReference||null]);if(drawn.get(canvas)===key)return;canvas.setAttribute('aria-label',detail);if(drawCloseBodyMap(canvas,m))drawn.set(canvas,key);};d.ontoggle=render;render();return true;
}
