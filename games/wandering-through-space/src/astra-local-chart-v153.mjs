// Read-only projection of fictional game XYZ; no flight or route computation.
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const chartDistance=n=>Math.abs(n)>=1000?(n/1000).toFixed(2)+' km':Math.round(n)+' m';
export const chartDelta=(a,b)=>b.map((n,i)=>n-a[i]);
export const chartRelative=(a,b)=>{
 const d=chartDelta(a,b);
 return {delta:d,horizontal:Math.hypot(d[0],d[2]),vertical:d[1],range:Math.hypot(...d)};
};
const signed=n=>(n>0?'+':'')+chartDistance(n);
export function astraChartDescription(position,approach,departure,velocity){
 const a=chartRelative(position,approach),d=chartRelative(position,departure);
 return 'Astra game XYZ '+position.map(Math.round).join(' / ')+' m. X/Z chart is a horizontal projection, not 3D distance. Surveyor remains attached. Aft approach reference (not Surveyor position): '+chartDistance(a.horizontal)+' horizontal, ΔY '+signed(a.vertical)+'. Departure reference: '+chartDistance(d.horizontal)+' horizontal, ΔY '+signed(d.vertical)+' ('+chartDistance(d.range)+' 3D). Actual horizontal game speed '+Math.round(Math.hypot(velocity[0],velocity[2])*3.6)+' km/h; vertical '+Math.round(velocity[1])+' m/s. White arrow = facing; dashed teal = movement when present. No auto travel; saved Mars anchor preserved.';
}
export function chartLayout(w,h,p,targets,heading,velocity=[0,0,0],large=false){
 const x=w/2,y=h/2,r=Math.max(1,Math.min(w,h)/2-(large?26:11)),half=Math.max(250,...targets.map(t=>Math.hypot(t.pos[0]-p[0],t.pos[2]-p[2])))*1.2,scale=r/half;
 const markers=targets.map(t=>({t,x:x+(t.pos[0]-p[0])*scale,y:y+(t.pos[2]-p[2])*scale,relative:chartRelative(p,t.pos)}));
 const len=Math.min(w,h)*.09,courseSpeed=Math.hypot(velocity[0],velocity[2]),facing=[x+Math.cos(heading)*len,y-Math.sin(heading)*len],course=courseSpeed>.15?[x+velocity[0]/courseSpeed*len*1.45,y+velocity[2]/courseSpeed*len*1.45]:null;
 const desired=r*.58/scale,power=10**Math.floor(Math.log10(desired)),bar=[5,2,1].map(v=>v*power).find(v=>v<=desired)||power*.5;
 return {x,y,r,scale,markers,facing,course,bar};
}
export function drawAstraLocalChart(canvas,p,targets,heading,velocity,large){
 const ctx=canvas?.getContext('2d');if(!ctx)return null;
 const w=canvas.width,h=canvas.height;if(!Number.isFinite(w+h)||w<40||h<40)return null;
 const l=chartLayout(w,h,p,targets,heading,velocity,large),{x,y,r,scale}=l, labels=[];
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#071014';ctx.fillRect(0,0,w,h);
 const circle=(a,b,s)=>{ctx.beginPath();ctx.arc(a,b,s,0,TAU);};
 const line=(a,b,c,d)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();};
 ctx.strokeStyle='#46585d';ctx.lineWidth=.8;
 for(const frac of [.33,.66,1]){circle(x,y,r*frac);ctx.stroke();}
 ctx.strokeStyle='#34464b';line(x-r,y,x+r,y);line(x,y-r,x,y+r);
 for(const m of l.markers){ctx.fillStyle=m.t.color;circle(m.x,m.y,large?4:2.5);ctx.fill();ctx.strokeStyle=m.t.color;circle(m.x,m.y,large?6:3.5);ctx.stroke();}
 // The true marker remains on its projected point even when sub-pixel close to ownship.
 // Large-chart leader labels may move to preserve readability; marker positions never move.
 if(large){
  const font=Math.max(12,Math.min(16,Math.round(w/34)));ctx.font='600 '+font+'px system-ui';
  const measure=t=>ctx.measureText?.(t)?.width??t.length*font*.55;
  const used=[[x-12,y-12,x+12,y+12],[4,3,w-4,font+9],[4,h-font-14,w-4,h-2]];
  for(const m of l.markers){
   const near=Math.hypot(m.x-x,m.y-y)<12,raw=m.t.label+(near?' · near centre':''),maxText=w-16;
   let text=raw;while(text.length>1&&measure(text)>maxText)text=text.slice(0,-2)+'…';
   const tw=measure(text),bh=font+7,bw=tw+8;
   const candidates=[[m.x+11,m.y-bh-5],[m.x-bw-11,m.y-bh-5],[m.x+11,m.y+9],[m.x-bw-11,m.y+9],[m.x-bw/2,m.y-bh-24],[m.x-bw/2,m.y+25],[8,font+15],[8,h-bh-font-16]];
   let box=null;
   for(const [px,py] of candidates){const bx=clamp(px,4,w-bw-4),by=clamp(py,font+12,h-bh-font-15),b=[bx,by,bx+bw,by+bh];if(!used.some(q=>q[0]<b[2]+3&&q[2]>b[0]-3&&q[1]<b[3]+3&&q[3]>b[1]-3)){box=b;break;}}
   if(!box)continue;
   used.push(box);labels.push({id:m.t.id,box,text});
   ctx.strokeStyle=m.t.color;ctx.lineWidth=.8;line(m.x,m.y,clamp(m.x,box[0],box[2]),clamp(m.y,box[1],box[3]));
   ctx.fillStyle='#071014';ctx.fillRect(box[0],box[1],bw,bh);ctx.fillStyle=m.t.color;ctx.fillText(text,box[0]+4,box[1]+font+1);
  }
 }
 if(l.course){ctx.strokeStyle='#8bd3cf';ctx.lineWidth=2;ctx.setLineDash?.([4,3]);line(x,y,...l.course);ctx.setLineDash?.([]);}
 ctx.strokeStyle='#efffea';ctx.lineWidth=2;line(x,y,...l.facing);
 const a=Math.atan2(l.facing[1]-y,l.facing[0]-x),tip=l.facing;
 line(tip[0],tip[1],tip[0]-Math.cos(a-.53)*7,tip[1]-Math.sin(a-.53)*7);
 line(tip[0],tip[1],tip[0]-Math.cos(a+.53)*7,tip[1]-Math.sin(a+.53)*7);
 ctx.fillStyle='#fff';circle(x,y,3.8);ctx.fill();
 // A scale bar is the exact current number of pixels per game metre.
 const barPx=l.bar*scale,bx=large?12:8,by=h-(large?13:10);
 ctx.strokeStyle='#bccdce';ctx.lineWidth=1;line(bx,by,bx+barPx,by);line(bx,by-3,bx,by+3);line(bx+barPx,by-3,bx+barPx,by+3);
 ctx.font=(large?'600 13':'10')+'px system-ui';ctx.fillStyle='#c3d4d5';ctx.fillText(chartDistance(l.bar),bx,by-5);
 if(large){ctx.font='600 13px system-ui';ctx.fillText('X/Z PROJECTION  ·  −Z ↑  /  +X →',9,17);}
 return {...l,labels};
}

export function surveyorTransitMarks(ctx,points,large){
 const radii=large?[10,7,4]:[7,5,3],colors=['#aab4b5','#eab56b','#8bd3cf'];
 // Distinct concentric rings keep true projected centers even if all overlap.
 for(let i=0;i<3;i++){const [x,y]=points[i];ctx.strokeStyle=colors[i];ctx.lineWidth=large?1.5:1;ctx.beginPath();ctx.arc(x,y,radii[i],0,TAU);ctx.stroke();}
 const [x,y]=points[3];ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,large?2.5:2,0,TAU);ctx.fill();
}
export function surveyorTransitLegend(q,dynamic=false){
 const span=dynamic?Math.max(250,Math.hypot(q.positionM[0],q.positionM[2]),Math.hypot(q.carrierRelativeM[0],q.carrierRelativeM[2]),Math.hypot(q.relativeM[0],q.relativeM[2]))*2.5:Math.max(300,Math.hypot(q.relativeM[0],q.relativeM[2])*2.4,q.returnDistanceM*2.25);
 const describe=d=>chartDistance(Math.hypot(d[0],d[2]))+' horizontal; ΔY '+signed(d[1])+'; '+chartDistance(Math.hypot(...d))+' 3D';
 return 'X/Z projection only (−Z ↑/+X →); '+Math.round(span)+' m across chart short axis; Y is out of plane. White dot = Surveyor; outer grey ring = emergency anchor X/Z; middle amber ring = Astra hull ('+describe(q.carrierRelativeM)+'); inner teal ring = dock approach ('+describe(q.relativeM)+'). Coincident rings retain their true projected centres. ';
}
