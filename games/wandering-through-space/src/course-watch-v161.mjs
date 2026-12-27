import {gameBodyCenter,gameSourceShortLabel} from './game-celestial-reference-v177.mjs';
import {etaLabel} from './flight-plan-v166.mjs';
import {BODIES} from './cosmos-data-v160.mjs';
import {contacts,validFlight} from './navigation-flight-v160.mjs';
import {AU_M,LY_M} from './astro-catalog-v105.mjs';

const byId=new Map(BODIES.map(b=>[b.id,b]));
const au=AU_M/1000,ly=LY_M/1000;
export function rangeLabel(km){
 if(km>=ly*.1)return (km/ly).toFixed(3)+' ly';
 if(km>=1e7)return (km/au).toFixed(3)+' AU';
 return Math.round(km).toLocaleString('en')+' km';
}

// Azimuthal equidistant projection about the ship's forward vector.
// Radius encodes angular separation. Range is shown separately.
export function bearing(delta,yaw,pitch){
 const [x,y,z]=delta;
 const right=x*Math.cos(yaw)+z*Math.sin(yaw);
 const horizontal=x*Math.sin(yaw)-z*Math.cos(yaw);
 const forward=horizontal*Math.cos(pitch)+y*Math.sin(pitch);
 const up=y*Math.cos(pitch)-horizontal*Math.sin(pitch);
 const lateral=Math.hypot(right,up),angle=Math.atan2(lateral,forward);
 if(lateral<1e-12)return [0,forward<0?1:0];
 return [angle/Math.PI*right/lateral,-angle/Math.PI*up/lateral];
}

export function drawRadar(ctx,rows,selected,f,now){
 if(!ctx)return;
 const size=ctx.canvas.width,mid=size/2,radius=mid*.91;
 ctx.clearRect(0,0,size,size);
 ctx.lineWidth=size/150;ctx.strokeStyle='#415363';
 const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);};
 for(const scale of [1/3,2/3,1]){circle(mid,mid,radius*scale);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(mid,mid);
 ctx.lineTo(mid+radius*Math.sin(now*.002),mid-radius*Math.cos(now*.002));ctx.stroke();
 function dot(row,focus){
  const [x,y]=bearing(row.delta,f.yaw,f.pitch);
  ctx.fillStyle=focus?'#ffd575':'#cde5ff';
  circle(mid+radius*x,mid+radius*y,size*(focus ? .026 : .011));ctx.fill();
 }
 for(const row of rows)if(row!==selected)dot(row,false);
 if(selected)dot(selected,true);
}

export function watchSnapshot(f,ms){
 if(!(f?.route||f?.lock)||!validFlight(f,id=>byId.get(id)))return null;
 const rows=contacts(f,BODIES,id=>gameBodyCenter(f,id,ms));
 const selected=rows.find(row=>row.body.id===f.target);
 const detour=typeof f.phase==='string'&&f.phase.startsWith('Avoiding ');
 const phase=f.route?(detour?'Detour':f.speed?'Cruise':f.route.t<f.route.duration/2?'Boost':'Retro burn')
                     :(f.phase==='Clearance hold'?'Clearance hold':'Station keeping');
 const eta=f.route?' · '+etaLabel(f.route.duration-f.route.t):'';
 return {rows,selected,phase:phase+eta,progress:f.route?f.route.t/f.route.duration:1};
}

// Single panel lives through hall, lift, corridor and cabin transitions.
// Sample at 4 Hz, retaining the existing navigation solver as the sole clock.
export function bindWatch(panel){
 const ctx=panel.querySelector('canvas').getContext?.('2d');
 const name=panel.querySelector('b'),range=panel.querySelector('span');
 const status=panel.querySelector('small'),bar=panel.querySelector('progress');
 let next=0,previous;
 return (f,t)=>{
  const mode=f?.route?'auto':f?.lock?'hold':'idle';
  if(mode===previous&&t<next)return;
  previous=mode;next=t+250;
  const sample=watchSnapshot(f,Date.now());
  panel.hidden=!sample;
  if(!sample)return;
  const {rows,selected,phase,progress}=sample;
  name.textContent=selected.body.name;
  range.textContent=rangeLabel(selected.range);
  status.textContent=phase+' · '+gameSourceShortLabel(f,selected.body.id);bar.value=progress;
  drawRadar(ctx,rows,selected,f,t);
 };
}
